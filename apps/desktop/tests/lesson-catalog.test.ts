import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildLessonRubric, SPEC_PACK_PHASES, SPEC_PACK_TOOLS } from '@learn-to-vibe-code/shared';
import {
  COURSE_TOOL_TABS,
  HTML_CSS_REFERENCE_UNLOCK,
  SPEC_PACK_PHASE_UNLOCKS,
  findUnlockLesson,
} from '../renderer/course-resource-unlocks.js';
import { buildLessonProgress, lessonProgressMap } from '../renderer/lesson-progress.js';
import { loadLessonCatalog } from '../main/lesson-content.js';

const lessonDirectory = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'packages',
  'content',
  'lessons',
);
const baselineDaysByWeek = [7, 7, 7, 7, 7, 5, 5, 7, 7, 7, 7, 7] as const;
const originalLessons = baselineDaysByWeek.flatMap((days, weekIndex) =>
  Array.from({ length: days }, (_, dayIndex) => ({
    id: `week-${weekIndex + 1}-day-${dayIndex + 1}`,
    week: weekIndex + 1,
    day: dayIndex + 1,
  })),
);
const expectedNewLessons = [
  { id: 'week-11-day-7-optional', relatedTools: [] },
  { id: 'week-6-day-5-optional', relatedTools: ['Test Writer'] },
  {
    id: 'week-10-day-7-optional',
    relatedTools: ['Diff Reviewer', 'Project Structure Explorer'],
  },
  { id: 'week-9-day-7-optional', relatedTools: [] },
  { id: 'week-7-day-5-optional', relatedTools: [] },
  { id: 'week-11-day-8-optional', relatedTools: ['Build Graveyard'] },
  { id: 'week-12-day-2-optional', relatedTools: [] },
  { id: 'week-12-day-5-optional', relatedTools: ['Handoff Notes Generator'] },
] as const;

const expectedToolUnlocks = [
  ['checkpoints', { week: 6, day: 3 }],
  ['notepad', { week: 5, day: 3 }],
  ['graveyard', { week: 10, day: 6 }],
  ['spec-pack', null],
  ['secrets', { week: 9, day: 2 }],
  ['notes', { week: 1, day: 1 }],
  ['flashcards', { week: 1, day: 7 }],
  ['progress', null],
  ['field-tips', null],
];
const expectedSpecPackUnlocks = [
  ['mindset', { week: 1, day: 7 }],
  ['literacy', { week: 3, day: 7 }],
  ['developer-tools', { week: 3, day: 7 }],
  ['pipeline', { week: 4, day: 7 }],
  ['data-wireframes', { week: 4, day: 7 }],
  ['stack', { week: 4, day: 7 }],
  ['interview', { week: 5, day: 2 }],
  ['prompting', { week: 5, day: 7 }],
  ['workflow', { week: 6, day: 5 }],
  ['full-stack', { week: 8, day: 7 }],
];
const approvedBridges = [
  { id: 'BRIDGE-1', lessonId: 'week-5-day-3', tool: 'Prompt Notepad' },
  { id: 'BRIDGE-2', lessonId: 'week-1-day-7', tool: 'Assumption Hunter' },
  { id: 'BRIDGE-3', lessonId: 'week-1-day-7', tool: 'Hallucination Spotter' },
  { id: 'BRIDGE-4', lessonId: 'week-1-day-7', tool: 'Manifesto Editor' },
  { id: 'BRIDGE-5', lessonId: 'week-3-day-7', tool: 'Git Playground' },
  { id: 'BRIDGE-6', lessonId: 'week-3-day-7', tool: 'Debug Lab' },
  { id: 'BRIDGE-7', lessonId: 'week-3-day-7', tool: 'Data and API Lab' },
  { id: 'BRIDGE-8', lessonId: 'week-6-day-3', tool: 'Checkpoint history' },
  { id: 'BRIDGE-9', lessonId: 'week-6-day-5', tool: 'Build Loop Tracker' },
  { id: 'BRIDGE-10', lessonId: 'week-6-day-5', tool: 'Diff Reviewer' },
  { id: 'BRIDGE-11', lessonId: 'week-6-day-5', tool: 'Handoff Notes Generator' },
  { id: 'BRIDGE-12', lessonId: 'week-6-day-5', tool: 'Test Writer' },
  { id: 'BRIDGE-13', lessonId: 'week-9-day-2', tool: 'Secrets Scanner' },
  { id: 'BRIDGE-14', lessonId: 'week-5-day-2', tool: 'Spec Pack' },
  { id: 'BRIDGE-15', lessonId: 'week-8-day-7', tool: 'Full-stack design' },
] as const;

