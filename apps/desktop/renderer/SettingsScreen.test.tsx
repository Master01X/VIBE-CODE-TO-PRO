import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  IPC_SCHEMA_VERSION,
  createSafeAiError,
  type AiRole,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';
import { describe, expect, it, vi } from 'vitest';
import { SettingsScreen } from './SettingsScreen.js';
import {
  initialKeyRoleState,
  keyRoleReducer,
  keyStatusLabel,
  keyStatusMessage,
  keyStatusTone,
  removeRoleKey,
  saveRoleKey,
  testRoleKey,
  type KeySettingsApi,
} from './key-settings.js';
import type { SettingsScreenApi } from './settings-preferences.js';

const createApi = () =>
  ({
    setKey: vi.fn<KeySettingsApi['setKey']>(),
    removeKey: vi.fn<KeySettingsApi['removeKey']>(),
    testKey: vi.fn<KeySettingsApi['testKey']>(),
    getSettings: vi.fn<SettingsScreenApi['getSettings']>(),
    updateSettings: vi.fn<SettingsScreenApi['updateSettings']>(),
    getUsage: vi.fn<SettingsScreenApi['getUsage']>(),
    listModels: vi.fn<SettingsScreenApi['listModels']>(),
    getWorkspaceFolder: vi.fn<SettingsScreenApi['getWorkspaceFolder']>(),
    chooseWorkspaceFolder: vi.fn<SettingsScreenApi['chooseWorkspaceFolder']>(),
    clearWorkspaceFolder: vi.fn<SettingsScreenApi['clearWorkspaceFolder']>(),
    exportBackup: vi.fn<SettingsScreenApi['exportBackup']>(),
    importBackup: vi.fn<SettingsScreenApi['importBackup']>(),
    getAppVersion: vi.fn<SettingsScreenApi['getAppVersion']>(),
    checkForUpdates: vi.fn<SettingsScreenApi['checkForUpdates']>(),
    openUpdateUrl: vi.fn<SettingsScreenApi['openUpdateUrl']>(),
    getUpdateStatus: vi.fn<SettingsScreenApi['getUpdateStatus']>(),
    installUpdate: vi.fn<SettingsScreenApi['installUpdate']>(),
    getLessonAudioStatus: vi.fn<SettingsScreenApi['getLessonAudioStatus']>(),
    downloadLessonAudio: vi.fn<SettingsScreenApi['downloadLessonAudio']>(),
    cancelLessonAudioDownload: vi.fn<SettingsScreenApi['cancelLessonAudioDownload']>(),
    removeLessonAudio: vi.fn<SettingsScreenApi['removeLessonAudio']>(),
    listLessons: vi.fn<SettingsScreenApi['listLessons']>(),
    listLessonScores: vi.fn<SettingsScreenApi['listLessonScores']>(),
  }) satisfies SettingsScreenApi;

const maskedKeyResponse = (role: AiRole): IpcResponse<'keys:set'> => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { role, lastFour: '1234', configured: true, prefixWarning: null },
});

