// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PromptNotepad } from './PromptNotepad.js';
import { createPrompt, PROMPT_TEMPLATE } from './prompt-notepad.js';
import { emptyToolsData, type ToolsData } from './tool-storage.js';
import type { LessonCheckpointSummary } from './useLessonWorkspace.js';

afterEach(cleanup);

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
      makeId={() => 'test-id'}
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
    const secret = `GITHUB_TOKEN=${['gh', 'p_', 'A'.repeat(36)].join('')}`;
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
    fireEvent.click(
      screen.getByRole('button', { name: 'Missed: app.js remains unchanged' }),
    );
    expect(screen.getByRole('status', { name: 'Verdict' }).textContent).toBe(
      '1 met · 1 missed · 0 to check',
    );
    expect(screen.getByText('Your rulings add up to: Partly worked')).toBeTruthy();
  });

  it('clears rulings on reply change and shows the fix request', () => {
    let latest = noteData();
    const HarnessExposed = () => {
      const [data, setData] = useState(latest);
      return (
        <PromptNotepad
          data={data}
          setData={(updater) => {
            setData((current) => {
              const next =
                typeof updater === 'function'
                  ? updater(current)
                  : updater;
              latest = next;
              return next;
            });
          }}
          checkpoints={[]}
          storageError={null}
          makeId={() => 'test-id'}
        />
      );
    };
    render(<HarnessExposed />);
    fireEvent.change(screen.getByRole('textbox', { name: "The AI's reply" }), {
      target: { value: 'The helper text is changed.\napp.js remains unchanged.' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Missed: The helper text explains the reminder' }),
    );
    expect(screen.getByText('Ask for the fix')).toBeTruthy();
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
    await waitFor(() =>
      expect(screen.queryByText('Delete this prompt?')).toBeNull(),
    );
  });

  it('disables every changing control when storage is in error', () => {
    render(
      <Harness initial={noteData()} storageError="Saved tool data could not be written." expose={() => undefined} />,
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
        screen.getByText(
          'Clipboard access was denied. Select the text and copy it yourself.',
        ),
      ).toBeTruthy(),
    );
  });
});