const unlockForBridgeTool = (toolTitle: string) => {
  const toolTab = COURSE_TOOL_TABS.find((tool) => tool.label === toolTitle);
  if (toolTab) return { found: true, target: toolTab.unlock };

  const specPackTool = SPEC_PACK_TOOLS.find((tool) => tool.title === toolTitle);
  if (specPackTool) {
    return { found: true, target: SPEC_PACK_PHASE_UNLOCKS[specPackTool.phase] };
  }

  const specPackPhase = SPEC_PACK_PHASES.find((phase) => phase.label === toolTitle);
  if (specPackPhase) {
    return { found: true, target: SPEC_PACK_PHASE_UNLOCKS[specPackPhase.id] };
  }

  return { found: false, target: null };
};

const fakeScore = (sample: string, rubric: ReturnType<typeof buildLessonRubric>) => ({
  rubricId: rubric.id,
  dimensions: rubric.dimensions.map((dimension) => ({
    id: dimension.id,
    score: sample.trim() ? 80 : 0,
    evidence: `Synthetic sample assessed for ${dimension.name}.`,
  })),
});

describe('real lesson catalog', () => {
  it('loads all originals and approved lessons with unique IDs and typed positions', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const actualOriginals = catalog
      .filter((lesson) => !lesson.id.endsWith('-optional'))
      .map(({ id, week, day }) => ({ id, week, day }));
    const positionKeys = catalog.map(
      (lesson) =>
        `${lesson.week}:${lesson.day}:${lesson.id.endsWith('-optional') ? 'optional' : 'required'}`,
    );

    expect(catalog).toHaveLength(88);
    expect(actualOriginals).toEqual(originalLessons);
    expect(new Set(catalog.map((lesson) => lesson.id)).size).toBe(catalog.length);
    expect(new Set(positionKeys).size).toBe(catalog.length);
  });

  it('validates every new lesson structure, rubric, tool reference, and generated sample score', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));

    for (const expected of expectedNewLessons) {
      const lesson = byId.get(expected.id);
      expect(lesson, expected.id).toBeDefined();
      if (!lesson) continue;

      const sectionTitles = lesson.sections.map((section) => section.title);
      const markdown = lesson.sections.map((section) => section.markdown).join('\n');
      const rubric = buildLessonRubric(lesson);
      const sample = lesson.learningObjectives
        .map((objective, index) => `${index + 1}. ${objective}`)
        .join('\n');
      const score = fakeScore(sample, rubric);

      expect(lesson.estimatedMinutes).toBeGreaterThanOrEqual(60);
      expect(lesson.estimatedMinutes).toBeLessThanOrEqual(90);
      expect(sectionTitles.some((title) => /^what you'll learn today$/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^worked example$/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^key terms/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^practice/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^quiz/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^your notes template$/i.test(title))).toBe(true);
      expect(sectionTitles.some((title) => /^\d+\./.test(title))).toBe(true);
      expect(lesson.nextLesson).toBeDefined();
      expect(rubric.dimensions.length).toBeGreaterThanOrEqual(4);
      expect(rubric.dimensions.length).toBeLessThanOrEqual(6);
      expect(score.dimensions.map((dimension) => dimension.id)).toEqual(
        rubric.dimensions.map((dimension) => dimension.id),
      );
      expect(score.dimensions.every((dimension) => dimension.score >= 70)).toBe(true);
      for (const tool of expected.relatedTools) expect(markdown).toContain(tool);
    }
  });

  it('includes every approved bridge with an exact label unlocked by that lesson', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));

    expect(approvedBridges).toHaveLength(15);
    for (const bridge of approvedBridges) {
      const lesson = byId.get(bridge.lessonId);
      expect(lesson, bridge.id).toBeDefined();
      if (!lesson) continue;

      const markdown = lesson.sections.map((section) => section.markdown).join('\n');
      const unlock = unlockForBridgeTool(bridge.tool);
      const rubric = buildLessonRubric(lesson);

      expect(markdown, bridge.id).toContain(bridge.tool);
      expect(unlock.found, bridge.id).toBe(true);
      expect(
        unlock.target === null ||
          lesson.week > unlock.target.week ||
          (lesson.week === unlock.target.week && lesson.day >= unlock.target.day),
        bridge.id,
      ).toBe(true);
      expect(rubric.dimensions.length, bridge.id).toBeGreaterThanOrEqual(4);
      expect(rubric.dimensions.length, bridge.id).toBeLessThanOrEqual(6);
    }
  });

  it('keeps the original tool and Spec Pack unlock references unchanged', () => {
    expect(COURSE_TOOL_TABS.map(({ id, unlock }) => [id, unlock])).toEqual(expectedToolUnlocks);
    expect(Object.entries(SPEC_PACK_PHASE_UNLOCKS)).toEqual(expectedSpecPackUnlocks);
    expect(HTML_CSS_REFERENCE_UNLOCK).toEqual({ week: 2, day: 3 });
  });

  it('resolves every original unlock coordinate to its required lesson', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const toolUnlocks = COURSE_TOOL_TABS.map(({ id, unlock }) => [
      id,
      unlock === null ? null : (findUnlockLesson(catalog, unlock)?.id ?? null),
    ]);
    const phaseUnlocks = SPEC_PACK_PHASES.map(({ id }) => [
      id,
      findUnlockLesson(catalog, SPEC_PACK_PHASE_UNLOCKS[id])?.id ?? null,
    ]);

    expect(toolUnlocks).toEqual([
      ['checkpoints', 'week-6-day-3'],
      ['notepad', 'week-5-day-3'],
      ['graveyard', 'week-10-day-6'],
      ['spec-pack', null],
      ['secrets', 'week-9-day-2'],
      ['notes', 'week-1-day-1'],
      ['flashcards', 'week-1-day-7'],
      ['progress', null],
      ['field-tips', null],
    ]);
    expect(phaseUnlocks).toEqual([
      ['mindset', 'week-1-day-7'],
      ['literacy', 'week-3-day-7'],
      ['developer-tools', 'week-3-day-7'],
      ['pipeline', 'week-4-day-7'],
      ['data-wireframes', 'week-4-day-7'],
      ['stack', 'week-4-day-7'],
      ['interview', 'week-5-day-2'],
      ['prompting', 'week-5-day-7'],
      ['workflow', 'week-6-day-5'],
      ['full-stack', 'week-8-day-7'],
    ]);
    expect(findUnlockLesson(catalog, HTML_CSS_REFERENCE_UNLOCK)?.id).toBe('week-2-day-3');
  });

  it('keeps every original locked and passed state for progress through W8D3', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const originals = catalog.filter((lesson) => !lesson.id.endsWith('-optional'));
    const passedSummaries = originals
      .filter((lesson) => lesson.week < 8 || (lesson.week === 8 && lesson.day <= 3))
      .map((lesson) => ({
        lessonId: lesson.id,
        bestScore: 90,
        passed: true,
        attempts: 1,
        lastSubmittedAt: '2026-12-01T00:00:00.000Z',
      }));
    const oldProgress = buildLessonProgress(originals, lessonProgressMap(passedSummaries), true);
    const newProgress = buildLessonProgress(catalog, lessonProgressMap(passedSummaries), true);
    const expectedStates = new Map(
      oldProgress.map(({ lessonId, locked, passed }) => [lessonId, { locked, passed }]),
    );

    expect(
      newProgress
        .filter((entry) => expectedStates.has(entry.lessonId))
        .map(({ lessonId, locked, passed }) => [lessonId, { locked, passed }]),
    ).toEqual([...expectedStates.entries()]);
  });
});
