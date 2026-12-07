import { describe, expect, it } from 'vitest';
import {
  COURSE_WEEK_COUNT,
  buildWeeklyReviews,
  getScheduledLessonPosition,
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
});
