import { describe, expect, it } from 'vitest';
import {
  AN_ERROR,
  BENCH_CASES,
  SUITE_SIZE,
  assertion,
  caught,
  report,
  suiteOf,
  type BenchCase,
  type Edit,
  type Fails,
  type Probe,
} from './test-bench-cases.js';

/** A value as the test file writes it. */
const show = (value: unknown): string =>
  Array.isArray(value)
    ? `[${value.map(show).join(', ')}]`
    : typeof value === 'string'
      ? `'${value}'`
      : String(value);

/** Runs one call on a version of the code. */
const run = (lines: readonly string[], fn: string, call: string): string => {
  const code = `${lines.join('\n').replace('export ', '')}\nreturn (${call});`;
  try {
    return show((new Function(code) as () => unknown)());
  } catch (error) {
    expect(error, fn).toBeInstanceOf(Error);
    return `Error: ${(error as Error).message}`;
  }
};

const passes = (probe: Probe, got: string) =>
  probe.expect === AN_ERROR ? got.startsWith('Error: ') : got === probe.expect;

/** Which tests fail when this line of the code is replaced, found by running it. */
const failsOf = (item: BenchCase, was: string, now: string): Fails => {
  expect(
    item.source.filter((line) => line === was),
    `${item.id}: ${was}`,
  ).toHaveLength(1);
  const lines = item.source.map((line) => (line === was ? now : line));
  return Object.fromEntries(
    item.probes.flatMap((probe) => {
      const got = run(lines, item.fn, probe.call);
      return passes(probe, got) ? [] : [[probe.id, got]];
    }),
  );
};

const spread = (positions: readonly number[]) => {
  for (const position of [0, 1, 2])
    expect(positions.filter((x) => x === position).length).toBeLessThanOrEqual(3);
};

describe('Test Bench cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(BENCH_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(BENCH_CASES.map(({ id }) => id)).size).toBe(6);
    for (const item of BENCH_CASES)
      for (const list of [item.probes, item.breaks, item.agentTests])
        expect(new Set(list.map(({ id }) => id)).size, item.id).toBe(list.length);
  });

  it.each(BENCH_CASES.map((item) => [item.id, item] as const))(
    '%s: every result the runner prints is what the code really does',
    (_, item) => {
      for (const probe of item.probes) {
        expect(probe.options, `${item.id}/${probe.id}`).toContain(probe.expect);
        expect(new Set(probe.options).size).toBe(probe.options.length);
        expect(passes(probe, run(item.source, item.fn, probe.call)), probe.id).toBe(true);
      }
      const edits: Edit[] = [item.bug, ...item.breaks];
      for (const { was, now, fails } of edits) expect(failsOf(item, was, now), now).toEqual(fails);
      for (const { change } of item.fixes)
        if (typeof change === 'object')
          expect(failsOf(item, item.bug.was, change.now), change.now).toEqual(change.fails);
    },
  );

  it('one suite of five catches the bug and every break; a careless one misses the bug', () => {
    for (const item of BENCH_CASES) {
      const edits = [item.bug, ...item.breaks];
      const suites = (from: number, left: number): Probe[][] =>
        left === 0
          ? [[]]
          : item.probes
              .slice(from)
              .flatMap((p, i) => suites(from + i + 1, left - 1).map((rest) => [p, ...rest]));
      const all = suites(0, SUITE_SIZE);
      expect(all).toHaveLength(56);
      const strong = all.filter((s) => edits.every(({ fails }) => caught(s, fails).length > 0));
      expect(strong.length, item.id).toBeGreaterThan(0);
      expect(strong.length, item.id).toBeLessThan(28);
      expect(all.some((s) => !caught(s, item.bug.fails).length)).toBe(true);
      for (const edit of edits) expect(Object.keys(edit.fails).length, edit.now).toBeGreaterThan(0);
      // The first five in the list are not a strong suite: the learner has to choose.
      expect(strong, item.id).not.toContainEqual(item.probes.slice(0, SUITE_SIZE));
    }
  });

  it('a teammate adds the missing test only when the suite misses the bug', () => {
    const item = BENCH_CASES[0]!;
    const pick = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, 0]));
    expect(suiteOf(item, pick('above', 'low')).extra).toBeUndefined();
    const weak = suiteOf(item, pick('middle', 'low'));
    expect(weak.extra?.id).toBe('above');
    expect(weak.all.map(({ id }) => id)).toEqual(['middle', 'low', 'above']);
  });

  it('prints a report the way a test runner does', () => {
    const [club, , , , , wallet] = BENCH_CASES;
    const above = club!.probes.filter(({ id }) => id === 'middle' || id === 'above');
    expect(report(club!, above, club!.bug.fails)).toEqual([
      '✗ src/join.test.js (2 tests | 1 failed)',
      '  ✗ canJoin > turns away an 18-year-old',
      '    AssertionError: expected true to be false',
      '    - Expected   false',
      '    + Received   true',
      '    ❯ src/join.test.js:10:25',
      'Tests  1 failed | 1 passed (2)',
    ]);
    expect(report(club!, above, {}, 1)).toEqual([
      '✓ src/join.test.js (2 tests | 1 skipped)',
      'Tests  1 passed | 1 skipped (2)',
    ]);
    const all = wallet!.probes.filter(({ id }) => id === 'all');
    expect(report(wallet!, all, wallet!.breaks[1]!.fails)[2]).toBe('    Error: Not enough money');
    expect(assertion(wallet!.probes.find(({ id }) => id === 'zero')!)).toBe(
      'expect(() => withdraw(1000, 0)).toThrow();',
    );
  });

  it('answers move around, and every case has one real test among the agent’s', () => {
    spread(BENCH_CASES.map((item) => item.read.right));
    spread(BENCH_CASES.map((item) => item.bestFix));
    spread(BENCH_CASES.map((item) => item.agentTests.findIndex(({ keep }) => keep)));
    for (const item of BENCH_CASES) {
      expect(item.agentTests.filter(({ keep }) => keep)).toHaveLength(1);
      const { change } = item.fixes[item.bestFix]!;
      expect(change).toEqual({ now: item.bug.was, fails: {} });
    }
  });

  it('the answer key names every result, break, fix, agent test and an example', () => {
    for (const { answerKey, ...item } of BENCH_CASES) {
      for (const p of item.probes) expect(answerKey).toContain(`${p.call} → ${p.expect}`);
      for (const b of item.breaks) expect(answerKey).toContain(b.what);
      for (const t of item.agentTests) expect(answerKey).toContain(t.why);
      expect(answerKey).toContain(item.fixes[item.bestFix]!.text);
      expect(answerKey).toContain(item.read.options[item.read.right]!);
      expect(answerKey).toContain(item.model.join('\n'));
    }
  });
});
