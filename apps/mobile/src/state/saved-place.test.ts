import { describe, expect, it } from 'vitest';
import { lessonById } from '../course';
import { COURSE_EDITION, currentPlace, currentPlaces } from './saved-place';

const chaptersOf = (id: string) => lessonById(id)!.segments;

describe('a place saved before chapters were added', () => {
  it.each([
    // lesson, saved chapter number, the chapter it was
    ['week-4-day-2', 3, 'step-section-4', 3],
    ['week-4-day-2', 4, 'step-section-5', 5],
    ['week-4-day-7', 2, 'step-section-3', 3],
    ['week-4-day-7', 7, 'solution-2', 9],
    ['week-7-day-2', 3, 'step-section-4', 4],
  ])('%s chapter %i is still %s', (lesson, saved, id, now) => {
    const chapters = chaptersOf(lesson);
    expect(currentPlace(lesson, chapters, saved, undefined)).toBe(now);
    expect(chapters[now]!.id).toBe(id);
  });

  it('follows the parts the learner listens to', () => {
    const steps = chaptersOf('week-4-day-7').filter(({ kind }) => kind === 'step');
    const quiz = chaptersOf('week-4-day-7').filter(({ kind }) => kind !== 'solution');
    expect(currentPlace('week-4-day-7', steps, 2, undefined)).toBe(3);
    // Without the worked solution, only the added step moves the quiz.
    expect(currentPlace('week-4-day-7', quiz, steps.length, undefined)).toBe(steps.length + 1);
  });

  it('moves a place once, and never in another lesson', () => {
    expect(
      currentPlaces({ 'week-4-day-7': 2, 'week-1-day-1': 4, gone: 3 }, chaptersOf, undefined),
    ).toEqual({ 'week-4-day-7': 3, 'week-1-day-1': 4, gone: 3 });
    expect(currentPlaces({ 'week-4-day-7': 3 }, chaptersOf, COURSE_EDITION)).toEqual({
      'week-4-day-7': 3,
    });
  });

  it('keeps a number that no longer fits', () => {
    expect(currentPlace('week-4-day-7', chaptersOf('week-4-day-7'), 99, undefined)).toBe(99);
  });
});
