// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { ToolsScreen } from './ToolsScreen.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { emptyToolsData, TOOL_STORAGE_KEY } from './tool-storage.js';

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
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Tools' })).getByRole('button', { name }),
  );
};

beforeEach(() => {
  localStorage.clear();
  onOpenWorkspace.mockClear();
  onOpenLessonTab.mockClear();
  onOpenSpecPack.mockClear();
  onOpenLesson.mockClear();
});
afterEach(cleanup);

describe('the Tools menu', () => {
  const card = (name: string) => screen.getByRole('button', { name });
  const status = (name: string) =>
    document.getElementById(card(name).getAttribute('aria-describedby')!)!.textContent;

  it('groups the seven tools by when they help', () => {
    renderTools();
    const names = (group: string) =>
      within(screen.getByRole('region', { name: group }))
        .getAllByRole('button')
        .map((item) => item.getAttribute('aria-label'));
    expect(names('While you learn')).toEqual(['Notebook', 'Flashcards', 'Checkpoint history']);
    expect(names('While you build')).toEqual([
      'Prompt Notepad',
      'Spec Pack',
      'Secrets Scanner',
      'Build Graveyard',
    ]);
  });

  it('says what to do first when a tool is empty', () => {
    renderTools();
    expect(status('Notebook')).toBe('Write your first note');
    expect(status('Flashcards')).toBe('Add your first cards');
    expect(status('Checkpoint history')).toBe('Save your first checkpoint');
    expect(status('Prompt Notepad')).toBe('Write your first prompt');
    expect(status('Build Graveyard')).toBe('Plan your first removal');
  });

  it('shows what is in each tool now', () => {
    const at = new Date().toISOString();
    const note = { kind: 'research', body: '', createdAt: at };
    localStorage.setItem(
      TOOL_STORAGE_KEY,
      JSON.stringify({
        ...emptyToolsData(),
        notebook: [
          { ...note, id: 'a', title: 'Older note', updatedAt: '2026-01-01T00:00:00.000Z' },
          { ...note, id: 'b', title: 'Newest note', updatedAt: at },
        ],
        flashcards: [{ id: 'c', front: 'Q', back: 'A', reviewCount: 0 }],
        graveyard: [
          { id: 'g', name: 'Old banner', decision: 'archive', archivePath: '', checks: [] },
        ],
      }),
    );
    renderTools();
    expect(status('Notebook')).toBe('2 notes');
    expect(card('Notebook').textContent).toMatch(/Newest note.*Older note/);
    expect(status('Flashcards')).toBe('1 card waiting');
    expect(status('Build Graveyard')).toBe('1 removal');
    expect(card('Build Graveyard').textContent).toContain('Old banner');
  });

  it('keeps a locked tool visible and says when it opens', () => {
    render(
      <ToolsScreen
        workspace={{ ...workspace, lessonProgress: [] }}
        onOpenWorkspace={onOpenWorkspace}
        onOpenLessonTab={onOpenLessonTab}
        onOpenSpecPack={onOpenSpecPack}
        onOpenLesson={onOpenLesson}
      />,
    );
    const name = 'Notebook, locked until its lesson is passed';
    expect(status(name)).toBe('Opens after Week 1 · Day 1');
    expect(card('Spec Pack').textContent).not.toContain('Locked');
  });
});

