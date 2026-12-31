import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_LESSON_VOICE_PREFERENCES,
  loadLessonVoicePreferences,
  updateLessonVoicePreferences,
} from './lesson-voice-preferences.js';

const createStorage = (stored: string | null = null) => {
  const values = new Map<string, string>();
  if (stored !== null) values.set('learn-to-vibe-code:lesson-voice:v1', stored);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    values,
  };
};

afterEach(() => {
  updateLessonVoicePreferences(DEFAULT_LESSON_VOICE_PREFERENCES, null);
});

describe('lesson voice preferences', () => {
  it('defaults auto-read to off and asks before advancing when enabled', () => {
    expect(loadLessonVoicePreferences(createStorage()).preferences).toEqual(
      DEFAULT_LESSON_VOICE_PREFERENCES,
    );
  });

  it('rejects invalid saved advance modes', () => {
    const result = loadLessonVoicePreferences(
      createStorage('{"autoAdvance":true,"autoAdvanceMode":"skip"}'),
    );

    expect(result.preferences).toEqual(DEFAULT_LESSON_VOICE_PREFERENCES);
    expect(result.error).toContain('invalid');
  });

  it('persists the selected auto-read behavior', () => {
    const storage = createStorage();
    const result = updateLessonVoicePreferences(
      { autoAdvance: true, autoAdvanceMode: 'ask' },
      storage,
    );

    expect(result.preferences).toEqual({ autoAdvance: true, autoAdvanceMode: 'ask' });
    expect(JSON.parse(storage.values.get('learn-to-vibe-code:lesson-voice:v1') ?? 'null')).toEqual(
      result.preferences,
    );
  });
});
