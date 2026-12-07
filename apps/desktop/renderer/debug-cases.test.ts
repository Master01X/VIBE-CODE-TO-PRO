import { describe, expect, it } from 'vitest';
import { DEBUG_CASES, type DebugCase } from './debug-cases.js';
import { DEBUG_OUTCOMES } from './debug-outcomes.js';
import { computeOutcomes } from './debug-runner.testkit.js';

const passes = (item: DebugCase, patch: string) =>
  item.scenarios.filter((s) => item.outcomes.results[patch]?.[s.id] === s.expected);
const fails = (item: DebugCase, patch: string) =>
  item.scenarios.filter((s) => item.outcomes.results[patch]?.[s.id] !== s.expected);

describe('Debug Lab cases', () => {
  it('has three cases at level 1, three at level 2 and two at level 3, with unique ids', () => {
    expect(DEBUG_CASES.map((item) => item.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    expect(new Set(DEBUG_CASES.map((item) => item.id)).size).toBe(DEBUG_CASES.length);
  });

  it('stores exactly what the real code gives for every run, patch and probe', async () => {
    expect(Object.keys(DEBUG_OUTCOMES).sort()).toEqual(DEBUG_CASES.map((c) => c.id).sort());
    for (const item of DEBUG_CASES) expect(await computeOutcomes(item)).toEqual(item.outcomes);
  });

  it.each(DEBUG_CASES.map((item) => [item.id, item] as const))('%s is well formed', (_, item) => {
    const length = item.code.length;
    const ids = (list: readonly { id: string }[]) => new Set(list.map((entry) => entry.id)).size;
    expect(ids(item.scenarios)).toBe(item.scenarios.length);
    expect(ids(item.patches)).toBe(item.patches.length);
    expect(item.bugLine).toBeGreaterThanOrEqual(1);
    expect(item.bugLine).toBeLessThanOrEqual(length);
    for (const probe of item.probes) {
      expect(probe.line).toBeLessThanOrEqual(length);
      expect(probe.watch.length).toBeGreaterThan(0);
    }
    for (const patch of item.patches)
      for (const [line, text] of Object.entries(patch.lines)) {
        expect(Number(line)).toBeLessThanOrEqual(length);
        expect(text).not.toBe(item.code[Number(line) - 1]);
      }
    expect(item.causes).toContain(item.cause);
    expect(new Set(item.causes).size).toBe(item.causes.length);
    expect(item.fixes.every((id) => item.patches.some((p) => p.id === id))).toBe(true);
  });

  it.each(DEBUG_CASES.map((item) => [item.id, item] as const))(
    '%s teaches the method: reproduce, then a real fix beats every trap',
    (_, item) => {
      const reported = item.scenarios.filter((s) => s.reported);
      const twist = item.scenarios.filter((s) => s.twist);
      expect(reported.length).toBeGreaterThan(0);
      expect(twist).toHaveLength(1);
      // Every reported run fails as sent, and at least one run passes, so one try is not enough.
      for (const s of reported) expect(item.outcomes.results.none?.[s.id]).not.toBe(s.expected);
      expect(passes(item, 'none').length).toBeGreaterThan(0);
      // Each right fix passes every run, the twist included, and keeps the bug line in view.
      for (const id of item.fixes) expect(fails(item, id)).toEqual([]);
      // Every other patch still fails something.
      for (const patch of item.patches.filter((p) => !item.fixes.includes(p.id)))
        expect(fails(item, patch.id).length, patch.id).toBeGreaterThan(0);
      // The twist matters: some trap passes every run before it and fails only the twist.
      const twistOnly = item.patches.filter(
        (p) =>
          !item.fixes.includes(p.id) &&
          fails(item, p.id).length === 1 &&
          fails(item, p.id)[0]?.id === twist[0]!.id,
      );
      expect(twistOnly.length).toBeGreaterThan(0);
      // Every wrong patch is explained for the Scorer in a trap note.
      for (const patch of item.patches.filter((p) => !item.fixes.includes(p.id)))
        expect(
          item.traps.some((note) => note.includes(patch.id)),
          patch.id,
        ).toBe(true);
    },
  );

  it('fades the help by level: hints at 1 and 2, none at 3; AI suggestions from level 2', () => {
    for (const item of DEBUG_CASES) {
      expect(item.hints === undefined).toBe(item.tier === 3);
      expect(item.patches.some((p) => p.ai)).toBe(item.tier >= 2);
    }
  });

  it('does not put the right cause in the same place every time', () => {
    const places = DEBUG_CASES.map((item) => item.causes.indexOf(item.cause));
    for (const place of new Set(places))
      expect(places.filter((p) => p === place).length).toBeLessThanOrEqual(3);
  });

  it('gives the Scorer the cause, the right fixes and what each trap still breaks', () => {
    for (const item of DEBUG_CASES) {
      expect(item.answerKey).toContain(`line ${item.bugLine}: ${item.cause}`);
      for (const id of item.fixes) expect(item.answerKey).toContain(id);
      for (const note of item.traps) expect(item.answerKey).toContain(note);
    }
  });

  it('shows real JavaScript surprises in the probes', () => {
    const probe = (id: string, run: string, line: number) =>
      DEBUG_CASES.find((c) => c.id === id)!.outcomes.probes[run]?.[String(line)];
    expect(probe('leaderboard-order', 'twelve', 3)?.[0]?.sorted).toBe('[12, 4, 9]');
    expect(probe('no-habits-yet', 'two', 6)?.[0]?.habits).toBe('Promise { <pending> }');
    expect(probe('over-budget', 'stickers', 6)?.[0]?.total).toBe('0.30000000000000004');
    expect(probe('missing-monday', 'oldest-day', 5)?.[0]).toEqual({
      day: '94',
      start: '94',
      inWeek: 'false',
    });
  });
});
