import { z } from 'zod';
import { SlugSchema } from './common.js';

export const COURSE_WEEK_COUNT = 22;
export const WEEKLY_TEST_PASS_MARK = 80;

export interface CourseLessonPosition {
  readonly week: number;
  readonly day: number;
  readonly optional: boolean;
}

const originalWeekToNewStart: Record<number, number> = {
  1: 1,
  2: 3,
  3: 5,
  4: 7,
  5: 9,
  6: 11,
  7: 12,
  8: 13,
  9: 15,
  10: 17,
  11: 19,
  12: 21,
};

const lessonIdPattern = /^week-(\d{2}|\d)-day-(\d+)(-optional)?$/;

/**
 * Lessons added after the 22-week restructure, placed on the free days of the light weeks (the
 * second week of a topic, which otherwise holds one lesson) so that no existing lesson moves.
 * Each file's day number continues its folder week, so the folder order still matches the course
 * order: week-02/day-8 sits after week-02/day-7 (Week 4 Day 1) and before week-03/day-1 (Week 5).
 * Keyed by `week-day` of the lesson ID.
 */
const ADDED_LESSON_POSITIONS: Readonly<Record<string, CourseLessonPosition>> = {
  '2-8': { week: 4, day: 2, optional: false },
  '2-9': { week: 4, day: 3, optional: false },
  '5-8': { week: 10, day: 2, optional: false },
  '5-9': { week: 10, day: 3, optional: false },
  '5-10': { week: 10, day: 4, optional: false },
  '5-11': { week: 10, day: 5, optional: false },
  '9-8': { week: 16, day: 2, optional: false },
  '9-9': { week: 16, day: 3, optional: false },
};

/**
 * Optional lessons that are now required. They keep their `-optional` ID, so saved progress,
 * scores and notes still match, and take the free day after their week's last lesson.
 */
const REQUIRED_FORMER_OPTIONAL_POSITIONS: Readonly<Record<string, CourseLessonPosition>> = {
  '6-5': { week: 11, day: 6, optional: false },
};

/** True for an `-optional` lesson ID that the course now requires (see above). */
export const isRequiredFormerOptionalLesson = (lessonId: string): boolean => {
  const match = lessonIdPattern.exec(lessonId);
  return (
    match?.[3] !== undefined &&
    `${Number(match[1])}-${Number(match[2])}` in REQUIRED_FORMER_OPTIONAL_POSITIONS
  );
};

export const getScheduledLessonPosition = (lessonId: string): CourseLessonPosition | undefined => {
  const match = lessonIdPattern.exec(lessonId);
  if (!match) return undefined;
  const originalWeek = Number(match[1]);
  const originalDay = Number(match[2]);
  const optional = match[3] !== undefined;
  if (!(originalWeek in originalWeekToNewStart) || originalDay < 1) return undefined;

  const key = `${originalWeek}-${originalDay}`;
  const added = optional ? undefined : ADDED_LESSON_POSITIONS[key];
  if (added) return added;
  const nowRequired = optional ? REQUIRED_FORMER_OPTIONAL_POSITIONS[key] : undefined;
  if (nowRequired) return nowRequired;

  if (optional) {
    if (originalWeek === 6 || originalWeek === 7) {
      return { week: originalWeek === 6 ? 11 : 12, day: 5, optional: true };
    }
    if (originalWeek === 9) return { week: 16, day: 1, optional: true };
    if (originalWeek === 10) return { week: 18, day: 1, optional: true };
    if (originalWeek === 11) return { week: 20, day: originalDay === 8 ? 2 : 1, optional: true };
    if (originalWeek === 12) {
      return { week: 21, day: originalDay === 2 ? 2 : 5, optional: true };
    }
  }

  const startWeek = originalWeekToNewStart[originalWeek];
  if (startWeek === undefined) return undefined;
  const finalLessonDay = originalWeek === 6 || originalWeek === 7 ? 5 : 7;
  if (originalDay <= 6) {
    return {
      week: startWeek,
      day: originalDay,
      optional: false,
    };
  }
  if (originalDay === finalLessonDay) {
    return {
      week: startWeek + 1,
      day: 1,
      optional: false,
    };
  }
  return undefined;
};

export const remapLessonCoordinates = <T extends { readonly id: string }>(
  lesson: T,
): (T & CourseLessonPosition) | undefined => {
  const position = getScheduledLessonPosition(lesson.id);
  return position ? { ...lesson, ...position } : undefined;
};

export const getScheduledWeekLessonIds = (ids: readonly string[], week: number): string[] =>
  ids
    .filter((id) => getScheduledLessonPosition(id)?.week === week)
    .sort((left, right) => {
      const leftPosition = getScheduledLessonPosition(left)!;
      const rightPosition = getScheduledLessonPosition(right)!;
      return (
        leftPosition.day - rightPosition.day ||
        (leftPosition.optional ? 1 : 0) - (rightPosition.optional ? 1 : 0)
      );
    });

export const WeeklyReviewSchema = z
  .object({
    week: z.number().int().min(1).max(COURSE_WEEK_COUNT),
    lessonIds: z.array(SlugSchema).min(1).max(7),
  })
  .strict();

export type WeeklyReview = z.infer<typeof WeeklyReviewSchema>;

export const buildWeeklyReviews = (lessonIds: readonly string[]): WeeklyReview[] =>
  Array.from({ length: COURSE_WEEK_COUNT }, (_, index) => {
    const week = index + 1;
    return {
      week,
      lessonIds: getScheduledWeekLessonIds(lessonIds, week).filter(
        (id) => getScheduledLessonPosition(id)?.optional !== true,
      ),
    };
  }).filter((review) => review.lessonIds.length > 0);
