import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import {
  AiSettingsSchema,
  DEFAULT_AI_USAGE_LIMITS,
  isUsageLimitReached,
  type AiRole,
  type AiSettings,
  type SettingsUpdateRequest,
  type UsageLimits,
  type UsageMeter,
  type UsageTotals,
} from '@learn-to-vibe-code/shared';
import { DEFAULT_SCORER_MODEL, DEFAULT_TUTOR_MODEL } from './nvidia.js';

export const AI_STATE_FILE_NAME = 'ai-state.json';
export const AI_STATE_FORMAT_VERSION = 2 as const;

export const MINUTE_WINDOW_MS = 60_000;
export const MAX_RECENT_TIMESTAMPS = 1_000;
export const MAX_TOKEN_RESERVATIONS = MAX_RECENT_TIMESTAMPS;

export const AI_STATE_ERROR_MESSAGES = {
  corrupt: 'The saved AI settings or usage data is invalid.',
  readFailed: 'The saved AI settings or usage data could not be read.',
  writeFailed: 'The AI settings or usage data could not be saved.',
} as const;

export const DEFAULT_AI_SETTINGS: AiSettings = AiSettingsSchema.parse({
  models: {
    tutor: DEFAULT_TUTOR_MODEL,
    scorer: DEFAULT_SCORER_MODEL,
  },
  usageLimits: DEFAULT_AI_USAGE_LIMITS,
});

interface RoleUsageState {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  reservations: TokenReservation[];
  estimatedCostUsd: number;
  tokenCountsEstimated: boolean;
  recentRequestTimestamps: number[];
}

export interface TokenReservation {
  readonly id: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

interface UsageState {
  date: string;
  byRole: {
    tutor: RoleUsageState;
    scorer: RoleUsageState;
  };
}

interface PersistedAiState {
  version: typeof AI_STATE_FORMAT_VERSION;
  settings: AiSettings;
  usage: UsageState;
}

export interface AiStateStoreOptions {
  /** Electron's `app.getPath('userData')`; tests use an isolated temp directory. */
  readonly directory: string;
  /** Injected clock. Only the UTC date and rolling minute window use it. */
  readonly now: () => number;
}

export type ConsumeRequestResult = TokenReservation | 'usage_limit_reached';

export interface AiStatePort {
  getSettings(): Promise<AiSettings>;
  updateSettings(update: SettingsUpdateRequest): Promise<AiSettings>;
  getUsage(): Promise<UsageMeter>;
  consumeRequest(
    role: AiRole,
    estimatedPromptTokens?: number,
    reservedOutputTokens?: number,
  ): Promise<ConsumeRequestResult>;
  recordTokens(
    role: AiRole,
    tokens: {
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly estimated: boolean;
    },
    reservation?: TokenReservation,
  ): Promise<void>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isMissingFile = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code?: unknown }).code === 'ENOENT';

const hasExactKeys = (value: Record<string, unknown>, keys: readonly string[]): boolean =>
  Object.keys(value).length === keys.length && keys.every((key) => key in value);

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

const isNonNegativeFinite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const isUtcDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const utcDate = (timestamp: number): string => new Date(timestamp).toISOString().slice(0, 10);

const createEmptyRoleUsage = (): RoleUsageState => ({
  requests: 0,
  inputTokens: 0,
  outputTokens: 0,
  reservations: [],
  estimatedCostUsd: 0,
  tokenCountsEstimated: false,
  recentRequestTimestamps: [],
});

const createEmptyUsage = (timestamp: number): UsageState => ({
  date: utcDate(timestamp),
  byRole: {
    tutor: createEmptyRoleUsage(),
    scorer: createEmptyRoleUsage(),
  },
});

const cloneSettings = (settings: AiSettings): AiSettings => AiSettingsSchema.parse(settings);

const parseReservations = (value: unknown): TokenReservation[] => {
  if (!Array.isArray(value) || value.length > MAX_TOKEN_RESERVATIONS) {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }

  const reservations: TokenReservation[] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      !hasExactKeys(item, ['id', 'inputTokens', 'outputTokens']) ||
      typeof item.id !== 'string' ||
      item.id.length === 0 ||
      item.id.length > 64 ||
      !isNonNegativeInteger(item.inputTokens) ||
      !isNonNegativeInteger(item.outputTokens)
    ) {
      throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
    }
    reservations.push({
      id: item.id,
      inputTokens: item.inputTokens,
      outputTokens: item.outputTokens,
    });
  }

  if (new Set(reservations.map(({ id }) => id)).size !== reservations.length) {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }
  return reservations;
};

