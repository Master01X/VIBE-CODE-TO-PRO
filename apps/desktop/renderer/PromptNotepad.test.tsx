// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetUnsavedDraft, PromptNotepad } from './PromptNotepad.js';
import { createPrompt } from './prompt-notepad.js';
import { EXAMPLE_PROMPTS, PROMPT_STARTERS } from './prompt-starters.js';
import { emptyToolsData, type PromptResult, type ToolsData } from './tool-storage.js';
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

const testedData = (result: PromptResult = 'failed'): ToolsData => {
  const data = noteData();
  data.prompts[0]!.result = result;
  return data;
};
const withOther = (data: ToolsData): ToolsData => {
  const other = createPrompt(data.prompts, { id: 'two', now: 'now', text: 'Other' });
  return { ...data, prompts: [other, ...data.prompts] };
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const promptBox = () => screen.getByRole('textbox', { name: 'Prompt' }) as HTMLTextAreaElement;
const replyBox = () => screen.getByRole('textbox', { name: "The AI's reply" });
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const currentStep = () =>
  screen
    .getByRole('navigation', { name: 'Steps' })
    .querySelector('[aria-current="step"]')
    ?.getAttribute('aria-label');
const mockClipboard = (writeText: ReturnType<typeof vi.fn>) =>
  Object.assign(navigator, { clipboard: { writeText } });
const helper = 'The helper text explains the reminder';

describe('the start page', () => {
  it('offers starters and no list while nothing is saved', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    expect(screen.getByRole('heading', { name: 'What do you want the AI to do?' })).toBeTruthy();
    expect(screen.queryByRole('complementary', { name: 'Saved prompts' })).toBeNull();
    for (const { title, text } of PROMPT_STARTERS) {
      press(title);
      expect(promptBox().value).toBe(text);
      press('Discard draft');
    }
    expect(latest.prompts).toEqual([]);
  });

  it('puts the cursor on the blank the next-step tip is about, then steps through the rest', async () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('Add a small feature');
    const chosen = () =>
      promptBox().value.slice(promptBox().selectionStart, promptBox().selectionEnd);
    await waitFor(() => expect(chosen()).toBe('[the feature, in one sentence]'));
    expect(screen.getByText('8 blanks left to fill in')).toBeTruthy();
    press('Next blank');
    await waitFor(() => expect(chosen()).toBe('[files or features to leave alone]'));
  });

  it('walks through the example without saving anything', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('See a finished example');
    expect(promptBox().readOnly).toBe(true);
    press('Judge');
    press('Missed: The message disappears after I save a recipe');
    press('Improve');
    press('See version 2');
    expect(screen.getByText('Use it again')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Delete prompt' })).toBeNull();
    press('Start from this prompt');
    expect(promptBox().value).toBe(EXAMPLE_PROMPTS[0]!.text);
    expect(latest.prompts).toEqual([]);
  });
});

