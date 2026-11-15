import { IPC_SCHEMA_VERSION, type PreloadApi } from '@learn-to-vibe-code/shared';

export type BackupActionStatus =
  | 'exported'
  | 'imported'
  | 'cancelled'
  | 'too_large'
  | 'unsupported_version'
  | 'invalid_file'
  | 'failed';

export type SettingsBackupApi = Pick<PreloadApi, 'exportBackup' | 'importBackup'>;

export const runBackupExport = async (api: SettingsBackupApi): Promise<BackupActionStatus> => {
  try {
    const response = await api.exportBackup({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    return response.payload.status;
  } catch {
    return 'failed';
  }
};

export const runBackupImport = async (api: SettingsBackupApi): Promise<BackupActionStatus> => {
  try {
    const response = await api.importBackup({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    return response.payload.status;
  } catch {
    return 'failed';
  }
};

export const backupStatusMessage = (status: BackupActionStatus): string => {
  switch (status) {
    case 'exported':
      return 'Backup exported.';
    case 'imported':
      return 'Backup imported. Saved data was replaced.';
    case 'cancelled':
      return 'Backup action canceled.';
    case 'too_large':
      return 'This backup is larger than 50 MiB.';
    case 'unsupported_version':
      return 'This backup format is not supported.';
    case 'invalid_file':
      return 'This backup file is invalid or could not be read.';
    case 'failed':
      return 'Backup could not be completed. Try again.';
  }
};

export const backupStatusIsError = (status: BackupActionStatus): boolean =>
  status === 'too_large' ||
  status === 'unsupported_version' ||
  status === 'invalid_file' ||
  status === 'failed';
