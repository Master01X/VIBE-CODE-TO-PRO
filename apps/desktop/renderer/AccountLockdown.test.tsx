// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AccountLockdown } from './AccountLockdown.js';
import { LOCKDOWN_CASES } from './account-lockdown-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <AccountLockdown
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = LOCKDOWN_CASES[0]!;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const open = (index: number) =>
  fireEvent.click(
    within(screen.getByLabelText('Accounts and secrets')).getAllByRole('button')[index]!,
  );

afterEach(cleanup);

describe('Account Lockdown', () => {
  it('rates an account, picks a fix and notes the consequence, all saved for the Scorer', () => {
    render(<Harness />);
    open(0);
    click('Fix now');
    click(item.items[0]!.fixes[1]!.text);
    fireEvent.change(screen.getByLabelText('What could someone do with it?'), {
      target: { value: 'reset every other password' },
    });
    expect(JSON.parse(saved.ratings!)).toEqual({
      email: { urgency: 'now', fix: 1, note: 'reset every other password' },
    });
    expect(saved.result).toContain('Urgency: Fix now');
    expect(saved.result).toContain(item.items[0]!.fixes[1]!.text);
    expect(saved.result).toContain('reset every other password');
    expect(screen.getAllByText('Fix now').length).toBeGreaterThan(1);
  });

  it('the alert lands after three ratings, and the plan keeps the order the steps were added', () => {
    render(<Harness />);
    for (const index of [0, 1]) {
      open(index);
      click('Fine as it is');
    }
    expect(screen.queryByRole('button', { name: /^Alert/ })).toBeNull();
    open(2);
    click('Fix this week');
    expect(saved.labTwist).toBe(item.id);
    click(/^Alert/);
    const [a, b] = [item.alert.steps[2]!.text, item.alert.steps[1]!.text];
    click(a);
    click(b);
    const plan = within(screen.getByLabelText('Response plan')).getAllByRole('listitem');
    expect(plan.map((li) => li.textContent)).toEqual([`${a}Remove`, `${b}Remove`]);
    expect(saved.result).toContain(`1. ${a} 2. ${b}`);
    click(`Remove step: ${a}`);
    expect(JSON.parse(saved.plan!)).toEqual([1]);
  });

  it('after the verdict, a debrief shows the right urgency, fix and first step', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          ratings: JSON.stringify({ email: { urgency: 'soon', fix: 0, note: '' } }),
          plan: JSON.stringify([2]),
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 70, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('Urgency right on 0 of');
    expect(debrief.textContent).toContain('(you said fix this week)');
    expect(debrief.textContent).toContain('Your fix falls short');
    expect(debrief.textContent).toContain('with the right first step');
    expect(screen.queryByRole('button', { name: 'Fix now' })).toBeNull();
  });
});
