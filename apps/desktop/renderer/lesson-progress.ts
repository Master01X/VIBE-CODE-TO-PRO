import {
  getScheduledLessonPosition,
  isRequiredFormerOptionalLesson,
  PASS_MARK,
  type LessonScoreSummary,
  type MarkdownLessonCatalogEntry,
} from '@learn-to-vibe-code/shared';
import { isWholeCourseOpen } from './course-open.js';

export type LessonProgressMap = Readonly<Partial<Record<string, LessonScoreSummary>>>;

export interface LessonProgressEntry {
  readonly lessonId: string;
  readonly locked: boolean;
  readonly passed: boolean;
  readonly bestScore: number | null;
  readonly attempts: number;
  readonly note: string;
}

/**
 * Where the learner finds a lesson: its week and day on the course map. The `week` and `day` of a
 * lesson itself are older numbers that only name its file; never show them.
 */
export const lessonPlace = (
  lesson: Pick<MarkdownLessonCatalogEntry, 'id' | 'week' | 'day'>,
): { readonly week: number; readonly day: number } =>
  getScheduledLessonPosition(lesson.id) ?? lesson;

const dayLabel = (lesson: MarkdownLessonCatalogEntry): string => {
  const { week, day } = lessonPlace(lesson);
  return `Week ${week} Day ${day}`;
};

/** An `-optional` lesson, unless the course has since made it required. */
export const isOptionalLesson = (lesson: Pick<MarkdownLessonCatalogEntry, 'id'>): boolean =>
  lesson.id.endsWith('-optional') && !isRequiredFormerOptionalLesson(lesson.id);

/** "Week 5 · Day 2" for course lessons, "Week 16 · Optional" for optional lessons. */
export const lessonPositionLabel = (
  lesson: Pick<MarkdownLessonCatalogEntry, 'id' | 'week' | 'day'>,
): string => {
  const { week, day } = lessonPlace(lesson);
  return isOptionalLesson(lesson) ? `Week ${week} · Optional` : `Week ${week} · Day ${day}`;
};

/**
 * Lesson order across the whole course, not per phase. An `-optional` file follows the lesson of
 * the same day, including one the course now requires, which takes the next day.
 */
export const lessonFlow = (
  catalog: readonly MarkdownLessonCatalogEntry[],
): MarkdownLessonCatalogEntry[] =>
  [...catalog].sort(
    (left, right) =>
      left.week - right.week ||
      left.day - right.day ||
      Number(left.id.endsWith('-optional')) - Number(right.id.endsWith('-optional')),
  );

export const lessonProgressMap = (summaries: readonly LessonScoreSummary[]): LessonProgressMap =>
  Object.fromEntries(summaries.map((summary) => [summary.lessonId, summary]));

/**
 * A day unlocks when the previous course day is passed (overall score at or
 * above the pass mark). The first day of the course is always available.
 */
export const buildLessonProgress = (
  catalog: readonly MarkdownLessonCatalogEntry[],
  progress: LessonProgressMap,
  specPackPassed = false,
  weeklyTestPasses: ReadonlySet<number> | Readonly<Record<number, boolean>> | null = null,
): LessonProgressEntry[] => {
  const flow = lessonFlow(catalog);
  const courseOpen = isWholeCourseOpen();

  return flow.map((lesson, index) => {
    const scheduled = getScheduledLessonPosition(lesson.id);
    const scheduledWeek = scheduled?.week ?? lesson.week;
    const scheduledDay = scheduled?.day ?? lesson.day;
    const previous =
      flow
        .slice(0, index)
        .reverse()
        .find((candidate) => !isOptionalLesson(candidate)) ?? null;
    const summary = progress[lesson.id];
    const bestScore = summary?.bestScore ?? null;
    const passed = summary?.passed === true;
    const specPackLocked =
      !courseOpen &&
      ((scheduledWeek === 9 && scheduledDay === 1) || (lesson.week === 5 && lesson.day === 1)) &&
      !specPackPassed;
    const earlierRequiredInWeek = flow.slice(0, index).some((candidate) => {
      const candidateScheduled = getScheduledLessonPosition(candidate.id);
      return (
        !isOptionalLesson(candidate) &&
        (candidateScheduled?.week ?? candidate.week) === scheduledWeek
      );
    });
    const previousWeekPassed =
      weeklyTestPasses instanceof Set
        ? weeklyTestPasses.has(scheduledWeek - 1)
        : (weeklyTestPasses as Readonly<Record<number, boolean>> | null)?.[scheduledWeek - 1] ===
          true;
    const weeklyTestLocked =
      !courseOpen &&
      !isOptionalLesson(lesson) &&
      scheduledWeek > 1 &&
      weeklyTestPasses !== null &&
      !earlierRequiredInWeek &&
      previousWeekPassed !== true;
    const locked =
      specPackLocked ||
      weeklyTestLocked ||
      // A lesson already passed stays open: a lesson added before it never relocks it.
      (!courseOpen && !passed && previous !== null && progress[previous.id]?.passed !== true);

    const note = specPackLocked
      ? 'Complete all eight Spec Pack outputs and pass the project review to unlock.'
      : weeklyTestLocked
        ? `Pass the Week ${scheduledWeek - 1} test to unlock Week ${scheduledWeek}.`
        : locked && previous
          ? `Score ${PASS_MARK} or higher on ${dayLabel(previous)} to unlock.`
          : passed && bestScore !== null
            ? `Passed with ${bestScore} / 100.`
            : `Pass mark ${PASS_MARK}.`;

    return {
      lessonId: lesson.id,
      locked,
      passed,
      bestScore,
      attempts: summary?.attempts ?? 0,
      note,
    };
  });
};
