// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PrivacyDesk } from './PrivacyDesk.js';
import { PRIVACY_CASES, questionsOf } from './privacy-desk-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { privacyDeskUnfinished } from './lab-unfinished.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PrivacyDesk
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = PRIVACY_CASES[0]!;
const questions = questionsOf(item);
const options = () => within(screen.getByRole('group')).getAllByRole('button');
const next = () => fireEvent.click(document.querySelector('.gate-next')!);
const file = () => screen.getByLabelText('The case file').textContent!;
const answer = (count: number) => {
  for (const q of questions.slice(0, count)) {
    fireEvent.click(options()[q.right]!);
    next();
  }
};

afterEach(cleanup);

describe('Privacy Desk', () => {
  it('marks an answer, explains it and shows the repaired row', () => {
    render(<Harness />);
    answer(1);
    expect(screen.getByText('Data map · 2 of 4')).toBeTruthy();
    expect(file()).not.toContain('Repaired');
    fireEvent.click(options()[0]!);
    expect(options()[0]!.className).toContain('wrong');
    expect(options()[1]!.className).toContain('right');
    expect(screen.getByText(/is not a purpose/)).toBeTruthy();
    expect(file()).toContain('Repaired: Not collected.');
    expect(saved.result).toContain('Fine as it is (wrong)');
  });

  it('opens each part of the case file only when the one before is done', () => {
    render(<Harness />);
    expect(file()).not.toContain('Privacy policy');
    answer(item.rows.length);
    expect(file()).toContain('Privacy policy');
    expect(file()).not.toContain('Licences');
    expect(file()).not.toContain('Inbox');
  });

  it('an untrue sentence asks for the proof, without giving it away first', () => {
    render(<Harness />);
    answer(item.rows.length);
    fireEvent.click(options()[1]!);
    expect(screen.queryByText(item.claims[0]!.reason)).toBeNull();
    next();
    expect(options().map((b) => b.textContent)).toEqual([
      'Who uses it',
      'Email address',
      'Class bookings',
      'Backup copies',
    ]);
  });

  it('the message lands after the licences, and the case ends with a written answer', () => {
    render(<Harness />);
    expect(privacyDeskUnfinished(saved)).toEqual([
      '4 rows of the data map',
      '3 policy sentences',
      '2 licences',
      '2 inbox decisions',
      'your written answer',
    ]);
    answer(questions.length - item.steps.length);
    expect(saved.labTwist).toBe(item.id);
    expect(file()).toContain(item.message.text);
    for (const step of item.steps) {
      fireEvent.click(options()[step.best]!);
      next();
    }
    expect(privacyDeskUnfinished(saved)).toEqual(['your written answer']);
    fireEvent.change(screen.getByLabelText('Write to Farah'), { target: { value: 'Hello' } });
    expect(privacyDeskUnfinished(saved)).toEqual([]);
    expect(saved.result).toContain('Written answer to Farah: Hello');
    expect(saved.result).not.toMatch(/not answered|not written|not arrived|\(wrong\)/);
  });

  it('a sentence without its proof is still to do', () => {
    render(<Harness />);
    answer(item.rows.length + 1);
    expect(privacyDeskUnfinished(saved)[0]).toBe('3 policy sentences');
    cleanup();
    render(<Harness initial={{ ...saved }} />);
    expect(screen.getByText('Which part of the case file shows that it is not true?')).toBeTruthy();
  });

  it('after the verdict, a debrief shows each decision and an answer that works', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          rows: '{"email":0,"birthday":0}',
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 40, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!.textContent!;
    expect(debrief).toContain(`1 of ${questions.length} decisions were right.`);
    expect(debrief).toContain('✓ Email address');
    expect(debrief).toContain('You said: Fine as it is');
    expect(debrief).toContain(item.modelReply);
    expect(screen.queryByRole('group')).toBeNull();
  });
});
