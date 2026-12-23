// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AppOrganizer } from './AppOrganizer.js';
import { ORGANIZER_CASES, questionsOf } from './app-organizer-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { appOrganizerUnfinished } from './lab-unfinished.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <AppOrganizer
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = ORGANIZER_CASES[0]!;
const questions = questionsOf(item);
const options = () => within(screen.getByRole('group')).getAllByRole('button');
const next = () => fireEvent.click(document.querySelector('.gate-next')!);
const file = () => screen.getByLabelText('The case file').textContent!;
const answer = (count: number, from = 0) => {
  for (const q of questions.slice(from, from + count)) {
    fireEvent.click(options()[q.right]!);
    next();
  }
};
const before = questions.length - item.steps.length;

afterEach(cleanup);

describe('App Organizer', () => {
  it('marks an answer, explains it and writes the right home into the map', () => {
    render(<Harness />);
    answer(1);
    expect(screen.getByText('Features · 1 of 6')).toBeTruthy();
    expect(file()).not.toContain('→ A main section');
    fireEvent.click(options()[3]!);
    expect(options()[3]!.className).toContain('wrong');
    expect(options()[0]!.className).toContain('right');
    expect(screen.getByText(item.features[0]!.reason)).toBeTruthy();
    expect(file()).toContain('→ A main section');
    expect(saved.result).toContain('In Settings (wrong)');
  });

  it('opens settings and labels only when the features are sorted', () => {
    render(<Harness />);
    expect(file()).not.toContain('Labels and order');
    answer(1 + item.features.length);
    expect(screen.getByText('Settings · 1 of 3')).toBeTruthy();
    expect(file()).not.toContain('Labels and order');
    expect(file()).not.toContain('Late request');
  });

  it('the late request lands last, and the case ends with a written answer', () => {
    render(<Harness />);
    expect(appOrganizerUnfinished(saved)).toEqual([
      'the main navigation',
      '6 features',
      '3 settings to group',
      '2 labels or orders',
      '2 decisions on the late request',
      'your written answer',
    ]);
    answer(before);
    expect(saved.labTwist).toBe(item.id);
    expect(file()).toContain(item.message.text);
    answer(item.steps.length, before);
    expect(appOrganizerUnfinished(saved)).toEqual(['your written answer']);
    fireEvent.change(screen.getByLabelText('Write to Jonas'), {
      target: { value: 'Hello' },
    });
    expect(appOrganizerUnfinished(saved)).toEqual([]);
    // The Scorer gets every question and answer in words.
    for (const q of questions) expect(saved.result).toContain(`${q.options[q.right]} (right)`);
    expect(saved.result).toContain('Written answer to Jonas: Hello');
    expect(saved.result).not.toMatch(/not answered|not written|not arrived|\(wrong\)/);
  });

  it('after the verdict, a debrief shows each decision and an answer that works', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          homes: '{"recipes":0,"add":3}',
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 40, '2026-12-23T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!.textContent!;
    expect(debrief).toContain(`1 of ${questions.length} decisions were right.`);
    expect(debrief).toContain('✓ All recipes');
    expect(debrief).toContain('You said: In Settings');
    expect(debrief).toContain(item.modelReply);
    expect(screen.queryByRole('group')).toBeNull();
  });
});