describe('writing', () => {
  it('does not save spaces', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('Write from scratch');
    type(promptBox(), '   ');
    press(/^Save and test/);
    expect(screen.getByRole('alert').textContent).toContain('Write a prompt');
    expect(latest.prompts).toEqual([]);
  });

  it('shows how strong the prompt is and adds a missing part on request', async () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('Write from scratch');
    expect(screen.getByText('Just started')).toBeTruthy();
    type(promptBox(), EXAMPLE_PROMPTS[0]!.text);
    expect(screen.getByText('Ready to send')).toBeTruthy();
    expect(screen.getByText('3 acceptance checks to judge the reply with')).toBeTruthy();
    type(promptBox(), 'Rewrite the reminder text only.');
    expect(button('Task: good')).toBeTruthy();
    press('Fill in this part');
    expect(promptBox().value).toBe(
      'Rewrite the reminder text only.\n\nAcceptance criteria:\n- [Observable outcome 1]\n- [Observable outcome 2]\n',
    );
    expect(button('Acceptance: not there yet')).toBeTruthy();
  });

  it('saves with Ctrl+Enter and moves on to the test', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('Write from scratch');
    type(screen.getByRole('textbox', { name: 'Title (optional)' }), 'Reminder copy');
    type(promptBox(), lesson);
    fireEvent.keyDown(promptBox(), { key: 'Enter', ctrlKey: true });
    expect(latest.prompts).toHaveLength(1);
    expect(latest.prompts[0]).toMatchObject({ number: 1, title: 'Reminder copy', text: lesson });
    expect(currentStep()).toBe('Test');
    expect(button(/P-001/)).toBeTruthy();
  });

  it('warns about a secret without showing it', () => {
    render(<Harness initial={emptyToolsData()} expose={keep} />);
    press('Write from scratch');
    const secret = `GITHUB_TOKEN=${['gh', 'p_', 'q7Rw2Yt9Uz4Lm6Nv'.repeat(3).slice(0, 36)].join('')}`;
    type(promptBox(), secret);
    expect(screen.getByRole('alert').textContent).toContain(
      'This looks like it holds a secret (GitHub token',
    );
    expect(screen.getByRole('alert').textContent).not.toContain(secret);
  });

  it('edits an unsent prompt in place and keeps a sent one as it was', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    type(promptBox(), `${lesson}\nmore`);
    expect(latest.prompts[0]!.text).toContain('more');
    press('Test');
    type(replyBox(), 'Done.');
    press('Write');
    expect(promptBox().readOnly).toBe(true);
  });

  it('asks before a typed draft is dropped', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    press('New prompt');
    press('Write from scratch');
    type(promptBox(), 'half a thought');
    press(/P-001/);
    expect(screen.getByText('Discard this draft?')).toBeTruthy();
    press('Keep writing');
    expect(promptBox().value).toBe('half a thought');
    press(/P-001/);
    press('Discard');
    expect(promptBox().value).toBe(lesson);
  });

  it('keeps a typed draft when the learner leaves the tool and comes back', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    press('New prompt');
    press('Write from scratch');
    type(promptBox(), 'half a thought');
    cleanup();
    render(<Harness initial={noteData()} expose={keep} />);
    expect(promptBox().value).toBe('half a thought');
    press(/^Save and test/);
    cleanup();
    render(<Harness initial={latest} expose={keep} />);
    expect(screen.queryByText(/not saved yet/)).toBeNull();
  });
});

describe('testing and judging', () => {
  const judge = (reply: string) => {
    press('Test');
    type(replyBox(), reply);
    press(/^Judge the reply/);
  };

  it('opens each prompt at the step that comes next', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    expect(currentStep()).toBe('Write');
    expect(button('Improve')).toHaveProperty('disabled', true);
    cleanup();
    const replied = noteData();
    replied.prompts[0]!.output = 'Done.';
    render(<Harness initial={replied} expose={keep} />);
    expect(currentStep()).toBe('Judge');
    cleanup();
    render(<Harness initial={testedData()} expose={keep} />);
    expect(currentStep()).toBe('Improve');
  });

  it('records the result only when asked, and copies the fix', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    render(<Harness initial={noteData()} expose={keep} />);
    judge('reply');
    expect(button('2 checks left to rule on')).toHaveProperty('disabled', true);
    press(`Missed: ${helper}`);
    press('Met: app.js remains unchanged');
    expect(screen.getByRole('status', { name: 'Verdict' }).textContent).toBe(
      '1 met · 1 missed · 0 to check',
    );
    expect(latest.prompts[0]!.result).toBe('not-tested');
    press(/^Record as Partly worked/);
    expect(latest.prompts[0]!.result).toBe('partly');
    expect(currentStep()).toBe('Improve');
    press('Copy fix request');
    expect(await screen.findByText('Fix request copied.')).toBeTruthy();
    expect(writeText.mock.calls[0]![0]).toContain(`- ${helper}`);
  });

  it('lets the learner choose the result, and take it back', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    press('Judge');
    press('Failed');
    expect(latest.prompts[0]!.result).toBe('failed');
    press('Failed');
    expect(latest.prompts[0]!.result).toBe('not-tested');
  });

  it('clears the rulings when the reply changes, and takes a ruling back on a second press', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    judge('The helper text explains the reminder.');
    const pressed = () => button(`Met: ${helper}`).getAttribute('aria-pressed');
    press(`Met: ${helper}`);
    expect(pressed()).toBe('true');
    press(`Met: ${helper}`);
    expect(pressed()).toBe('false');
    press(`Met: ${helper}`);
    press('Test');
    expect(screen.getByText('Changing the reply clears your rulings.')).toBeTruthy();
    type(replyBox(), 'Another reply.');
    press('Judge');
    expect(screen.getByRole('status', { name: 'Verdict' }).textContent).toContain('0 met');
  });

  it('shows where to look, or says the reply does not mention a check', () => {
    render(<Harness initial={noteData()} expose={keep} />);
    judge('Hi\nThe helper text now explains the reminder.');
    expect(button('Look at line 2: The helper text now explains the reminder.')).toBeTruthy();
    const lines = screen.getByRole('region', { name: 'The reply to check' });
    expect([...lines.querySelectorAll('.cited')].map((line) => line.textContent)).toEqual([
      'The helper text now explains the reminder.',
    ]);
    expect(
      screen.getByText('Nothing in the reply mentions this. Check the app itself.'),
    ).toBeTruthy();
  });

  it('reports clipboard denial', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    render(<Harness initial={noteData()} expose={keep} />);
    press('Test');
    press('Copy prompt');
    expect(
      await screen.findByText('Clipboard access was denied. Select the text and copy it yourself.'),
    ).toBeTruthy();
  });
});