describe('cross-cutting course tools', () => {
  it('opens the lesson workspace from Checkpoint history when no lesson is selected', () => {
    renderTools();
    openTab('Checkpoint history');
    fireEvent.click(screen.getByRole('button', { name: 'Open lesson workspace' }));
    expect(onOpenWorkspace).toHaveBeenCalledOnce();
  });

  it('shows checkpoints in plain words and restores one only after confirming', async () => {
    const restoreCheckpoint = vi.fn(async () => true);
    const lesson = {
      id: 'week-1-day-4',
      week: 1,
      day: 4,
      title: 'Hallucinations',
      sections: [{ id: 'intro', kind: 'lesson', title: 'What is it?', markdown: 'x' }],
    } as unknown as NonNullable<LessonWorkspaceModel['lesson']>;
    const base = {
      activeLessonId: 'week-1-day-4',
      activeTab: 'lesson' as const,
      activeSectionId: 'intro',
      completedSectionIds: [],
    };
    render(
      <ToolsScreen
        workspace={{
          ...workspace,
          lesson,
          playerState: base,
          restoreCheckpoint,
          checkpoints: [
            { id: 'c1', sequence: 1, createdAt: '2026-12-03T10:00:00Z', state: base },
            {
              id: 'c2',
              sequence: 2,
              createdAt: '2026-12-03T11:00:00Z',
              state: { ...base, completedSectionIds: ['intro'], notes: 'remember this' },
            },
          ],
        }}
        onOpenWorkspace={onOpenWorkspace}
        onOpenLessonTab={onOpenLessonTab}
        onOpenSpecPack={onOpenSpecPack}
        onOpenLesson={onOpenLesson}
        initialTab="checkpoints"
      />,
    );

    // Nothing is done yet, like in checkpoint 1, so that is where the work is saved.
    expect(screen.getByRole('status', { name: 'Unsaved changes' }).textContent).toBe(
      'Your work is saved in checkpoint 1.',
    );
    fireEvent.click(screen.getByRole('button', { name: /^Checkpoint 2/ }));
    const figures = screen.getByRole('list', { name: 'Figures that changed' }).textContent;
    expect(figures).toContain('Steps done1 of 1 → 0 of 1');
    expect(figures).toContain('Lesson notes2 words → Empty');

    fireEvent.click(screen.getByRole('button', { name: 'Go back to this checkpoint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(restoreCheckpoint).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Go back to this checkpoint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(restoreCheckpoint).toHaveBeenCalledExactlyOnceWith('c2');
    expect(await screen.findByText('The lesson is back to checkpoint 2.')).toBeTruthy();
  });

  it('saves a Prompt Notepad entry locally', async () => {
    renderTools();
    openTab('Prompt Notepad');
    fireEvent.click(screen.getByRole('button', { name: 'Write from scratch' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt' }), {
      target: { value: 'Add a clear empty state.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Save and test/ }));

    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('Add a clear empty state.'),
    );
    expect(await screen.findByRole('button', { name: /P-001/ })).toBeTruthy();
  });

  it('stores a Build Graveyard plan and lets the learner change its decision', async () => {
    renderTools();
    openTab('Build Graveyard');
    fireEvent.change(screen.getByLabelText('Feature to retire'), {
      target: { value: 'Old reminder flow' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Find it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Decide: not ready' }));
    fireEvent.click(screen.getByRole('radio', { name: /Delete/ }));
    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('"decision":"delete"'),
    );
    expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('Old reminder flow');
  });

  it('opens the Spec Pack straight from its card', () => {
    renderTools();
    openTab('Spec Pack');
    expect(onOpenSpecPack).toHaveBeenCalledOnce();
  });

  it('runs the Secrets Scanner locally and renders a result', async () => {
    renderTools();
    openTab('Secrets Scanner');
    fireEvent.change(screen.getByRole('textbox', { name: 'Text to check' }), {
      target: { value: 'const greeting = "hello";' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check it' }));
    await waitFor(() =>
      expect(screen.getByRole('status', { name: 'Scan result' }).textContent).toContain(
        'No secrets found',
      ),
    );
  });

  it('writes Notebook notes that are saved and reopen after a restart', async () => {
    const first = renderTools();
    openTab('Notebook');
    expect(screen.getByText('What do you want to write down?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Research log' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Note title'));
    expect((screen.getByLabelText('Kind of note') as HTMLSelectElement).value).toBe('research');
    expect((screen.getByLabelText('Note text') as HTMLTextAreaElement).value).toContain(
      'Question:',
    );
    fireEvent.change(screen.getByLabelText('Note title'), {
      target: { value: 'Rate limit research' },
    });
    fireEvent.change(screen.getByLabelText('Note text'), {
      target: { value: 'The free tier allows 60 requests a minute.' },
    });
    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('60 requests a minute'),
    );
    first.unmount();

    renderTools();
    openTab('Notebook');
    expect((screen.getByLabelText('Note title') as HTMLInputElement).value).toBe(
      'Rate limit research',
    );
    expect(screen.getByRole('button', { name: /Rate limit research/ })).toBeTruthy();
  });

  it('filters and searches Notebook notes, and deletes one only after confirming', () => {
    renderTools();
    openTab('Notebook');
    for (const [title, kind] of [
      ['Week 2 review', 'review'],
      ['API notes', 'research'],
    ] as const) {
      const another = screen.queryByRole('button', { name: '+ New note' });
      if (another) fireEvent.click(another);
      fireEvent.click(screen.getByRole('button', { name: 'Blank note' }));
      fireEvent.change(screen.getByLabelText('Note title'), { target: { value: title } });
      fireEvent.change(screen.getByLabelText('Kind of note'), { target: { value: kind } });
    }
    const list = (): string[] =>
      screen
        .queryAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent ?? '');

    const kinds = screen.getByLabelText('Show notes of kind');
    fireEvent.change(kinds, { target: { value: 'review' } });
    expect(list()).toEqual(['Week 2 review']);
    fireEvent.change(kinds, { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Search notes'), { target: { value: 'api' } });
    expect(list()).toEqual(['API notes']);

    fireEvent.click(screen.getByRole('button', { name: /API notes/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete note' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete note' }));
    expect(list()).toEqual(['API notes']);
    fireEvent.click(screen.getByRole('button', { name: 'Delete note' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.change(screen.getByLabelText('Search notes'), { target: { value: '' } });
    expect(list()).toEqual(['Week 2 review']);
  });

  it('warns when a Notebook note looks like it holds a key', () => {
    renderTools();
    openTab('Notebook');
    fireEvent.click(screen.getByRole('button', { name: 'Blank note' }));
    fireEvent.change(screen.getByLabelText('Note text'), {
      // Built from pieces, and not one repeated letter (the scanner sets those aside).
      target: { value: `token ${['gh', 'p_', 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dSQ7wR2t'].join('')}` },
    });
    expect(screen.getByRole('alert').textContent).toContain('GitHub token, line 1');
  });

  it('keeps tool data saved before the Notebook existed', () => {
    localStorage.setItem(
      TOOL_STORAGE_KEY,
      JSON.stringify({
        prompts: [],
        graveyard: [],
        flashcards: [{ id: 'c1', front: 'Old card', back: 'Kept', reviewCount: 0 }],
      }),
    );
    renderTools();
    expect(screen.queryByText('Saved tool data is invalid and was not loaded.')).toBeNull();
    openTab('Flashcards');
    fireEvent.click(screen.getByRole('button', { name: 'All cards' }));
    expect(screen.getByRole('heading', { name: 'Old card' })).toBeTruthy();
  });

  it('links from the Notebook to the current lesson notes', () => {
    render(
      <ToolsScreen
        workspace={{
          ...workspace,
          lesson: {
            ...({} as NonNullable<LessonWorkspaceModel['lesson']>),
            id: 'week-1-day-3',
            week: 1,
            day: 3,
          },
        }}
        onOpenWorkspace={onOpenWorkspace}
        onOpenLessonTab={onOpenLessonTab}
        onOpenSpecPack={onOpenSpecPack}
        onOpenLesson={onOpenLesson}
        initialTab="notes"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open notes for Week 1 · Day 3' }));
    expect(onOpenLessonTab).toHaveBeenCalledExactlyOnceWith('notes');
  });

  it('creates and studies a Flashcards entry locally', async () => {
    renderTools();
    openTab('Flashcards');
    fireEvent.click(screen.getByRole('button', { name: /Write your own card/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), {
      target: { value: 'What is a component?' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Answer' }), {
      target: { value: 'A reusable UI building block.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add card' }));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start review' }));
    expect(screen.getByText('What is a component?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByText('A reusable UI building block.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Good/ }));
    await waitFor(() =>
      expect(localStorage.getItem(TOOL_STORAGE_KEY)).toContain('"lastReviewedAt"'),
    );
  });

  it('shows only tool cards and excludes course progress and field tips', () => {
    renderTools();
    const nav = within(screen.getByRole('navigation', { name: 'Tools' }));
    expect(nav.queryByRole('button', { name: 'Progress' })).toBeNull();
    expect(nav.queryByRole('button', { name: 'Field tips' })).toBeNull();
    expect(nav.getByRole('button', { name: 'Prompt Notepad' })).toBeTruthy();
    expect(nav.getByRole('button', { name: 'Flashcards' })).toBeTruthy();
  });

  it('opens a tool on its own page and goes back to all tools', () => {
    renderTools();
    expect(screen.queryByRole('region', { name: 'Notebook' })).toBeNull();
    openTab('Notebook');
    expect(screen.queryByRole('navigation', { name: 'Tools' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Notebook' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Notebook' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '← All tools' }));
    expect(screen.getByRole('navigation', { name: 'Tools' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Notebook' })).toBeNull();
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
    expect(screen.getByRole('heading', { level: 1, name: 'Prompt Notepad' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '← All tools' })).toBeTruthy();
  });
});
