import { describe, expect, it } from 'vitest';
import {
  COURSE_WEEK_COUNT,
  buildWeeklyReviews,
  getScheduledLessonPosition,
  isRequiredFormerOptionalLesson,
  remapLessonCoordinates,
} from './course-schedule.js';

describe('course schedule', () => {
  it('maps 7-lesson topics into a 6-plus-1 pair of 7-day weeks', () => {
    expect(getScheduledLessonPosition('week-01-day-6')).toEqual({
      week: 1,
      day: 6,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-01-day-7')).toEqual({
      week: 2,
      day: 1,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-12-day-7')).toEqual({
      week: 22,
      day: 1,
      optional: false,
    });
  });

  it('maps 5-lesson topics into one 7-day week', () => {
    expect(getScheduledLessonPosition('week-06-day-5')).toEqual({
      week: 11,
      day: 5,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-07-day-5')).toEqual({
      week: 12,
      day: 5,
      optional: false,
    });
    // Added on the week's free day (Organize the whole app).
    expect(getScheduledLessonPosition('week-07-day-6')).toEqual({
      week: 12,
      day: 6,
      optional: false,
    });
  });

  it('places optional lessons without changing their IDs', () => {
    expect(getScheduledLessonPosition('week-09-day-7-optional')).toEqual({
      week: 16,
      day: 1,
      optional: true,
    });
    expect(getScheduledLessonPosition('week-12-day-2-optional')).toEqual({
      week: 21,
      day: 2,
      optional: true,
    });
  });

  it('remaps coordinates without renaming or dropping a lesson', () => {
    const remapped = remapLessonCoordinates({
      id: 'week-03-day-7',
      title: 'Review',
    });
    expect(remapped).toEqual({
      id: 'week-03-day-7',
      title: 'Review',
      week: 6,
      day: 1,
      optional: false,
    });
  });

  it('places every required lesson exactly once in reviews', () => {
    const ids = Array.from({ length: 12 }, (_, index) => index + 1).flatMap((week) =>
      Array.from(
        { length: week === 6 || week === 7 ? 5 : 7 },
        (_, index) => `week-${String(week).padStart(2, '0')}-day-${index + 1}`,
      ),
    );
    const reviews = buildWeeklyReviews(ids);
    expect(reviews).toHaveLength(COURSE_WEEK_COUNT);
    expect(reviews.flatMap((review) => review.lessonIds)).toHaveLength(80);
  });

  it('puts added lessons on the free days of the light weeks, in either ID form', () => {
    const added = {
      'week-2-day-8': { week: 4, day: 2 },
      'week-2-day-9': { week: 4, day: 3 },
      'week-5-day-8': { week: 10, day: 2 },
      'week-5-day-9': { week: 10, day: 3 },
      'week-5-day-10': { week: 10, day: 4 },
      'week-5-day-11': { week: 10, day: 5 },
      'week-9-day-8': { week: 16, day: 2 },
      'week-9-day-9': { week: 16, day: 3 },
    };
    for (const [id, place] of Object.entries(added)) {
      expect(getScheduledLessonPosition(id), id).toEqual({ ...place, optional: false });
      expect(getScheduledLessonPosition(id.replace(/^week-(\d)-/, 'week-0$1-'))).toEqual({
        ...place,
        optional: false,
      });
    }
    // The day after the last added lesson stays unscheduled, as before.
    expect(getScheduledLessonPosition('week-2-day-10')).toBeUndefined();
    expect(getScheduledLessonPosition('week-9-day-10')).toBeUndefined();
  });

  it('keeps every original lesson where it was', () => {
    expect(getScheduledLessonPosition('week-2-day-7')).toEqual({
      week: 4,
      day: 1,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-3-day-1')).toEqual({
      week: 5,
      day: 1,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-5-day-7')).toEqual({
      week: 10,
      day: 1,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-6-day-5')).toEqual({
      week: 11,
      day: 5,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-9-day-7')).toEqual({
      week: 16,
      day: 1,
      optional: false,
    });
    expect(getScheduledLessonPosition('week-9-day-7-optional')).toEqual({
      week: 16,
      day: 1,
      optional: true,
    });
  });

  it('makes the former optional build-loop test lesson required on Week 11 Day 6', () => {
    expect(getScheduledLessonPosition('week-6-day-5-optional')).toEqual({
      week: 11,
      day: 6,
      optional: false,
    });
    expect(isRequiredFormerOptionalLesson('week-6-day-5-optional')).toBe(true);
    expect(isRequiredFormerOptionalLesson('week-06-day-5-optional')).toBe(true);
    expect(isRequiredFormerOptionalLesson('week-6-day-5')).toBe(false);
    expect(isRequiredFormerOptionalLesson('week-7-day-5-optional')).toBe(false);
  });

  it('reviews the added and newly required lessons in the week they are scheduled', () => {
    const reviews = buildWeeklyReviews([
      'week-02-day-7',
      'week-02-day-8',
      'week-02-day-9',
      'week-06-day-5',
      'week-06-day-5-optional',
      'week-07-day-5-optional',
    ]);
    expect(reviews.find((review) => review.week === 4)?.lessonIds).toEqual([
      'week-02-day-7',
      'week-02-day-8',
      'week-02-day-9',
    ]);
    expect(reviews.find((review) => review.week === 11)?.lessonIds).toEqual([
      'week-06-day-5',
      'week-06-day-5-optional',
    ]);
    // A lesson that is still optional stays out of every review.
    expect(reviews.flatMap((review) => review.lessonIds)).not.toContain('week-07-day-5-optional');
  });
});
