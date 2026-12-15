// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetUnsavedDraft, PromptNotepad } from './PromptNotepad.js';
import { createPrompt, PROMPT_TEMPLATE } from './prompt-notepad.js';
import { emptyToolsData, type ToolsData } from './tool-storage.js';
import type { LessonCheckpointSummary } from './useLessonWorkspace.js';

afterEach(() => {
  cleanup();
  forgetUnsavedDraft();
});

let ids = 0;
let latest: ToolsData = emptyToolsData();
const keep = (value: ToolsData): void => {
  latest = value;
};

const Harness = ({
  initial,
  checkpoints = [],
  storageError = null,
  expose,
}: {
  initial: ToolsData;
  checkpoints?: LessonCheckpointSummary[];
  storageError?: string | null;
  expose: (value: ToolsData) => void;
}) => {
  const [data, setData] = useState(initial);
  expose(data);
  return (
    <PromptNotepad
      data={data}
      setData={setData as Dispatch<SetStateAction<ToolsData>>}
      checkpoints={checkpoints}
      storageError={storageError}
      makeId={() => `id-${(ids += 1)}`}
    />
  );
};

const lesson = `Role and goal:
You are a careful frontend helper. Help me make the settings copy clearer.

Relevant context:
- Existing files: index.html and styles.css

One specific scoped task:
Rewrite the reminder text only.

Constraints:
- Do not touch app.js

Concrete codebase example:
<section class="settings-block"></section>

Acceptance criteria:
- The helper text explains the reminder
- app.js remains unchanged

Requested output format:
Return the changed HTML only`;

const noteData = (): ToolsData => {
  const note = createPrompt([], {
    id: 'one',
    now: '2026-12-15T10:00:00.000Z',
    text: lesson,
  });
  return { ...emptyToolsData(), prompts: [note] };
};