describe('SettingsScreen', () => {
  it.each(['small', 'large'])('keeps the app shell viewport-sized with %s text', (size) => {
    const appCss = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const textSizeRule =
      appCss.match(new RegExp(`\\.app\\[data-text-size='${size}'\\]\\s*\\{([^}]+)\\}`))?.[1] ?? '';

    expect(textSizeRule).not.toMatch(/\b(?:width|height)\s*:/);
  });

  it('keeps usage warning controls in the compact horizontal settings row', () => {
    const appCss = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const warningRow = appCss.match(/\.settings-large-request-warning\s*\{([^}]+)\}/)?.[1] ?? '';

    expect(warningRow).toContain('align-items: center');
    expect(warningRow).not.toContain('flex-direction: column');
  });

  it('gives each usage role enough width for its labels and limit inputs', () => {
    const appCss = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const usageRoles = appCss.match(/^\.settings-usage-roles\s*\{([^}]+)\}/m)?.[1] ?? '';

    expect(usageRoles).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
  });

  it('renders independent, labeled Tutor and Scorer key controls', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen api={createApi()} onKeyStatusChange={vi.fn()} />,
    );

    expect(markup).toContain('Settings sections');
    expect(markup).toContain('AI keys');
    expect(markup).toContain('Loading models…');
    expect(markup).not.toContain('>Models</button>');
    expect(markup).toContain('class="ni on"');
    expect(markup).toContain('aria-current="location"');
    expect(markup).not.toContain('Local backup');
    expect(markup).toContain('Tutor API key');
    expect(markup).toContain('Scorer API key');
    expect(markup.match(/type="password"/g)).toHaveLength(2);
    expect(markup).toContain('Test connection');
    expect(markup).toContain('Remove');
    expect(markup.match(/Not checked/g)).toHaveLength(2);
    expect(markup).toContain('Stored with Windows protection.');
    expect(markup.match(/placeholder="Paste key here"/g)).toHaveLength(2);
    expect(markup).not.toContain('Saved-key status has not been checked in this session.');
  });

  it.each([
    'settings-keys',
    'settings-usage',
    'settings-workspace',
    'settings-shortcuts',
    'settings-appearance',
    'settings-audio',
    'settings-data',
    'settings-voice',
    'settings-phone',
    'settings-updates',
  ] as const)('renders only the selected Settings section: %s', (sectionId) => {
    const markup = renderToStaticMarkup(
      <SettingsScreen api={createApi()} onKeyStatusChange={vi.fn()} initialSection={sectionId} />,
    );

    expect(markup.match(/class="settings-category"/g)).toHaveLength(1);
    expect(markup).toContain(`id="${sectionId}"`);
    expect(markup.match(/aria-controls="settings-panels"/g)).toHaveLength(10);
  });

  it('renders audio preferences only in the Audio section', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen
        api={createApi()}
        onKeyStatusChange={vi.fn()}
        initialSection="settings-audio"
      />,
    );

    expect(markup).toContain('id="audio-volume"');
    expect(markup).toContain('id="audio-output-device"');
    expect(markup).toContain('Play test sound');
    expect(markup).toContain('Reset audio settings');
    expect(markup).not.toContain('Tutor API key');
  });

  it('renders appearance controls only in the Appearance section', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen
        api={createApi()}
        onKeyStatusChange={vi.fn()}
        initialSection="settings-appearance"
      />,
    );

    expect(markup).toContain('id="appearance-theme"');
    expect(markup).toContain('id="appearance-text-size"');
    expect(markup).toContain('Reduce motion');
    expect(markup).toContain('Announce screen changes to screen readers');
    expect(markup).not.toContain('Tutor API key');
  });

  it('renders the workspace folder picker instead of a placeholder', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen
        api={createApi()}
        onKeyStatusChange={vi.fn()}
        initialSection="settings-workspace"
      />,
    );

    expect(markup).toContain('Workspace folder');
    expect(markup).toContain('Choose folder');
    expect(markup).toContain('Local only');
    expect(markup).not.toContain('Coming later');
  });

  it('saves a key only for its selected role and returns masked metadata', async () => {
    const api = createApi();
    const syntheticKey = 'local-test-key-123456';
    api.setKey.mockResolvedValue(maskedKeyResponse('scorer'));

    const result = await saveRoleKey(api, 'scorer', syntheticKey);

    expect(api.setKey).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { role: 'scorer', key: syntheticKey },
    });
    expect(api.setKey).not.toHaveBeenCalledWith(
      expect.objectContaining({ payload: expect.objectContaining({ role: 'tutor' }) }),
    );
    expect(result).toEqual(maskedKeyResponse('scorer').payload);
    expect(JSON.stringify(result)).not.toContain(syntheticKey);
  });

  it('clears the raw draft when save succeeds or fails', () => {
    const rawDraft = 'local-test-key-123456';
    const draftState = keyRoleReducer(initialKeyRoleState, {
      type: 'draft-changed',
      value: rawDraft,
    });
    const savingState = keyRoleReducer(draftState, {
      type: 'operation-started',
      operation: 'save',
    });
    const savedState = keyRoleReducer(savingState, {
      type: 'save-succeeded',
      maskedKey: maskedKeyResponse('tutor').payload,
    });
    const failedState = keyRoleReducer(savingState, { type: 'save-failed' });

    expect(savedState.draft).toBe('');
    expect(savedState.maskedKey?.lastFour).toBe('1234');
    expect(JSON.stringify(savedState)).not.toContain(rawDraft);
    expect(failedState.draft).toBe('');
  });

  it('tests and removes only the requested role', async () => {
    const api = createApi();
    api.testKey.mockResolvedValue({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { status: 'missing_key', role: 'tutor', error: createSafeAiError('missing_key') },
    });
    api.removeKey.mockResolvedValue({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { role: 'scorer', removed: true },
    });

    await expect(testRoleKey(api, 'tutor')).resolves.toEqual({
      status: 'missing_key',
      diagnosticCode: null,
    });
    await expect(removeRoleKey(api, 'scorer')).resolves.toBe(true);

    expect(api.testKey).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { role: 'tutor' },
    });
    expect(api.removeKey).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { role: 'scorer' },
    });
  });

  it('uses fixed safe feedback instead of provider error text', () => {
    expect(keyStatusMessage('missing_key')).toBe('No key is saved for this service.');
    expect(keyStatusMessage('invalid_key')).toContain('Save a replacement');
    expect(keyStatusMessage('rate_limited')).toContain('Wait before trying again');
    expect(keyStatusMessage('offline')).toContain('Check your connection');
    expect(keyStatusMessage('provider_error')).toBe('Connection test failed. Try again later.');
    expect(keyStatusMessage('provider_error')).not.toContain('provider');
  });

  it('shows fixed diagnostic codes and distinguishes saved keys from connection failures', () => {
    expect(keyStatusMessage('provider_error', 'missing_content')).toBe(
      'Connection test failed (missing_content). See the local AI diagnostic log for details.',
    );
    expect(keyStatusMessage('provider_error', 'missing_content')).not.toContain('provider detail');
    expect(keyStatusLabel('saved', true)).toBe('Key saved');
    expect(keyStatusTone('saved')).toBe('ok');
    expect(keyStatusLabel('provider_error', true)).toBe('Connection failed');
    expect(keyStatusTone('provider_error')).toBe('er');
  });
});
