import { IPC_SCHEMA_VERSION, type IpcResponse } from '@learn-to-vibe-code/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  backupStatusIsError,
  backupStatusMessage,
  runBackupExport,
  runBackupImport,
  type SettingsBackupApi,
} from './settings-backup.js';

const response = <Channel extends 'settings:export' | 'settings:import'>(
  channel: Channel,
  status: Channel extends 'settings:export'
    ? 'exported' | 'cancelled' | 'failed'
    : 'imported' | 'cancelled' | 'too_large' | 'unsupported_version' | 'invalid_file' | 'failed',
): IpcResponse<Channel> =>
  ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { status },
  }) as IpcResponse<Channel>;

const createApi = () =>
  ({
    exportBackup: vi.fn<SettingsBackupApi['exportBackup']>(),
    importBackup: vi.fn<SettingsBackupApi['importBackup']>(),
  }) satisfies SettingsBackupApi;

describe('settings backup actions', () => {
  it('uses the named versioned preload methods', async () => {
    const api = createApi();
    api.exportBackup.mockResolvedValue(response('settings:export', 'exported'));
    api.importBackup.mockResolvedValue(response('settings:import', 'imported'));

    await expect(runBackupExport(api)).resolves.toBe('exported');
    await expect(runBackupImport(api)).resolves.toBe('imported');

    expect(api.exportBackup).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    expect(api.importBackup).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
  });

  it('shows fixed safe messages for cancellation and import failures', () => {
    expect(backupStatusMessage('cancelled')).toBe('Backup action canceled.');
    expect(backupStatusMessage('too_large')).toContain('50 MiB');
    expect(backupStatusMessage('unsupported_version')).toContain('not supported');
    expect(backupStatusMessage('invalid_file')).toContain('invalid or could not be read');
    expect(backupStatusMessage('failed')).toBe('Backup could not be completed. Try again.');
    expect(backupStatusMessage('failed')).not.toContain('path');
    expect(backupStatusIsError('failed')).toBe(true);
    expect(backupStatusIsError('exported')).toBe(false);
  });

  it('normalizes IPC exceptions without exposing exception content', async () => {
    const api = createApi();
    api.exportBackup.mockRejectedValue(new Error('C:\\private\\backup.json'));

    await expect(runBackupExport(api)).resolves.toBe('failed');
  });
});
