import { WEEK_REVIEWS } from '../renderer/week-reviews.js';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  buildLessonRubric,
  getScheduledLessonPosition,
  getScheduledWeekLessonIds,
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  WEEKLY_TEST_CONCEPTS,
  WEEKLY_TEST_PARTS,
} from '@learn-to-vibe-code/shared';
import {
  COURSE_TOOL_TABS,
  SPEC_PACK_PHASE_UNLOCKS,
  SPEC_PACK_TOOL_LESSONS,
  SPEC_PACK_TOOL_UNLOCKS,
  findUnlockLesson,
  specPackToolsForLesson,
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
/** Required lessons added on the light weeks' free days (decision log, 2026-12-22). */
const addedRequiredLessons = [
  { id: 'week-2-day-8', week: 2, day: 8, place: { week: 4, day: 2 } },
  { id: 'week-2-day-9', week: 2, day: 9, place: { week: 4, day: 3 } },
  { id: 'week-5-day-8', week: 5, day: 8, place: { week: 10, day: 2 } },
  { id: 'week-5-day-9', week: 5, day: 9, place: { week: 10, day: 3 } },
  { id: 'week-5-day-10', week: 5, day: 10, place: { week: 10, day: 4 } },
  { id: 'week-5-day-11', week: 5, day: 11, place: { week: 10, day: 5 } },
  { id: 'week-7-day-6', week: 7, day: 6, place: { week: 12, day: 6 } },
  { id: 'week-9-day-8', week: 9, day: 8, place: { week: 16, day: 2 } },
  { id: 'week-9-day-9', week: 9, day: 9, place: { week: 16, day: 3 } },
];
const addedRequiredIds = new Set(addedRequiredLessons.map(({ id }) => id));

/** The Spec Pack lab built for each new lesson, by tool id. */
const labsOfAddedLessons: Readonly<Record<string, string>> = {
  'bug-hunt': 'week-2-day-8',
  'account-lockdown': 'week-2-day-9',
  'agent-gatekeeper': 'week-5-day-8',
  'check-runner': 'week-5-day-9',
  'pull-request-desk': 'week-5-day-10',
  'test-bench': 'week-5-day-11',
  'flaw-spotter': 'week-9-day-8',
  'privacy-desk': 'week-9-day-9',
  'app-organizer': 'week-7-day-6',
};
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
    const required = catalog
      .filter((lesson) => !lesson.id.endsWith('-optional'))
      .map(({ id, week, day }) => ({ id, week, day }));
    const actualOriginals = required.filter(({ id }) => !addedRequiredIds.has(id));
    const actualAdded = required.filter(({ id }) => addedRequiredIds.has(id));
    const positionKeys = catalog.map(
      (lesson) =>
        `${lesson.week}:${lesson.day}:${lesson.id.endsWith('-optional') ? 'optional' : 'required'}`,
    );

    expect(catalog).toHaveLength(97);
    expect(main1630b69OriginalLessons).toHaveLength(80);
    expect(actualOriginals).toEqual(main1630b69OriginalLessons);
    expect(actualAdded).toEqual(
      addedRequiredLessons.map(({ id, week, day }) => ({ id, week, day })),
    );
    expect(new Set(catalog.map((lesson) => lesson.id)).size).toBe(catalog.length);
    expect(new Set(positionKeys).size).toBe(catalog.length);
  });

  it('schedules each added lesson on its free day, with one required lesson per course day', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    for (const { id, place } of addedRequiredLessons) {
      expect(getScheduledLessonPosition(id), id).toEqual({ ...place, optional: false });
    }
    const requiredDays = catalog
      .map((lesson) => ({ id: lesson.id, place: getScheduledLessonPosition(lesson.id) }))
      .filter(({ place }) => place !== undefined && !place.optional)
      .map(({ place }) => `${place!.week}:${place!.day}`);
    expect(requiredDays).toHaveLength(90);
    expect(new Set(requiredDays).size).toBe(requiredDays.length);
    for (let week = 1; week <= 22; week += 1) {
      const days = requiredDays.filter((key) => key.startsWith(`${week}:`));
      expect(days.length, `week ${week}`).toBeGreaterThan(0);
      expect(days.length, `week ${week}`).toBeLessThanOrEqual(6);
    }
  });

  it('points every weekly test at real lessons of its own week, and covers each required one', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const ids = catalog.map(({ id }) => id);
    for (const [week, concepts] of Object.entries(WEEKLY_TEST_CONCEPTS)) {
      const inWeek = getScheduledWeekLessonIds(ids, Number(week));
      const { write, solve } = WEEKLY_TEST_PARTS[Number(week)]!;
      const topics = [...concepts, ...write, ...solve.topics];
      const tested = new Set(topics.flatMap(({ lessonIds }) => lessonIds));
      for (const id of tested) expect(inWeek, `Week ${week}: ${id}`).toContain(id);
      for (const id of inWeek)
        if (!getScheduledLessonPosition(id)!.optional) expect([...tested]).toContain(id);
    }
  });

  it('keeps reviews out of lessons, and gives each reviewed day a real lesson', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    for (const { id, title, sections } of catalog) {
      expect(title, id).not.toMatch(/^review\b|\bquiz\b/i);
      for (const section of sections)
        expect(section.title, id).not.toMatch(
          /in one page|full-week|quick review|integrating week|week \d+ milestone checklist/i,
        );
    }
    expect(Object.keys(WEEK_REVIEWS)).toEqual(Array.from({ length: 22 }, (_, i) => `${i + 1}`));
    for (const [week, review] of Object.entries(WEEK_REVIEWS)) {
      const { recap, ideas, quiz, checks, solid, reread } = review;
      const days = getScheduledWeekLessonIds(
        catalog.map(({ id }) => id),
        Number(week),
      )
        .map((id) => getScheduledLessonPosition(id)!)
        .filter(({ optional }) => !optional)
        .map(({ day }) => day);
      const name = `Week ${week}`;
      const one = days.length === 1;
      // One recap entry per day; a week with one lesson gives its main points instead.
      const recapDays = recap.map(({ day }) => day);
      expect(one ? [...new Set(recapDays)] : recapDays, name).toEqual(days);
      if (one) expect(recap.length, name).toBeGreaterThanOrEqual(5);
      for (const { day } of [...quiz, ...checks]) if (day) expect(days, name).toContain(day);
      // Every review has the depth of the first weeks, and covers each of its days.
      expect(ideas.length, name).toBeGreaterThanOrEqual(5);
      expect(quiz.length, name).toBeGreaterThanOrEqual(one ? 12 : 13);
      expect(checks.length, name).toBeGreaterThanOrEqual(6);
      for (const day of days)
        expect(quiz.filter((question) => question.day === day).length, name).toBeGreaterThan(0);
      expect(reread, name).toBeLessThan(solid);
      expect(solid, name).toBeLessThan(quiz.length);
      // The page tells entries apart by their text.
      for (const texts of [
        recap.map(({ title }) => title),
        ideas,
        quiz.map(({ ask }) => ask),
        checks.map(({ text }) => text),
      ])
        expect(new Set(texts).size, name).toBe(texts.length);
    }
  });

  it('gives each added lesson the full lesson format and a worked solution', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    for (const { id } of [...addedRequiredLessons, { id: 'week-6-day-5-optional' }]) {
      const lesson = catalog.find((item) => item.id === id)!;
      const titles = lesson.sections.map((section) => section.title);
      expect(lesson.estimatedMinutes, id).toBe(90);
      expect(lesson.learningObjectives.length, id).toBeGreaterThanOrEqual(5);
      expect(titles, id).toContain('Safety and boundaries');
      expect(titles.filter((title) => /^\d+\./.test(title)).length, id).toBeGreaterThanOrEqual(5);
      expect(
        titles.some((title) => /^key terms/i.test(title)),
        id,
      ).toBe(true);
      expect(
        titles.some((title) => /^practice \/ exercise \(≈35 min\)/i.test(title)),
        id,
      ).toBe(true);
      expect(
        lesson.sections.some(
          (section) => section.kind === 'practice' && /final checklist/i.test(section.markdown),
        ),
        id,
      ).toBe(true);
      expect(lesson.quizQuestions?.length, id).toBe(7);
      expect(titles, id).toContain('Your notes template');
      expect(lesson.nextLesson, id).toBeDefined();
      expect(
        lesson.sections.filter((section) => section.kind === 'notes').map(({ title }) => title),
        id,
      ).toEqual(['Your notes template']);
      const [, week, day] = /^week-(\d+)-(day-\d+(?:-optional)?)$/.exec(id)!;
      await expect(
        readFile(
          join(lessonDirectory, '..', 'solutions', `week-${week!.padStart(2, '0')}`, `${day}.md`),
        ),
        id,
      ).resolves.toBeDefined();
    }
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
    // Owner decision 2026-12-03: each Spec Pack tool opens on the day it is taught. A tool
    // may open earlier than its work area used to, never later, so nobody loses access.
    const before = new Map(main1630b69SpecPackUnlocks as [string, { week: number; day: number }][]);
    // Tools added with the new lessons take no access from anyone: each opens on the day its own
    // lesson teaches it (checked below), even when that is later than its area opens.
    for (const tool of SPEC_PACK_TOOLS.filter(({ id }) => !(id in labsOfAddedLessons))) {
      const now = SPEC_PACK_TOOL_UNLOCKS[tool.id];
      const old = before.get(tool.phase)!;
      const remappedOld = remapTarget(old)!;
      expect(now.week * 10 + now.day, tool.id).toBeLessThanOrEqual(
        remappedOld.week * 10 + remappedOld.day,
      );
    }
  });

  it('opens each lab of a new lesson on the day that lesson is taught', () => {
    for (const [toolId, lessonId] of Object.entries(labsOfAddedLessons)) {
      const lesson = addedRequiredLessons.find(({ id }) => id === lessonId)!;
      const unlock = SPEC_PACK_TOOL_UNLOCKS[toolId as keyof typeof SPEC_PACK_TOOL_UNLOCKS];
      expect({ week: unlock.week, day: unlock.day }, toolId).toEqual(lesson.place);
    }
  });

  it('names every Spec Pack tool in the practice of the lesson that teaches it', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const missing = SPEC_PACK_TOOLS.filter((tool) => {
      const target = SPEC_PACK_TOOL_LESSONS[tool.id];
      const id = findUnlockLesson(catalog, target)?.id;
      const practice = catalog
        .find((lesson) => lesson.id === id)
        ?.sections.filter(({ kind }) => kind === 'practice')
        .map(({ markdown }) => markdown)
        .join(' ');
      return !practice?.includes(tool.title);
    }).map(({ title }) => title);

    expect(missing).toEqual([]);
  });

  it('never sends a learner to a tool that opens in a later lesson', async () => {
    const catalog = await loadLessonCatalog(lessonDirectory);
    const early = catalog.flatMap((lesson) => {
      const place = getScheduledLessonPosition(lesson.id)!;
      return specPackToolsForLesson(lesson)
        .filter((toolId) => {
          const unlock = SPEC_PACK_TOOL_UNLOCKS[toolId];
          return unlock.week * 10 + unlock.day > place.week * 10 + place.day;
        })
        .map((toolId) => `${lesson.id}: ${toolId}`);
    });

    expect(early).toEqual([]);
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
      // Before Week 9 Day 1 (week-5-day-1), which needs the project review passed.
      ['interview', 'week-4-day-7'],
      ['prompting', 'week-5-day-3'],
      ['workflow', 'week-6-day-1'],
      ['full-stack', 'week-7-day-1'],
      ['security', 'week-9-day-8'],
    ]);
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
      .filter((entry) => !addedRequiredIds.has(entry.lessonId))
      .map(({ lessonId, locked, passed }) => [lessonId, { locked, passed }]);
    const optionalStates = newStates.filter(
      (entry) => entry.lessonId.endsWith('-optional') && entry.lessonId !== 'week-6-day-5-optional',
    );
    const lockedNewLessons = newStates
      .filter(
        (entry) =>
          addedRequiredIds.has(entry.lessonId) || entry.lessonId === 'week-6-day-5-optional',
      )
      .map(({ lessonId, locked, passed }) => [lessonId, { locked, passed }]);

    // Every lesson a learner already passed stays passed and open.
    expect(actualOriginalStates).toEqual(originalStates);
    expect(optionalStates).toHaveLength(7);
    expect(optionalStates.every((entry) => !entry.passed && !entry.locked)).toBe(true);
    // The new required lessons open one after another, from the passed lesson before each run.
    expect(lockedNewLessons).toEqual([
      ['week-2-day-8', { locked: false, passed: false }],
      ['week-2-day-9', { locked: true, passed: false }],
      ['week-5-day-8', { locked: false, passed: false }],
      ['week-5-day-9', { locked: true, passed: false }],
      ['week-5-day-10', { locked: true, passed: false }],
      ['week-5-day-11', { locked: true, passed: false }],
      ['week-6-day-5-optional', { locked: false, passed: false }],
      ['week-7-day-6', { locked: false, passed: false }],
      ['week-9-day-8', { locked: false, passed: false }],
      ['week-9-day-9', { locked: true, passed: false }],
    ]);
  });
});
