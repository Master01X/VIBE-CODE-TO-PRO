// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  type IpcResponse,
  type UpdateStatus,
} from '@learn-to-vibe-code/shared';
import { SettingsScreen } from './SettingsScreen.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import { checkForUpdates } from './settings-updates.js';
import { isUpdateLive, UpdateNotice } from './UpdateNotice.js';

afterEach(cleanup);

const createApi = (
  result: IpcResponse<'updates:check'>['payload'],
  options?: {
    readonly failCheck?: boolean;
    readonly failOpen?: boolean;
    readonly download?: Partial<UpdateStatus>;
    readonly installStarts?: boolean;
  },
) =>
  ({
    setKey: vi.fn<SettingsScreenApi['setKey']>(),
    removeKey: vi.fn<SettingsScreenApi['removeKey']>(),
    testKey: vi.fn<SettingsScreenApi['testKey']>(),
    getSettings: vi.fn<SettingsScreenApi['getSettings']>(),
    updateSettings: vi.fn<SettingsScreenApi['updateSettings']>(),
    getUsage: vi.fn<SettingsScreenApi['getUsage']>(),
    listModels: vi.fn<SettingsScreenApi['listModels']>(),
    getWorkspaceFolder: vi.fn<SettingsScreenApi['getWorkspaceFolder']>(),
    chooseWorkspaceFolder: vi.fn<SettingsScreenApi['chooseWorkspaceFolder']>(),
    clearWorkspaceFolder: vi.fn<SettingsScreenApi['clearWorkspaceFolder']>(),
    exportBackup: vi.fn<SettingsScreenApi['exportBackup']>(),
    importBackup: vi.fn<SettingsScreenApi['importBackup']>(),
    getAppVersion: vi.fn<SettingsScreenApi['getAppVersion']>().mockResolvedValue({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { version: '1.0.0' },
    }),
    checkForUpdates: vi.fn<SettingsScreenApi['checkForUpdates']>(
      options?.failCheck
        ? async () => {
            throw new Error('private IPC detail');
          }
        : async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: result }),
    ),
    openUpdateUrl: vi.fn<SettingsScreenApi['openUpdateUrl']>(
      options?.failOpen
        ? async () => {
            throw new Error('private shell detail');
          }
        : async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: { opened: true } }),
    ),
    getUpdateStatus: vi.fn<SettingsScreenApi['getUpdateStatus']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        state: 'idle' as const,
        version: null,
        downloadedBytes: 0,
        totalBytes: 0,
        error: null,
        release: null,
        ...options?.download,
      },
    })),
    installUpdate: vi.fn<SettingsScreenApi['installUpdate']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { started: options?.installStarts ?? true },
    })),
    getLessonAudioStatus: vi.fn<SettingsScreenApi['getLessonAudioStatus']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        state: 'not_installed' as const,
        downloadedBytes: 0,
        totalBytes: 163_383_394,
        error: null,
      },
    })),
    downloadLessonAudio: vi.fn<SettingsScreenApi['downloadLessonAudio']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        state: 'not_installed' as const,
        downloadedBytes: 0,
        totalBytes: 163_383_394,
        error: null,
      },
    })),
    cancelLessonAudioDownload: vi.fn<SettingsScreenApi['cancelLessonAudioDownload']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        state: 'not_installed' as const,
        downloadedBytes: 0,
        totalBytes: 163_383_394,
        error: null,
      },
    })),
    removeLessonAudio: vi.fn<SettingsScreenApi['removeLessonAudio']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        state: 'not_installed' as const,
        downloadedBytes: 0,
        totalBytes: 163_383_394,
        error: null,
      },
    })),
    listLessons: vi.fn<SettingsScreenApi['listLessons']>(),
    listLessonScores: vi.fn<SettingsScreenApi['listLessonScores']>(),
  }) satisfies SettingsScreenApi;

