// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CheckRunner } from './CheckRunner.js';
import { CHECK_CASES, CHECKS, type Finding } from './check-runner-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <CheckRunner
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = CHECK_CASES[0]!;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const options = (group: string) =>
  within(screen.getByRole('group', { name: group })).getAllByRole('button') as HTMLButtonElement[];
const checkOf = (f: Finding) => CHECKS.findIndex(({ id }) => id === f.check);
const solve = (f: Finding, fix = f.best) => {
  fireEvent.click(options('Which check reported this?')[checkOf(f)]!);
  click('Next question');
  fireEvent.click(options('What is really wrong?')[f.cause]!);
  click('Next question');
  fireEvent.click(options('What do you do about it?')[fix]!);
};

afterEach(cleanup);

describe('Check Runner', () => {
  it('asks one question at a time, marks it, and moves on when the learner does', () => {
    render(<Harness />);
    const first = item.findings[0]!;
    expect(screen.getByText('Finding 1 of 4 · Question 1 of 3')).toBeTruthy();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    const wrong = (checkOf(first) + 1) % CHECKS.length;
    fireEvent.click(options('Which check reported this?')[wrong]!);
    expect(options('Which check reported this?')[wrong]!.className).toContain('wrong');
    expect(options('Which check reported this?')[checkOf(first)]!.className).toContain('right');
    expect(options('Which check reported this?')[wrong]!.disabled).toBe(true);
    click('Next question');
    expect(screen.getByText('Finding 1 of 4 · Question 2 of 3')).toBeTruthy();
    expect(JSON.parse(saved.sorts!)).toEqual({ [first.id]: wrong });
  });

  it('a reload opens on the first unanswered question', () => {
    const first = item.findings[0]!;
    render(<Harness initial={{ sorts: JSON.stringify({ [first.id]: 1 }) }} />);
    expect(screen.getByText('Finding 1 of 4 · Question 2 of 3')).toBeTruthy();
  });

  it('a fix shows its diff in the terminal and is saved in words', () => {
    render(<Harness />);
    const first = item.findings[0]!;
    solve(first);
    expect(screen.getByLabelText('Check output').textContent).toContain(
      first.fixes[first.best]!.diff[0]!,
    );
    expect(screen.getByText('Finding 2 of 4 · Question 1 of 3')).toBeTruthy();
    expect(saved.result).toContain(`fix: ${first.fixes[first.best]!.text}`);
    expect(saved.labTwist).toBeUndefined();
  });

  it('the agent’s changes land after two fixes, then the request goes back', () => {
    render(<Harness />);
    solve(item.findings[0]!);
    solve(item.findings[1]!);
    expect(saved.labTwist).toBe(item.id);
    for (const change of item.changes) {
      expect(screen.getByText(`“${change.says}”`)).toBeTruthy();
      click(change.accept ? 'Accept' : 'Reject');
    }
    fireEvent.change(screen.getByLabelText('Send the rejected changes back'), {
      target: { value: 'Undo the comment in src/summary.js' },
    });
    expect(saved.result).toContain(
      'src/history.js, “Removed an import that nothing uses.”: ACCEPT',
    );
    expect(saved.result).toContain('Request sent back: Undo the comment in src/summary.js');
    click('Back to the findings (2 left)');
    expect(screen.getByText('Finding 3 of 4 · Question 1 of 3')).toBeTruthy();
  });

  it('a fix that does not clear its finding shows up again in the last run', () => {
    render(<Harness />);
    item.findings.forEach((f, index) => {
      const still = f.fixes.findIndex(({ kind }) => kind === 'still');
      solve(f, still < 0 ? f.best : still);
      if (index === 1) click(/^Back to the findings/);
    });
    const output = screen.getByLabelText('Check output').textContent!;
    const rerun = output.slice(output.lastIndexOf('$ npm run check'));
    expect(rerun).toContain('eqeqeq');
    expect(rerun).not.toContain('no-unused-vars');
  });

  it('after the verdict, a debrief shows the best fixes and a request that would work', () => {
    const [first] = item.findings;
    const silence = first!.fixes.findIndex(({ kind }) => kind === 'silence');
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          sorts: JSON.stringify({ [first!.id]: checkOf(first!) }),
          fixes: JSON.stringify({ [first!.id]: silence }),
          calls: JSON.stringify({ [item.changes[0]!.id]: 0 }),
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('Right check on 1 of 4');
    expect(debrief.textContent).toContain('which only silences the check');
    expect(debrief.textContent).toContain('✓ Accept src/history.js');
    expect(debrief.textContent).toContain('A request that would work');
    expect(screen.queryByRole('group')).toBeNull();
  });
});
