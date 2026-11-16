import { afterEach, describe, expect, it } from 'vitest';
import { loadAppearancePreferences, updateAppearancePreferences } from './appearance-settings.js';

const createStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
};

describe('appearance settings', () => {
  afterEach(() => {
    updateAppearancePreferences(
      {
        theme: 'system',
        textSize: 'medium',
        reduceMotion: false,
        announceScreenChanges: true,
      },
      createStorage(),
    );
  });

  it('uses the system theme and accessible defaults when no preference exists', () => {
    expect(loadAppearancePreferences(createStorage())).toEqual({
      preferences: {
        theme: 'system',
        textSize: 'medium',
        reduceMotion: false,
        announceScreenChanges: true,
      },
      error: null,
    });
  });

  it('persists validated preferences and reports malformed saved data', () => {
    const storage = createStorage();
    updateAppearancePreferences({ theme: 'light', textSize: 'large' }, storage);

    expect(loadAppearancePreferences(storage).preferences).toEqual({
      theme: 'light',
      textSize: 'large',
      reduceMotion: false,
      announceScreenChanges: true,
    });

    storage.setItem('learn-to-vibe-code:appearance:v1', '{"theme":"neon"}');
    expect(loadAppearancePreferences(storage).error).toContain('invalid');
  });

  it('keeps preferences usable when persistence fails and surfaces the failure', () => {
    const storage = {
      setItem: () => {
        throw new Error('Storage unavailable.');
      },
    };

    const result = updateAppearancePreferences({ reduceMotion: true }, storage);

    expect(result.preferences.reduceMotion).toBe(true);
    expect(result.error).toContain('could not be saved');
  });
});
