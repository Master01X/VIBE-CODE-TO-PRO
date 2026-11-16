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
    exportBackup: vi.fn<SettingsScreenApi['exportBackup']>(),
    importBackup: vi.fn<SettingsScreenApi['importBackup']>(),
  }) satisfies SettingsScreenApi;

const maskedKeyResponse = (role: AiRole): IpcResponse<'keys:set'> => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { role, lastFour: '1234', configured: true, prefixWarning: null },
});

describe('SettingsScreen', () => {
  it('renders independent, labeled Tutor and Scorer key controls', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen api={createApi()} onKeyStatusChange={vi.fn()} />,
    );

    expect(markup).toContain('Settings sections');
    expect(markup).toContain('AI Keys and Models');
    expect(markup).toContain('class="ni on"');
    expect(markup).toContain('aria-current="location"');
    expect(markup).toContain('class="g2 settings-model-grid"');
    expect(markup).toContain('Models');
    expect(markup).toContain('Appearance and accessibility');
    expect(markup).toContain('Data');
    expect(markup).not.toContain('Local backup');
    expect(markup).toContain('Export backup');
    expect(markup).toContain('Import backup');
    expect(markup).toContain('Loading models…');
    expect(markup).toContain('Loading usage and limits…');
    expect(markup).toContain('Tutor API key');
    expect(markup).toContain('Scorer API key');
    expect(markup.match(/type="password"/g)).toHaveLength(2);
    expect(markup).toContain('Test connection');
    expect(markup).toContain('Remove');
    expect(markup.match(/Not checked/g)).toHaveLength(2);
    expect(markup).toContain('Stored with Windows protection.');
    expect(markup.match(/placeholder="Paste key here"/g)).toHaveLength(2);
    expect(markup).not.toContain('Saved-key status has not been checked in this session.');
    expect(markup).toContain('Coming later');
  });

  it('shows only the active settings category and links navigation to each panel', () => {
    const markup = renderToStaticMarkup(
      <SettingsScreen api={createApi()} onKeyStatusChange={vi.fn()} />,
    );
    const categoryIds = [
      'settings-keys',
      'settings-models',
      'settings-usage',
      'settings-workspace',
      'settings-shortcuts',
      'settings-appearance',
      'settings-data',
      'settings-updates',
    ];

    for (const id of categoryIds) {
      const panel = markup.match(
        new RegExp(`<div class="settings-category" id="${id}"[^>]*>`),
      )?.[0];
      expect(panel).toBeDefined();
      expect(panel?.includes('hidden')).toBe(id !== 'settings-keys' && id !== 'settings-models');
    }
    expect(markup).toContain('aria-controls="settings-keys settings-models"');
    expect(markup).not.toContain('aria-controls="settings-models"');
    expect(markup.match(/aria-controls=/g)).toHaveLength(7);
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
