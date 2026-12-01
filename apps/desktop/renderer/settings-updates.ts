import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';
import type { SettingsUpdatesApi } from './settings-preferences.js';

export type UpdateCheckResult = IpcResponse<'updates:check'>['payload'];

export const checkForUpdates = async (api: SettingsUpdatesApi): Promise<UpdateCheckResult> => {
  const request = validateIpcRequest('updates:check', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {},
  });
  const response = await api.checkForUpdates(request);
  return validateIpcResponse('updates:check', request, response).payload;
};

export const openUpdateUrl = async (api: SettingsUpdatesApi, url: string): Promise<void> => {
  const request = validateIpcRequest('updates:open-url', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { url },
  });
  const response = await api.openUpdateUrl(request);
  validateIpcResponse('updates:open-url', request, response);
};

export const updateCheckMessage = (result: UpdateCheckResult): string => {
  switch (result.status) {
    case 'up_to_date':
      return `You’re up to date (v${result.currentVersion}).`;
    case 'update_available':
      return `Update available: v${result.latestVersion} — ${result.releaseName} (published ${result.publishedAt.slice(0, 10)}).`;
    case 'no_release':
      return 'No published release is available.';
    case 'could_not_check':
      if (result.reason === 'offline') return 'Could not check for updates. Check your connection.';
      if (result.reason === 'rate_limited') {
        return 'Could not check for updates because GitHub is rate limiting requests.';
      }
      if (result.reason === 'unavailable') return 'Could not check for updates. Try again later.';
      return 'Could not check for updates because the release response was invalid.';
  }
};
