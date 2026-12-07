// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { CurriculumScreen } from './CurriculumScreen.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { updateUiMemory } from './ui-memory.js';

const catalog: MarkdownLessonCatalogEntry[] = [
  {
    id: 'week-2-day-3',
    week: 2,
    day: 3,
    title: 'HTML, CSS, and JavaScript',
    estimatedMinutes: 60,
    learningObjectives: [],
  },
];

const makeWorkspace = (lessonProgress: LessonWorkspaceModel['lessonProgress'] = []) =>
  ({
    catalog,
    catalogStatus: 'ready',
    selectedLessonId: 'week-2-day-3',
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
  }) satisfies LessonWorkspaceModel;

const renderScreen = (
  lessonProgress: LessonWorkspaceModel['lessonProgress'] = [],
  previewHtmlCssCourse = false,
) =>
  render(
    <CurriculumScreen
      workspace={makeWorkspace(lessonProgress)}
      selectedPhase={null}
      onOpenWorkspace={vi.fn()}
      onOpenSettings={vi.fn()}
      previewHtmlCssCourse={previewHtmlCssCourse}
    />,
  );

beforeEach(() => {
  updateUiMemory({ expandedHtmlCssBonus: false, expandedFieldTipsBonus: false });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: true,
      media: '',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Curriculum bonus cards', () => {
  it('renders both cards collapsed with structure and opens field tips', () => {
    const view = renderScreen();
    const htmlButton = within(view.container).getByRole('button', { name: 'Open course' });
    const tipsButton = within(view.container).getByRole('button', { name: 'Open tips' });

    expect(htmlButton.getAttribute('aria-expanded')).toBe('false');
    expect(tipsButton.getAttribute('aria-expanded')).toBe('false');
    expect(view.container.textContent).toContain('14 HTML elements');
    expect(view.container.textContent).toContain('CSS properties');
    expect(view.container.textContent).toContain('0 of 15 tips unlocked');

    fireEvent.click(tipsButton);
    expect(within(view.container).getByRole('navigation', { name: 'Field tips' })).toBeTruthy();
    expect(
      within(view.container)
        .getByRole('button', { name: 'Hide tips' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it('opens the unlocked HTML and CSS course', () => {
    const view = renderScreen(
      [
        {
          lessonId: 'week-2-day-3',
          locked: false,
          passed: true,
          bestScore: 80,
          attempts: 1,
          note: 'Passed',
        },
      ],
      true,
    );
    const courseButton = within(view.container).getByRole('button', { name: 'Hide course' });
    expect(courseButton.getAttribute('aria-expanded')).toBe('true');
    expect(
      within(view.container).getByRole('region', {
        name: 'HTML and CSS style field guide',
      }),
    ).toBeTruthy();
  });

  it('shows lock info in the open state and never renders the locked course', () => {
    const view = renderScreen();
    fireEvent.click(within(view.container).getByRole('button', { name: 'Open course' }));

    expect(within(view.container).getByRole('status').textContent).toContain('Pass Week 2 Day 3:');
    expect(within(view.container).getByRole('button', { name: 'Open that lesson' })).toBeTruthy();
    expect(view.container.querySelector('.bonus-html-css-course')).toBeNull();
  });
});