const parseRoleUsage = (value: unknown, version: 1 | 2): RoleUsageState => {
  const keys =
    version === 1
      ? [
          'requests',
          'inputTokens',
          'outputTokens',
          'estimatedCostUsd',
          'tokenCountsEstimated',
          'recentRequestTimestamps',
        ]
      : [
          'requests',
          'inputTokens',
          'outputTokens',
          'reservations',
          'estimatedCostUsd',
          'tokenCountsEstimated',
          'recentRequestTimestamps',
        ];
  if (
    !isRecord(value) ||
    !hasExactKeys(value, keys) ||
    !isNonNegativeInteger(value.requests) ||
    !isNonNegativeInteger(value.inputTokens) ||
    !isNonNegativeInteger(value.outputTokens) ||
    !isNonNegativeFinite(value.estimatedCostUsd) ||
    typeof value.tokenCountsEstimated !== 'boolean' ||
    !Array.isArray(value.recentRequestTimestamps) ||
    value.recentRequestTimestamps.length > MAX_RECENT_TIMESTAMPS ||
    value.recentRequestTimestamps.some((timestamp) => !isNonNegativeInteger(timestamp))
  ) {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }

  return {
    requests: value.requests,
    inputTokens: value.inputTokens,
    outputTokens: value.outputTokens,
    reservations: version === 1 ? [] : parseReservations(value.reservations),
    estimatedCostUsd: value.estimatedCostUsd,
    tokenCountsEstimated: value.tokenCountsEstimated,
    recentRequestTimestamps: [...value.recentRequestTimestamps],
  };
};

const parseUsage = (value: unknown, version: 1 | 2): UsageState => {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ['date', 'byRole']) ||
    !isUtcDate(value.date) ||
    !isRecord(value.byRole) ||
    !hasExactKeys(value.byRole, ['tutor', 'scorer'])
  ) {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }

  return {
    date: value.date,
    byRole: {
      tutor: parseRoleUsage(value.byRole.tutor, version),
      scorer: parseRoleUsage(value.byRole.scorer, version),
    },
  };
};

const parsePersistedState = (contents: string): PersistedAiState => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }

  if (
    !isRecord(parsed) ||
    !hasExactKeys(parsed, ['version', 'settings', 'usage']) ||
    (parsed.version !== 1 && parsed.version !== AI_STATE_FORMAT_VERSION)
  ) {
    throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
  }

  const version = parsed.version;
  const settings = AiSettingsSchema.safeParse(parsed.settings);
  if (!settings.success) throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);

  return {
    version: AI_STATE_FORMAT_VERSION,
    settings: settings.data,
    usage: parseUsage(parsed.usage, version),
  };
};

const pruneTimestamps = (timestamps: readonly number[], now: number): number[] => {
  const cutoff = now - MINUTE_WINDOW_MS;
  const recent = timestamps.filter((timestamp) => timestamp > cutoff && timestamp <= now);
  return recent.slice(-MAX_RECENT_TIMESTAMPS);
};

const toUsageTotals = (roleUsage: RoleUsageState, now: number): UsageTotals => ({
  requests: roleUsage.requests,
  requestsThisMinute: pruneTimestamps(roleUsage.recentRequestTimestamps, now).length,
  inputTokens: roleUsage.inputTokens,
  outputTokens: roleUsage.outputTokens,
  estimatedCostUsd: roleUsage.estimatedCostUsd,
  tokenCountsEstimated: roleUsage.tokenCountsEstimated,
});

const sumUsageTotals = (tutor: UsageTotals, scorer: UsageTotals): UsageTotals => ({
  requests: tutor.requests + scorer.requests,
  requestsThisMinute: tutor.requestsThisMinute + scorer.requestsThisMinute,
  inputTokens: tutor.inputTokens + scorer.inputTokens,
  outputTokens: tutor.outputTokens + scorer.outputTokens,
  estimatedCostUsd: tutor.estimatedCostUsd + scorer.estimatedCostUsd,
  tokenCountsEstimated: tutor.tokenCountsEstimated || scorer.tokenCountsEstimated,
});

