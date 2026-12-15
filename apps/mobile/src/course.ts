import {
  buildWalkthrough,
  type WalkthroughSegment,
  type WalkthroughSource,
  type WorkedSolution,
} from '@learn-to-vibe-code/shared';
import courseData from '../assets/course.json';

/** What the Player can include besides the lesson steps. */
export type LessonPart = 'lesson' | 'solution' | 'quiz';

/** A chapter of a lesson, with the fingerprint of the words its recording must say. */
export type CourseSegment = WalkthroughSegment & { readonly audio: string };

/** A lesson as the course file holds it. */
interface StoredLesson {
  readonly id: string;
  readonly week: number;
  readonly day: number;
  readonly optional: boolean;
  readonly title: string;
  /** Said before the first step: "Week 3, day 2: …". */
  readonly opening: string;
  readonly minutes: Readonly<Record<LessonPart, number>>;
  readonly chapters: Readonly<Record<LessonPart, number>>;
  readonly source: WalkthroughSource & {
    readonly solution: Omit<WorkedSolution, 'title'> | null;
  };
  /** Recording fingerprints, one per chapter. */
  readonly audio: readonly string[];
}

export interface CourseLesson extends Omit<StoredLesson, 'source' | 'audio'> {
  readonly hasWorkedSolution: boolean;
  /** Built when first used, so opening the app does not read the whole course. */
  readonly segments: readonly CourseSegment[];
}

export interface CourseWeek {
  readonly week: number;
  /** Which of the 12 drawings and colours it has; weeks on the same theme share one. */
  readonly theme: number;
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
const stored = courseData as unknown as Omit<Course, 'weeks'> & {
  readonly weeks: readonly (Omit<CourseWeek, 'lessons'> & {
    readonly lessons: readonly StoredLesson[];
  })[];
};

const openLesson = ({ source, audio, ...lesson }: StoredLesson): CourseLesson => {
  let segments: readonly CourseSegment[] | undefined;
  return {
    ...lesson,
    hasWorkedSolution: source.solution !== null,
    get segments() {
      return (segments ??= buildWalkthrough(source, source.solution).map((segment, index) => ({
        ...segment,
        audio: audio[index]!,
      })));
    },
  };
};

export const course: Course = {
  ...stored,
  weeks: stored.weeks.map((week) => ({ ...week, lessons: week.lessons.map(openLesson) })),
};

export const allLessons: readonly CourseLesson[] = course.weeks.flatMap((week) => week.lessons);

const lessonsById = new Map(allLessons.map((lesson) => [lesson.id, lesson]));
const weeksByNumber = new Map(course.weeks.map((week) => [week.week, week]));

export const lessonById = (id: string | null | undefined): CourseLesson | undefined =>
  id ? lessonsById.get(id) : undefined;

export const weekOf = (lesson: CourseLesson): CourseWeek => weeksByNumber.get(lesson.week)!;

export const themeOf = (week: number): number => weeksByNumber.get(week)?.theme ?? 1;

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
): CourseSegment[] => lesson.segments.filter((segment) => include[partOf(segment)]);

/** How many chapters will play, without building the lesson. */
export const chaptersFor = (
  lesson: CourseLesson,
  include: Readonly<Record<LessonPart, boolean>>,
): number =>
  (Object.keys(lesson.chapters) as LessonPart[]).reduce(
    (sum, part) => sum + (include[part] ? lesson.chapters[part] : 0),
    0,
  );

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
