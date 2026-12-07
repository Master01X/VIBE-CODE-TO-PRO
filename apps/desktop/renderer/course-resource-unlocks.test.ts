import { describe, expect, it } from 'vitest';
import type { LessonProgressEntry } from './lesson-progress.js';
import {
  COURSE_TOOL_TABS,
  getCourseUnlocksForLesson,
  SPEC_PACK_PHASE_UNLOCKS,
  SPEC_PACK_TOOL_UNLOCKS,
  isCourseResourceUnlocked,
  specPackToolsForLesson,
} from './course-resource-unlocks.js';

const catalog = [
  {
    id: 'week-4-day-1',
    week: 4,
    day: 1,
    title: 'From idea to spec',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
  {
    id: 'week-4-day-2',
    week: 4,
    day: 2,
    title: 'The one-page PRD',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
  {
    id: 'week-4-day-7',
    week: 4,
    day: 7,
    title: 'Wireframing',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
  {
    id: 'week-5-day-3',
    week: 5,
    day: 3,
    title: 'Prompt anatomy',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
];

const passed = (lessonId: string): LessonProgressEntry => ({
  lessonId,
  locked: false,
  passed: true,
  bestScore: 80,
  attempts: 1,
  note: 'Passed with 80 / 100.',
});

describe('course resource unlocks', () => {
  it('unlocks Prompt Notepad only after its prompting lesson is passed', () => {
    const notepad = COURSE_TOOL_TABS.find((tab) => tab.id === 'notepad');
    expect(notepad).toBeDefined();
    if (!notepad) return;

    expect(isCourseResourceUnlocked([passed('week-4-day-7')], catalog, notepad.unlock)).toBe(false);
    expect(isCourseResourceUnlocked([passed('week-5-day-3')], catalog, notepad.unlock)).toBe(true);
  });

  it('opens each Spec Pack tool on the day its lesson is passed', () => {
    const prd = SPEC_PACK_TOOL_UNLOCKS['prd-builder'];

    expect(isCourseResourceUnlocked([passed('week-4-day-1')], catalog, prd)).toBe(false);
    expect(isCourseResourceUnlocked([passed('week-4-day-2')], catalog, prd)).toBe(true);
    expect(SPEC_PACK_PHASE_UNLOCKS.pipeline).toEqual({ week: 7, day: 1 });
    expect(getCourseUnlocksForLesson('week-4-day-2', catalog)).toContain(
      'Spec Pack · One-page PRD Builder',
    );
  });

  it('lists the Spec Pack tools a lesson teaches, then the ones it names', () => {
    const lesson = (week: number, day: number, markdown: string) => ({
      week,
      day,
      sections: [{ id: 's', kind: 'lesson' as const, title: 'Step', markdown }],
    });

    expect(specPackToolsForLesson(lesson(4, 6, 'Plan the stack.'))).toEqual([
      'stack-explorer',
      'stack-chooser',
    ]);
    expect(
      specPackToolsForLesson(lesson(6, 5, 'Open **Diff Reviewer**, then the Test Writer.')),
    ).toEqual(['diff-reviewer', 'test-writer']);
    expect(specPackToolsForLesson(lesson(9, 1, 'No tools here.'))).toEqual([]);
  });
});