/**
 * Versioned, atomic JSON store for AI settings and role-specific usage.
 * Deliberately separate from the key vault: this file never receives a key.
 * A corrupt file fails explicitly instead of silently resetting caps.
 */
export class AiStateStore implements AiStatePort {
  readonly statePath: string;

  private readonly now: () => number;

  private state: PersistedAiState | undefined;

  private operationQueue: Promise<void> = Promise.resolve();

  constructor(options: AiStateStoreOptions) {
    this.statePath = join(options.directory, AI_STATE_FILE_NAME);
    this.now = options.now;
  }

  async getSettings(): Promise<AiSettings> {
    return this.enqueue(() => Promise.resolve(cloneSettings(this.ensureLoaded().settings)));
  }

  async updateSettings(update: SettingsUpdateRequest): Promise<AiSettings> {
    return this.enqueue(() => {
      const state = this.ensureLoaded();
      const nextModels = { ...state.settings.models };
      if (update.models?.tutor !== undefined) nextModels.tutor = update.models.tutor;
      if (update.models?.scorer !== undefined) nextModels.scorer = update.models.scorer;

      const mergeRoleLimits = (
        current: UsageLimits['tutor'],
        patch:
          | {
              readonly dailyRequestCap?: number | null | undefined;
              readonly dailyTokenCap?: number | null | undefined;
              readonly perMinuteRequestLimit?: number | undefined;
            }
          | undefined,
      ): UsageLimits['tutor'] => ({
        dailyRequestCap:
          patch?.dailyRequestCap === undefined ? current.dailyRequestCap : patch.dailyRequestCap,
        dailyTokenCap:
          patch?.dailyTokenCap === undefined ? current.dailyTokenCap : patch.dailyTokenCap,
        perMinuteRequestLimit:
          patch?.perMinuteRequestLimit === undefined
            ? current.perMinuteRequestLimit
            : patch.perMinuteRequestLimit,
      });

      const nextLimits: UsageLimits = {
        tutor: mergeRoleLimits(state.settings.usageLimits.tutor, update.usageLimits?.tutor),
        scorer: mergeRoleLimits(state.settings.usageLimits.scorer, update.usageLimits?.scorer),
      };

      state.settings = AiSettingsSchema.parse({
        models: nextModels,
        usageLimits: nextLimits,
      });
      this.persist(state);
      return Promise.resolve(cloneSettings(state.settings));
    });
  }

  async getUsage(): Promise<UsageMeter> {
    return this.enqueue(() => {
      const state = this.ensureLoaded();
      const now = this.now();
      const tutor = toUsageTotals(state.usage.byRole.tutor, now);
      const scorer = toUsageTotals(state.usage.byRole.scorer, now);

      return Promise.resolve({
        date: state.usage.date,
        byRole: { tutor, scorer },
        total: sumUsageTotals(tutor, scorer),
        limits: cloneSettings(state.settings).usageLimits,
      });
    });
  }

  async consumeRequest(
    role: AiRole,
    estimatedPromptTokens = 0,
    reservedOutputTokens = 0,
  ): Promise<ConsumeRequestResult> {
    return this.enqueue<ConsumeRequestResult>(() => {
      const state = this.ensureLoaded();
      const now = this.now();
      const roleUsage = state.usage.byRole[role];
      const current = toUsageTotals(roleUsage, now);
      if (roleUsage.reservations.length >= MAX_TOKEN_RESERVATIONS) {
        return Promise.resolve('usage_limit_reached');
      }

      const inputTokens = Math.max(0, Math.trunc(estimatedPromptTokens));
      const outputTokens = Math.max(0, Math.trunc(reservedOutputTokens));
      const reservedInputTokens = roleUsage.reservations.reduce(
        (total, reservation) => total + reservation.inputTokens,
        0,
      );
      const reservedTokens = roleUsage.reservations.reduce(
        (total, reservation) => total + reservation.outputTokens,
        0,
      );
      const usageIncludingReservations: UsageTotals = {
        ...current,
        inputTokens: current.inputTokens + reservedInputTokens,
        outputTokens: current.outputTokens + reservedTokens,
      };

      if (isUsageLimitReached(role, usageIncludingReservations, state.settings.usageLimits)) {
        return Promise.resolve('usage_limit_reached');
      }

      const tokenCap = state.settings.usageLimits[role].dailyTokenCap;
      const estimatedTotal =
        usageIncludingReservations.inputTokens +
        usageIncludingReservations.outputTokens +
        inputTokens +
        outputTokens;
      if (tokenCap !== null && estimatedTotal > tokenCap) {
        return Promise.resolve('usage_limit_reached');
      }

      const reservation: TokenReservation = { id: randomUUID(), inputTokens, outputTokens };
      const recent = pruneTimestamps(roleUsage.recentRequestTimestamps, now);
      recent.push(now);
      roleUsage.recentRequestTimestamps = recent.slice(-MAX_RECENT_TIMESTAMPS);
      roleUsage.requests += 1;
      roleUsage.reservations.push(reservation);
      this.persist(state);
      return Promise.resolve(reservation);
    });
  }

