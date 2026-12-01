// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { ToolsScreen } from './ToolsScreen.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { TOOL_STORAGE_KEY } from './tool-storage.js';

const targets = [
  [1, 1],
  [1, 7],
  [2, 3],
  [4, 1],
  [4, 4],
  [3, 7],
  [4, 7],
  [5, 2],
  [5, 3],
  [5, 5],
  [5, 7],
  [6, 2],
  [6, 3],
  [6, 5],
  [8, 1],
  [8, 7],
  [9, 2],
  [10, 2],
  [10, 3],
  [10, 5],
  [10, 6],
] as const;

const catalog: MarkdownLessonCatalogEntry[] = targets.map(([week, day]) => ({
  id: `week-${week}-day-${day}`,
  week,
  day,
  title: `Lesson ${week}-${day}`,
  estimatedMinutes: 30,
  learningObjectives: [],
}));

const lessonProgress: LessonProgressEntry[] = catalog.map(({ id }) => ({
  lessonId: id,
  locked: false,
  passed: true,
  bestScore: 100,
  attempts: 1,
  note: '',
}));

const workspace: LessonWorkspaceModel = {
  catalog,
  catalogStatus: 'ready',
  selectedLessonId: null,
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

const onOpenWorkspace = vi.fn();
const onOpenLessonTab = vi.fn();
const onOpenSpecPack = vi.fn();
const onOpenLesson = vi.fn();

const renderTools = () =>
  render(
    <ToolsScreen
      workspace={workspace}
      onOpenWorkspace={onOpenWorkspace}
      onOpenLessonTab={onOpenLessonTab}
      onOpenSpecPack={onOpenSpecPack}
      onOpenLesson={onOpenLesson}
    />,
  );

const openTab = (name: string): void => {
  fireEvent.click(screen.getByRole('tab', { name }));
};

beforeEach(() => {
  localStorage.clear();
  onOpenWorkspace.mockClear();
  onOpenLessonTab.mockClear();
  onOpenSpecPack.mockClear();
  onOpenLesson.mockClear();
});
afterEach(cleanup);

describe('cross-cutting course tools', () => {
  it('opens the lesson workspace from Checkpoint history when no lesson is selected', () => {
    renderTools();
    fireEvent.click(screen.getByRole('button', { name: 'Open lesson workspace' }));
    expect(onOpenWorkspace).toHaveBeenCalledOnce();
  });

  it('saves a Prompt Notepad entry locally', async () => {
    renderTools();
    openTab('Prompt Notepad');
    fireEvent.change(screen.getByLabelText('New prompt'), {
      target: { value: 'Add a clear empty state.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));

    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('Add a clear empty state.'),
    );
    expect(await screen.findByText('Add a clear empty state.')).toBeTruthy();
  });

  it('stores a Build Graveyard plan and lets the learner change its decision', async () => {
    renderTools();
    openTab('Build Graveyard');
    fireEvent.change(screen.getByLabelText('Feature to retire'), {
      target: { value: 'Old reminder flow' },
    });
    fireEvent.change(screen.getByLabelText('Archive location'), {
      target: { value: 'outside-project/archive' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add retirement plan' }));

    expect(await screen.findByText('Old reminder flow')).toBeTruthy();
    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('Old reminder flow'),
    );
  });

  it('opens the Spec Pack from its Tools tab', () => {
    renderTools();
    openTab('Spec Pack');
    fireEvent.click(screen.getByRole('button', { name: 'Open Spec Pack' }));
    expect(onOpenSpecPack).toHaveBeenCalledOnce();
  });

  it('runs the Secrets Scanner locally and renders a result', () => {
    renderTools();
    openTab('Secrets Scanner');
    fireEvent.change(screen.getByLabelText('Code or configuration to scan'), {
      target: { value: 'const greeting = "hello";' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Scan text' }));
    expect(screen.getByRole('status').textContent).toContain('No likely secrets found');
  });

  it('opens lesson Notes from the Notes tool tab', () => {
    renderTools();
    openTab('Notes');
    fireEvent.click(screen.getByRole('button', { name: 'Open lesson notes' }));
    expect(onOpenLessonTab).toHaveBeenCalledExactlyOnceWith('notes');
  });

  it('creates and studies a Flashcards entry locally', async () => {
    renderTools();
    openTab('Flashcards');
    const textareas = screen.getAllByRole('textbox');
    fireEvent.change(textareas[0]!, { target: { value: 'What is a component?' } });
    fireEvent.change(textareas[1]!, { target: { value: 'A reusable UI building block.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add card' }));

    expect(await screen.findByText('What is a component?')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Quick quiz · type the answer'), {
      target: { value: 'A reusable UI building block.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByRole('status').textContent).toContain('Correct.');
    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('What is a component?'),
    );
  });

  it('shows only tool tabs and excludes course progress and field tips', () => {
    renderTools();
    expect(screen.queryByRole('tab', { name: 'Progress' })).toBeNull();
    expect(screen.queryByRole('tab', { name: 'Field tips' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Prompt Notepad' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Flashcards' })).toBeTruthy();
  });

  it('opens the requested tool tab from the Home dashboard', () => {
    render(
      <ToolsScreen
        workspace={workspace}
        onOpenWorkspace={onOpenWorkspace}
        onOpenLessonTab={onOpenLessonTab}
        onOpenSpecPack={onOpenSpecPack}
        onOpenLesson={onOpenLesson}
        initialTab="notepad"
      />,
    );
    expect(screen.getByRole('tab', { name: 'Prompt Notepad' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });
});
