import type { WalkthroughSegment } from '@learn-to-vibe-code/shared';
import courseData from '../assets/course.json';

/** What the Player can include besides the lesson steps. */
export type LessonPart = 'lesson' | 'solution' | 'quiz';

export interface CourseLesson {
  readonly id: string;
  readonly week: number;
  readonly day: number;
  readonly optional: boolean;
  readonly title: string;
  readonly minutes: Readonly<Record<LessonPart, number>>;
  readonly hasWorkedSolution: boolean;
  readonly segments: readonly WalkthroughSegment[];
}

export interface CourseWeek {
  readonly week: number;
  readonly phase: string;
  readonly lessons: readonly CourseLesson[];
}

export interface Course {
  readonly version: number;
  readonly fingerprint: string;
  readonly lessonIds: readonly string[];
  readonly weeks: readonly CourseWeek[];
}

/** Built from the lesson files by apps/desktop/scripts/build-companion-content.mjs. */
export const course = courseData as unknown as Course;

export const allLessons: readonly CourseLesson[] = course.weeks.flatMap((week) => week.lessons);

export const lessonById = (id: string | null | undefined): CourseLesson | undefined =>
  id ? allLessons.find((lesson) => lesson.id === id) : undefined;

export const weekOf = (lesson: CourseLesson): CourseWeek =>
  course.weeks.find((week) => week.week === lesson.week)!;

export const dayLabel = (lesson: CourseLesson): string =>
  lesson.optional ? 'Optional' : `Day ${lesson.day}`;

export const shortDayLabel = (lesson: CourseLesson): string =>
  lesson.optional ? 'OPT' : `D${lesson.day}`;

/** Segment kinds that belong to each playable part. */
export const partOf = (segment: WalkthroughSegment): LessonPart =>
  segment.kind === 'step'
    ? 'lesson'
    : segment.kind === 'question' || segment.kind === 'answer'
      ? 'quiz'
      : 'solution';

export const segmentsFor = (
  lesson: CourseLesson,
  include: Readonly<Record<LessonPart, boolean>>,
): WalkthroughSegment[] => lesson.segments.filter((segment) => include[partOf(segment)]);

export const minutesFor = (
  lesson: CourseLesson,
  include: Readonly<Record<LessonPart, boolean>>,
): number =>
  (Object.keys(lesson.minutes) as LessonPart[]).reduce(
    (sum, part) => sum + (include[part] ? lesson.minutes[part] : 0),
    0,
  );

export const formatMinutes = (minutes: number): string =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
    : `${minutes} min`;