const updateResult: NonNullable<UpdateStatus['release']> = {
  status: 'update_available',
  currentVersion: '1.0.0',
  latestVersion: '1.1.0',
  releaseName: 'Vibely 1.1',
  publishedAt: '2026-11-30T12:00:00Z',
  releaseUrl: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/tag/v1.1.0',
  downloadUrl:
    'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/v1.1.0/Vibely-Setup-1.1.0-x64.exe',
  summary: [
    { title: 'New', items: ['Transitions, a new shelf in Resources.'] },
    { title: 'Fixed', items: ['Weekly tests accept the right answer.'] },
  ],
};

const renderUpdates = (api: SettingsScreenApi) =>
  render(
    <SettingsScreen api={api} onKeyStatusChange={vi.fn()} initialSection="settings-updates" />,
  );

describe('Settings update checks', () => {
  it('validates and returns the manual check response', async () => {
    const result = { status: 'no_release', currentVersion: '1.0.0' } as const;
    const api = createApi(result);
    await expect(checkForUpdates(api)).resolves.toEqual(result);
  });

  it('loads the current app version, and leaves the automatic check to the main process', async () => {
    const api = createApi({ status: 'no_release', currentVersion: '1.0.0' });
    renderUpdates(api);

    expect(await screen.findByText('Current version: v1.0.0')).toBeTruthy();
    expect(api.getAppVersion).toHaveBeenCalledWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    expect(api.checkForUpdates).not.toHaveBeenCalled();
  });

  it.each([
    [
      { status: 'up_to_date', currentVersion: '1.0.0', latestVersion: '1.0.0' },
      'You’re up to date (v1.0.0).',
    ],
    [{ status: 'no_release', currentVersion: '1.0.0' }, 'No published release is available.'],
    [
      { status: 'could_not_check', currentVersion: '1.0.0', reason: 'offline' },
      'Could not check for updates. Check your connection.',
    ],
    [
      { status: 'could_not_check', currentVersion: '1.0.0', reason: 'rate_limited' },
      'Could not check for updates because GitHub is rate limiting requests.',
    ],
  ] satisfies readonly [IpcResponse<'updates:check'>['payload'], string][])(
    'shows the %s status after a manual check',
    async (result, message) => {
      const api = createApi(result);
      renderUpdates(api);

      fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));

      expect(await screen.findByText(message)).toBeTruthy();
      expect(api.checkForUpdates).toHaveBeenCalledExactlyOnceWith({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {},
      });
    },
  );

  it('shows release details and opens only the returned download URL', async () => {
    const api = createApi(updateResult);
    renderUpdates(api);

    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));

    expect(
      await screen.findByText('Update available: v1.1.0 — Vibely 1.1 (published 2026-11-30).'),
    ).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Download in the browser' }));

    await waitFor(() =>
      expect(api.openUpdateUrl).toHaveBeenCalledExactlyOnceWith({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { url: updateResult.downloadUrl },
      }),
    );
  });

  it('says in short what the update brings, and opens the full notes', async () => {
    const api = createApi(updateResult);
    renderUpdates(api);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));

    const summary = within(await screen.findByRole('region', { name: 'What’s new in v1.1.0' }));
    expect(summary.getByRole('heading', { name: 'Fixed' })).toBeTruthy();
    expect(summary.getByText('Transitions, a new shelf in Resources.')).toBeTruthy();
    fireEvent.click(summary.getByRole('button', { name: 'Read the full notes' }));
    await waitFor(() =>
      expect(api.openUpdateUrl).toHaveBeenCalledExactlyOnceWith({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { url: updateResult.releaseUrl },
      }),
    );
  });

  it('says what a version found in the background brings, without a check', async () => {
    const api = createApi(updateResult, {
      download: { state: 'ready', version: '1.1.0', release: updateResult },
    });
    renderUpdates(api);
    const summary = within(await screen.findByRole('region', { name: 'What’s new in v1.1.0' }));
    expect(summary.getByText('Weekly tests accept the right answer.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Restart and install 1.1.0' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Download in the browser' })).toBeNull();
    expect(api.checkForUpdates).not.toHaveBeenCalled();
  });

  it('marks the Updates section while a new version is on its way', () => {
    const api = createApi(updateResult);
    const { rerender } = render(
      <SettingsScreen
        api={api}
        onKeyStatusChange={vi.fn()}
        initialSection="settings-updates"
        updateLive
      />,
    );
    const marked = { name: 'Updates, a new version is available' };
    expect(screen.getByRole('button', marked).querySelector('.update-dot')).toBeTruthy();
    rerender(
      <SettingsScreen api={api} onKeyStatusChange={vi.fn()} initialSection="settings-updates" />,
    );
    expect(screen.queryByRole('button', marked)).toBeNull();
    expect(screen.getByRole('button', { name: 'Updates' }).querySelector('.update-dot')).toBeNull();
  });

  it('keeps failure messages generic when checking or opening the release page fails', async () => {
    const failedCheck = createApi(updateResult, { failCheck: true });
    renderUpdates(failedCheck);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(await screen.findByText('Could not check for updates. Try again later.')).toBeTruthy();

    cleanup();
    const failedOpen = createApi(updateResult, { failOpen: true });
    renderUpdates(failedOpen);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Download in the browser' }));
    expect(await screen.findByText('The release page could not be opened.')).toBeTruthy();
  });

  it('shows the background download, without a second way to download', async () => {
    const api = createApi(updateResult, {
      download: { state: 'downloading', version: '1.1.0', downloadedBytes: 42, totalBytes: 100 },
    });
    renderUpdates(api);
    expect(await screen.findByText('Downloading 1.1.0 in the background: 42%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(await screen.findByText(/^Update available: v1.1.0/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Download in the browser' })).toBeNull();
    expect(screen.queryByRole('button', { name: /install/ })).toBeNull();
  });

  it('offers the install button when the download is ready', async () => {
    const api = createApi(updateResult, { download: { state: 'ready', version: '1.1.0' } });
    renderUpdates(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Restart and install 1.1.0' }));
    expect(await screen.findByRole('button', { name: 'Closing Vibely…' })).toBeTruthy();
    expect(api.installUpdate).toHaveBeenCalledOnce();
    expect(api.openUpdateUrl).not.toHaveBeenCalled();
  });

  it('explains a failed download and keeps the browser as a way out', async () => {
    const api = createApi(updateResult, {
      download: { state: 'error', version: '1.1.0', error: 'checksum_mismatch' },
    });
    renderUpdates(api);
    expect(await screen.findByText(/did not match the release/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(await screen.findByRole('button', { name: 'Download in the browser' })).toBeTruthy();
  });
});

describe('the update notice in the status bar', () => {
  it('stays silent until there is something to say', async () => {
    const api = createApi(updateResult);
    const { container } = render(<UpdateNotice api={api} />);
    await waitFor(() => expect(api.getUpdateStatus).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });

  it('installs from any screen, and says so when the installer cannot start', async () => {
    const api = createApi(updateResult, {
      download: { state: 'ready', version: '1.1.0' },
      installStarts: false,
    });
    render(<UpdateNotice api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Restart and install 1.1.0' }));
    expect((await screen.findByRole('alert')).textContent).toContain('could not be started');
  });
  it('uses the status the app already follows, and marks Settings while an update is live', async () => {
    const api = createApi(updateResult);
    const status = (state: 'idle' | 'downloading' | 'ready' | 'error') => ({
      state,
      version: state === 'idle' ? null : '1.1.0',
      downloadedBytes: 5,
      totalBytes: 10,
      error: state === 'error' ? ('offline' as const) : null,
    });
    render(<UpdateNotice api={api} status={status('downloading')} />);
    expect(screen.getByText('Downloading 1.1.0 · 50%')).toBeTruthy();
    expect(api.getUpdateStatus).not.toHaveBeenCalled();

    expect(isUpdateLive(status('downloading'))).toBe(true);
    expect(isUpdateLive(status('ready'))).toBe(true);
    expect(isUpdateLive(status('idle'))).toBe(false);
    expect(isUpdateLive(status('error'))).toBe(false);
    expect(isUpdateLive(null)).toBe(false);
  });
});
