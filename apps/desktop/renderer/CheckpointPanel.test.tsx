// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { CheckpointPanel } from './CheckpointPanel.js';
import type { LessonCheckpointSummary, LessonWorkspaceModel } from './useLessonWorkspace.js';
import { emptyToolsData, type ToolsData } from './tool-storage.js';

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'Checkpoint test',
  sections: [{ id: 'intro', kind: 'lesson', title: 'Intro', markdown: 'Intro' }],
  quizQuestions: [{ id: 'q1', prompt: 'Answer', answer: 'No' }],
} as unknown as MarkdownLessonContent;

const baseState = (): LessonPlayerState =>
  ({
    activeLessonId: lesson.id,
    activeTab: 'lesson',
    activeSectionId: 'intro',
    completedSectionIds: [],
    practiceDraft: 'A first draft.',
    notes: 'A small note.',
  }) as LessonPlayerState;

const checkpoint = (
  id: string,
  sequence: number,
  state: LessonPlayerState,
): LessonCheckpointSummary => ({
  id,
  sequence,
  createdAt: '2026-12-03T10:00:00Z',
  state,
});

const workspaceWith = (overrides: Partial<LessonWorkspaceModel> = {}): LessonWorkspaceModel =>
  ({
    catalog: [],
    catalogStatus: 'ready',
    selectedLessonId: lesson.id,
    lesson,
    playerState: baseState(),
    loadStatus: 'ready',
    loadError: null,
    saveStatus: 'idle',
    saveError: null,
    updatedAt: null,
    checkpointCount: 0,
    checkpoints: [],
    checkpointError: null,
    lessonProgress: [],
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
    ...overrides,
  }) as LessonWorkspaceModel;

/** A workspace that saves and restores like the real one. */
const Harness = ({
  initial,
  checkpoints: initialCheckpoints,
  saves = () => true,
  expose = () => undefined,
}: {
  initial: LessonPlayerState;
  checkpoints: LessonCheckpointSummary[];
  saves?: () => boolean;
  expose?: (data: ToolsData, state: LessonPlayerState) => void;
}) => {
  const [data, setData] = useState(emptyToolsData);
  const [playerState, setPlayerState] = useState(initial);
  const [checkpoints, setCheckpoints] = useState(initialCheckpoints);
  useEffect(() => expose(data, playerState), [data, expose, playerState]);
  return (
    <CheckpointPanel
      workspace={workspaceWith({
        playerState,
        checkpoints,
        createCheckpoint: async () => {
          if (!saves()) return false;
          setCheckpoints((all) => [
            ...all,
            checkpoint(`c${all.length + 1}`, all.length + 1, playerState),
          ]);
          return true;
        },
        restoreCheckpoint: async (id) => {
          setPlayerState(checkpoints.find((item) => item.id === id)!.state);
          return true;
        },
      })}
      onOpenWorkspace={vi.fn()}
      data={data}
      setData={setData}
      storageError={null}
    />
  );
};

afterEach(cleanup);

