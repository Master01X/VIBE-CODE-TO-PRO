import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_AUDIO_PREFERENCES,
  loadAudioSettings,
  updateAudioSettings,
} from './audio-settings.js';

const createStorage = (stored: string | null = null) => {
  const values = new Map<string, string>();
  if (stored !== null) values.set('learn-to-vibe-code:audio:v1', stored);
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
    values,
  };
};

afterEach(() => {
  updateAudioSettings(DEFAULT_AUDIO_PREFERENCES, null);
});

describe('audio preferences', () => {
  it('uses the default volume and system output when no preferences are saved', () => {
    expect(loadAudioSettings(createStorage()).preferences).toEqual(DEFAULT_AUDIO_PREFERENCES);
  });

  it('rejects invalid saved audio preferences', () => {
    const result = loadAudioSettings(createStorage('{"volume":101,"outputDeviceId":""}'));

    expect(result.preferences).toEqual(DEFAULT_AUDIO_PREFERENCES);
    expect(result.error).toContain('invalid');
  });

  it('persists validated volume and output-device preferences', () => {
    const storage = createStorage();
    const result = updateAudioSettings({ volume: 45, outputDeviceId: 'device-1' }, storage);

    expect(result).toEqual({
      preferences: { volume: 45, outputDeviceId: 'device-1' },
      error: null,
    });
    expect(JSON.parse(storage.values.get('learn-to-vibe-code:audio:v1') ?? 'null')).toEqual(
      result.preferences,
    );
  });

  it('does not replace valid preferences with an out-of-range volume', () => {
    updateAudioSettings({ volume: 45 }, null);
    const result = updateAudioSettings({ volume: 101 }, null);

    expect(result.preferences.volume).toBe(45);
  });
});
