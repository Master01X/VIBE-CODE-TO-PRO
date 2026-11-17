import { describe, expect, it } from 'vitest';
import { defaultUiMemory, loadUiMemory, saveUiMemory, type UiMemory } from './ui-memory.js';

class TestStorage implements Pick<Storage, 'getItem' | 'setItem'> {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('UI location memory', () => {
  it('restores a saved screen and its nested menu selections', () => {
    const storage = new TestStorage();
    const memory: UiMemory = {
      ...defaultUiMemory,
      activeNavigation: 'spec-pack',
      curriculumPhase: 3,
      expandedCurriculumPhase: 2,
      specPackPhase: 'interview',
      promptingToolTab: 'phase-four-library',
      lastLessonId: 'week-2-day-4',
    };

    expect(saveUiMemory(memory, storage)).toBeNull();
    expect(loadUiMemory(storage)).toEqual({ memory, error: null });
  });

  it('falls back to the default screen when stored location data is invalid', () => {
    const storage = new TestStorage();
    storage.setItem(
      'learn-to-vibe-code:ui-memory:v1',
      JSON.stringify({ ...defaultUiMemory, activeNavigation: 'unknown-screen' }),
    );

    expect(loadUiMemory(storage)).toEqual({
      memory: defaultUiMemory,
      error: 'Saved screen location is invalid. The app will open at its default screen.',
    });
  });
});