describe('CheckpointPanel', () => {
  it('opens the lesson workspace when no lesson is selected', () => {
    const open = vi.fn();
    render(
      <CheckpointPanel
        workspace={workspaceWith({ lesson: null, playerState: null })}
        onOpenWorkspace={open}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open lesson workspace' }));
    expect(open).toHaveBeenCalledOnce();
  });

  it('shows where the work stands and keeps Create checkpoint available when saved', () => {
    const state = baseState();
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: state,
          checkpoints: [checkpoint('c1', 1, state)],
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    expect(screen.getByRole('status', { name: 'Unsaved changes' }).textContent).toContain(
      'Your work is saved in checkpoint 1.',
    );
    expect(screen.getByRole('button', { name: 'Create checkpoint' }).hasAttribute('disabled')).toBe(
      false,
    );

    cleanup();
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: { ...state, notes: 'Changed' },
          checkpoints: [checkpoint('c1', 1, state)],
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    expect(screen.getByRole('status', { name: 'Unsaved changes' }).textContent).toContain(
      'You have changed your work since checkpoint 1.',
    );
  });

  it('saves an optional name and renames or removes a name', async () => {
    let latest: ToolsData = emptyToolsData();
    const state = baseState();
    render(
      <Harness
        initial={state}
        checkpoints={[checkpoint('c1', 1, state)]}
        expose={(data) => {
          latest = data;
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText('Name (optional)'), {
      target: { value: 'Before rewrite' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));

    await waitFor(() => expect(screen.getByText('Before rewrite')).toBeTruthy());
    expect(latest.checkpointNames?.c2).toBe('Before rewrite');

    fireEvent.click(screen.getByRole('button', { name: 'Rename checkpoint 2' }));
    fireEvent.change(screen.getByLabelText('Name of checkpoint 2'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(latest.checkpointNames?.c2).toBeUndefined());
  });

  it('compares Now with the newest checkpoint and renders word diffs', () => {
    const state = baseState();
    const changed = { ...state, notes: 'A small note changed.', practiceDraft: 'A new draft.' };
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: changed,
          checkpoints: [
            checkpoint('c1', 1, state),
            checkpoint('c2', 2, { ...state, notes: 'Another note.' }),
          ],
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    expect((screen.getByLabelText('Earlier comparison') as HTMLSelectElement).value).toBe('c2');
    expect((screen.getByLabelText('Later comparison') as HTMLSelectElement).value).toBe('now');
    expect(screen.getByText('What you wrote')).toBeTruthy();
    expect(screen.getByText('Removed')).toBeTruthy();
    expect(screen.getByText('Added')).toBeTruthy();
  });

  it('requires two different choices and leaves text diff out when text is equal', () => {
    const state = baseState();
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: state,
          checkpoints: [checkpoint('c1', 1, state), checkpoint('c2', 2, state)],
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    fireEvent.change(screen.getByLabelText('Earlier comparison'), {
      target: { value: 'c2' },
    });
    fireEvent.change(screen.getByLabelText('Later comparison'), {
      target: { value: 'c2' },
    });
    expect(screen.getByText('Choose two different sides to compare.')).toBeTruthy();
  });

  it('confirms a safe restore directly when current work is already checkpointed', () => {
    const state = baseState();
    const restore = vi.fn(async () => true);
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: state,
          checkpoints: [checkpoint('c1', 1, state), checkpoint('c2', 2, state)],
          restoreCheckpoint: restore,
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    const card = screen.getAllByRole('article')[0]!;
    fireEvent.click(within(card).getByRole('button', { name: 'Restore this checkpoint' }));
    expect(screen.getByText('It holds the same work you have now.')).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Confirm restore' })).getByRole('button', {
        name: 'Restore',
      }),
    );
    expect(restore).toHaveBeenCalledWith('c2');
  });

  it('protects unsaved work before restore and names the new checkpoint', async () => {
    const state = baseState();
    const create = vi.fn(async () => true);
    const restore = vi.fn(async () => true);
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: { ...state, notes: 'Unsaved notes' },
          checkpoints: [checkpoint('c1', 1, state)],
          createCheckpoint: create,
          restoreCheckpoint: restore,
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    const card = screen.getAllByRole('article')[0]!;
    fireEvent.click(within(card).getByRole('button', { name: 'Restore this checkpoint' }));
    expect(screen.getByText('Your current work is saved as a new checkpoint first.')).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Confirm restore' })).getByRole('button', {
        name: 'Restore',
      }),
    );
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    await waitFor(() => expect(restore).toHaveBeenCalledWith('c1'));
    expect(
      await screen.findByText(
        'The lesson is back to checkpoint 1. Your work from just before is saved as a new checkpoint.',
      ),
    ).toBeTruthy();
  });

  it('does not restore or change work when first saving fails', async () => {
    const state = baseState();
    const create = vi.fn(async () => false);
    const restore = vi.fn(async () => true);
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: { ...state, notes: 'Unsaved notes' },
          checkpoints: [checkpoint('c1', 1, state)],
          createCheckpoint: create,
          restoreCheckpoint: restore,
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Restore this checkpoint' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Confirm restore' })).getByRole('button', {
        name: 'Restore',
      }),
    );
    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(restore).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        'Your current work could not be saved first, so nothing was changed.',
      ),
    ).toBeTruthy();
  });

  it('disables naming while storage is in error but keeps checkpoint operations working', () => {
    const state = baseState();
    const create = vi.fn(async () => true);
    render(
      <CheckpointPanel
        workspace={workspaceWith({
          playerState: state,
          checkpoints: [checkpoint('c1', 1, state)],
          createCheckpoint: create,
        })}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError="Saved tool data could not be read."
      />,
    );
    expect((screen.getByLabelText('Name (optional)') as HTMLInputElement).disabled).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Rename checkpoint 1' }).hasAttribute('disabled'),
    ).toBe(true);
    expect(screen.getByRole('button', { name: 'Create checkpoint' }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  const renderPanel = (workspace: Partial<LessonWorkspaceModel>) =>
    render(
      <CheckpointPanel
        workspace={workspaceWith(workspace)}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={vi.fn()}
        storageError={null}
      />,
    );
  const sides = () =>
    ['Earlier comparison', 'Later comparison'].map(
      (label) => (screen.getByLabelText(label) as HTMLSelectElement).value,
    );

  it('goes back and keeps the work of the moment as a named checkpoint', async () => {
    let names: ToolsData['checkpointNames'];
    let notes: string | undefined;
    const state = baseState();
    render(
      <Harness
        initial={{ ...state, notes: 'Unsaved notes' }}
        checkpoints={[checkpoint('c1', 1, state)]}
        expose={(data, current) => {
          names = data.checkpointNames;
          notes = current.notes;
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: 'typed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restore this checkpoint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(notes).toBe('A small note.'));
    expect(names).toEqual({ c2: 'Before going back to checkpoint 1' });
    expect(screen.getByRole('status', { name: 'Unsaved changes' }).textContent).toBe(
      'Your work is saved in checkpoint 1.',
    );
    expect((screen.getByLabelText('Name (optional)') as HTMLInputElement).value).toBe('typed');

    // Going forward again loses nothing, because that work is already in checkpoint 2.
    const second = screen.getAllByRole('article')[0]!;
    fireEvent.click(within(second).getByRole('button', { name: 'Restore this checkpoint' }));
    expect(screen.queryByText('Your current work is saved as a new checkpoint first.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    await waitFor(() => expect(notes).toBe('Unsaved notes'));
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('never gives a waiting name to a checkpoint of another lesson', async () => {
    const setData = vi.fn();
    const state = baseState();
    const panel = (workspace: Partial<LessonWorkspaceModel>) => (
      <CheckpointPanel
        workspace={workspaceWith(workspace)}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={setData}
        storageError={null}
      />
    );
    const { rerender } = render(panel({}));
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: 'mine' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));
    await screen.findByText('Checkpoint saved.');
    rerender(
      panel({
        lesson: { ...lesson, id: 'other' },
        playerState: { ...state, activeLessonId: 'other' },
        checkpoints: [checkpoint('x1', 1, { ...state, activeLessonId: 'other' })],
      }),
    );
    expect(setData).not.toHaveBeenCalled();
  });

  it('compares the last two, older first, when the work is saved', () => {
    const state = baseState();
    const second = { ...state, notes: 'A longer note.' };
    renderPanel({
      playerState: second,
      checkpoints: [checkpoint('c1', 1, state), checkpoint('c2', 2, second)],
    });
    expect(sides()).toEqual(['c1', 'c2']);
    const box = screen.getByRole('group', { name: 'Lesson notes, word by word' });
    expect(box.querySelector('del')?.textContent).toContain('small');
    expect(box.querySelector('ins')?.textContent).toContain('longer');
  });

  it('compares the only checkpoint with now', () => {
    renderPanel({ checkpoints: [checkpoint('c1', 1, baseState())] });
    expect(sides()).toEqual(['c1', 'now']);
    expect(screen.getByText('Nothing changed between these two.')).toBeTruthy();
    expect(screen.queryByText('What you wrote')).toBeNull();
  });

  it('says what a restore changes before it is done', () => {
    renderPanel({
      playerState: { ...baseState(), notes: '' },
      checkpoints: [checkpoint('c1', 1, baseState())],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Restore this checkpoint' }));
    expect(screen.getByRole('group', { name: 'Confirm restore' }).textContent).toContain(
      'Lesson notes: Empty → 3 words',
    );
  });

  it('can try again after a save failed', () => {
    renderPanel({ checkpointError: 'The disk was busy.' });
    expect(screen.getByRole('alert').textContent).toBe('The disk was busy.');
    expect(screen.getByRole('button', { name: 'Create checkpoint' })).toHaveProperty(
      'disabled',
      false,
    );
  });

  it('keeps the typed name after a failed save, and gives it only to the save that works', async () => {
    let names: ToolsData['checkpointNames'];
    let works = false;
    render(
      <Harness
        initial={baseState()}
        checkpoints={[]}
        saves={() => works}
        expose={(data) => {
          names = data.checkpointNames;
        }}
      />,
    );
    const name = screen.getByLabelText('Name (optional)') as HTMLInputElement;
    const create = () => fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));
    fireEvent.change(name, { target: { value: 'first try' } });
    create();
    await screen.findByText('The checkpoint could not be saved.');
    expect(name.value).toBe('first try');
    works = true;
    create();
    await screen.findByText('Checkpoint saved.');
    expect(names).toEqual({ c1: 'first try' });
    expect(name.value).toBe('');
  });

  it('forgets the name of a failed save when a checkpoint appears later', async () => {
    const setData = vi.fn();
    const panel = (
      workspace: Partial<LessonWorkspaceModel>,
      storageError: string | null = null,
    ) => (
      <CheckpointPanel
        workspace={workspaceWith(workspace)}
        onOpenWorkspace={vi.fn()}
        data={emptyToolsData()}
        setData={setData}
        storageError={storageError}
      />
    );
    const { rerender } = render(panel({ createCheckpoint: async () => false }));
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: 'mine' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));
    await screen.findByText('The checkpoint could not be saved.');
    rerender(panel({ checkpoints: [checkpoint('c1', 1, baseState())] }));
    expect(setData).not.toHaveBeenCalled();

    // Names cannot be saved while storage fails, so none is written then either.
    rerender(panel({ checkpoints: [] }, 'No space'));
    fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));
    await screen.findByText('Checkpoint saved.');
    rerender(panel({ checkpoints: [checkpoint('c1', 1, baseState())] }, 'No space'));
    expect(setData).not.toHaveBeenCalled();
  });
});
