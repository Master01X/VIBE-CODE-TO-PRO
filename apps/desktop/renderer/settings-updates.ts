import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type UpdateDownloadStatus,
  type UpdateStatus,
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

export const fetchUpdateStatus = async (api: SettingsUpdatesApi): Promise<UpdateStatus> => {
  const request = validateIpcRequest('updates:status', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {},
  });
  const response = await api.getUpdateStatus(request);
  return validateIpcResponse('updates:status', request, response).payload;
};

/** True when the installer was verified and will start as soon as the app has closed. */
export const installUpdate = async (api: SettingsUpdatesApi): Promise<boolean> => {
  const request = validateIpcRequest('updates:install', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {},
  });
  const response = await api.installUpdate(request);
  return validateIpcResponse('updates:install', request, response).payload.started;
};

export const DOWNLOAD_ERRORS: Record<NonNullable<UpdateDownloadStatus['error']>, string> = {
  offline: 'The download stopped. Check your connection, then check for updates again.',
  download_failed: 'The download failed. Check for updates to try again.',
  checksum_mismatch:
    'The downloaded file did not match the release, so it will not be used. Check for updates to try again.',
  disk_error: 'The update could not be saved. Check that this PC has free space, then try again.',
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