describe('improving', () => {
  it('blocks an unchanged new version', () => {
    render(<Harness initial={testedData()} expose={keep} />);
    press('Write version 2');
    press(/^Save and test/);
    expect(screen.getByRole('alert').textContent).toBe(
      'Change something first, then save this version.',
    );
  });

  it('reminds the learner what was missed, links the version and shows what changed', () => {
    const data = testedData();
    data.prompts[0]!.marks = { [helper]: 'missed' };
    render(<Harness initial={withOther(data)} expose={keep} />);
    press(/P-001/);
    press('Write version 2');
    expect(screen.getByText('The last version missed').parentElement!.textContent).toContain(
      helper,
    );
    type(promptBox(), `${lesson} please`);
    press(/^Save and test/);
    expect(latest.prompts[0]).toMatchObject({ number: 3, parentId: 'one' });
    press('Judge');
    press('Worked');
    press(/^Next: improve it/);
    const versions = screen.getByRole('region', { name: 'Versions' });
    expect(versions.textContent).toContain('Version 1 · P-001');
    expect(versions.textContent).toContain('Version 2 · P-003');
    expect(versions.querySelector('ins')?.textContent).toContain('please');
  });
});

describe('the saved prompts', () => {
  it('searches and filters once there are enough to look through', () => {
    render(<Harness initial={withOther(noteData())} expose={keep} />);
    expect(screen.queryByRole('searchbox')).toBeNull();
    cleanup();
    const many = withOther(testedData('worked'));
    many.prompts.push({ ...many.prompts[0]!, id: 'three', number: 3 });
    many.prompts.push({ ...many.prompts[0]!, id: 'four', number: 4 });
    render(<Harness initial={many} expose={keep} />);
    type(screen.getByRole('searchbox', { name: 'Search prompts' }), 'P-001');
    expect(button(/P-001/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /P-002/ })).toBeNull();
    type(screen.getByRole('combobox', { name: 'Filter prompts' }), 'failed');
    expect(screen.getByText('No prompts match.')).toBeTruthy();
  });

  it('asks before deleting, then opens the next prompt with focus on New prompt', () => {
    render(<Harness initial={withOther(noteData())} expose={keep} />);
    press('Delete prompt');
    press('Keep');
    expect(latest.prompts).toHaveLength(2);
    press('Delete prompt');
    press('Delete');
    expect(latest.prompts.map(({ id }) => id)).toEqual(['one']);
    expect(promptBox().value).toBe(lesson);
    expect(document.activeElement).toBe(button('New prompt'));
    press('Delete prompt');
    press('Delete');
    expect(screen.getByRole('heading', { name: 'What do you want the AI to do?' })).toBeTruthy();
  });

  it('still opens and copies prompts when changes cannot be saved', () => {
    render(<Harness initial={withOther(noteData())} storageError="No space" expose={keep} />);
    press(/P-001/);
    expect(promptBox()).toHaveProperty('disabled', true);
    expect(screen.getByRole('textbox', { name: 'Title (optional)' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(button('Delete prompt')).toHaveProperty('disabled', true);
    expect(button('New prompt')).toHaveProperty('disabled', true);
    press('Test');
    expect(replyBox()).toHaveProperty('disabled', true);
    expect(button('Copy prompt')).toHaveProperty('disabled', false);
  });
});
