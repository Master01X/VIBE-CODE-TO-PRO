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
      onOpenReview={vi.fn()}
      onOpenTest={vi.fn()}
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
    for (let week = 1; week <= 22; week += 1) expect(markup).toContain(`Week ${week} test`);
    // Day labels follow the 22-week schedule, not the old 12-week numbering.
    expect(markup).not.toMatch(/W\d+ · D\d/);
  });

  it('holds only the course: the bonus cards are gone', () => {
    const markup = renderCurriculum();

    expect(markup).not.toMatch(/bonus/i);
    expect(markup).not.toContain('Field tips');
  });

  it('lists a review above the test in every week', () => {
    const markup = renderCurriculum();
    for (let week = 1; week <= 22; week += 1) {
      const review = markup.indexOf(`Week ${week} review<`);
      expect(review, `week ${week}`).toBeGreaterThan(-1);
      expect(review).toBeLessThan(markup.indexOf(`Week ${week} test<`));
    }
  });

  it('keeps the first course day available while locking later days', () => {
    const markup = renderCurriculum();

    expect(lessonButton(markup, 'Day 1 · First day')).not.toContain('disabled=""');
    expect(lessonButton(markup, 'Day 2 · Second day')).toContain('disabled=""');
    expect(lessonButton(markup, 'Day 2 · Optional · Optional practice')).toContain('disabled=""');
  });

  it('keeps the weekly test closed until every lesson of that week is passed', () => {
    const score = (lessonId: string): LessonScoreSummary => ({
      lessonId,
      bestScore: 80,
      passed: true,
      attempts: 1,
      lastSubmittedAt: '2026-12-18T10:00:00.000Z',
    });
    const testButton = (...lessonIds: string[]): string => {
      const markup = renderCurriculum(
        buildLessonProgress(catalog, lessonProgressMap(lessonIds.map(score))),
      );
      const end = markup.indexOf('Week 1 test');
      return markup.slice(markup.lastIndexOf('<button', end), end);
    };

    const required = catalog.filter(({ week }) => week === 1).map(({ id }) => id);
    expect(required.length).toBeGreaterThan(1);
    expect(testButton(...required.slice(0, -1))).toContain('disabled=""');
    expect(testButton(...required)).not.toContain('disabled=""');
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
