// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeReader } from './CodeReader.js';
import { CODE_READER_CASES } from './code-reader-cases.js';
import { CODE_READER_STEPS } from './code-reader-steps.generated.js';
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

const at = (labCase: string, snippetIndex: number, roundIndex: number) => ({
  labCase,
  progress: JSON.stringify({ snippetIndex, roundIndex }),
});
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const lastAnswer = () => JSON.parse(saved.answers!).at(-1) as { right: boolean; hint: boolean };
const statePanel = () => screen.getByLabelText('State panel').textContent ?? '';

afterEach(cleanup);

describe('Code Reader', () => {
  it('cannot step before a prediction, and the feedback explains the answer', () => {
    render(<Harness />);
    expect(screen.queryByRole('button', { name: 'Next round' })).toBeNull();
    click('Work out a basket total with tax and print it');
    expect(screen.getByText(/Only line 5 prints/)).toBeTruthy();
    expect(lastAnswer().right).toBe(true);
    expect(screen.getByRole('button', { name: 'Next round' })).toBeTruthy();
  });

  it('a right prediction raises the streak and a wrong one resets it', () => {
    render(<Harness />);
    click('Work out a basket total with tax and print it');
    expect(saved.streak).toBe('1');
    click('Next round');
    click('205');
    expect(saved.streak).toBe('0');
    expect(saved.bestStreak).toBe('1');
    expect(lastAnswer().right).toBe(false);
  });

  it('the state and output panels change only after the prediction is answered', () => {
    render(<Harness />);
    click('Work out a basket total with tax and print it');
    click('Next round');
    expect(statePanel()).not.toContain('25');
    click('25');
    expect(statePanel()).toContain('25');
    click('Next round');
    click('27');
    click('Next round');
    click('Line 4 stops with an error: tax is not defined');
    expect(statePanel()).toContain('Nothing printed yet');
    click('Next round');
    click('27');
    expect(
      within(screen.getByLabelText('State panel')).getByText('27', { selector: 'code' }),
    ).toBeTruthy();
  });

  it('answers “which line runs next” by clicking the code line', () => {
    render(<Harness initial={at('if-else', 0, 1)} />);
    expect(screen.queryByRole('button', { name: 'Line 6' })).toBeNull();
    click('Predict line 6 runs next');
    expect(lastAnswer().right).toBe(true);
    expect(statePanel()).toContain('undefined');
  });

  it('checks an AI claim with a verdict and the line that proves it', () => {
    render(<Harness initial={at('if-else', 1, 3)} />);
    click('False');
    click('Select line 4 as proof');
    click('Check claim');
    expect(lastAnswer().right).toBe(true);
  });

  it('finds the failing line and its reason', () => {
    render(<Harness initial={at('array-methods', 1, 3)} />);
    click('Select line 3 as failing');
    click('It works out the new price but never returns it');
    click('Check failure');
    expect(lastAnswer().right).toBe(true);
  });

  it('a wrong line with the right reason is still wrong', () => {
    render(<Harness initial={at('array-methods', 1, 3)} />);
    click('Select line 5 as failing');
    click('It works out the new price but never returns it');
    click('Check failure');
    expect(lastAnswer().right).toBe(false);
  });

  it('hints are free at level 1, count at level 2 and do not exist at level 3', () => {
    const first = render(<Harness />);
    click('Show a hint');
    click('Work out a basket total with tax and print it');
    expect(lastAnswer().hint).toBe(true);
    expect(saved.result).toContain('Hints used: 1.');
    first.unmount();

    const second = render(<Harness initial={{ labCase: 'array-methods' }} />);
    click('Show a hint (counts in your score)');
    expect(screen.getByText(/Skim to the end first/)).toBeTruthy();
    second.unmount();

    render(<Harness initial={{ labCase: 'closures-and-loops' }} />);
    expect(screen.queryByRole('button', { name: /Show a hint/ })).toBeNull();
    expect(screen.getByText('Level 3: no hints.')).toBeTruthy();
  });

  it('keeps answers hidden before the verdict and shows the full trace after it', () => {
    const item = CODE_READER_CASES[0]!;
    const { unmount } = render(<Harness />);
    expect(screen.queryByLabelText('Case closed · debrief')).toBeNull();
    expect(document.body.textContent).not.toContain('Line 2 made total 25');
    unmount();
    render(
      <Harness
        initial={{
          labCase: item.id,
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-07T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByLabelText('Case closed · debrief');
    expect(debrief.textContent).toContain('Line 2 made total 25');
    expect(debrief.textContent).toContain('Right: 27');
  });

  it('shows the results when the last round is answered, with right/total by kind', () => {
    const item = CODE_READER_CASES.find((entry) => entry.id === 'order-equality-mutation')!;
    const last = item.snippets.at(-1)!;
    const answers = item.snippets
      .flatMap((s) =>
        s.rounds.map((r) => ({
          id: r.id,
          snippetId: s.id,
          kind: r.kind,
          answer: r.answer,
          right: true,
          hint: false,
        })),
      )
      .slice(0, -1);
    render(
      <Harness
        initial={{
          ...at(item.id, item.snippets.length - 1, last.rounds.length - 1),
          answers: JSON.stringify(answers),
        }}
      />,
    );
    click('First listed: 10');
    expect(screen.queryByRole('button', { name: 'Next round' })).toBeNull();
    expect(screen.getByText(/Set complete/)).toBeTruthy();
    expect(screen.getByLabelText('Set results').textContent).toContain('100% accuracy');
    expect(saved.result).toContain('Right by kind:');
    expect(saved.result).toContain('fail 2/2');
    expect(saved.result).not.toContain('First listed: 10');
  });

  it('clears the old version’s fields, and Start over resets the set', () => {
    render(
      <Harness
        initial={{
          explainedLines: '["1"]',
          explanation: 'old',
          streak: '3',
          bestStreak: '3',
          progress: JSON.stringify({ snippetIndex: 1, roundIndex: 1 }),
        }}
      />,
    );
    click('Start over');
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect([
      saved.explainedLines,
      saved.explanation,
      saved.answers,
      saved.streak,
      saved.bestStreak,
      saved.progress,
    ]).toEqual(['', '', '[]', '0', '0', JSON.stringify({ snippetIndex: 0, roundIndex: 0 })]);
  });

  it('clears a chosen line when the case changes', () => {
    const onChangeField = vi.fn();
    const { rerender } = render(
      <CodeReader
        session={{
          labCase: 'array-methods',
          progress: JSON.stringify({ snippetIndex: 1, roundIndex: 3 }),
        }}
        onChangeField={onChangeField}
      />,
    );
    click('Select line 3 as failing');
    expect(screen.getByRole('button', { name: 'Check failure' })).toHaveProperty('disabled', true);
    rerender(
      <CodeReader
        session={{
          labCase: 'objects-and-returns',
          progress: JSON.stringify({ snippetIndex: 1, roundIndex: 4 }),
        }}
        onChangeField={onChangeField}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Select line 3 as failing' }).getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('a line question never marks the answer, and says which line the learner picked', () => {
    render(<Harness initial={at('array-methods', 1, 3)} />);
    expect(document.querySelectorAll('.cr-lines li[data-mark]')).toHaveLength(0);
    expect(screen.getByText('click a line to answer')).toBeTruthy();
    click('Select line 5 as failing');
    expect(screen.getByText(/Your pick: line 5\. Click another line to change it/)).toBeTruthy();
    click('Select line 3 as failing');
    expect(screen.getByText(/Your pick: line 3\./)).toBeTruthy();
    expect(document.querySelectorAll('.cr-line.chosen')).toHaveLength(1);
  });

  it('a value question marks the line it is about, and numbers the question', () => {
    render(<Harness initial={at(CODE_READER_CASES[0]!.id, 0, 1)} />);
    expect(document.querySelectorAll('.cr-lines li[data-mark="question"]')).toHaveLength(1);
    expect(screen.getByText(/Question 2 of \d+ in basket\.js/)).toBeTruthy();
  });

  it('steps by clicking lines, never past the question, with no step buttons', () => {
    const { steps, reach } = CODE_READER_STEPS[`${CODE_READER_CASES[0]!.id}/basket`]!;
    render(<Harness />);
    expect(screen.getByText(/Nothing has run yet/)).toBeTruthy();
    click('Work out a basket total with tax and print it');
    click('Next round');
    expect(screen.getByText(/Nothing has run yet/)).toBeTruthy();
    click('25');
    const visible = reach['basket-after-2']!;
    expect(visible).toBeLessThan(steps.length);
    click('Step through the code');
    expect(screen.getByText(`Step 1 of ${visible}: about to run line 1`)).toBeTruthy();
    for (const name of ['First', '◀ Back', 'Next ▶', 'Last'])
      expect(screen.queryByRole('button', { name })).toBeNull();
    expect(document.querySelectorAll('.cr-lines li.step')).toHaveLength(1);
    click('Step to line 2');
    expect(statePanel()).toContain('total');
    expect(statePanel()).toContain('20');
    click('Back to the question');
    expect(document.querySelectorAll('.cr-lines li.step')).toHaveLength(0);
    expect(statePanel()).toContain('25');
    click('Step through the code');
    click('Next round');
    expect(screen.queryByText(/Step 1 of/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Step through the code' })).toBeTruthy();
  });

  it('once a line question is answered, the lines lock and show the pick and the right line', () => {
    render(<Harness initial={at('array-methods', 1, 3)} />);
    click('Select line 5 as failing');
    click('It works out the new price but never returns it');
    click('Check failure');
    expect(screen.queryByRole('button', { name: /Select line \d+ as failing/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Check failure' })).toBeNull();
    expect(document.querySelector('li[data-mark="your pick"]')).toBeTruthy();
    expect(document.querySelector('li[data-mark="right line"]')).toBeTruthy();
    expect(
      screen.getByText(/You picked line 5: .* The line that goes wrong is line 3/),
    ).toBeTruthy();
  });

  it('while stepping, clicking a line jumps to the next time it runs', () => {
    const { steps, reach } = CODE_READER_STEPS[`${CODE_READER_CASES[0]!.id}/basket`]!;
    render(<Harness />);
    click('Work out a basket total with tax and print it');
    click('Next round');
    click('25');
    click('Step through the code');
    const visible = reach['basket-after-2']!;
    const ran = steps.slice(0, visible).findIndex((s) => s.line === 2);
    click('Step to line 2');
    expect(screen.getByText(`Step ${ran + 1} of ${visible}: about to run line 2`)).toBeTruthy();
    click('Step to line 5');
    expect(screen.getByText('Line 5 has not run yet at this point.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /as failing/ })).toBeNull();
  });
});
