// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuickActions, QuickActionsButton, TOOLS_DATA_CHANGED_EVENT } from './QuickActions.js';
import { readToolsData } from './tool-storage.js';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const renderActions = (lessonOpen = true, onCreateCheckpoint = vi.fn(async () => true)) =>
  render(
    <>
      <QuickActionsButton variant="rail" />
      <QuickActions
        contextLabel="Week 1 · Day 4: Hallucinations"
        lessonOpen={lessonOpen}
        onCreateCheckpoint={onCreateCheckpoint}
      />
    </>,
  );

describe('quick actions (+ button in the menu)', () => {
  it('opens beside the menu button and closes on a second press or a click outside', () => {
    renderActions();
    const plus = screen.getByRole('button', { name: /Quick add/ });
    fireEvent.click(plus);
    expect(screen.getByRole('dialog', { name: 'Quick actions' })).toBeTruthy();
    fireEvent.click(plus);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(plus);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('saves a new note to the Notebook, labelled with where it came from', () => {
    const changed = vi.fn();
    window.addEventListener(TOOLS_DATA_CHANGED_EVENT, changed);
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Quick add/ }));
    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    expect((screen.getByLabelText('Note text') as HTMLTextAreaElement).value).toBe(
      'From: Week 1 · Day 4: Hallucinations\n\n',
    );
    fireEvent.change(screen.getByLabelText('Note title'), { target: { value: 'Verify packages' } });
    fireEvent.change(screen.getByLabelText('Kind of note'), { target: { value: 'research' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));

    const [note] = readToolsData().data.notebook;
    expect(note).toMatchObject({ title: 'Verify packages', kind: 'research' });
    expect(screen.getByRole('status').textContent).toBe('Note saved to your Notebook.');
    expect(changed).toHaveBeenCalledOnce();
    window.removeEventListener(TOOLS_DATA_CHANGED_EVENT, changed);
  });

  it('opens New note with Ctrl+Shift+N and saves a prompt to the Prompt Notepad', () => {
    renderActions();
    fireEvent.keyDown(window, { key: 'N', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('dialog', { name: 'New note' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Quick add/ }));
    fireEvent.click(screen.getByRole('button', { name: /Save a prompt/ }));
    fireEvent.change(screen.getByLabelText('Prompt'), { target: { value: 'Plan first.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(readToolsData().data.prompts).toMatchObject([{ number: 1, text: 'Plan first.' }]);
  });

  it('creates a checkpoint only while a lesson is open', async () => {
    const onCreateCheckpoint = vi.fn(async () => true);
    const { unmount } = renderActions(true, onCreateCheckpoint);
    fireEvent.click(screen.getByRole('button', { name: /Quick add/ }));
    fireEvent.click(screen.getByRole('button', { name: /Create checkpoint/ }));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('Checkpoint saved for this lesson.'),
    );
    expect(onCreateCheckpoint).toHaveBeenCalledOnce();
    unmount();

    renderActions(false);
    fireEvent.click(screen.getByRole('button', { name: /Quick add/ }));
    expect(
      (screen.getByRole('button', { name: /Create checkpoint/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});
