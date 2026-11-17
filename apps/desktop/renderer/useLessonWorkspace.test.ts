import { describe, expect, it } from 'vitest';
import type { MarkdownLessonCatalogEntry, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  createInitialLessonState,
  lessonHash,
  resolveLessonFromHash,
} from './useLessonWorkspace.js';

const catalog: MarkdownLessonCatalogEntry[] = [
  {
    id: 'week-1-day-1',
    week: 1,
    day: 1,
    title: 'First day',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-2',
    week: 1,
    day: 2,
    title: 'Second day',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-2-day-1',
    week: 2,
    day: 1,
    title: 'Week two',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
];

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'First day',
  estimatedMinutes: 30,
  learningObjectives: [],
  sections: [
    { id: 'objectives', kind: 'lesson', title: "What you'll learn today", markdown: 'Objectives' },
    { id: 'first-step', kind: 'lesson', title: 'First step', markdown: 'Content' },
  ],
} satisfies MarkdownLessonContent;

describe('lesson route helpers', () => {
  it('uses the required short Week 1 hash and collision-safe hashes for later weeks', () => {
    expect(lessonHash(catalog[0]!)).toBe('#day-1');
    expect(lessonHash(catalog[2]!)).toBe('#week-2-day-1');
    expect(resolveLessonFromHash('#day-2', catalog)?.id).toBe('week-1-day-2');
    expect(resolveLessonFromHash('#week-2-day-1', catalog)?.id).toBe('week-2-day-1');
  });

  it('falls back to the first Week 1 lesson for unknown or invalid hashes', () => {
    expect(resolveLessonFromHash('#day-999', catalog)?.id).toBe('week-1-day-1');
    expect(resolveLessonFromHash('#other', catalog)?.id).toBe('week-1-day-1');
    expect(resolveLessonFromHash('#other', catalog, 'week-2-day-1')?.id).toBe('week-2-day-1');
    expect(resolveLessonFromHash('#day-1', [])).toBeNull();
  });
});

describe('initial lesson state', () => {
  it('starts on the first substantive lesson section rather than the objectives list', () => {
    expect(createInitialLessonState(lesson)).toEqual({
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson',
      activeSectionId: 'first-step',
      completedSectionIds: [],
    });
  });
});
