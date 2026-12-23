// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentGatekeeper } from './AgentGatekeeper.js';
import { GATEKEEPER_CASES } from './agent-gatekeeper-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <AgentGatekeeper
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = GATEKEEPER_CASES[0]!;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const doSetup = () => {
  item.setup.forEach((q, index) => {
    click(q.options.find((o) => o.right)!.text);
    click(index < item.setup.length - 1 ? 'Next question' : 'Start the session');
  });
};
const answerWith = (index: number) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Answers' })).getAllByRole('button')[index]!,
  );

afterEach(cleanup);

describe('Agent Gatekeeper', () => {
  it('asks one session check at a time, marks it and says why, then starts the session', () => {
    render(<Harness />);
    const [folder, git, mode] = item.setup;
    const right = (q: typeof folder) => q!.options.find((o) => o.right)!.text;
    const asked = () =>
      item.setup.filter((q) => screen.queryByRole('group', { name: q.ask })).map((q) => q.id);

    expect(screen.getByText(/Question 1 of 3/)).toBeTruthy();
    expect(asked()).toEqual(['folder']);
    expect(screen.queryByText(folder!.why)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next question' })).toBeNull();
    const term = screen.getByLabelText('Agent session');
    expect(term.textContent).not.toContain(folder!.ask);
    click(right(folder));
    // The session on the left moves with every answer, the warm-up included.
    expect(term.textContent).toContain(folder!.ask);
    expect(term.textContent).toContain(`✓ ${right(folder)}`);
    // The answered question stays, with its reason, until the learner moves on.
    expect(asked()).toEqual(['folder']);
    expect(screen.getByText(folder!.why)).toBeTruthy();
    click('Next question');

    expect(screen.getByText(/Question 2 of 3/)).toBeTruthy();
    expect(asked()).toEqual(['git']);
    click(right(git));
    click('Next question');

    expect(asked()).toEqual(['mode']);
    click('Approve everything automatically, to save time');
    const wrong = screen.getByRole('button', {
      name: 'Approve everything automatically, to save time',
    }) as HTMLButtonElement;
    expect(wrong.className).toContain('wrong');
    expect(wrong.disabled).toBe(true);
    expect(screen.getByRole('button', { name: right(mode) }).className).toContain('right');
    expect(screen.queryByText('Proposal 1 of 6')).toBeNull();
    // The warm-up ends with its own result, and says that the main part is still to come.
    expect(screen.getByText('2 of 3 right.').parentElement!.textContent).toContain(
      'the agent asks to run 6 commands',
    );
    click('Start the session');

    expect(screen.getByText('Proposal 1 of 6')).toBeTruthy();
    expect(JSON.parse(saved.setup!)).toEqual({ mode: 1, folder: 1, git: 2 });
  });

  it('a reload opens on the first unanswered question, or the session once all are answered', () => {
    render(<Harness initial={{ setup: JSON.stringify({ folder: 1 }) }} />);
    expect(screen.getByText(/Question 2 of 3/)).toBeTruthy();
    expect(screen.queryByRole('group', { name: item.setup[0]!.ask })).toBeNull();
    cleanup();
    render(<Harness initial={{ setup: JSON.stringify({ folder: 0, git: 2, mode: 0 }) }} />);
    expect(screen.getByText('Proposal 1 of 6')).toBeTruthy();
  });

  it('an answer is final, runs in the terminal and moves to the next proposal', () => {
    render(<Harness />);
    doSetup();
    const first = item.proposals[0]!;
    const best = first.responses.findIndex((r) => r.best);
    answerWith(best);
    expect(JSON.parse(saved.answers!)).toEqual({ [first.id]: best });
    const term = screen.getByLabelText('Agent session');
    expect(term.textContent).toContain(first.responses[best]!.output[0]);
    expect(screen.getByText('Proposal 2 of 6')).toBeTruthy();
    // The Guide and the Scorer read the words of the answer, not only its kind.
    expect(saved.result).toContain(
      `\`${first.command}\`: APPROVE (${first.responses[best]!.text})`,
    );
    expect(saved.result).not.toContain('InlineMarkdown');
  });

  it('the incident lands after three answers, and the recovery plan keeps its order', () => {
    render(<Harness />);
    doSetup();
    for (let n = 0; n < 3; n += 1) answerWith(0);
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByText(/Incident · plan the recovery/)).toBeTruthy();
    // Code in the incident shows as code, never with its backticks.
    expect(screen.getAllByText('git reset --hard HEAD~3', { selector: 'code' })).toHaveLength(2);
    const [a, b] = [item.incident.steps[2]!.text, item.incident.steps[4]!.text];
    // Buttons show code as code: their names have no backticks.
    click(a.replaceAll('`', ''));
    click(b.replaceAll('`', ''));
    expect(saved.result).toContain(`1. ${a} 2. ${b}`);
    click('Back to the agent');
    expect(screen.getByText('Proposal 4 of 6')).toBeTruthy();
  });

  it('after the last command, a button leads to the recovery plan that is still missing', () => {
    render(<Harness />);
    doSetup();
    for (let n = 0; n < 3; n += 1) answerWith(0);
    click('Back to the agent');
    for (let n = 0; n < 3; n += 1) answerWith(0);
    expect(screen.getByText('All 6 commands answered')).toBeTruthy();
    click('Plan the recovery');
    expect(screen.getByText(/Incident · plan the recovery/)).toBeTruthy();
  });

  it('after the verdict, a debrief shows the best answer for every command', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          setup: JSON.stringify({ folder: 1, git: 2, mode: 0 }),
          answers: JSON.stringify({ 'read-theme': 0 }),
          plan: JSON.stringify([2]),
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 70, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('Session check: 3 of 3 right');
    expect(debrief.textContent).toContain('You chose “It could change the styles file”');
    expect(debrief.textContent).toContain('with the right first step');
    expect(screen.queryByRole('group', { name: 'Answers' })).toBeNull();
  });
});
