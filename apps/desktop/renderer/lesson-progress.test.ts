import { describe, expect, it } from 'vitest';
import type { MarkdownLessonCatalogEntry, LessonScoreSummary } from '@learn-to-vibe-code/shared';
import {
  buildLessonProgress,
  isOptionalLesson,
  lessonFlow,
  lessonProgressMap,
} from './lesson-progress.js';

const day = (
  week: number,
  dayNumber: number,
  overrides: Partial<MarkdownLessonCatalogEntry> = {},
): MarkdownLessonCatalogEntry => ({
  id: `week-${week}-day-${dayNumber}`,
  week,
  day: dayNumber,
  title: `Week ${week} day ${dayNumber}`,
  estimatedMinutes: 30,
  learningObjectives: [],
  ...overrides,
});

const catalog: MarkdownLessonCatalogEntry[] = [day(1, 3), day(1, 1), day(2, 2), day(1, 2)];

const summary = (lessonId: string, bestScore: number): LessonScoreSummary => ({
  lessonId,
  bestScore,
  passed: bestScore >= 70,
  attempts: 1,
  lastSubmittedAt: '2026-11-17T10:00:00.000Z',
});

describe('lesson progress', () => {
  it('orders lessons across weeks and days, not per phase', () => {
    expect(lessonFlow(catalog).map((lesson) => lesson.id)).toEqual([
      'week-1-day-1',
      'week-1-day-2',
      'week-1-day-3',
      'week-2-day-2',
    ]);
  });

  it('always leaves the first lesson of the course available', () => {
    const progress = buildLessonProgress(catalog, lessonProgressMap([summary('week-1-day-2', 20)]));

    expect(progress[0]).toMatchObject({ lessonId: 'week-1-day-1', locked: false });
  });

  it('locks a day until the previous course day is passed', () => {
    const progress = buildLessonProgress(catalog, lessonProgressMap([summary('week-1-day-1', 60)]));
    const byId = new Map(progress.map((entry) => [entry.lessonId, entry]));

    expect(byId.get('week-1-day-2')?.locked).toBe(true);
    expect(byId.get('week-1-day-2')?.note).toBe('Score 70 or higher on Week 1 Day 1 to unlock.');
    expect(byId.get('week-1-day-3')?.locked).toBe(true);
    expect(byId.get('week-2-day-2')?.locked).toBe(true);
  });

  it('unlocks the next day as soon as the previous day is passed', () => {
    const progress = buildLessonProgress(catalog, lessonProgressMap([summary('week-1-day-1', 70)]));
    const byId = new Map(progress.map((entry) => [entry.lessonId, entry]));

    expect(byId.get('week-1-day-1')).toMatchObject({
      passed: true,
      locked: false,
      note: 'Passed with 70 / 100.',
    });
    expect(byId.get('week-1-day-2')?.locked).toBe(false);
  });

  it('keeps optional lessons from gating later required lessons', () => {
    const optionalCatalog = [
      day(1, 1),
      day(1, 2),
      day(1, 2, { id: 'week-1-day-2-optional', title: 'Optional practice' }),
      day(1, 3),
    ];
    const progress = buildLessonProgress(
      optionalCatalog,
      lessonProgressMap([summary('week-1-day-1', 80), summary('week-1-day-2', 80)]),
    );
    const byId = new Map(progress.map((entry) => [entry.lessonId, entry]));

    expect(lessonFlow(optionalCatalog).map((lesson) => lesson.id)).toEqual([
      'week-1-day-1',
      'week-1-day-2',
      'week-1-day-2-optional',
      'week-1-day-3',
    ]);
    expect(byId.get('week-1-day-2-optional')?.locked).toBe(false);
    expect(byId.get('week-1-day-3')?.locked).toBe(false);
  });

  it('never relocks a passed lesson when a new lesson is added before it', () => {
    const grown = [day(1, 1), day(1, 2), day(1, 3), day(1, 4)];
    const progress = buildLessonProgress(
      grown,
      lessonProgressMap([summary('week-1-day-1', 80), summary('week-1-day-3', 90)]),
    );
    const byId = new Map(progress.map((entry) => [entry.lessonId, entry]));

    expect(byId.get('week-1-day-2')).toMatchObject({ locked: false, passed: false });
    expect(byId.get('week-1-day-3')).toMatchObject({ locked: false, passed: true });
    // The lesson after a passed one opens as before.
    expect(byId.get('week-1-day-4')?.locked).toBe(false);
  });

  it('treats the former optional test lesson as a required day that gates the next one', () => {
    const converted = day(6, 5, { id: 'week-6-day-5-optional', title: 'Test a change' });
    const weekCatalog = [day(6, 5), converted, day(7, 1)];

    expect(isOptionalLesson(converted)).toBe(false);
    expect(isOptionalLesson({ id: 'week-7-day-5-optional' })).toBe(true);
    expect(lessonFlow([...weekCatalog].reverse()).map((lesson) => lesson.id)).toEqual([
      'week-6-day-5',
      'week-6-day-5-optional',
      'week-7-day-1',
    ]);

    const waiting = buildLessonProgress(
      weekCatalog,
      lessonProgressMap([summary('week-6-day-5', 80)]),
    );
    expect(waiting.find((entry) => entry.lessonId === 'week-7-day-1')?.locked).toBe(true);

    const done = buildLessonProgress(
      weekCatalog,
      lessonProgressMap([summary('week-6-day-5', 80), summary('week-6-day-5-optional', 80)]),
    );
    expect(done.find((entry) => entry.lessonId === 'week-7-day-1')?.locked).toBe(false);
  });

  it('reports the best score and attempt count from the stored summaries', () => {
    const progress = buildLessonProgress(
      catalog,
      lessonProgressMap([
        { ...summary('week-1-day-1', 82), attempts: 3 },
        summary('week-1-day-2', 40),
      ]),
    );
    const byId = new Map(progress.map((entry) => [entry.lessonId, entry]));

    expect(byId.get('week-1-day-1')).toMatchObject({ bestScore: 82, attempts: 3 });
    expect(byId.get('week-1-day-3')).toMatchObject({ bestScore: null, attempts: 0 });
  });

  it('requires a completed Spec Pack review before unlocking the next module', () => {
    const weekFiveCatalog = [day(4, 5), day(5, 1)];
    const scores = lessonProgressMap([summary('week-4-day-5', 90)]);
    const locked = buildLessonProgress(weekFiveCatalog, scores, false);
    const unlocked = buildLessonProgress(weekFiveCatalog, scores, true);

    expect(locked[1]).toMatchObject({
      lessonId: 'week-5-day-1',
      locked: true,
      note: 'Complete all eight Spec Pack outputs and pass the project review to unlock.',
    });
    expect(unlocked[1]).toMatchObject({ lessonId: 'week-5-day-1', locked: false });
  });

  it('locks the first lesson of a new week until the previous weekly test passes', () => {
    const weeklyCatalog = [day(1, 6, { id: 'week-01-day-6' }), day(1, 7, { id: 'week-01-day-7' })];
    const scores = lessonProgressMap([summary('week-01-day-6', 90)]);

    const locked = buildLessonProgress(weeklyCatalog, scores, false, new Set<number>());
    const unlocked = buildLessonProgress(weeklyCatalog, scores, false, new Set([1]));
    const lockedById = new Map(locked.map((entry) => [entry.lessonId, entry]));
    const unlockedById = new Map(unlocked.map((entry) => [entry.lessonId, entry]));

    expect(lockedById.get('week-01-day-7')).toMatchObject({
      locked: true,
      note: 'Pass the Week 1 test to unlock Week 2.',
    });
    expect(unlockedById.get('week-01-day-7')?.locked).toBe(false);
  });
});
