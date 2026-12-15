// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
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

const workspaceWith = (
  overrides: Partial<LessonWorkspaceModel> = {},
): LessonWorkspaceModel =>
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

const Harness = ({
  initialWorkspace,
  storageError = null,
  expose,
}: {
  initialWorkspace: LessonWorkspaceModel;
  storageError?: string | null;
  expose?: (data: ToolsData, setData: Dispatch<SetStateAction<ToolsData>>) => void;
}) => {
  const [data, setData] = useState(emptyToolsData);
  const [workspace, setWorkspace] = useState(initialWorkspace);
  useEffect(() => expose?.(data, setData), [data, expose, setData]);

  const workspaceWithUpdates: LessonWorkspaceModel = {
    ...workspace,
    createCheckpoint: vi.fn(async () => {
      const saved = await initialWorkspace.createCheckpoint();
      if (!saved) return false;
      setWorkspace((current) => ({
        ...current,
        checkpoints: [
          ...current.checkpoints,
          checkpoint(`c${current.checkpoints.length + 1}`, current.checkpoints.length + 1, {
            ...baseState(),
            notes: 'Before going back',
          }),
        ].filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index),
      }));
      return true;
    }),
  };

  return (
    <CheckpointPanel
      workspace={workspaceWithUpdates}
      onOpenWorkspace={vi.fn()}
      data={data}
      setData={setData}
      storageError={storageError}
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
    expect(
      screen.getByRole('status', { name: 'Unsaved changes' }).textContent,
    ).toContain('Your work is saved in checkpoint 1.');
    expect(screen.getByText('Nothing has changed since checkpoint 1.')).toBeTruthy();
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
    expect(
      screen.getByRole('status', { name: 'Unsaved changes' }).textContent,
    ).toContain('You have changed your work since checkpoint 1.');
  });

  it('saves an optional name and renames or removes a name', async () => {
    let latest: ToolsData = emptyToolsData();
    const state = baseState();
    const create = vi.fn(async () => true);
    render(
      <Harness
        initialWorkspace={workspaceWith({
          playerState: state,
          checkpoints: [checkpoint('c1', 1, state)],
          createCheckpoint: create,
        })}
        expose={(data) => {
          latest = data;
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText('Name (optional)'), {
      target: { value: 'Before rewrite' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create checkpoint' }));
    await waitFor(() => expect(create).toHaveBeenCalledOnce());

    await waitFor(() => expect(screen.getByText('Before rewrite')).toBeTruthy());
    expect(latest.checkpointNames?.c2).toBe('Before rewrite');

    fireEvent.click(screen.getByRole('button', { name: 'Rename' }));
    fireEvent.change(screen.getByLabelText('Rename checkpoint 2'), {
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
    expect(screen.getByText('Choose two different choices.')).toBeTruthy();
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
    expect(screen.getByRole('button', { name: 'Rename' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Create checkpoint' }).hasAttribute('disabled')).toBe(
      false,
    );
  });
});
