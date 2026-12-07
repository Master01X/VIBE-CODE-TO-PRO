import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LessonScoreSummary, MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { CurriculumScreen } from './CurriculumScreen.js';
import { buildLessonProgress, lessonProgressMap } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const catalog: MarkdownLessonCatalogEntry[] = [
  {
    id: 'week-1-day-1',
    week: 1,
    day: 1,
    title: 'First day',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-2',
    week: 1,
    day: 2,
    title: 'Second day',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-2-optional',
    week: 1,
    day: 2,
    title: 'Optional practice',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-2-day-3',
    week: 2,
    day: 3,
    title: 'HTML, CSS, and JavaScript as Structure, Style, and Behavior',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
  {
    id: 'week-4-day-1',
    week: 4,
    day: 1,
    title: 'From Idea to a Testable First Spec',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
  {
    id: 'week-5-day-5',
    week: 5,
    day: 5,
    title: 'Building a Personal Reusable Prompt Library',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
];

const renderCurriculum = (
  lessonProgress: LessonWorkspaceModel['lessonProgress'] = [],
  selectedLessonId: string | null = 'week-1-day-1',
  previewHtmlCssCourse = false,
): string => {
  const workspace: LessonWorkspaceModel = {
    catalog,
    catalogStatus: 'ready',
    selectedLessonId,
    lesson: null,
    playerState: null,
    loadStatus: 'ready',
    loadError: null,
    saveStatus: 'idle',
    saveError: null,
    updatedAt: null,
    checkpointCount: 0,
    checkpoints: [],
    checkpointError: null,
    lessonProgress,
    specPackContent: null,
    lessonProgressStatus: 'ready',
    lessonProgressError: null,
    refreshLessonProgress: vi.fn(),
    selectLesson: vi.fn(async () => true),
    retryCatalog: vi.fn(),
    updatePlayerState: vi.fn(),
    saveNow: vi.fn(async () => true),
    createCheckpoint: vi.fn(async () => true),
    restoreCheckpoint: vi.fn(async () => true),
  };

  return renderToStaticMarkup(
    <CurriculumScreen
      workspace={workspace}
      selectedPhase={null}
      onOpenWorkspace={vi.fn()}
      onOpenSettings={vi.fn()}
      previewHtmlCssCourse={previewHtmlCssCourse}
    />,
  );
};

const lessonButton = (markup: string, label: string): string =>
  markup
    .split('<button')
    .map((part) => part.slice(0, part.indexOf('>') + 1))
    .find((button) => button.includes(`aria-label="${label}"`)) ?? '';

describe('Curriculum screen lesson access', () => {
  it('shows the 22-week course as one card per week, grouped under phase headings', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('22-week course');
    expect(markup).not.toContain('Weekly review and mandatory tests');
    // One card per scheduled week: lessons of different weeks are never mixed in one card.
    for (let week = 1; week <= 22; week += 1)
      expect(markup.match(new RegExp(`<section[^>]*aria-label="Week ${week}"`, 'g'))).toHaveLength(
        1,
      );
    expect(markup).toContain('id="phase-1"');
    expect(markup).toContain('Phase 1 · Mindset');
    expect(markup).not.toContain('Scheduled weeks');
    // Every week card is open and lists its topics: no Open week / Hide lessons toggle.
    expect(markup).not.toContain('Open week');
    expect(markup).not.toContain('Hide lessons');
    for (let week = 1; week <= 22; week += 1)
      expect(markup).toContain(`Week ${week} review and test`);
    // Day labels follow the 22-week schedule, not the old 12-week numbering.
    expect(markup).not.toMatch(/W\d+ · D\d/);
  });

  it('keeps each bonus field tip locked until its related lesson is passed', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('Bonus · Field tips');
    expect(markup).toContain('0 of 15 taught · add your own');
    expect(markup).toContain('aria-expanded="false"');
    // The closed card lists every tip; untaught ones say so and cannot be opened.
    expect(markup.match(/Not yet taught/g)).toHaveLength(15);
  });

  it('shows the bonus course as a square card listing its lessons', () => {
    const markup = renderCurriculum();
    const card = markup.slice(markup.indexOf('id="bonus-html-css"'));
    expect(card).toContain('curriculum-square');
    for (let lesson = 1; lesson <= 11; lesson += 1)
      expect(card).toContain(`aria-label="Lesson ${lesson} · `);
  });

  it('unlocks only the bonus field tips covered by a passed lesson', () => {
    const markup = renderCurriculum([
      {
        lessonId: 'week-5-day-5',
        locked: false,
        passed: true,
        bestScore: 80,
        attempts: 1,
        note: 'Passed with 80 / 100.',
      },
    ]);

    expect(markup).toContain('1 of 15 taught · add your own');
    expect(markup).toContain('Open tips');
    expect(markup).not.toContain('field-tips-layout');
  });

  it('groups the bonus course and field tips under one Bonus resources section after the phase grid', () => {
    const markup = renderCurriculum();
    const phaseGridStart = markup.indexOf('class="curriculum-phase-list"');
    const bonusGroupStart = markup.indexOf('class="curriculum-bonus-group"');
    const phaseGrid = markup.slice(phaseGridStart, bonusGroupStart);
    const bonusGroup = markup.slice(bonusGroupStart);

    expect(phaseGridStart).toBeGreaterThan(-1);
    expect(bonusGroupStart).toBeGreaterThan(phaseGridStart);
    expect(bonusGroup).toContain('Bonus resources');
    expect(bonusGroup).toContain('Bonus · HTML &amp; CSS field guide');
    expect(bonusGroup).toContain('Bonus · Field tips');
    expect(phaseGrid).not.toContain('Bonus course');
    expect(phaseGrid).not.toContain('Field tips');
  });

  it('keeps the HTML and CSS bonus course locked until Week 2 Day 3 is passed', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('Bonus · HTML &amp; CSS field guide');
    expect(markup).toContain('3 units · 11 lessons');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('Locked');
    expect(markup).toContain('Open course');
    expect(markup).not.toContain('14 practical building blocks');
  });

  it('opens the HTML and CSS reference and prompt guide after the unlock lesson passes', () => {
    const markup = renderCurriculum(
      [
        {
          lessonId: 'week-2-day-3',
          locked: false,
          passed: true,
          bestScore: 80,
          attempts: 1,
          note: 'Passed with 80 / 100.',
        },
      ],
      'week-1-day-1',
      true,
    );

    expect(markup).toContain('3 units · 11 lessons');
    expect(markup).toContain('Unit 1 · HTML building blocks');
    expect(markup).toContain('Lesson 1 · Page layout');
    expect(markup).toContain('Unit 2 · CSS styling');
    expect(markup).toContain('Unit 3 · Prompting styling agents');
    expect(markup).toContain('11 lessons');
  });

  it('opens the HTML and CSS course in preview mode without changing lesson progress', () => {
    const markup = renderCurriculum([], 'week-1-day-1', true);

    expect(markup).toContain('3 units · 11 lessons');
    expect(markup).not.toContain('Bonus course · HTML &amp; CSS style field guide locked');
  });

  it('keeps the HTML and CSS course separate from field tips and the Prompt Notepad', () => {
    const markup = renderCurriculum([], 'week-1-day-1', true);
    const courseSection = markup.indexOf('aria-label="HTML and CSS bonus course"');
    const fieldTipsSection = markup.indexOf('aria-label="Field tips"');

    expect(courseSection).toBeGreaterThan(-1);
    expect(fieldTipsSection).toBeGreaterThan(courseSection);
    expect(markup).toContain('Bonus · Field tips');
    expect(markup).not.toContain('bonus-html-css-field-tips');
  });

  it('keeps the first course day available while locking later days', () => {
    const markup = renderCurriculum();

    expect(lessonButton(markup, 'Day 1 · First day')).not.toContain('disabled=""');
    expect(lessonButton(markup, 'Day 2 · Second day')).toContain('disabled=""');
    expect(lessonButton(markup, 'Day 2 · Optional · Optional practice')).toContain('disabled=""');
  });

  it('unlocks the current day when its prerequisite passes, even before the current day passes', () => {
    const previousDay: LessonScoreSummary = {
      lessonId: 'week-1-day-1',
      bestScore: 80,
      passed: true,
      attempts: 1,
      lastSubmittedAt: '2026-11-17T10:00:00.000Z',
    };
    const progress = buildLessonProgress(catalog, lessonProgressMap([previousDay]));
    const markup = renderCurriculum(progress, 'week-1-day-2');
    const currentLessonButton = lessonButton(markup, 'Day 2 · Second day');

    expect(currentLessonButton).not.toContain('disabled=""');
    expect(currentLessonButton).toContain('aria-current="true"');
  });
});
