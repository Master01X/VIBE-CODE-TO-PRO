import { describe, expect, it } from 'vitest';
import { SPEC_PACK_TOOLS, type SpecPackContent } from '@learn-to-vibe-code/shared';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import type { LessonProgressEntry } from './lesson-progress.js';
import { deriveHomeDashboardStats } from './home-dashboard.js';

const makeLesson = (week: number, day: number, optional = false): MarkdownLessonCatalogEntry => ({
  id: `week-${week}-day-${day}${optional ? '-optional' : ''}`,
  week,
  day,
  title: `Lesson ${week}-${day}${optional ? ' optional' : ''}`,
  estimatedMinutes: 30,
  learningObjectives: [],
});

const makeProgress = (
  lesson: MarkdownLessonCatalogEntry,
  overrides: Partial<LessonProgressEntry> = {},
): LessonProgressEntry => ({
  lessonId: lesson.id,
  locked: false,
  passed: false,
  bestScore: null,
  attempts: 0,
  note: '',
  ...overrides,
});

const completedSpecPack: SpecPackContent = {
  projectName: 'Local project',
  toolSessions: {
    ...Object.fromEntries(SPEC_PACK_TOOLS.map(({ id }) => [id, { result: 'Saved work.' }])),
    'spec-pack-review': { result: 'Review passed.', passedAt: '2026-12-01T10:00:00.000Z' },
  },
  outputs: {
    pipelineSheet: 'Problem and audience.',
    prd: 'A project brief.',
    storiesAndFlow: 'User stories.',
    mvpList: 'A prioritized MVP.',
    schemaSql: 'CREATE TABLE entries;',
    architecture: 'A local-first design.',
    wireframes: 'A screen map.',
    interview: 'Interview findings.',
  },
};

const derive = (
  catalog: readonly MarkdownLessonCatalogEntry[],
  lessonProgress: readonly LessonProgressEntry[],
  selectedLessonId: string | null = null,
  completedTipIds: readonly string[] = [],
  specPackContent: SpecPackContent | null = null,
) =>
  deriveHomeDashboardStats({
    catalog,
    lessonProgress,
    selectedLessonId,
    completedTipIds,
    specPackContent,
  });

describe('deriveHomeDashboardStats', () => {
  it('returns useful zero values for a new learner', () => {
    const stats = derive([], []);

    expect(stats).toMatchObject({
      currentLesson: null,
      nextLessons: [],
      requiredLessonsPassed: 0,
      requiredLessonsTotal: 0,
      optionalLessonsPassed: 0,
      optionalLessonsTotal: 0,
      averageBestScore: null,
      currentWeek: null,
      courseProgressPercent: 0,
      toolsUnlocked: 0,
      toolsTotal: 6,
      fieldTipsPracticed: 0,
      fieldTipsUnlocked: 0,
      specPackPhasesCompleted: 0,
      specPackPhasesTotal: 10,
      recentlyUnlockedTools: [],
      weeks: [],
      scores: [],
    });
  });

  it('separates optional lessons and derives partial scores and week progress', () => {
    const dayOne = makeLesson(1, 1);
    const dayTwo = makeLesson(1, 2);
    const optional = makeLesson(1, 2, true);
    const dayThree = makeLesson(2, 1);
    const stats = derive(
      [dayOne, dayTwo, optional, dayThree],
      [
        makeProgress(dayOne, { passed: true, bestScore: 80, attempts: 1 }),
        makeProgress(dayTwo, { bestScore: 60, attempts: 2 }),
        makeProgress(optional, { passed: true, bestScore: 100, attempts: 1 }),
        makeProgress(dayThree, { locked: true }),
      ],
      dayTwo.id,
      ['acceptance-criteria'],
    );

    expect(stats).toMatchObject({
      currentLesson: dayTwo,
      nextLessons: [dayTwo],
      requiredLessonsPassed: 1,
      requiredLessonsTotal: 3,
      optionalLessonsPassed: 1,
      optionalLessonsTotal: 1,
      averageBestScore: 80,
      bestScoreCount: 3,
      currentWeek: 1,
      courseProgressPercent: 33,
      toolsUnlocked: 1,
      fieldTipsPracticed: 0,
      fieldTipsUnlocked: 0,
      recentlyUnlockedTools: [{ tab: 'notes', label: 'Notebook', week: 1, day: 1 }],
    });
    expect(stats.weeks).toEqual([
      {
        week: 1,
        requiredPassed: 1,
        requiredRemaining: 1,
        optionalPassed: 1,
        optionalRemaining: 0,
      },
      {
        week: 2,
        requiredPassed: 0,
        requiredRemaining: 1,
        optionalPassed: 0,
        optionalRemaining: 0,
      },
    ]);
    expect(stats.scores.map(({ lessonId }) => lessonId)).toEqual([dayOne.id, optional.id]);
  });

  it('counts completed optional lessons, unlocked practices, available tools, and Spec Pack phases', () => {
    const targets = [
      makeLesson(1, 1),
      makeLesson(1, 7),
      makeLesson(4, 1),
      makeLesson(5, 3),
      makeLesson(6, 3),
      makeLesson(9, 2),
      makeLesson(10, 6),
      makeLesson(10, 6, true),
    ];
    const stats = derive(
      targets,
      targets.map((lesson) => makeProgress(lesson, { passed: true, bestScore: 100, attempts: 1 })),
      null,
      ['acceptance-criteria'],
      completedSpecPack,
    );

    expect(stats).toMatchObject({
      requiredLessonsPassed: 7,
      requiredLessonsTotal: 7,
      optionalLessonsPassed: 1,
      optionalLessonsTotal: 1,
      courseProgressPercent: 100,
      toolsUnlocked: 6,
      fieldTipsPracticed: 1,
      fieldTipsUnlocked: 5,
      specPackPhasesCompleted: 10,
      specPackPhasesTotal: 10,
    });
    expect(stats.recentlyUnlockedTools).toHaveLength(4);
    expect(stats.recentlyUnlockedTools[0]).toMatchObject({ tab: 'graveyard', week: 17, day: 6 });
  });
});