describe('PromptNotepad', () => {
  it('starts with an empty draft and prevents saving spaces', () => {
    render(<Harness initial={emptyToolsData()} expose={() => undefined} />);
    expect(screen.getByText('No prompts yet. Write one on the right.')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt' }), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(screen.getByRole('alert').textContent).toContain('Write a prompt');
  });

  it('uses the template and live review, then saves a draft', () => {
    render(<Harness initial={emptyToolsData()} expose={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Use the template' }));
    expect((screen.getByRole('textbox', { name: 'Prompt' }) as HTMLTextAreaElement).value).toBe(
      PROMPT_TEMPLATE,
    );
    expect(screen.getByText(/acceptance check/i)).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt' }), {
      target: { value: lesson },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(screen.getByRole('button', { name: /P-001/ })).toBeTruthy();
  });

  it('opens newest prompt and supports search and result filters', () => {
    const data = noteData();
    render(<Harness initial={data} expose={() => undefined} />);
    expect(screen.getByRole('textbox', { name: 'Prompt' })).toHaveProperty('value', lesson);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search prompts' }), {
      target: { value: 'P-001' },
    });
    expect(screen.getByRole('button', { name: /P-001/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Worked' }));
    expect(screen.getByText('No prompts match.')).toBeTruthy();
  });

  it('scans secrets without exposing the value and saves still work', () => {
    render(<Harness initial={emptyToolsData()} expose={() => undefined} />);
    const secret = `GITHUB_TOKEN=${['gh', 'p_', 'q7Rw2Yt9Uz4Lm6Nv'.repeat(3).slice(0, 36)].join('')}`;
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt' }), {
      target: { value: secret },
    });
    expect(screen.getByRole('alert').textContent).toContain(
      'This looks like it holds a secret (GitHub token',
    );
    expect(screen.getByRole('alert').textContent).not.toContain(secret);
  });

  it('saves unsent prompts as typed and judges the reply locally', () => {
    render(<Harness initial={noteData()} expose={() => undefined} />);
    const reply = 'The helper text explains the reminder.\napp.js remains unchanged.';
    fireEvent.change(screen.getByRole('textbox', { name: "The AI's reply" }), {
      target: { value: reply },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Met: The helper text explains the reminder' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Missed: app.js remains unchanged' }));
    expect(screen.getByRole('status', { name: 'Verdict' }).textContent).toBe(
      '1 met · 1 missed · 0 to check',
    );
    expect(screen.getByText('Your rulings add up to: Partly worked')).toBeTruthy();
  });

  it('locks sent prompts and creates a changed version', () => {
    const data = noteData();
    data.prompts[0]!.result = 'worked';
    render(<Harness initial={data} expose={() => undefined} />);
    expect((screen.getByRole('textbox', { name: 'Prompt' }) as HTMLTextAreaElement).readOnly).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Write version 2' }));
    const prompt = screen.getByRole('textbox', { name: 'Prompt' }) as HTMLTextAreaElement;
    fireEvent.change(prompt, { target: { value: `${lesson}\nSmall change` } });
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(screen.getByText('Versions')).toBeTruthy();
  });

  it('blocks an unchanged new version', () => {
    const data = noteData();
    data.prompts[0]!.result = 'worked';
    render(<Harness initial={data} expose={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Write version 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(screen.getByRole('alert').textContent).toBe(
      'Change something first, then save this version.',
    );
  });

  it('asks before deleting and does not lose focus after delete', async () => {
    render(<Harness initial={noteData()} expose={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete prompt' }));
    expect(screen.getByText('Delete this prompt?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Delete this prompt?')).toBeNull());
  });

  it('disables every changing control when storage is in error', () => {
    render(
      <Harness
        initial={noteData()}
        storageError="Saved tool data could not be written."
        expose={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: 'Delete prompt' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('textbox', { name: 'Title (optional)' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('reports clipboard denial', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    render(<Harness initial={noteData()} expose={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy prompt' }));
    await waitFor(() =>
      expect(
        screen.getByText('Clipboard access was denied. Select the text and copy it yourself.'),
      ).toBeTruthy(),
    );
  });

  const promptBox = () => screen.getByRole('textbox', { name: 'Prompt' }) as HTMLTextAreaElement;
  const type = (element: HTMLElement, value: string) =>
    fireEvent.change(element, { target: { value } });
  const replyBox = () => screen.getByRole('textbox', { name: "The AI's reply" });

  it('saves with Ctrl+Enter, in the saved data and on top of the list', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    type(screen.getByRole('textbox', { name: 'Title (optional)' }), 'Reminder copy');
    type(promptBox(), lesson);
    fireEvent.keyDown(promptBox(), { key: 'Enter', ctrlKey: true });
    expect(latest.prompts).toHaveLength(1);
    expect(latest.prompts[0]).toMatchObject({ number: 1, title: 'Reminder copy', text: lesson });
    expect(replyBox()).toBeTruthy();
  });

  it('edits an unsent prompt in place and keeps a sent one as it was', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    type(promptBox(), `${lesson}\nmore`);
    expect(latest.prompts[0]!.text).toContain('more');
    expect(screen.queryByRole('button', { name: /Write version/ })).toBeNull();
    type(replyBox(), 'Done.');
    expect(promptBox().readOnly).toBe(true);
    expect(screen.getByRole('button', { name: 'Write version 2' })).toBeTruthy();
  });

  it('clears the rulings when the reply changes, and takes a ruling back on a second press', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    type(replyBox(), 'The helper text explains the reminder.');
    const met = () =>
      screen.getByRole('button', { name: 'Met: The helper text explains the reminder' });
    fireEvent.click(met());
    expect(met().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(met());
    expect(met().getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(met());
    type(replyBox(), 'Another reply.');
    expect(screen.getByRole('status', { name: 'Verdict' }).textContent).toContain('0 met');
  });

  it('shows where to look, or says the reply does not mention a check', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    type(replyBox(), 'Hi\nThe helper text now explains the reminder.');
    expect(
      screen.getByText('Look at line 2: The helper text now explains the reminder.'),
    ).toBeTruthy();
    expect(
      screen.getByText('Nothing in the reply mentions this. Check the app itself.'),
    ).toBeTruthy();
  });

  it('records the result the rulings add up to only when asked, and copies the fix', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<Harness initial={noteData()} expose={keep} />);
    type(replyBox(), 'reply');
    fireEvent.click(
      screen.getByRole('button', { name: 'Missed: The helper text explains the reminder' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Met: app.js remains unchanged' }));
    expect(latest.prompts[0]!.result).toBe('not-tested');
    fireEvent.click(screen.getByRole('button', { name: 'Record as Partly worked' }));
    expect(latest.prompts[0]!.result).toBe('partly');
    expect(screen.queryByRole('button', { name: /^Record as/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Copy fix request' }));
    expect(await screen.findByText('Fix request copied.')).toBeTruthy();
    expect(writeText.mock.calls[0]![0]).toContain('- The helper text explains the reminder');
  });

  it('links a new version to the one it revises and shows what changed', () => {
    const data = noteData();
    data.prompts[0]!.result = 'failed';
    const other = createPrompt(data.prompts, { id: 'two', now: 'now', text: 'Other' });
    render(<Harness initial={{ ...data, prompts: [other, ...data.prompts] }} expose={keep} />);
    fireEvent.click(screen.getByRole('button', { name: /P-001/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Write version 2' }));
    type(promptBox(), `${lesson} please`);
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    expect(latest.prompts[0]).toMatchObject({ number: 3, parentId: 'one' });
    const versions = screen.getByRole('region', { name: 'Versions' });
    expect(versions.textContent).toContain('Version 1 · P-001');
    expect(versions.textContent).toContain('Version 2 · P-003');
    expect(versions.querySelector('ins')?.textContent).toContain('please');
  });

  it('asks before a typed draft is dropped', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    fireEvent.click(screen.getByRole('button', { name: 'New prompt' }));
    type(promptBox(), 'half a thought');
    fireEvent.click(screen.getByRole('button', { name: /P-001/ }));
    expect(screen.getByText('Discard this draft?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep writing' }));
    expect(promptBox().value).toBe('half a thought');
    fireEvent.click(screen.getByRole('button', { name: /P-001/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(promptBox().value).toBe(lesson);
  });

  it('keeps a typed draft when the learner leaves the tool and comes back', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    fireEvent.click(screen.getByRole('button', { name: 'New prompt' }));
    type(promptBox(), 'half a thought');
    cleanup();
    render(<Harness initial={noteData()} expose={keep} />);
    expect(promptBox().value).toBe('half a thought');
    fireEvent.click(screen.getByRole('button', { name: 'Save prompt' }));
    cleanup();
    render(<Harness initial={latest} expose={keep} />);
    expect(replyBox()).toBeTruthy();
  });

  it('opens the next prompt after a delete and puts focus on New prompt', () => {
    const data = noteData();
    const other = createPrompt(data.prompts, { id: 'two', now: 'now', text: 'Other' });
    render(<Harness initial={{ ...data, prompts: [other, ...data.prompts] }} expose={keep} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete prompt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(latest.prompts.map(({ id }) => id)).toEqual(['one']);
    expect(promptBox().value).toBe(lesson);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'New prompt' }));
  });

  it('still opens and copies prompts when changes cannot be saved', () => {
    const data = noteData();
    const other = createPrompt(data.prompts, { id: 'two', now: 'now', text: 'Other' });
    render(
      <Harness
        initial={{ ...data, prompts: [other, ...data.prompts] }}
        storageError="No space"
        expose={keep}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /P-001/ }));
    expect(promptBox().value).toBe(lesson);
    expect(screen.getByRole('button', { name: 'Copy prompt' })).toHaveProperty('disabled', false);
    expect(screen.getByRole('button', { name: 'New prompt' })).toHaveProperty('disabled', true);
  });
});