  async recordTokens(
    role: AiRole,
    tokens: {
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly estimated: boolean;
    },
    reservation?: TokenReservation,
  ): Promise<void> {
    return this.enqueue(() => {
      const state = this.ensureLoaded();
      const roleUsage = state.usage.byRole[role];
      if (reservation !== undefined) {
        const reservationIndex = roleUsage.reservations.findIndex(
          (entry) => entry.id === reservation.id,
        );
        if (reservationIndex === -1) {
          throw new Error(AI_STATE_ERROR_MESSAGES.corrupt);
        }
        roleUsage.reservations.splice(reservationIndex, 1);
      }
      roleUsage.inputTokens += Math.max(0, Math.trunc(tokens.inputTokens));
      roleUsage.outputTokens += Math.max(0, Math.trunc(tokens.outputTokens));
      roleUsage.tokenCountsEstimated = roleUsage.tokenCountsEstimated || tokens.estimated;
      this.persist(state);
      return Promise.resolve();
    });
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation, operation);
    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private ensureLoaded(): PersistedAiState {
    if (this.state === undefined) {
      this.state = this.readState();
      this.rollDate(this.state);
      if (this.settleInterruptedReservations(this.state)) {
        this.persist(this.state);
      }
    }

    this.rollDate(this.state);
    return this.state;
  }

  private settleInterruptedReservations(state: PersistedAiState): boolean {
    let recovered = false;
    for (const role of ['tutor', 'scorer'] as const) {
      const roleUsage = state.usage.byRole[role];
      if (roleUsage.reservations.length === 0) continue;

      for (const reservation of roleUsage.reservations) {
        roleUsage.inputTokens += reservation.inputTokens;
        roleUsage.outputTokens += reservation.outputTokens;
      }
      roleUsage.reservations = [];
      roleUsage.tokenCountsEstimated = true;
      recovered = true;
    }
    return recovered;
  }

  private readState(): PersistedAiState {
    let contents: string | undefined;
    try {
      contents = readFileSync(this.statePath, 'utf8');
    } catch (error) {
      if (isMissingFile(error)) {
        return {
          version: AI_STATE_FORMAT_VERSION,
          settings: cloneSettings(DEFAULT_AI_SETTINGS),
          usage: createEmptyUsage(this.now()),
        };
      }
      throw new Error(AI_STATE_ERROR_MESSAGES.readFailed, { cause: error });
    }

    if (contents === undefined) throw new Error(AI_STATE_ERROR_MESSAGES.readFailed);
    return parsePersistedState(contents);
  }

  private rollDate(state: PersistedAiState): void {
    const now = this.now();
    const today = utcDate(now);
    if (state.usage.date === today) return;

    const tutorReservations = state.usage.byRole.tutor.reservations;
    const scorerReservations = state.usage.byRole.scorer.reservations;
    state.usage = createEmptyUsage(now);
    state.usage.byRole.tutor.reservations = tutorReservations;
    state.usage.byRole.scorer.reservations = scorerReservations;
  }

  private persist(state: PersistedAiState): void {
    const serialized = `${JSON.stringify(state, null, 2)}\n`;
    const temporaryPath = `${this.statePath}.${randomUUID()}.tmp`;

    try {
      mkdirSync(dirname(this.statePath), { recursive: true, mode: 0o700 });
      writeFileSync(temporaryPath, serialized, {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'w',
      });
      renameSync(temporaryPath, this.statePath);
    } catch {
      try {
        rmSync(temporaryPath, { force: true });
      } catch {
        // A stale temp file is harmless and never contains a key.
      }
      throw new Error(AI_STATE_ERROR_MESSAGES.writeFailed);
    }
  }
}
