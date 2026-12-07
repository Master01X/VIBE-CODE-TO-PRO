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
  it('uses one 22-week phase-card structure with scheduled week groups and reviews', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('22-week course');
    expect(markup).not.toContain('Weekly review and mandatory tests');
    expect(markup).toContain('Scheduled weeks 1–2');
    expect(markup).toContain('Week 1');
    expect(markup).toContain('Week 2');
    expect(markup).toContain('Week 1 review and test');
    expect(markup).toContain('Week 2 review and test');
  });

  it('keeps each bonus field tip locked until its related lesson is passed', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('Bonus · Field tips');
    expect(markup).toContain('0 of 15 tips unlocked · 0 practiced');
    expect(markup).toContain('Unlocks after Week 5 Day 5');
    expect(markup).toContain('Keep a prompt notepad, locked until Week 5 Day 5 is passed');
    expect(markup).toContain('Pass Week 5 Day 5:');
    expect(markup).toContain('Write prompts before sending them');
    expect(markup).toContain(
      'Write a prompt for one small change and add a “Done when” checklist.',
    );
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

    expect(markup).toContain('1 of 15 tips unlocked · 0 practiced');
    expect(markup).toContain('Write prompts before sending them');
    expect(markup).toContain('Not practiced');
    expect(markup).toContain('Retire dead builds deliberately, locked');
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
    expect(bonusGroup).toContain('Bonus course · HTML &amp; CSS style field guide');
    expect(bonusGroup).toContain('Bonus · Field tips');
    expect(phaseGrid).not.toContain('Bonus course');
    expect(phaseGrid).not.toContain('Field tips');
  });

  it('keeps the HTML and CSS bonus course locked until Week 2 Day 3 is passed', () => {
    const markup = renderCurriculum();

    expect(markup).toContain('Bonus course · HTML &amp; CSS style field guide');
    expect(markup).toContain('Pass Week 2 Day 3:');
    expect(markup).not.toContain('HTML elements');
    expect(markup).not.toContain('CSS properties');
  });

  it('opens the HTML and CSS reference and prompt guide after the unlock lesson passes', () => {
    const markup = renderCurriculum([
      {
        lessonId: 'week-2-day-3',
        locked: false,
        passed: true,
        bestScore: 80,
        attempts: 1,
        note: 'Passed with 80 / 100.',
      },
    ]);

    expect(markup).toContain('HTML elements');
    expect(markup).toContain('CSS properties');
    expect(markup).toContain('Prompt recipes');
    expect(markup).toContain('14 practical building blocks');
    expect(markup).toContain('Blog post · &lt;article&gt;');
    expect(markup).toContain('Contact form · &lt;form&gt;');
    expect(markup).toContain('Embedded content · &lt;iframe&gt;');
    expect(markup).not.toContain('&lt;!doctype html&gt;');
    expect(markup).not.toContain('&lt;template&gt;');
    expect(markup).toContain('Rendered result');
    expect(markup).toContain('class="frontend-reference-content"');
    expect(markup).toContain('class="frontend-reference-notes"');
    expect(markup).toContain('Focused preview of');
    expect(markup).toContain('Account settings');
    expect(markup).not.toContain('NORTHSTAR');
  });

  it('opens the HTML and CSS course in preview mode without changing lesson progress', () => {
    const markup = renderCurriculum([], 'week-1-day-1', true);

    expect(markup).toContain('HTML elements');
    expect(markup).toContain('CSS properties');
    expect(markup).not.toContain('Bonus course · HTML &amp; CSS style field guide locked');
  });

  it('keeps the HTML and CSS course separate from field tips and the Prompt Notepad', () => {
    const markup = renderCurriculum([], 'week-1-day-1', true);
    const courseSection = markup.indexOf('aria-label="HTML and CSS bonus course"');
    const fieldTipsSection = markup.indexOf('aria-label="Field tips"');

    expect(courseSection).toBeGreaterThan(-1);
    expect(fieldTipsSection).toBeGreaterThan(courseSection);
    expect(markup).toContain('Keep a prompt notepad, locked until Week 5 Day 5 is passed');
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
