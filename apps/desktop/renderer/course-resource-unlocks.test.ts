import { describe, expect, it } from 'vitest';
import type { LessonProgressEntry } from './lesson-progress.js';
import {
  COURSE_TOOL_TABS,
  getCourseUnlocksForLesson,
  SPEC_PACK_PHASE_UNLOCKS,
  isCourseResourceUnlocked,
} from './course-resource-unlocks.js';

const catalog = [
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

  it('unlocks the Spec Pack structuring work area only after Week 4 is completed', () => {
    const requirement = SPEC_PACK_PHASE_UNLOCKS.pipeline;

    expect(isCourseResourceUnlocked([passed('week-5-day-3')], catalog, requirement)).toBe(false);
    expect(isCourseResourceUnlocked([passed('week-4-day-7')], catalog, requirement)).toBe(true);
    expect(getCourseUnlocksForLesson('week-4-day-7', catalog)).toEqual(
      expect.arrayContaining([
        'Spec Pack · Idea & requirements',
        'Spec Pack · Data & wireframes',
        'Spec Pack · Technology choices',
      ]),
    );
  });
});
