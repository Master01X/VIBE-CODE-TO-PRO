import {
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  type MarkdownLessonCatalogEntry,
  type SpecPackContent,
  type SpecPackPhaseId,
} from '@learn-to-vibe-code/shared';
import { fieldTips } from './field-tips.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  type ToolTabId,
} from './course-resource-unlocks.js';
import {
  isOptionalLesson,
  lessonFlow,
  type LessonProgressEntry,
  lessonPlace,
} from './lesson-progress.js';

export interface HomeWeekProgress {
  week: number;
  requiredPassed: number;
  requiredRemaining: number;
  optionalPassed: number;
  optionalRemaining: number;
}

export interface HomeLessonScore {
  lessonId: string;
  title: string;
  week: number;
  day: number;
  score: number;
}

export interface HomeUnlockedTool {
  tab: ToolTabId;
  label: string;
  week: number;
  day: number;
}

export interface HomeDashboardStats {
  currentLesson: MarkdownLessonCatalogEntry | null;
  nextLessons: readonly MarkdownLessonCatalogEntry[];
  requiredLessonsPassed: number;
  requiredLessonsTotal: number;
  optionalLessonsPassed: number;
  optionalLessonsTotal: number;
  averageBestScore: number | null;
  bestScoreCount: number;
  currentWeek: number | null;
  weeks: readonly HomeWeekProgress[];
  scores: readonly HomeLessonScore[];
  courseProgressPercent: number;
  toolsUnlocked: number;
  toolsTotal: number;
  fieldTipsPracticed: number;
  fieldTipsUnlocked: number;
  specPackPhasesCompleted: number;
  specPackPhasesTotal: number;
  recentlyUnlockedTools: readonly HomeUnlockedTool[];
}

export interface HomeDashboardInput {
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  selectedLessonId: string | null;
  completedTipIds: readonly string[];
  specPackContent: SpecPackContent | null;
}

const phaseOutputRequirements: Partial<
  Record<SpecPackPhaseId, readonly (keyof SpecPackContent['outputs'])[]>
> = {
  pipeline: ['pipelineSheet', 'prd', 'storiesAndFlow', 'mvpList'],
  'data-wireframes': ['schemaSql', 'wireframes'],
  stack: ['architecture'],
  interview: ['interview'],
};

/**
 * Artifact phases require every listed output; tool-only phases require every tool result.
 * The interview phase additionally needs the existing passed Spec Pack review marker.
 */
const specPackPhaseIsComplete = (
  phaseId: SpecPackPhaseId,
  content: SpecPackContent | null,
): boolean => {
  if (!content) return false;
  const outputRequirements = phaseOutputRequirements[phaseId];
  if (outputRequirements?.some((outputId) => !content.outputs[outputId].trim())) return false;

  if (phaseId === 'interview') {
    return Boolean(content.toolSessions['spec-pack-review']?.passedAt?.trim());
  }

  if (outputRequirements) return true;
  const phaseTools = SPEC_PACK_TOOLS.filter((tool) => tool.phase === phaseId);
  return (
    phaseTools.length > 0 &&
    phaseTools.every((tool) => Boolean(content.toolSessions[tool.id]?.result?.trim()))
  );
};

