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

const panel = (
  workspace: Partial<LessonWorkspaceModel>,
  {
    setData = vi.fn(),
    storageError = null,
    names,
  }: {
    setData?: (update: unknown) => void;
    storageError?: string | null;
    names?: Record<string, string>;
  } = {},
) => (
  <CheckpointPanel
    workspace={workspaceWith(workspace)}
    onOpenWorkspace={vi.fn()}
    data={{ ...emptyToolsData(), ...(names ? { checkpointNames: names } : {}) }}
    setData={setData}
    storageError={storageError}
  />
);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const rail = () => within(screen.getByRole('navigation', { name: 'Saved checkpoints' }));
const openItem = (name: RegExp) => fireEvent.click(rail().getByRole('button', { name }));
const nameBox = () => screen.getByLabelText('Name (optional)') as HTMLInputElement;
const typeName = (value: string) => fireEvent.change(nameBox(), { target: { value } });
const standing = () => screen.getByRole('status', { name: 'Unsaved changes' }).textContent;
const result = () => screen.findByRole('status', { name: 'Result' });
const words = (label: string) => screen.getByRole('group', { name: `${label}, word by word` });

const state = baseState();
const edited = { ...state, notes: 'A longer note.' };

describe('CheckpointPanel start pages', () => {
  it('opens the lesson workspace when no lesson is open', () => {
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
    press('Open lesson workspace');
    expect(open).toHaveBeenCalledOnce();
  });

  it('shows what a first checkpoint would hold, and saves it with its name', async () => {
    let names: ToolsData['checkpointNames'];
    render(
      <Harness
        initial={state}
        checkpoints={[]}
        expose={(data) => {
          names = data.checkpointNames;
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Save your first checkpoint' })).toBeTruthy();
    expect(screen.getByText(/Week 1 · Day 1: Checkpoint test/)).toBeTruthy();
    expect(screen.getByText('Practice answers').nextElementSibling?.textContent).toBe('3 words');
    typeName(' Before rewrite ');
    fireEvent.submit(nameBox().closest('form')!);
    expect((await result()).textContent).toBe('Checkpoint saved.');
    expect(names).toEqual({ c1: 'Before rewrite' });
    expect(nameBox().value).toBe('');
    expect(document.activeElement).toBe(await result());
    expect(standing()).toBe('Your work is saved in checkpoint 1.');
  });

  it('can try again after a save failed', () => {
    render(panel({ checkpointError: 'The disk was busy.' }));
    expect(screen.getByRole('alert').textContent).toBe('The disk was busy.');
    expect(button('Save checkpoint')).toHaveProperty('disabled', false);
  });
});

describe('CheckpointPanel names', () => {
  it('keeps the typed name after a failed save, and gives it only to the save that works', async () => {
    let names: ToolsData['checkpointNames'];
    let works = false;
    render(
      <Harness
        initial={state}
        checkpoints={[]}
        saves={() => works}
        expose={(data) => {
          names = data.checkpointNames;
        }}
      />,
    );
    typeName('first try');
    press('Save checkpoint');
    await screen.findByText('The checkpoint could not be saved.');
    expect(nameBox().value).toBe('first try');
    works = true;
    press('Save checkpoint');
    await screen.findByText('Checkpoint saved.');
    expect(names).toEqual({ c1: 'first try' });
  });

  it('never gives a waiting name to a checkpoint of another lesson', async () => {
    const setData = vi.fn();
    const { rerender } = render(panel({}, { setData }));
    typeName('mine');
    press('Save checkpoint');
    await screen.findByText('Checkpoint saved.');
    const other = { ...state, activeLessonId: 'other' };
    rerender(
      panel(
        {
          lesson: { ...lesson, id: 'other' },
          playerState: other,
          checkpoints: [checkpoint('x1', 1, other)],
        },
        { setData },
      ),
    );
    expect(setData).not.toHaveBeenCalled();
  });

  it('forgets the name of a failed save when a checkpoint appears later', async () => {
    const setData = vi.fn();
    const { rerender } = render(panel({ createCheckpoint: async () => false }, { setData }));
    typeName('mine');
    press('Save checkpoint');
    await screen.findByText('The checkpoint could not be saved.');
    rerender(panel({ checkpoints: [checkpoint('c1', 1, state)] }, { setData }));
    expect(setData).not.toHaveBeenCalled();

    // Names cannot be saved while storage fails, so none is written then either.
    rerender(panel({}, { setData, storageError: 'No space' }));
    press('Save checkpoint');
    await screen.findByText('Checkpoint saved.');
    rerender(
      panel({ checkpoints: [checkpoint('c1', 1, state)] }, { setData, storageError: 'No space' }),
    );
    expect(setData).not.toHaveBeenCalled();
  });

  it('renames on leaving the field, brings a name back on Escape, and removes an empty one', () => {
    let names: ToolsData['checkpointNames'];
    render(
      <Harness
        initial={state}
        checkpoints={[checkpoint('c1', 1, state)]}
        expose={(data) => {
          names = data.checkpointNames;
        }}
      />,
    );
    openItem(/Checkpoint 1/);
    const title = () => screen.getByLabelText('Name of checkpoint 1') as HTMLInputElement;
    const write = (value: string) => fireEvent.change(title(), { target: { value } });
    write(' Good start ');
    fireEvent.blur(title());
    expect(names).toEqual({ c1: 'Good start' });
    expect(rail().getByText('Good start')).toBeTruthy();
    write('Oops');
    fireEvent.keyDown(title(), { key: 'Escape' });
    expect(title().value).toBe('Good start');
    title().focus();
    write('');
    fireEvent.keyDown(title(), { key: 'Enter' });
    expect(names).toEqual({});
  });

  it('cannot name while storage is in error, but still saves and goes back', async () => {
    const create = vi.fn(async () => true);
    const restore = vi.fn(async () => true);
    render(
      panel(
        {
          playerState: edited,
          checkpoints: [checkpoint('c1', 1, state)],
          createCheckpoint: create,
          restoreCheckpoint: restore,
        },
        { storageError: 'Saved tool data could not be read.' },
      ),
    );
    expect(nameBox().disabled).toBe(true);
    press('Save checkpoint');
    await result();
    expect(create).toHaveBeenCalledOnce();
    openItem(/Checkpoint 1/);
    expect(screen.getByLabelText('Name of checkpoint 1')).toHaveProperty('disabled', true);
    press('Go back to this checkpoint');
    press('Go back');
    await waitFor(() => expect(restore).toHaveBeenCalledWith('c1'));
  });
});

describe('CheckpointPanel your work now', () => {
  it('says whether the work is saved, and can always save', () => {
    const { rerender } = render(
      panel({ playerState: state, checkpoints: [checkpoint('c1', 1, state)] }),
    );
    expect(standing()).toBe('Your work is saved in checkpoint 1.');
    expect(button('Save checkpoint')).toHaveProperty('disabled', false);
    expect(screen.getByText('Nothing changed between these two.')).toBeTruthy();
    expect(screen.queryByText('What you wrote')).toBeNull();
    rerender(panel({ playerState: edited, checkpoints: [checkpoint('c1', 1, state)] }));
    expect(standing()).toBe('You have changed your work since checkpoint 1.');
    expect(rail().getByText('Changed since checkpoint 1')).toBeTruthy();
  });

  it('shows word by word what changed since the newest checkpoint', () => {
    render(
      panel({
        playerState: edited,
        checkpoints: [
          checkpoint('c1', 1, { ...state, notes: 'Something else.' }),
          checkpoint('c2', 2, state),
        ],
      }),
    );
    expect(screen.getByRole('heading', { name: 'What changed since checkpoint 2' })).toBeTruthy();
    expect(words('Lesson notes').querySelector('del')?.textContent).toContain('small');
    expect(words('Lesson notes').querySelector('ins')?.textContent).toContain('longer');
    expect(screen.queryByRole('group', { name: /^Practice answers/ })).toBeNull();
  });

  it('compares the last two, older first, when the work is saved', () => {
    render(
      panel({
        playerState: edited,
        checkpoints: [checkpoint('c1', 1, state), checkpoint('c2', 2, edited)],
      }),
    );
    expect(
      screen.getByRole('heading', { name: 'What changed between checkpoint 1 and 2' }),
    ).toBeTruthy();
    expect(words('Lesson notes').querySelector('ins')?.textContent).toContain('longer');
  });
});

describe('CheckpointPanel an open checkpoint', () => {
  const three = () => ({
    playerState: { ...state, notes: 'Now' },
    checkpoints: [
      checkpoint('c1', 1, { ...state, notes: 'One' }),
      checkpoint('c2', 2, { ...state, notes: 'Two' }),
      checkpoint('c3', 3, { ...state, notes: 'Three' }),
    ],
  });
  const compareWith = (value: string) =>
    fireEvent.change(screen.getByLabelText('Compare with'), { target: { value } });
  const diff = () =>
    ['del', 'ins'].map((tag) => words('Lesson notes').querySelector(tag)?.textContent?.trim());

  it('lists the newest first and opens one', () => {
    render(panel(three(), { names: { c2: 'Before rewrite' } }));
    expect(
      rail()
        .getAllByRole('button')
        .map((item) => item.querySelector('strong')!.textContent),
    ).toEqual(['Your work now', 'Checkpoint 3', 'Before rewrite', 'Checkpoint 1']);
    openItem(/Before rewrite/);
    expect(screen.getByLabelText('Name of checkpoint 2')).toHaveProperty('value', 'Before rewrite');
  });

  it('always puts the older side first', () => {
    render(panel(three()));
    openItem(/Checkpoint 2/);
    expect(diff()).toEqual(['Two', 'Now']);
    compareWith('c1');
    expect(diff()).toEqual(['One', 'Two']);
    compareWith('c3');
    expect(diff()).toEqual(['Two', 'Three']);
  });

  it('returns to Now when the open checkpoint disappears', () => {
    const { rerender } = render(panel(three()));
    openItem(/Checkpoint 1/);
    rerender(panel({ ...three(), checkpoints: three().checkpoints.slice(1) }));
    expect(screen.getByRole('heading', { name: 'Your work now' })).toBeTruthy();
  });
});

describe('CheckpointPanel going back', () => {
  it('says what will change, and does nothing on Cancel', () => {
    const restore = vi.fn(async () => true);
    render(
      panel({
        playerState: { ...state, notes: '' },
        checkpoints: [checkpoint('c1', 1, state)],
        restoreCheckpoint: restore,
      }),
    );
    openItem(/Checkpoint 1/);
    press('Go back to this checkpoint');
    const confirm = screen.getByRole('group', { name: 'Confirm going back' }).textContent;
    expect(confirm).toContain('Lesson notes: Empty → 3 words');
    expect(confirm).toContain('Your current work is saved as a new checkpoint first.');
    expect(document.activeElement).toBe(button('Cancel'));
    press('Cancel');
    expect(restore).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button('Go back to this checkpoint'));
  });

  it('offers no way back to the work that is already there', () => {
    render(panel({ checkpoints: [checkpoint('c1', 1, state)] }));
    openItem(/Checkpoint 1/);
    expect(button('Go back to this checkpoint')).toHaveProperty('disabled', true);
    expect(screen.getByText('It holds the same work you have now.')).toBeTruthy();
  });

  it('goes back and keeps the work of the moment as a named checkpoint', async () => {
    let names: ToolsData['checkpointNames'];
    let notes: string | undefined;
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
    typeName('typed');
    openItem(/Checkpoint 1/);
    press('Go back to this checkpoint');
    press('Go back');
    await waitFor(() => expect(notes).toBe('A small note.'));
    expect((await result()).textContent).toBe(
      'The lesson is back to checkpoint 1. Your work from just before is saved as a new checkpoint.',
    );
    expect(document.activeElement).toBe(await result());
    expect(names).toEqual({ c2: 'Before going back to checkpoint 1' });
    expect(standing()).toBe('Your work is saved in checkpoint 1.');
    expect(nameBox().value).toBe('typed');

    // Going forward again loses nothing, because that work is already in checkpoint 2.
    openItem(/Before going back/);
    press('Go back to this checkpoint');
    expect(screen.queryByText('Your current work is saved as a new checkpoint first.')).toBeNull();
    press('Go back');
    await waitFor(() => expect(notes).toBe('Unsaved notes'));
    expect(rail().getAllByRole('button')).toHaveLength(3);
  });

  it('changes nothing when the work of the moment cannot be saved first', async () => {
    const create = vi.fn(async () => false);
    const restore = vi.fn(async () => true);
    render(
      panel({
        playerState: edited,
        checkpoints: [checkpoint('c1', 1, state)],
        createCheckpoint: create,
        restoreCheckpoint: restore,
      }),
    );
    openItem(/Checkpoint 1/);
    press('Go back to this checkpoint');
    press('Go back');
    expect((await result()).textContent).toBe(
      'Your current work could not be saved first, so nothing was changed.',
    );
    expect(create).toHaveBeenCalledOnce();
    expect(restore).not.toHaveBeenCalled();
  });

  it('says so when going back fails', async () => {
    render(
      panel({
        playerState: edited,
        checkpoints: [checkpoint('c1', 1, state), checkpoint('c2', 2, edited)],
        restoreCheckpoint: async () => false,
      }),
    );
    openItem(/Checkpoint 1/);
    press('Go back to this checkpoint');
    press('Go back');
    expect((await result()).textContent).toBe('The checkpoint could not be restored.');
  });
});
