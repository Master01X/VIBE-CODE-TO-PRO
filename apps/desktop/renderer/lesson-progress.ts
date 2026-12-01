import {
  PASS_MARK,
  type LessonScoreSummary,
  type MarkdownLessonCatalogEntry,
} from '@learn-to-vibe-code/shared';

export type LessonProgressMap = Readonly<Partial<Record<string, LessonScoreSummary>>>;

export interface LessonProgressEntry {
  readonly lessonId: string;
  readonly locked: boolean;
  readonly passed: boolean;
  readonly bestScore: number | null;
  readonly attempts: number;
  readonly note: string;
}

const dayLabel = (lesson: MarkdownLessonCatalogEntry): string =>
  `Week ${lesson.week} Day ${lesson.day}`;

export const isOptionalLesson = (lesson: Pick<MarkdownLessonCatalogEntry, 'id'>): boolean =>
  lesson.id.endsWith('-optional');

/** "Week 3 · Day 2" for course lessons, "Week 3 · Optional" for optional lessons. */
export const lessonPositionLabel = (
  lesson: Pick<MarkdownLessonCatalogEntry, 'id' | 'week' | 'day'>,
): string =>
  isOptionalLesson(lesson)
    ? `Week ${lesson.week} · Optional`
    : `Week ${lesson.week} · Day ${lesson.day}`;

/** Lesson order across the whole course, not per phase. */
export const lessonFlow = (
  catalog: readonly MarkdownLessonCatalogEntry[],
): MarkdownLessonCatalogEntry[] =>
  [...catalog].sort(
    (left, right) =>
      left.week - right.week ||
      left.day - right.day ||
      Number(isOptionalLesson(left)) - Number(isOptionalLesson(right)),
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
): LessonProgressEntry[] => {
  const flow = lessonFlow(catalog);

  return flow.map((lesson, index) => {
    const previous =
      flow
        .slice(0, index)
        .reverse()
        .find((candidate) => !isOptionalLesson(candidate)) ?? null;
    const summary = progress[lesson.id];
    const bestScore = summary?.bestScore ?? null;
    const passed = summary?.passed === true;
    const specPackLocked = lesson.week === 5 && lesson.day === 1 && !specPackPassed;
    const locked = specPackLocked || (previous !== null && progress[previous.id]?.passed !== true);

    const note = specPackLocked
      ? 'Complete all eight Spec Pack outputs and pass the project review to unlock.'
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
