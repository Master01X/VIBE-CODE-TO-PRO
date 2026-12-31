import { useSyncExternalStore } from 'react';

export type LessonAutoAdvanceMode = 'ask' | 'automatic';

export interface LessonVoicePreferences {
  readonly autoAdvance: boolean;
  readonly autoAdvanceMode: LessonAutoAdvanceMode;
}

export interface LessonVoicePreferencesSnapshot {
  readonly preferences: LessonVoicePreferences;
  readonly error: string | null;
}

export const DEFAULT_LESSON_VOICE_PREFERENCES: LessonVoicePreferences = {
  autoAdvance: false,
  autoAdvanceMode: 'ask',
};

const storageKey = 'learn-to-vibe-code:lesson-voice:v1';
const serverSnapshot: LessonVoicePreferencesSnapshot = {
  preferences: DEFAULT_LESSON_VOICE_PREFERENCES,
  error: null,
};
const listeners = new Set<() => void>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isPreferences = (value: unknown): value is LessonVoicePreferences =>
  isRecord(value) &&
  typeof value.autoAdvance === 'boolean' &&
  (value.autoAdvanceMode === 'ask' || value.autoAdvanceMode === 'automatic');

export const loadLessonVoicePreferences = (
  storage?: Pick<Storage, 'getItem'> | null,
): LessonVoicePreferencesSnapshot => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return {
        preferences: DEFAULT_LESSON_VOICE_PREFERENCES,
        error: 'Lesson voice settings could not be accessed.',
      };
    }
  }
  if (source === null) return serverSnapshot;

  try {
    const stored = source.getItem(storageKey);
    if (stored === null) return serverSnapshot;

    const parsed: unknown = JSON.parse(stored);
    if (!isPreferences(parsed)) {
      return {
        preferences: DEFAULT_LESSON_VOICE_PREFERENCES,
        error: 'Saved lesson voice settings are invalid. Choose an option to replace them.',
      };
    }

    return { preferences: parsed, error: null };
  } catch {
    return {
      preferences: DEFAULT_LESSON_VOICE_PREFERENCES,
      error: 'Saved lesson voice settings could not be read. Choose an option to replace them.',
    };
  }
};

let snapshot = loadLessonVoicePreferences();

export const getLessonVoicePreferencesSnapshot = (): LessonVoicePreferencesSnapshot => snapshot;

export const subscribeLessonVoicePreferences = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateLessonVoicePreferences = (
  update: Partial<LessonVoicePreferences>,
  storage?: Pick<Storage, 'setItem'> | null,
): LessonVoicePreferencesSnapshot => {
  const preferences: LessonVoicePreferences = {
    autoAdvance:
      typeof update.autoAdvance === 'boolean'
        ? update.autoAdvance
        : snapshot.preferences.autoAdvance,
    autoAdvanceMode:
      update.autoAdvanceMode === 'ask' || update.autoAdvanceMode === 'automatic'
        ? update.autoAdvanceMode
        : snapshot.preferences.autoAdvanceMode,
  };
  let error: string | null = null;
  let destination = storage;

  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      error = 'Lesson voice settings apply now but could not be saved.';
    }
  }

  if (destination !== null && destination !== undefined) {
    try {
      destination.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      error = 'Lesson voice settings apply now but could not be saved.';
    }
  }

  snapshot = { preferences, error };
  for (const listener of listeners) listener();
  return snapshot;
};

export const useLessonVoicePreferences = (): LessonVoicePreferencesSnapshot & {
  readonly update: typeof updateLessonVoicePreferences;
} => {
  const state = useSyncExternalStore(
    subscribeLessonVoicePreferences,
    getLessonVoicePreferencesSnapshot,
    () => serverSnapshot,
  );
  return { ...state, update: updateLessonVoicePreferences };
};
