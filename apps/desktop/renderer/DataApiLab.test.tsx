// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CASE_FIELDS, recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { DataApiLab } from './DataApiLab.js';
import { DATA_CASES } from './data-cases.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <DataApiLab
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const enter = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const check = () => click('Check');
const pathField = () => screen.getByLabelText('Your path');
const checkCurrentPath = (path: string) => {
  enter('Your path', path);
  check();
};
const finishBaseTasks = () => {
  checkCurrentPath('data[1].name');
  enter('Your value', '2');
  check();
  click('The field is called streak, not streakCount');
  check();
};

afterEach(cleanup);

describe('Data and API Lab', () => {
  it('previews valid, invalid and crashing paths without executing code', () => {
    render(<Harness />);
    enter('Your path', 'data[1].name');
    expect(screen.getByText('Preview: "Run"')).toBeTruthy();

    enter('Your path', 'data..name');
    expect(screen.getByText('Preview: Not a plain path: use names, dots and [0]')).toBeTruthy();

    enter('Your path', 'data[99].name.first');
    expect(screen.getByText(/Real code would crash here: TypeError:/)).toBeTruthy();
  });

  it('clicking a response-tree value shows and copies its path', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Select name, name: "Run"' }));
    expect((pathField() as HTMLInputElement).value).toBe('data[1].name');
    expect(screen.getByText('Selected path:')).toBeTruthy();
  });

  it('renders null and an empty array as distinct JSON values', () => {
    const item = DATA_CASES.find((candidate) => candidate.id === 'one-habit')!;
    render(<Harness initial={{ [CASE_FIELDS.current]: item.id }} />);
    expect(screen.getByText('null')).toBeTruthy();
    expect(screen.getByText('[]')).toBeTruthy();
  });

  it('accepts a bare string value for a JSON string answer', () => {
    const item = DATA_CASES.find((candidate) => candidate.id === 'check-in-links')!;
    render(<Harness initial={{ [CASE_FIELDS.current]: item.id }} />);
    enter('Your value', 'Run');
    check();
    expect(screen.getByText('1 / 4 correct')).toBeTruthy();
    expect(saved.dataAttempts).toContain('"which-habit":1');
  });

  it('checks choice answers and counts a wrong attempt before a correct retry', () => {
    render(<Harness />);
    checkCurrentPath('data[1].name');
    enter('Your value', '2');
    check();
    click('The API sends streak as text');
    check();
    expect(screen.getByText(/Try again · 1 attempt/)).toBeTruthy();
    click('The field is called streak, not streakCount');
    check();
    expect(screen.getByText('3 / 4 correct')).toBeTruthy();
    expect(saved.dataAttempts).toContain('"undefined-streak":2');
  });

  it('counts attempts and reveals the right answer only after three misses', () => {
    render(<Harness />);
    enter('Your path', 'data[0].name');
    check();
    expect(screen.queryByText('Right answer: "Run"')).toBeNull();
    check();
    expect(screen.queryByText('Right answer: "Run"')).toBeNull();
    check();
    expect(screen.getByText('Right answer: "Run"')).toBeTruthy();
    expect(saved.dataAttempts).toContain('"second-name":3');
  });

  it('lands the twist only after all base tasks pass and switches to the new response', () => {
    render(<Harness />);
    checkCurrentPath('data[1].name');
    expect(saved[CASE_FIELDS.twist]).toBeUndefined();
    enter('Your value', '2');
    check();
    click('The field is called streak, not streakCount');
    check();
    expect(saved[CASE_FIELDS.twist]).toBe('habits-list');
    expect(screen.getByText('GET /v2/habits')).toBeTruthy();
    expect(screen.getByText('What broke')).toBeTruthy();
  });

  it('shows a saved path whose value changed in the What broke panel', () => {
    render(<Harness />);
    finishBaseTasks();
    expect(screen.getByLabelText('What broke').textContent).toContain(
      'data[1].name → before "Run", now TypeError:',
    );
  });

  it('lets the learner compare both response versions after the twist', () => {
    render(<Harness />);
    finishBaseTasks();
    expect(screen.getByText('GET /v2/habits')).toBeTruthy();
    click('v1 response');
    expect(screen.getByText('GET /v1/habits')).toBeTruthy();
  });

  it('updates both the screen and Scorer summary after the twist task', () => {
    render(<Harness />);
    finishBaseTasks();
    enter('Your path', 'habits.items[1].name');
    check();
    expect(screen.getByText('4 / 4 correct')).toBeTruthy();
    expect(saved.result).toContain('Tasks: 4/4 correct.');
  });

  it('fades hints by tier and counts level-two hints', () => {
    render(<Harness />);
    expect(screen.getByText('Lists count from 0. The habits are in data.')).toBeTruthy();

    const tier2 = DATA_CASES.find((item) => item.tier === 2)!;
    cleanup();
    render(<Harness initial={{ [CASE_FIELDS.current]: tier2.id }} />);
    expect(screen.getByRole('button', { name: 'Hint' })).toBeTruthy();
    click('Hint');
    expect(saved.dataHints).toContain(tier2.tasks[0]!.id);

    const tier3 = DATA_CASES.find((item) => item.tier === 3)!;
    cleanup();
    render(<Harness initial={{ [CASE_FIELDS.current]: tier3.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
  });

  it('keeps check code and canonical answers out of the open case UI', () => {
    render(<Harness />);
    expect(document.body.textContent).not.toContain('d =>');
    expect(document.body.textContent).not.toContain('data[1].name');
    expect(document.body.textContent).not.toContain('correct:');
  });

  it('clears legacy fields on the first save and safely falls back from corrupt saved JSON', () => {
    render(
      <Harness
        initial={{
          jsonText: '{bad',
          apiLimit: '2',
          apiCalled: 'true',
          dataAnswers: '{bad',
          dataAttempts: '[broken',
        }}
      />,
    );
    expect(screen.getByLabelText('JSON response tree')).toBeTruthy();
    enter('Your path', 'data[1].name');
    expect(saved.jsonText).toBe('');
    expect(saved.apiLimit).toBe('');
    expect(saved.apiCalled).toBe('');
    expect(screen.getByText('Preview: "Run"')).toBeTruthy();
  });

  it('keeps the Scorer summary task count in sync with the screen', () => {
    render(<Harness />);
    expect(screen.getByText('0 / 3 correct')).toBeTruthy();
    checkCurrentPath('data[1].name');
    expect(screen.getByText('1 / 3 correct')).toBeTruthy();
    expect(saved.result).toContain('Tasks: 1/3 correct.');
    enter('Your value', '2');
    check();
    expect(screen.getByText('2 / 3 correct')).toBeTruthy();
    expect(saved.result).toContain('Tasks: 2/3 correct.');
  });

  it('shows every answer and canonical path in the debrief after the case is closed', () => {
    const item = DATA_CASES[0]!;
    const initial = {
      [CASE_FIELDS.current]: item.id,
      [CASE_FIELDS.log]: serializeCaseLog(
        recordCaseScore([], item, 88, '2026-12-08T00:00:00.000Z'),
      ),
      dataAnswers: JSON.stringify({ 'second-name': 'data[1].name' }),
      dataAttempts: JSON.stringify({ 'second-name': 1 }),
      dataChecked: JSON.stringify({ 'second-name': 'data[1].name' }),
    };
    render(<Harness initial={initial} />);
    expect(screen.getByText('Case debrief')).toBeTruthy();
    expect(screen.getByText('Canonical path: data[1].name')).toBeTruthy();
    expect(screen.getAllByText(/Right answer: "Run"/)).toHaveLength(2);
  });
});
