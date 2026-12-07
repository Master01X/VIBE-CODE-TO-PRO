import { COURSE_WEEK_COUNT } from '@learn-to-vibe-code/shared';
import { useSyncExternalStore } from 'react';
import { SPEC_PACK_PHASES, type SpecPackPhaseId } from '@learn-to-vibe-code/shared';
import type { CurriculumPhaseId } from './CurriculumScreen.js';

export const PROMPTING_TOOL_TABS = [
  'phase-four-anatomy',
  'phase-four-gauntlet',
  'phase-four-rules',
  'phase-four-library',
] as const;

export type PromptingToolTabId = (typeof PROMPTING_TOOL_TABS)[number];

/** Where the learner was inside screens. The screen itself is not remembered: the app opens on Home. */
export interface UiMemory {
  lastLessonId: string | null;
  curriculumPhase: CurriculumPhaseId | null;
  /** The course week card left open on the curriculum map (1–22). */
  expandedCurriculumWeek: number | null;
  expandedHtmlCssBonus: boolean;
  expandedFieldTipsBonus: boolean;
  specPackPhase: SpecPackPhaseId;
  promptingToolTab: PromptingToolTabId;
}

export interface UiMemorySnapshot {
  memory: UiMemory;
  error: string | null;
}

const storageKey = 'learn-to-vibe-code:ui-memory:v1';
export const defaultUiMemory: UiMemory = {
  lastLessonId: null,
  curriculumPhase: null,
  expandedCurriculumWeek: null,
  expandedHtmlCssBonus: false,
  expandedFieldTipsBonus: false,
  specPackPhase: 'pipeline',
  promptingToolTab: 'phase-four-anatomy',
};

const createSnapshot = (memory: UiMemory, error: string | null = null): UiMemorySnapshot => ({
  memory,
  error,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCurriculumPhase = (value: unknown): value is CurriculumPhaseId | null =>
  value === null ||
  (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10);

const isCourseWeek = (value: unknown): value is number | null =>
  value === null ||
  (typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= COURSE_WEEK_COUNT);

const isUiMemory = (value: unknown): value is UiMemory =>
  isRecord(value) &&
  (value.lastLessonId === null ||
    (typeof value.lastLessonId === 'string' && value.lastLessonId.length <= 256)) &&
  isCurriculumPhase(value.curriculumPhase) &&
  (value.expandedCurriculumWeek === undefined || isCourseWeek(value.expandedCurriculumWeek)) &&
  (value.expandedHtmlCssBonus === undefined || typeof value.expandedHtmlCssBonus === 'boolean') &&
  (value.expandedFieldTipsBonus === undefined ||
    typeof value.expandedFieldTipsBonus === 'boolean') &&
  SPEC_PACK_PHASES.some(({ id }) => id === value.specPackPhase) &&
  PROMPTING_TOOL_TABS.some((tab) => tab === value.promptingToolTab);

export const loadUiMemory = (storage?: Pick<Storage, 'getItem'> | null): UiMemorySnapshot => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return createSnapshot(
        defaultUiMemory,
        'Saved screen location could not be accessed. The app will open at its default screen.',
      );
    }
  }
  if (source === null) return createSnapshot(defaultUiMemory);

  try {
    const stored = source.getItem(storageKey);
    if (stored === null) return createSnapshot(defaultUiMemory);

    const parsed: unknown = JSON.parse(stored);
    return isUiMemory(parsed)
      ? createSnapshot({
          // Pick the known fields: data saved by 0.3.1 and earlier also holds the last screen.
          lastLessonId: parsed.lastLessonId,
          curriculumPhase: parsed.curriculumPhase,
          expandedCurriculumWeek: parsed.expandedCurriculumWeek ?? null,
          expandedHtmlCssBonus: parsed.expandedHtmlCssBonus ?? false,
          expandedFieldTipsBonus: parsed.expandedFieldTipsBonus ?? false,
          specPackPhase: parsed.specPackPhase,
          promptingToolTab: parsed.promptingToolTab,
        })
      : createSnapshot(
          defaultUiMemory,
          'Saved screen location is invalid. The app will open at its default screen.',
        );
  } catch {
    return createSnapshot(
      defaultUiMemory,
      'Saved screen location could not be read. The app will open at its default screen.',
    );
  }
};

export const saveUiMemory = (
  memory: UiMemory,
  storage?: Pick<Storage, 'setItem'> | null,
): string | null => {
  let destination = storage;
  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return 'Your current screen could not be saved.';
    }
  }
  if (destination === null) return null;

  try {
    destination.setItem(storageKey, JSON.stringify(memory));
    return null;
  } catch {
    return 'Your current screen could not be saved.';
  }
};

const listeners = new Set<() => void>();
let snapshot = loadUiMemory();

const getSnapshot = (): UiMemorySnapshot => snapshot;
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateUiMemory = (update: Partial<UiMemory>): UiMemorySnapshot => {
  const memory = { ...snapshot.memory, ...update };
  const unchanged = (Object.keys(update) as (keyof UiMemory)[]).every(
    (key) => memory[key] === snapshot.memory[key],
  );
  if (unchanged && snapshot.error === null) return snapshot;

  snapshot = createSnapshot(memory, saveUiMemory(memory));
  for (const listener of listeners) listener();
  return snapshot;
};

export const useUiMemory = (): UiMemorySnapshot & { update: typeof updateUiMemory } => {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => createSnapshot(defaultUiMemory));
  return { ...state, update: updateUiMemory };
};
