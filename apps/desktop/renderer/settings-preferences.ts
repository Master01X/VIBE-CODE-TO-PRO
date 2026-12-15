import {
  AI_MODEL_OPTIONS,
  IPC_SCHEMA_VERSION,
  type AiRole,
  type AiSettings,
  type IpcResponse,
  type PreloadApi,
  type RoleUsageLimits,
  type SettingsUpdateRequest,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';
import type { KeySettingsApi } from './key-settings.js';

export type SettingsPreferencesApi = Pick<
  PreloadApi,
  'getSettings' | 'updateSettings' | 'getUsage' | 'listModels'
>;
export type SettingsBackupApi = Pick<PreloadApi, 'exportBackup' | 'importBackup'>;
export type SettingsUpdatesApi = Pick<
  PreloadApi,
  'getAppVersion' | 'checkForUpdates' | 'openUpdateUrl' | 'getUpdateStatus' | 'installUpdate'
>;
export type WorkspaceSettingsApi = Pick<
  PreloadApi,
  'getWorkspaceFolder' | 'chooseWorkspaceFolder' | 'clearWorkspaceFolder'
>;
export type LessonVoiceSettingsApi = Pick<
  PreloadApi,
  'getLessonAudioStatus' | 'downloadLessonAudio' | 'cancelLessonAudioDownload' | 'removeLessonAudio'
>;
export type PhoneLinkSettingsApi = Pick<PreloadApi, 'listLessons' | 'listLessonScores'>;
export type SettingsScreenApi = KeySettingsApi &
  SettingsPreferencesApi &
  SettingsBackupApi &
  SettingsUpdatesApi &
  WorkspaceSettingsApi &
  LessonVoiceSettingsApi &
  PhoneLinkSettingsApi;

export interface SettingsPreferencesData {
  readonly settings: AiSettings;
  readonly usage: UsageMeter;
}

export type ModelCatalog = IpcResponse<'models:list'>['payload'];

export const availableModelOptions = (
  role: AiRole,
  catalog: {
    readonly status: ModelCatalog['status'] | 'loading' | 'error';
    readonly modelIds: readonly string[];
  },
): readonly { readonly id: string; readonly label: string }[] =>
  catalog.status === 'available' && catalog.modelIds.length > 0
    ? catalog.modelIds.map((id) => ({ id, label: id }))
    : AI_MODEL_OPTIONS[role];

export interface UsageLimitDraft {
  readonly dailyRequestCap: string;
  readonly dailyTokenCap: string;
  readonly perMinuteRequestLimit: string;
}

export type UsageLimitDraftResult =
  { readonly success: true; readonly limits: RoleUsageLimits } | { readonly success: false };

export type SettingsSaveResult =
  | { readonly success: true; readonly settings: AiSettings }
  | { readonly success: false; readonly message: string };

export const usageLimitDraft = (limits: RoleUsageLimits): UsageLimitDraft => ({
  dailyRequestCap: limits.dailyRequestCap?.toString() ?? '',
  dailyTokenCap: limits.dailyTokenCap?.toString() ?? '',
  perMinuteRequestLimit: limits.perMinuteRequestLimit.toString(),
});

export const stepNumberInputValue = (
  value: string,
  step: number,
  min: number | null,
  max: number | null,
  direction: 'increment' | 'decrement',
): string | null => {
  if (!Number.isFinite(step) || step <= 0) return null;

  const current = value === '' ? (min ?? 0) : Number(value);
  if (!Number.isFinite(current)) return null;

  const delta = direction === 'increment' ? step : -step;
  const next = Math.min(
    max ?? Number.POSITIVE_INFINITY,
    Math.max(min ?? Number.NEGATIVE_INFINITY, current + delta),
  );
  if (next === current) return null;
  return String(next);
};

const parseLimit = (value: string, allowUnlimited: boolean): number | null | undefined => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return allowUnlimited ? null : undefined;
  if (!/^\d+$/.test(trimmed)) return undefined;

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || (!allowUnlimited && parsed === 0)) return undefined;
  return parsed;
};

export const parseUsageLimitDraft = (draft: UsageLimitDraft): UsageLimitDraftResult => {
  const dailyRequestCap = parseLimit(draft.dailyRequestCap, true);
  const dailyTokenCap = parseLimit(draft.dailyTokenCap, true);
  const perMinuteRequestLimit = parseLimit(draft.perMinuteRequestLimit, false);
  if (
    dailyRequestCap === undefined ||
    dailyTokenCap === undefined ||
    perMinuteRequestLimit === null ||
    perMinuteRequestLimit === undefined
  ) {
    return { success: false };
  }

  return {
    success: true,
    limits: { dailyRequestCap, dailyTokenCap, perMinuteRequestLimit },
  };
};

export const loadSettingsPreferences = async (
  api: SettingsPreferencesApi,
): Promise<SettingsPreferencesData> => {
  const [settingsResponse, usageResponse] = await Promise.all([
    api.getSettings({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
    api.getUsage({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
  ]);
  return { settings: settingsResponse.payload, usage: usageResponse.payload };
};

export const loadModelCatalog = async (
  api: SettingsPreferencesApi,
  role: AiRole,
): Promise<ModelCatalog> => {
  const response = await api.listModels({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { role },
  });
  return response.payload;
};

export const updateSettingsPreferences = async (
  api: SettingsPreferencesApi,
  update: SettingsUpdateRequest,
): Promise<AiSettings> => {
  const response = await api.updateSettings({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: update,
  });
  return response.payload;
};

export const saveSettingsPreferences = async (
  api: SettingsPreferencesApi,
  update: SettingsUpdateRequest,
): Promise<SettingsSaveResult> => {
  try {
    return { success: true, settings: await updateSettingsPreferences(api, update) };
  } catch {
    return {
      success: false,
      message: 'Settings could not be saved. Check the values and try again.',
    };
  }
};