export const deriveHomeDashboardStats = ({
  catalog,
  lessonProgress,
  selectedLessonId,
  completedTipIds,
  specPackContent,
}: HomeDashboardInput): HomeDashboardStats => {
  const orderedLessons = lessonFlow(catalog);
  const progressById = new Map(lessonProgress.map((entry) => [entry.lessonId, entry]));
  const requiredLessons = orderedLessons.filter((lesson) => !isOptionalLesson(lesson));
  const optionalLessons = orderedLessons.filter(isOptionalLesson);
  const requiredLessonsPassed = requiredLessons.filter(
    (lesson) => progressById.get(lesson.id)?.passed === true,
  ).length;
  const optionalLessonsPassed = optionalLessons.filter(
    (lesson) => progressById.get(lesson.id)?.passed === true,
  ).length;
  const availableLessons = orderedLessons.filter((lesson) => {
    const progress = progressById.get(lesson.id);
    return progress?.passed !== true && progress?.locked !== true;
  });
  const currentLesson =
    orderedLessons.find((lesson) => lesson.id === selectedLessonId) ??
    availableLessons[0] ??
    orderedLessons.at(-1) ??
    null;
  const nextLessons = availableLessons.slice(0, 3);
  const bestScores = orderedLessons.flatMap((lesson) => {
    const bestScore = progressById.get(lesson.id)?.bestScore;
    return bestScore === null || bestScore === undefined ? [] : [bestScore];
  });
  const averageBestScore =
    bestScores.length === 0
      ? null
      : Math.round(bestScores.reduce((total, score) => total + score, 0) / bestScores.length);
  const weeks = [...new Set(orderedLessons.map((lesson) => lessonPlace(lesson).week))]
    .sort((left, right) => left - right)
    .map((week): HomeWeekProgress => {
      const weekLessons = orderedLessons.filter((lesson) => lessonPlace(lesson).week === week);
      const required = weekLessons.filter((lesson) => !isOptionalLesson(lesson));
      const optional = weekLessons.filter(isOptionalLesson);
      return {
        week,
        requiredPassed: required.filter((lesson) => progressById.get(lesson.id)?.passed === true)
          .length,
        requiredRemaining: required.filter((lesson) => progressById.get(lesson.id)?.passed !== true)
          .length,
        optionalPassed: optional.filter((lesson) => progressById.get(lesson.id)?.passed === true)
          .length,
        optionalRemaining: optional.filter((lesson) => progressById.get(lesson.id)?.passed !== true)
          .length,
      };
    });
  const scores = orderedLessons.flatMap((lesson) => {
    const progress = progressById.get(lesson.id);
    return progress?.passed === true && progress.bestScore !== null
      ? [
          {
            lessonId: lesson.id,
            title: lesson.title,
            week: lessonPlace(lesson).week,
            day: lessonPlace(lesson).day,
            score: progress.bestScore,
          },
        ]
      : [];
  });
  const eligibleTools = COURSE_TOOL_TABS.filter((tool) => tool.unlock !== null);
  const toolsUnlocked = eligibleTools.filter((tool) =>
    isCourseResourceUnlocked(lessonProgress, catalog, tool.unlock),
  ).length;
  const unlockedTips = fieldTips.filter((tip) =>
    isCourseResourceUnlocked(lessonProgress, catalog, tip.unlock),
  );
  const practicedTipSet = new Set(completedTipIds);
  const recentlyUnlockedTools = eligibleTools
    .filter((tool) => isCourseResourceUnlocked(lessonProgress, catalog, tool.unlock))
    .sort(
      (left, right) =>
        (right.unlock?.week ?? 0) - (left.unlock?.week ?? 0) ||
        (right.unlock?.day ?? 0) - (left.unlock?.day ?? 0),
    )
    .slice(0, 4)
    .flatMap((tool) =>
      tool.unlock
        ? [{ tab: tool.id, label: tool.label, week: tool.unlock.week, day: tool.unlock.day }]
        : [],
    );
  const specPackPhasesCompleted = SPEC_PACK_PHASES.filter(({ id }) =>
    specPackPhaseIsComplete(id, specPackContent),
  ).length;

  return {
    currentLesson,
    nextLessons,
    requiredLessonsPassed,
    requiredLessonsTotal: requiredLessons.length,
    optionalLessonsPassed,
    optionalLessonsTotal: optionalLessons.length,
    averageBestScore,
    bestScoreCount: bestScores.length,
    currentWeek: currentLesson ? lessonPlace(currentLesson).week : null,
    weeks,
    scores,
    courseProgressPercent:
      requiredLessons.length === 0
        ? 0
        : Math.round((requiredLessonsPassed / requiredLessons.length) * 100),
    toolsUnlocked,
    toolsTotal: eligibleTools.length,
    fieldTipsPracticed: unlockedTips.filter((tip) => practicedTipSet.has(tip.id)).length,
    fieldTipsUnlocked: unlockedTips.length,
    specPackPhasesCompleted,
    specPackPhasesTotal: SPEC_PACK_PHASES.length,
    recentlyUnlockedTools,
  };
};
