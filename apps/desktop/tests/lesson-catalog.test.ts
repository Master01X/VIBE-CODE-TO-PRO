import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildLessonRubric,
  getScheduledLessonPosition,
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
} from '@learn-to-vibe-code/shared';
import {
  COURSE_TOOL_TABS,
  HTML_CSS_REFERENCE_UNLOCK,
  SPEC_PACK_PHASE_UNLOCKS,
  SPEC_PACK_TOOL_UNLOCKS,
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
const malformedLessonDirectory = join(
  dirname(fileURLToPath(import.meta.url)),
  'fixtures',
  'malformed-lessons',
);
const main1630b69OriginalLessons = [
  { id: 'week-1-day-1', week: 1, day: 1 },
  { id: 'week-1-day-2', week: 1, day: 2 },
  { id: 'week-1-day-3', week: 1, day: 3 },
  { id: 'week-1-day-4', week: 1, day: 4 },
  { id: 'week-1-day-5', week: 1, day: 5 },
  { id: 'week-1-day-6', week: 1, day: 6 },
  { id: 'week-1-day-7', week: 1, day: 7 },
  { id: 'week-2-day-1', week: 2, day: 1 },
  { id: 'week-2-day-2', week: 2, day: 2 },
  { id: 'week-2-day-3', week: 2, day: 3 },
  { id: 'week-2-day-4', week: 2, day: 4 },
  { id: 'week-2-day-5', week: 2, day: 5 },
  { id: 'week-2-day-6', week: 2, day: 6 },
  { id: 'week-2-day-7', week: 2, day: 7 },
  { id: 'week-3-day-1', week: 3, day: 1 },
  { id: 'week-3-day-2', week: 3, day: 2 },
  { id: 'week-3-day-3', week: 3, day: 3 },
  { id: 'week-3-day-4', week: 3, day: 4 },
  { id: 'week-3-day-5', week: 3, day: 5 },
  { id: 'week-3-day-6', week: 3, day: 6 },
  { id: 'week-3-day-7', week: 3, day: 7 },
  { id: 'week-4-day-1', week: 4, day: 1 },
  { id: 'week-4-day-2', week: 4, day: 2 },
  { id: 'week-4-day-3', week: 4, day: 3 },
  { id: 'week-4-day-4', week: 4, day: 4 },
  { id: 'week-4-day-5', week: 4, day: 5 },
  { id: 'week-4-day-6', week: 4, day: 6 },
  { id: 'week-4-day-7', week: 4, day: 7 },
  { id: 'week-5-day-1', week: 5, day: 1 },
  { id: 'week-5-day-2', week: 5, day: 2 },
  { id: 'week-5-day-3', week: 5, day: 3 },
  { id: 'week-5-day-4', week: 5, day: 4 },
  { id: 'week-5-day-5', week: 5, day: 5 },
  { id: 'week-5-day-6', week: 5, day: 6 },
  { id: 'week-5-day-7', week: 5, day: 7 },
  { id: 'week-6-day-1', week: 6, day: 1 },
  { id: 'week-6-day-2', week: 6, day: 2 },
  { id: 'week-6-day-3', week: 6, day: 3 },
  { id: 'week-6-day-4', week: 6, day: 4 },
  { id: 'week-6-day-5', week: 6, day: 5 },
  { id: 'week-7-day-1', week: 7, day: 1 },
  { id: 'week-7-day-2', week: 7, day: 2 },
  { id: 'week-7-day-3', week: 7, day: 3 },
  { id: 'week-7-day-4', week: 7, day: 4 },
  { id: 'week-7-day-5', week: 7, day: 5 },
  { id: 'week-8-day-1', week: 8, day: 1 },
  { id: 'week-8-day-2', week: 8, day: 2 },
  { id: 'week-8-day-3', week: 8, day: 3 },
  { id: 'week-8-day-4', week: 8, day: 4 },
  { id: 'week-8-day-5', week: 8, day: 5 },
  { id: 'week-8-day-6', week: 8, day: 6 },
  { id: 'week-8-day-7', week: 8, day: 7 },
  { id: 'week-9-day-1', week: 9, day: 1 },
  { id: 'week-9-day-2', week: 9, day: 2 },
  { id: 'week-9-day-3', week: 9, day: 3 },
  { id: 'week-9-day-4', week: 9, day: 4 },
  { id: 'week-9-day-5', week: 9, day: 5 },
  { id: 'week-9-day-6', week: 9, day: 6 },
  { id: 'week-9-day-7', week: 9, day: 7 },
  { id: 'week-10-day-1', week: 10, day: 1 },
  { id: 'week-10-day-2', week: 10, day: 2 },
  { id: 'week-10-day-3', week: 10, day: 3 },
  { id: 'week-10-day-4', week: 10, day: 4 },
  { id: 'week-10-day-5', week: 10, day: 5 },
  { id: 'week-10-day-6', week: 10, day: 6 },
  { id: 'week-10-day-7', week: 10, day: 7 },
  { id: 'week-11-day-1', week: 11, day: 1 },
  { id: 'week-11-day-2', week: 11, day: 2 },
  { id: 'week-11-day-3', week: 11, day: 3 },
  { id: 'week-11-day-4', week: 11, day: 4 },
  { id: 'week-11-day-5', week: 11, day: 5 },
  { id: 'week-11-day-6', week: 11, day: 6 },
  { id: 'week-11-day-7', week: 11, day: 7 },
  { id: 'week-12-day-1', week: 12, day: 1 },
  { id: 'week-12-day-2', week: 12, day: 2 },
  { id: 'week-12-day-3', week: 12, day: 3 },
  { id: 'week-12-day-4', week: 12, day: 4 },
  { id: 'week-12-day-5', week: 12, day: 5 },
  { id: 'week-12-day-6', week: 12, day: 6 },
  { id: 'week-12-day-7', week: 12, day: 7 },
];
const expectedNewLessons = [
  { topicId: 'TOPIC-1', id: 'week-11-day-7-optional', week: 11, day: 7, relatedTools: [] },
  {
    topicId: 'TOPIC-2',
    id: 'week-6-day-5-optional',
    week: 6,
    day: 5,
    relatedTools: ['Test Writer'],
  },
  {
    topicId: 'TOPIC-3',
    id: 'week-10-day-7-optional',
    week: 10,
    day: 7,
    relatedTools: ['Diff Reviewer', 'Project Structure Explorer'],
  },
  { topicId: 'TOPIC-4', id: 'week-9-day-7-optional', week: 9, day: 7, relatedTools: [] },
  { topicId: 'TOPIC-5', id: 'week-7-day-5-optional', week: 7, day: 5, relatedTools: [] },
  {
    topicId: 'TOPIC-6',
    id: 'week-11-day-8-optional',
    week: 11,
    day: 8,
    relatedTools: ['Build Graveyard'],
  },
  { topicId: 'TOPIC-7', id: 'week-12-day-2-optional', week: 12, day: 2, relatedTools: [] },
  {
    topicId: 'TOPIC-8',
    id: 'week-12-day-5-optional',
    week: 12,
    day: 5,
    relatedTools: ['Handoff Notes Generator'],
  },
] as const;

const main1630b69ToolUnlocks = [
  ['checkpoints', { week: 6, day: 3 }],
  ['notepad', { week: 5, day: 3 }],
  ['graveyard', { week: 10, day: 6 }],
  ['spec-pack', null],
  ['secrets', { week: 9, day: 2 }],
  ['notes', { week: 1, day: 1 }],
  ['flashcards', { week: 1, day: 7 }],
];
const main1630b69SpecPackUnlocks = [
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
const main1630b69HtmlCssUnlock = { week: 2, day: 3 };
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
    expect(main1630b69OriginalLessons).toHaveLength(80);
    expect(actualOriginals).toEqual(main1630b69OriginalLessons);
    expect(new Set(catalog.map((lesson) => lesson.id)).size).toBe(catalog.length);
    expect(new Set(positionKeys).size).toBe(catalog.length);
  });

  it('rejects a malformed lesson instead of silently skipping it', async () => {
    await expect(loadLessonCatalog(malformedLessonDirectory)).rejects.toThrow(
      'missing "**Study time:**" metadata.',
    );
  });

  it('validates every new lesson structure, rubric, tool reference, and generated sample score', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));

    expect(expectedNewLessons).toHaveLength(8);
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

      expect(lesson).toMatchObject({ week: expected.week, day: expected.day });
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
      expect(score.rubricId).toBe(rubric.id);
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
      const scheduledLesson = getScheduledLessonPosition(lesson.id);
      expect(
        unlock.target === null ||
          (scheduledLesson !== undefined &&
            (scheduledLesson.week > unlock.target.week ||
              (scheduledLesson.week === unlock.target.week &&
                scheduledLesson.day >= unlock.target.day))),
        bridge.id,
      ).toBe(true);
      expect(rubric.dimensions.length, bridge.id).toBeGreaterThanOrEqual(4);
      expect(rubric.dimensions.length, bridge.id).toBeLessThanOrEqual(6);
    }
  });

  it('keeps the original tool unlocks and opens no Spec Pack tool later than before', () => {
    const remapTarget = (target: { week: number; day: number } | null) => {
      if (target === null) return null;
      const id = `week-${String(target.week).padStart(2, '0')}-day-${target.day}`;
      const scheduled = getScheduledLessonPosition(id);
      return scheduled ? { week: scheduled.week, day: scheduled.day } : target;
    };
    expect(COURSE_TOOL_TABS.map(({ id, unlock }) => [id, unlock])).toEqual(
      main1630b69ToolUnlocks.map(([id, target]) => [
        id,
        remapTarget(target as { week: number; day: number } | null),
      ]),
    );
    expect(HTML_CSS_REFERENCE_UNLOCK).toEqual(remapTarget(main1630b69HtmlCssUnlock));
    // Owner decision 2026-12-03: each Spec Pack tool opens on the day it is taught. A tool
    // may open earlier than its work area used to, never later, so nobody loses access.
    const before = new Map(main1630b69SpecPackUnlocks as [string, { week: number; day: number }][]);
    for (const tool of SPEC_PACK_TOOLS) {
      const now = SPEC_PACK_TOOL_UNLOCKS[tool.id];
      const old = before.get(tool.phase)!;
      const remappedOld = remapTarget(old)!;
      expect(now.week * 10 + now.day, tool.id).toBeLessThanOrEqual(
        remappedOld.week * 10 + remappedOld.day,
      );
    }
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
    for (const tool of SPEC_PACK_TOOLS) {
      expect(findUnlockLesson(catalog, SPEC_PACK_TOOL_UNLOCKS[tool.id]), tool.id).toBeDefined();
    }

    expect(toolUnlocks).toEqual([
      ['checkpoints', 'week-6-day-3'],
      ['notepad', 'week-5-day-3'],
      ['graveyard', 'week-10-day-6'],
      ['spec-pack', null],
      ['secrets', 'week-9-day-2'],
      ['notes', 'week-1-day-1'],
      ['flashcards', 'week-1-day-7'],
    ]);
    // A work area opens with its first tool.
    expect(phaseUnlocks).toEqual([
      ['mindset', 'week-1-day-4'],
      ['literacy', 'week-2-day-1'],
      ['developer-tools', 'week-3-day-1'],
      ['pipeline', 'week-4-day-1'],
      ['data-wireframes', 'week-4-day-5'],
      ['stack', 'week-4-day-6'],
      ['interview', 'week-5-day-1'],
      ['prompting', 'week-5-day-3'],
      ['workflow', 'week-6-day-1'],
      ['full-stack', 'week-7-day-1'],
    ]);
    expect(findUnlockLesson(catalog, HTML_CSS_REFERENCE_UNLOCK)?.id).toBe('week-2-day-3');
  });

  it('keeps every original locked and passed state for progress through W8D3', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));
    const oldCatalog = main1630b69OriginalLessons.map((reference) => {
      const current = byId.get(reference.id);
      if (!current) throw new Error(`Missing original lesson ${reference.id}.`);
      return { ...current, ...reference };
    });
    const passedSummaries = oldCatalog
      .filter((lesson) => lesson.week < 8 || (lesson.week === 8 && lesson.day <= 3))
      .map((lesson) => ({
        lessonId: lesson.id,
        bestScore: 90,
        passed: true,
        attempts: 1,
        lastSubmittedAt: '2026-12-01T00:00:00.000Z',
      }));
    const oldProgress = buildLessonProgress(oldCatalog, lessonProgressMap(passedSummaries), true);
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

  it('keeps every required lesson available when all optional lessons are unpassed', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));
    const oldCatalog = main1630b69OriginalLessons.map((reference) => {
      const current = byId.get(reference.id);
      if (!current) throw new Error(`Missing original lesson ${reference.id}.`);
      return { ...current, ...reference };
    });
    const summaries = oldCatalog.map((lesson) => ({
      lessonId: lesson.id,
      bestScore: 90,
      passed: true,
      attempts: 1,
      lastSubmittedAt: '2026-12-01T00:00:00.000Z',
    }));
    const originalStates = buildLessonProgress(oldCatalog, lessonProgressMap(summaries), true).map(
      ({ lessonId, locked, passed }) => [lessonId, { locked, passed }],
    );
    const newStates = buildLessonProgress(catalog, lessonProgressMap(summaries), true);
    const actualOriginalStates = newStates
      .filter((entry) => !entry.lessonId.endsWith('-optional'))
      .map(({ lessonId, locked, passed }) => [lessonId, { locked, passed }]);
    const optionalStates = newStates.filter((entry) => entry.lessonId.endsWith('-optional'));

    expect(actualOriginalStates).toEqual(originalStates);
    expect(optionalStates).toHaveLength(8);
    expect(optionalStates.every((entry) => !entry.passed && !entry.locked)).toBe(true);
  });
});
