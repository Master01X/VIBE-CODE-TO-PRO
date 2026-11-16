import { useSyncExternalStore } from 'react';

export type ThemePreference = 'system' | 'dark' | 'light';
export type TextSizePreference = 'small' | 'medium' | 'large';

export interface AppearancePreferences {
  readonly theme: ThemePreference;
  readonly textSize: TextSizePreference;
  readonly reduceMotion: boolean;
  readonly announceScreenChanges: boolean;
}

interface AppearanceSettingsSnapshot {
  readonly preferences: AppearancePreferences;
  readonly error: string | null;
}

const storageKey = 'learn-to-vibe-code:appearance:v1';
const defaultPreferences: AppearancePreferences = {
  theme: 'system',
  textSize: 'medium',
  reduceMotion: false,
  announceScreenChanges: true,
};
const serverSnapshot: AppearanceSettingsSnapshot = {
  preferences: defaultPreferences,
  error: null,
};
const listeners = new Set<() => void>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isAppearancePreferences = (value: unknown): value is AppearancePreferences =>
  isRecord(value) &&
  (value.theme === 'system' || value.theme === 'dark' || value.theme === 'light') &&
  (value.textSize === 'small' || value.textSize === 'medium' || value.textSize === 'large') &&
  typeof value.reduceMotion === 'boolean' &&
  typeof value.announceScreenChanges === 'boolean';

export const loadAppearancePreferences = (
  storage?: Pick<Storage, 'getItem'> | null,
): AppearanceSettingsSnapshot => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return {
        preferences: defaultPreferences,
        error: 'Appearance settings could not be accessed.',
      };
    }
  }
  if (source === null) return serverSnapshot;

  try {
    const stored = source.getItem(storageKey);
    if (stored === null) return serverSnapshot;

    const parsed: unknown = JSON.parse(stored);
    if (!isAppearancePreferences(parsed)) {
      return {
        preferences: defaultPreferences,
        error: 'Saved appearance settings are invalid. Choose an option to replace them.',
      };
    }

    return { preferences: parsed, error: null };
  } catch {
    return {
      preferences: defaultPreferences,
      error: 'Saved appearance settings could not be read. Choose an option to replace them.',
    };
  }
};

let snapshot = loadAppearancePreferences();

const getSnapshot = (): AppearanceSettingsSnapshot => snapshot;
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateAppearancePreferences = (
  update: Partial<AppearancePreferences>,
  storage?: Pick<Storage, 'setItem'> | null,
): AppearanceSettingsSnapshot => {
  const preferences = { ...snapshot.preferences, ...update };
  let error: string | null = null;
  let destination = storage;

  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      error = 'Appearance settings apply now but could not be saved.';
    }
  }

  if (destination !== null && destination !== undefined) {
    try {
      destination.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      error = 'Appearance settings apply now but could not be saved.';
    }
  }

  snapshot = { preferences, error };
  for (const listener of listeners) listener();
  return snapshot;
};

export const useAppearanceSettings = (): AppearanceSettingsSnapshot & {
  update: typeof updateAppearancePreferences;
} => {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
  return { ...state, update: updateAppearancePreferences };
};
