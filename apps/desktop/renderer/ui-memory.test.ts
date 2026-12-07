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
  it('restores the nested menu selections and last lesson', () => {
    const storage = new TestStorage();
    const memory: UiMemory = {
      ...defaultUiMemory,
      curriculumPhase: 3,
      expandedCurriculumWeek: 7,
      specPackPhase: 'interview',
      promptingToolTab: 'phase-four-library',
      lastLessonId: 'week-2-day-4',
    };

    expect(saveUiMemory(memory, storage)).toBeNull();
    expect(loadUiMemory(storage)).toEqual({ memory, error: null });
  });

  it('loads memory saved before week cards, dropping the old open phase', () => {
    const storage = new TestStorage();
    const older: Record<string, unknown> = { ...defaultUiMemory };
    delete older.expandedCurriculumWeek;
    storage.setItem(
      'learn-to-vibe-code:ui-memory:v1',
      JSON.stringify({ ...older, expandedCurriculumPhase: 3, curriculumPhase: 2 }),
    );
    expect(loadUiMemory(storage).memory).toEqual({ ...defaultUiMemory, curriculumPhase: 2 });
    storage.setItem(
      'learn-to-vibe-code:ui-memory:v1',
      JSON.stringify({ ...defaultUiMemory, expandedCurriculumWeek: 23 }),
    );
    expect(loadUiMemory(storage).memory).toEqual(defaultUiMemory);
  });

  it('keeps the rest of data saved by 0.3.1 and drops its remembered screen', () => {
    const storage = new TestStorage();
    storage.setItem(
      'learn-to-vibe-code:ui-memory:v1',
      JSON.stringify({ ...defaultUiMemory, activeNavigation: 'settings', curriculumPhase: 4 }),
    );

    expect(loadUiMemory(storage)).toEqual({
      memory: { ...defaultUiMemory, curriculumPhase: 4 },
      error: null,
    });
  });

  it('falls back to the defaults when stored location data is invalid', () => {
    const storage = new TestStorage();
    storage.setItem(
      'learn-to-vibe-code:ui-memory:v1',
      JSON.stringify({ ...defaultUiMemory, specPackPhase: 'unknown-phase' }),
    );

    expect(loadUiMemory(storage)).toEqual({
      memory: defaultUiMemory,
      error: 'Saved screen location is invalid. The app will open at its default screen.',
    });
  });
});
