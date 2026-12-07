// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeReader } from './CodeReader.js';
import { CODE_READER_CASES } from './code-reader-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <CodeReader
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(cleanup);

describe('Code Reader', () => {
  it('cannot step before a prediction and feedback explains a right answer', () => {
    render(<Harness />);
    expect(screen.queryByRole('button', { name: 'Next round' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Calculate and print a basket total' }));
    expect(screen.getByText(/It starts from 20/).textContent).toBeTruthy();
    expect(JSON.parse(saved.answers!)[0].right).toBe(true);
  });

  it('raises streak for right answers and resets it for wrong answers', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Calculate and print a basket total' }));
    expect(saved.streak).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    fireEvent.click(screen.getByRole('button', { name: '22' }));
    expect(saved.streak).toBe('0');
    expect(JSON.parse(saved.answers!).at(-1).right).toBe(false);
  });

  it('updates state and output only after answering', () => {
    render(<Harness />);
    const state = screen.getByLabelText('State panel');
    expect(state.textContent).not.toContain('27');
    fireEvent.click(screen.getByRole('button', { name: 'Calculate and print a basket total' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    fireEvent.click(screen.getByRole('button', { name: '27' }));
    expect(screen.getByLabelText('State panel').textContent).toContain('27');
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    fireEvent.click(screen.getByRole('button', { name: 'The tax is missing and line 4 fails' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    fireEvent.click(screen.getByRole('button', { name: '27' }));
    expect(screen.getByLabelText('State panel').textContent).toContain('27');
  });

  it('supports spotting a failing line and its reason', () => {
    render(
      <Harness
        initial={{
          labCase: 'async-and-dom',
          progress: JSON.stringify({ snippetIndex: 0, roundIndex: 1 }),
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Select line 3 as failing' }));
    fireEvent.click(screen.getByRole('button', { name: 'A successful response throws' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check failure' }));
    expect(JSON.parse(saved.answers!).at(-1).right).toBe(true);
  });

  it('counts hints at level 2 and has none at level 3', () => {
    const { unmount } = render(<Harness initial={{ labCase: 'array-methods' }} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Double prices, filter the high ones, and print them' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show a hint (counts in your score)' }));
    expect(screen.getByText('Every item changes once.')).toBeTruthy();
    unmount();

    render(<Harness initial={{ labCase: 'closures-counters' }} />);
    expect(screen.queryByRole('button', { name: /Show a hint/ })).toBeNull();
    expect(screen.getByText('Level 3: no hints.')).toBeTruthy();
  });

  it('hides future answers and shows the full trace after a closed verdict', () => {
    const item = CODE_READER_CASES[0]!;
    const initial = {
      labCase: item.id,
      labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-07T10:00:00.000Z')),
    };
    const { unmount } = render(<Harness />);
    expect(screen.queryByText(/Right:/)).toBeNull();
    unmount();
    render(<Harness initial={initial} />);
    const debrief = screen.getByLabelText('Case closed · debrief');
    expect(debrief.textContent).toContain('Right:');
    expect(debrief.textContent).toContain('27');
  });

  it('clears legacy fields and Start over resets the set', () => {
    render(
      <Harness
        initial={{
          explainedLines: '["1"]',
          explanation: 'old',
          answers: JSON.stringify([
            {
              id: 'basket-purpose',
              snippetId: 'basket-total',
              kind: 'purpose',
              answer: 'x',
              right: true,
              hint: false,
            },
          ]),
          streak: '3',
          bestStreak: '3',
          progress: JSON.stringify({ snippetIndex: 1, roundIndex: 1 }),
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect([
      saved.explainedLines,
      saved.explanation,
      saved.answers,
      saved.streak,
      saved.bestStreak,
    ]).toEqual(['', '', '[]', '0', '0']);
  });

  it('shows results without a dead Finish set button', () => {
    const item = CODE_READER_CASES.find((entry) => entry.id === 'promises-ai-written')!;
    const snippet = item.snippets.at(-1)!;
    const round = snippet.rounds.at(-1)!;
    const answers = item.snippets
      .flatMap((traceSnippet) =>
        traceSnippet.rounds.map((traceRound) => ({
          id: traceRound.id,
          snippetId: traceSnippet.id,
          kind: traceRound.kind,
          answer: traceRound.answer,
          right: true,
          hint: false,
        })),
      )
      .filter((answer) => answer.id !== round.id);
    render(
      <Harness
        initial={{
          labCase: item.id,
          progress: JSON.stringify({
            snippetIndex: item.snippets.length - 1,
            roundIndex: snippet.rounds.length - 1,
          }),
          answers: JSON.stringify(answers),
        }}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Finish set' })).toBeNull();
  });

  it('clears selected line and hint state when the case changes', () => {
    const onChangeField = vi.fn();
    const { rerender } = render(
      <CodeReader
        session={{
          labCase: 'async-and-dom',
          progress: JSON.stringify({ snippetIndex: 0, roundIndex: 1 }),
        }}
        onChangeField={onChangeField}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Select line 3 as failing' }));
    rerender(
      <CodeReader session={{ labCase: 'closures-counters' }} onChangeField={onChangeField} />,
    );
    expect(screen.queryByRole('button', { name: 'Select line 3 as failing' })).toBeNull();
  });
});
