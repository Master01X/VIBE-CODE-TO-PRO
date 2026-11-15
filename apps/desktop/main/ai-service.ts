import {
  createSafeAiError,
  SAFE_KEY_INPUT_ERROR_MESSAGE,
  type AiRole,
  type KeyTestDiagnosticCode,
  type KeyTestResponse,
  type SafeAiErrorCode,
  type ScorerSubmitRequest,
  type ScorerSubmitResponse,
  type TutorSendRequest,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import {
  writeAiDiagnosticSafely,
  type AiDiagnosticEvent,
  type AiDiagnosticWriter,
} from './ai-diagnostics.js';
import type { KeyVaultPort } from './key-vault.js';
import type { AiStatePort, TokenReservation } from './ai-state.js';
import {
  KEY_TEST_TIMEOUT_MS,
  MAX_KEY_TEST_OUTPUT_TOKENS,
  MAX_KEY_TEST_RESPONSE_CHARS,
  NVIDIA_API_HOST,
  TOP_P,
  NvidiaFatalFailure,
  NvidiaInvalidOutputFailure,
  NvidiaTransientFailure,
  requestNvidiaText,
  type FetchLike,
  type NvidiaChatRequest,
} from './nvidia.js';
import { estimateMessageTokens, recordReservedUsage, recordUsage } from './ai-service-usage.js';
import { streamTutor } from './ai-tutor-service.js';
import { submitScore as runScorer } from './ai-scorer-service.js';
export { SCORER_INVALID_OUTPUT_MESSAGE } from './ai-scorer-service.js';

export interface AiKeyTestInput {
  readonly role: AiRole;
  readonly key: string;
}

export const TUTOR_REQUEST_ID_IN_USE_MESSAGE = 'A Tutor request with this ID is already active.';
export const MAX_PENDING_SCORE_QUEUE_SIZE = 50;
export const PENDING_SCORE_RETRY_BASE_DELAY_MS = 5_000;
export const PENDING_SCORE_RETRY_MAX_DELAY_MS = 5 * 60_000;
export const PENDING_SCORE_REQUEST_ID_CONFLICT_MESSAGE =
  'A Scorer request ID is already in use for different submission data.';
export const PENDING_SCORE_QUEUE_FULL_MESSAGE =
  'The pending score queue is full. Try again after a queued score finishes.';

export const pendingScoreRetryDelayMs = (attempt: number): number => {
  const exponent = Math.min(Math.max(0, Math.trunc(attempt)), 16);
  return Math.min(
    PENDING_SCORE_RETRY_BASE_DELAY_MS * 2 ** exponent,
    PENDING_SCORE_RETRY_MAX_DELAY_MS,
  );
};

export interface AiServiceDependencies {
  readonly vault: KeyVaultPort;
  readonly state: AiStatePort;
  readonly fetch: FetchLike;
  readonly now: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
  readonly writeAiDiagnostic?: AiDiagnosticWriter;
  readonly captureResponseShape?: boolean;
  requestTimeoutMs?: number;
}

export interface AiServicePort {
  testKey(input: AiKeyTestInput): Promise<KeyTestResponse>;
  streamTutor(
    request: TutorSendRequest,
    onEvent: (event: TutorStreamEvent) => void,
    signal: AbortSignal,
  ): Promise<void>;
  submitScore(request: ScorerSubmitRequest): Promise<ScorerSubmitResponse>;
  dispose?(): void;
}

interface PendingScoreEntry {
  readonly request: ScorerSubmitRequest;
  readonly fingerprint: string;
  state: 'running' | 'waiting' | 'completed';
  retryAttempt: number;
  response?: ScorerSubmitResponse;
  operation?: Promise<ScorerSubmitResponse>;
  timer?: ReturnType<typeof setTimeout>;
}

type KeyTestFailureCode = SafeAiErrorCode;

const keyTestFailure = (
  role: AiRole,
  code: KeyTestFailureCode,
  diagnosticCode?: KeyTestDiagnosticCode,
): KeyTestResponse => ({
  status: code,
  role,
  error: createSafeAiError(code),
  ...(diagnosticCode === undefined ? {} : { diagnosticCode }),
});

export class NvidiaAiService implements AiServicePort {
  private readonly dependencies: AiServiceDependencies;

  private readonly fetch: FetchLike;

  private readonly pendingScores = new Map<string, PendingScoreEntry>();

  constructor(dependencies: AiServiceDependencies) {
    this.dependencies = dependencies;
    this.fetch = dependencies.fetch;
  }

  async testKey(input: AiKeyTestInput): Promise<KeyTestResponse> {
    if (input.role !== 'tutor' && input.role !== 'scorer') {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    let model: string;
    try {
      const settings = await this.dependencies.state.getSettings();
      model = settings.models[input.role];
    } catch {
      return keyTestFailure(input.role, 'provider_error');
    }

    const request: NvidiaChatRequest = {
      model,
      messages: [
        {
          role: 'user',
          content: 'Reply with the single word OK.',
        },
      ],
      temperature: 0.1,
      top_p: TOP_P,
      max_tokens: MAX_KEY_TEST_OUTPUT_TOKENS,
      stream: false,
      chat_template_kwargs: { enable_thinking: false },
    };

    const estimatedPromptTokens = estimateMessageTokens(request.messages);
    let reservation: TokenReservation | 'usage_limit_reached';
    try {
      reservation = await this.dependencies.state.consumeRequest(
        input.role,
        estimatedPromptTokens,
        MAX_KEY_TEST_OUTPUT_TOKENS,
      );
    } catch {
      return keyTestFailure(input.role, 'provider_error');
    }
    if (reservation === 'usage_limit_reached') {
      return keyTestFailure(input.role, 'usage_limit_reached');
    }

    let responseStatus: number | null = null;
    let requestSucceeded = false;
    try {
      const result = await requestNvidiaText(request, {
        fetch: this.fetch,
        apiKey: input.key,
        maxResponseChars: MAX_KEY_TEST_RESPONSE_CHARS,
        timeoutMs: KEY_TEST_TIMEOUT_MS,
        onHttpStatus: (status) => {
          responseStatus = status;
        },
      });
      requestSucceeded = true;
      await recordUsage(
        this.dependencies.state,
        input.role,
        result.usage,
        estimatedPromptTokens,
        result.content,
        reservation,
      );
      await this.writeDiagnostic({
        role: input.role,
        httpStatus: responseStatus,
        code: 'ok',
        host: NVIDIA_API_HOST,
        path: '/v1/chat/completions',
        model,
        ...(this.dependencies.captureResponseShape ? { responseShape: result.responseShape } : {}),
      });
      return { status: 'valid', role: input.role };
    } catch (error) {
      const diagnosticStatus =
        error instanceof NvidiaFatalFailure || error instanceof NvidiaTransientFailure
          ? (error.httpStatus ?? responseStatus)
          : responseStatus;
      const diagnosticCode = requestSucceeded
        ? 'provider_error'
        : error instanceof NvidiaFatalFailure || error instanceof NvidiaTransientFailure
          ? error.diagnosticCode
          : error instanceof NvidiaInvalidOutputFailure
            ? error.diagnosticCode
            : 'provider_error';
      await this.writeDiagnostic({
        role: input.role,
        httpStatus: diagnosticStatus,
        code: diagnosticCode,
        host: NVIDIA_API_HOST,
        path: '/v1/chat/completions',
        model,
        ...(this.dependencies.captureResponseShape &&
        error instanceof NvidiaInvalidOutputFailure &&
        error.responseShape !== undefined
          ? { responseShape: error.responseShape }
          : {}),
      });
      try {
        if (error instanceof NvidiaFatalFailure) {
          await recordUsage(
            this.dependencies.state,
            input.role,
            undefined,
            estimatedPromptTokens,
            '',
            reservation,
          );
        } else {
          await recordReservedUsage(this.dependencies.state, input.role, reservation);
        }
      } catch {
        // The persisted reservation continues to protect the cap.
      }
      if (error instanceof NvidiaFatalFailure && error.code === 'invalid_key') {
        return keyTestFailure(input.role, 'invalid_key', diagnosticCode);
      }
      if (error instanceof NvidiaTransientFailure) {
        return keyTestFailure(input.role, error.code, diagnosticCode);
      }
      return keyTestFailure(input.role, 'provider_error', diagnosticCode);
    }
  }

  private async writeDiagnostic(event: AiDiagnosticEvent): Promise<void> {
    await writeAiDiagnosticSafely(this.dependencies.writeAiDiagnostic, event);
  }

  streamTutor(
    request: TutorSendRequest,
    onEvent: (event: TutorStreamEvent) => void,
    signal: AbortSignal,
  ): Promise<void> {
    return streamTutor(this.dependencies, request, onEvent, signal);
  }

  async submitScore(request: ScorerSubmitRequest): Promise<ScorerSubmitResponse> {
    const fingerprint = JSON.stringify(request);
    const existing = this.pendingScores.get(request.requestId);
    if (existing !== undefined) {
      if (existing.fingerprint !== fingerprint) {
        throw new Error(PENDING_SCORE_REQUEST_ID_CONFLICT_MESSAGE);
      }
      if (existing.state === 'completed' && existing.response !== undefined) {
        return Promise.resolve(existing.response);
      }
      if (existing.response?.status === 'pending') {
        return Promise.resolve(existing.response);
      }
      if (existing.operation !== undefined) return existing.operation;
    }

    if (existing === undefined) this.makeRoomForPendingScore();
    const entry: PendingScoreEntry = existing ?? {
      request,
      fingerprint,
      state: 'running',
      retryAttempt: 0,
    };
    if (existing === undefined) this.pendingScores.set(request.requestId, entry);
    return this.startScoreAttempt(entry);
  }

  dispose(): void {
    for (const entry of this.pendingScores.values()) {
      if (entry.timer !== undefined) clearTimeout(entry.timer);
    }
    this.pendingScores.clear();
  }

  private scoreOnce(request: ScorerSubmitRequest): Promise<ScorerSubmitResponse> {
    return runScorer(this.dependencies, request);
  }

  private startScoreAttempt(entry: PendingScoreEntry): Promise<ScorerSubmitResponse> {
    entry.state = 'running';
    const operation = this.scoreOnce(entry.request);
    entry.operation = operation;

    return operation
      .then((response) => {
        delete entry.operation;
        if (response.status === 'scored') {
          entry.state = 'completed';
          entry.response = response;
        } else if (this.isAutomaticallyRetryable(response)) {
          entry.state = 'waiting';
          entry.response = response;
          this.schedulePendingScoreRetry(entry);
        } else {
          this.pendingScores.delete(entry.request.requestId);
        }
        return response;
      })
      .catch((error: unknown) => {
        delete entry.operation;
        if (entry.timer !== undefined) {
          clearTimeout(entry.timer);
          delete entry.timer;
        }
        if (this.pendingScores.get(entry.request.requestId) === entry) {
          this.pendingScores.delete(entry.request.requestId);
        }
        throw error;
      });
  }

  private isAutomaticallyRetryable(
    response: ScorerSubmitResponse,
  ): response is Extract<ScorerSubmitResponse, { status: 'pending' }> {
    return (
      response.status === 'pending' &&
      (response.reason === 'offline' ||
        response.reason === 'rate_limited' ||
        response.reason === 'usage_limit_reached')
    );
  }

  private schedulePendingScoreRetry(entry: PendingScoreEntry): void {
    if (this.pendingScores.get(entry.request.requestId) !== entry || entry.state !== 'waiting') {
      return;
    }

    const delay = pendingScoreRetryDelayMs(entry.retryAttempt);
    entry.retryAttempt += 1;
    entry.timer = setTimeout(() => {
      delete entry.timer;
      void this.startScoreAttempt(entry).catch(() => {
        if (this.pendingScores.get(entry.request.requestId) === entry) {
          this.pendingScores.delete(entry.request.requestId);
        }
      });
    }, delay);
  }

  private makeRoomForPendingScore(): void {
    if (this.pendingScores.size < MAX_PENDING_SCORE_QUEUE_SIZE) return;

    for (const [requestId, entry] of this.pendingScores) {
      if (entry.state === 'completed') {
        this.pendingScores.delete(requestId);
        return;
      }
    }
    throw new Error(PENDING_SCORE_QUEUE_FULL_MESSAGE);
  }
}

export const createNvidiaAiService = (dependencies: AiServiceDependencies): AiServicePort =>
  new NvidiaAiService(dependencies);
