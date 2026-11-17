import {
  SPEC_PACK_PHASES,
  type MarkdownLessonCatalogEntry,
  type SpecPackPhaseId,
} from '@learn-to-vibe-code/shared';
import { fieldTips } from './field-tips.js';
import type { LessonProgressEntry } from './lesson-progress.js';

export interface CourseLessonTarget {
  readonly week: number;
  readonly day: number;
}

export const COURSE_TOOL_TABS = [
  { id: 'checkpoints', label: 'Checkpoint history', unlock: { week: 6, day: 3 } },
  { id: 'notepad', label: 'Prompt Notepad', unlock: { week: 5, day: 3 } },
  { id: 'graveyard', label: 'Build Graveyard', unlock: { week: 10, day: 6 } },
  { id: 'spec-pack', label: 'Spec Pack', unlock: null },
  { id: 'secrets', label: 'Secrets Scanner', unlock: { week: 9, day: 2 } },
  { id: 'notes', label: 'Notes', unlock: { week: 1, day: 1 } },
  { id: 'flashcards', label: 'Flashcards', unlock: { week: 1, day: 7 } },
  { id: 'progress', label: 'Progress', unlock: null },
  { id: 'field-tips', label: 'Field tips', unlock: null },
] as const;

export type ToolTabId = (typeof COURSE_TOOL_TABS)[number]['id'];

export const SPEC_PACK_PHASE_UNLOCKS: Record<SpecPackPhaseId, CourseLessonTarget> = {
  mindset: { week: 1, day: 7 },
  literacy: { week: 3, day: 7 },
  'developer-tools': { week: 3, day: 7 },
  pipeline: { week: 4, day: 7 },
  'data-wireframes': { week: 4, day: 7 },
  stack: { week: 4, day: 7 },
  interview: { week: 5, day: 2 },
  prompting: { week: 5, day: 7 },
  workflow: { week: 6, day: 5 },
  'full-stack': { week: 8, day: 7 },
};

export const HTML_CSS_REFERENCE_UNLOCK: CourseLessonTarget = { week: 2, day: 3 };

export const findUnlockLesson = (
  catalog: readonly MarkdownLessonCatalogEntry[],
  target: CourseLessonTarget,
): MarkdownLessonCatalogEntry | undefined =>
  catalog.find((lesson) => lesson.week === target.week && lesson.day === target.day);

export const isCourseResourceUnlocked = (
  progress: readonly LessonProgressEntry[],
  catalog: readonly MarkdownLessonCatalogEntry[],
  target: CourseLessonTarget | null,
): boolean => {
  if (target === null) return true;
  const lesson = findUnlockLesson(catalog, target);
  return (
    lesson !== undefined && progress.some((entry) => entry.lessonId === lesson.id && entry.passed)
  );
};

export const getCourseUnlocksForLesson = (
  lessonId: string,
  catalog: readonly MarkdownLessonCatalogEntry[],
): string[] => {
  const unlocks: string[] = [];
  for (const tab of COURSE_TOOL_TABS) {
    if (tab.unlock !== null && findUnlockLesson(catalog, tab.unlock)?.id === lessonId) {
      unlocks.push(`Tools · ${tab.label}`);
    }
  }
  for (const phase of SPEC_PACK_PHASES) {
    if (findUnlockLesson(catalog, SPEC_PACK_PHASE_UNLOCKS[phase.id])?.id === lessonId) {
      unlocks.push(`Spec Pack · ${phase.label}`);
    }
  }
  for (const tip of fieldTips) {
    if (findUnlockLesson(catalog, tip.unlock)?.id === lessonId) {
      unlocks.push(`Bonus · ${tip.title}`);
    }
  }
  if (findUnlockLesson(catalog, HTML_CSS_REFERENCE_UNLOCK)?.id === lessonId) {
    unlocks.push('Bonus course · HTML & CSS style field guide');
  }
  return unlocks;
};
