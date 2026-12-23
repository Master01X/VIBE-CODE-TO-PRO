// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlawSpotter } from './FlawSpotter.js';
import { ATTACKS, FLAW_CASES, markedLines, type MarkedLine } from './flaw-spotter-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { flawSpotterUnfinished } from './lab-unfinished.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <FlawSpotter
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = FLAW_CASES[0]!;
const lines = markedLines(item);
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const options = (group: string) =>
  within(screen.getByRole('group', { name: group })).getAllByRole('button') as HTMLButtonElement[];
const code = () => screen.getByLabelText('The agent’s change').textContent!;
const answer = (line: MarkedLine) => {
  click(line.flaw ? 'A flaw' : 'Safe');
  if (line.flaw) {
    const { attack, best } = line.flaw;
    click('Name the attack');
    fireEvent.click(
      options('Which attack does it allow?')[ATTACKS.findIndex(({ id }) => id === attack)]!,
    );
    click('Choose the fix');
    fireEvent.click(options('Which version is safe?')[best]!);
  }
  click(/^(Next line|Hear what the agent says)$/);
};

afterEach(cleanup);

describe('Flaw Spotter', () => {
  it('starts with a way forward, and any marked line can be opened first', () => {
    render(<Harness />);
    click('Start with line 1');
    expect(screen.getByText('Line 1 of 5')).toBeTruthy();
    click(/^Line 4: /);
    expect(screen.getByText('Line 4 of 5')).toBeTruthy();
    // Ordinary lines are there to read, not to open.
    expect(code()).toContain("app.post('/comments'");
    expect(screen.queryByRole('button', { name: /app\.post/ })).toBeNull();
  });

  it('a check shows what it finds and is used up; without checks the learner decides', () => {
    render(<Harness />);
    expect(screen.getByRole('status').textContent).toBe('8 checks left');
    click('Start with line 1');
    click('Trace the data');
    expect(screen.getByLabelText('Check results').textContent).toContain('typed by the member');
    expect(screen.getByRole('status').textContent).toBe('7 checks left');
    expect(options('Checks')[0]!.disabled).toBe(true);
    expect(saved.result).toContain('checks used: Where it comes from');
    cleanup();
    const used = Object.fromEntries(
      lines
        .slice(1)
        .flatMap(({ id }) => ['trace', 'docs'].map((tool) => [`${id}:${tool}`, 1] as const)),
    );
    render(<Harness initial={{ checks: JSON.stringify(used) }} />);
    click('Start with line 1');
    expect(options('Checks').every((button) => button.disabled)).toBe(true);
    expect(screen.getByText(/^No checks left/)).toBeTruthy();
  });

  it('a flaw asks for the attack and the safe version, and shows the repaired line', () => {
    render(<Harness />);
    const insert = lines[1]!;
    click(/^Line 2: /);
    click('Safe');
    expect(options('Is this line a flaw?')[1]!.className).toContain('wrong');
    expect(screen.getByText(insert.why)).toBeTruthy();
    click('Name the attack');
    fireEvent.click(options('Which attack does it allow?')[0]!);
    expect(options('Which attack does it allow?')[1]!.className).toContain('right');
    click('Choose the fix');
    const wrong = (insert.flaw!.best + 1) % 3;
    fireEvent.click(options('Which version is safe?')[wrong]!);
    expect(screen.getByText(/The safe one: The values travel apart/)).toBeTruthy();
    expect(code()).toContain(insert.flaw!.fixes[insert.flaw!.best]!.code);
    click('Next line');
    // The desk goes on with the first line that is not done.
    expect(screen.getByText('Line 1 of 5')).toBeTruthy();
    expect(saved.result).toContain('ruled: SAFE (wrong)');
  });

  it('a safe line needs only the ruling', () => {
    render(<Harness />);
    click('Start with line 1');
    answer(lines[0]!);
    expect(screen.getByText('Line 2 of 5')).toBeTruthy();
    expect(flawSpotterUnfinished(saved)[0]).toBe('4 marked lines');
  });

  it('after the last line the promises land, then the request; only then is it finished', () => {
    render(<Harness />);
    expect(flawSpotterUnfinished(saved)).toEqual([
      '5 marked lines',
      '3 promises of the agent',
      'your request to the agent',
    ]);
    click('Start with line 1');
    lines.forEach(answer);
    expect(saved.labTwist).toBe(item.id);
    for (const { safer } of item.promises) click(safer ? 'It is safer' : 'It is not safer');
    expect(flawSpotterUnfinished(saved)).toEqual(['your request to the agent']);
    fireEvent.change(screen.getByLabelText('Ask for the safe version'), {
      target: { value: 'Use parameters and textContent' },
    });
    expect(flawSpotterUnfinished(saved)).toEqual([]);
    expect(saved.result).toContain('Request sent back: Use parameters and textContent');
    expect(saved.result).not.toMatch(/not answered|not written|not arrived|\(wrong\)/);
  });

  it('a reload goes on where the learner was', () => {
    render(<Harness initial={{ rulings: '{"length":1,"insert":0}' }} />);
    expect(screen.getByText('Line 2 of 5 · The attack')).toBeTruthy();
  });

  it('after the verdict, a debrief shows flaws, false alarms and a request that works', () => {
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          rulings: '{"length":0,"insert":0,"count":1,"comment":1,"name":1}',
          attacks: '{"insert":1,"comment":1}',
          fixes: JSON.stringify({ insert: lines[1]!.flaw!.best }),
          promises: '{"word":1,"csp":1}',
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 40, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!.textContent!;
    expect(debrief).toContain('You found 1 of 2 flaws, with 1 false alarm.');
    expect(debrief).toContain('Right attack on 1, safe version on 1.');
    expect(debrief).toContain('✓ Line 2: a flaw');
    expect(debrief).toContain('✗ Line 4: a flaw');
    expect(debrief).toContain('You said: Safe.');
    expect(debrief).toContain('A request that would work');
    expect(screen.queryByRole('group')).toBeNull();
  });
});
