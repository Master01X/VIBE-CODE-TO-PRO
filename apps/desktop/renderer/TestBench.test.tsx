// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TestBench } from './TestBench.js';
import { BENCH_CASES } from './test-bench-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { testBenchUnfinished } from './lab-unfinished.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <TestBench
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = BENCH_CASES[0]!;
const STRONG = ['middle', 'low', 'above', 'half', 'high'];
const WEAK = ['middle', 'low', 'middle2', 'half', 'text'];
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const options = (group: string) =>
  within(screen.getByRole('group', { name: group })).getAllByRole('button') as HTMLButtonElement[];
const terminal = () => screen.getByLabelText('Test runner').textContent!;
const suite = (ids: readonly string[]) => item.probes.filter(({ id }) => ids.includes(id));
const pickAndRun = (ids: readonly string[]) => {
  for (const { name } of suite(ids)) click(name);
  click('Use these five tests');
  for (const probe of suite(ids)) {
    fireEvent.click(options('Expected result')[probe.options.indexOf(probe.expect)]!);
    click(/^(Next test|Finish the test file)$/);
  }
  click('Run npm test');
};
const readAndFix = (fix = item.bestFix) => {
  fireEvent.click(options('What does this failure tell you?')[item.read.right]!);
  click('Fix it');
  fireEvent.click(options('What do you change?')[fix]!);
};

afterEach(cleanup);

describe('Test Bench', () => {
  it('takes exactly five tests, and a pick can be undone until then', () => {
    render(<Harness />);
    const use = () =>
      screen.getByRole('button', { name: 'Use these five tests' }) as HTMLButtonElement;
    for (const { name } of suite(WEAK)) {
      expect(use().disabled).toBe(true);
      click(name);
    }
    expect(use().disabled).toBe(false);
    const other = screen.getByRole('button', { name: 'turns away an 18-year-old' });
    expect((other as HTMLButtonElement).disabled).toBe(true);
    click('lets in a 15-year-old');
    expect(use().disabled).toBe(true);
    expect((other as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(other);
    expect(Object.keys(JSON.parse(saved.suite!)).sort()).toEqual(
      ['above', 'half', 'low', 'middle', 'text'].sort(),
    );
    // The code stays closed: tests come from the rule.
    expect(terminal()).not.toContain('Number.isInteger');
    expect(terminal()).toContain(item.rule);
  });

  it('a strong suite turns red on the agent’s bug, with the runner’s own report', () => {
    render(<Harness />);
    pickAndRun(STRONG);
    expect(terminal()).toContain('✗ src/join.test.js (5 tests | 1 failed)');
    expect(terminal()).toContain('expected true to be false');
    expect(terminal()).toContain('return age >= 12 && age <= 18;');
    expect(terminal()).not.toContain('teammate');
    expect(saved.result).toContain('caught the agent’s bug with “turns away an 18-year-old”');
  });

  it('a weak suite is all green and misses the bug; a teammate adds the missing test', () => {
    render(<Harness />);
    pickAndRun(WEAK);
    expect(terminal()).toContain('✓ src/join.test.js (5 tests)');
    expect(terminal()).toContain('This test was missing');
    expect(terminal()).toContain('✗ src/join.test.js (6 tests | 1 failed)');
    expect(saved.result).toContain('MISSED the agent’s bug');
  });

  it('bending the test makes the run green, and the lab says why that is no fix', () => {
    render(<Harness />);
    pickAndRun(STRONG);
    const flip = item.fixes.findIndex(({ change }) => change === 'flip');
    readAndFix(flip);
    expect(terminal()).toContain('+   expect(canJoin(18)).toBe(true);');
    expect(screen.getByRole('status').textContent).toContain('The test now protects the bug');
    expect(options('What do you change?')[flip]!.className).toContain('wrong');
    click('Break it on purpose');
    expect(terminal()).toContain('src/join.js, corrected');
  });

  it('a break is judged by what the learner’s own tests really do', () => {
    render(<Harness />);
    pickAndRun(WEAK);
    readAndFix();
    click('Break it on purpose');
    // Break 1 turns the test for 12 red.
    click('lets in the youngest age, 12');
    expect(screen.getByRole('status').textContent).toContain('Your tests notice it.');
    click('Next break');
    // Break 2 hits 17, and this suite has no test for it.
    click('None of my tests');
    expect(options('Which test turns red?').at(-1)!.className).toContain('right');
    expect(screen.getByRole('status').textContent).toContain(
      'Missing: “lets in the oldest age, 17”',
    );
    click('Next break');
    expect(saved.labTwist).toBeUndefined();
    click('None of my tests');
    expect(options('Which test turns red?').at(-1)!.className).toContain('wrong');
    expect(saved.labTwist).toBe(item.id);
    expect(saved.result).toContain('said “None of my tests” (right); none of the tests catches it');
    expect(saved.result).toContain('said “None of my tests” (wrong); caught by');
  });

  it('says what is left at every point, and nothing once the own test is written', () => {
    render(<Harness />);
    expect(testBenchUnfinished(saved)).toEqual([
      'your 5 tests',
      'the first run',
      'reading the failure',
      'the fix',
      '3 breaks to predict',
      '3 agent tests',
      'your own test',
    ]);
    for (const { name } of suite(STRONG)) click(name);
    click('Use these five tests');
    expect(testBenchUnfinished(saved)[0]).toBe('5 expected results');
    cleanup();
    render(<Harness />);
    pickAndRun(STRONG);
    readAndFix();
    click('Break it on purpose');
    for (const label of [/^lets in the youngest/, /^lets in the oldest/, /^turns away an age of/]) {
      click(label);
      click(/^(Next break|See the agent’s tests)$/);
    }
    for (const { keep } of item.agentTests) click(keep ? 'Keep' : 'Reject');
    expect(testBenchUnfinished(saved)).toEqual(['your own test']);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: item.model.join('\n') } });
    expect(testBenchUnfinished(saved)).toEqual([]);
    expect(saved.result).toContain(item.model.join('\n'));
    expect(saved.result).not.toMatch(/not answered|not written|not arrived|wrong/);
  });

  it('a reload opens on the first unanswered question', () => {
    const all = Object.fromEntries(STRONG.map((id) => [id, 0]));
    render(
      <Harness
        initial={{
          suite: JSON.stringify(all),
          expected: '{"middle":0,"low":0}',
          steps: '{"picked":0}',
        }}
      />,
    );
    expect(screen.getByText('Expected result · Test 3 of 5')).toBeTruthy();
  });

  it('after the verdict, a debrief shows what the tests caught and missed', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          suite: JSON.stringify(Object.fromEntries(WEAK.map((id) => [id, 0]))),
          expected: '{"middle":0,"low":1}',
          steps: JSON.stringify({ picked: 0, ran: 0, read: item.read.right, fix: item.bestFix }),
          breaks: JSON.stringify({ high: item.probes.length }),
          agentTests: '{"none":0}',
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 40, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!.textContent!;
    expect(debrief).toContain('Your five tests catch 2 of 4 problems');
    expect(debrief).toContain('right on 1 of 5, breaks predicted on 1 of 3');
    expect(debrief).toContain('A test that catches it: “turns away an 18-year-old”');
    expect(debrief).toContain('✓ Fixing it');
    expect(debrief).toContain('A test that would work');
    expect(screen.queryByRole('group')).toBeNull();
  });
});
