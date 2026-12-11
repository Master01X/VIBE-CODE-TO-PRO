import { describe, expect, it } from 'vitest';
import {
  COMPONENT_CASES,
  FEEDBACK_VERDICTS,
  SPLIT_VERDICTS,
  TRACE_VERDICTS,
} from './component-cases.js';
import { componentFlow, componentName } from './component-own-checks.js';

describe('Component Playground practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(COMPONENT_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(COMPONENT_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every verdict somewhere', () => {
    const split = new Set(COMPONENT_CASES.flatMap((c) => c.split.map((s) => s.verdict)));
    const trace = new Set(COMPONENT_CASES.flatMap((c) => c.trace.map((t) => t.verdict)));
    const feedback = new Set(COMPONENT_CASES.flatMap((c) => c.feedback.map((f) => f.verdict)));
    expect([...split].sort()).toEqual(SPLIT_VERDICTS.map((v) => v.id).sort());
    expect([...trace].sort()).toEqual(TRACE_VERDICTS.map((v) => v.id).sort());
    expect([...feedback].sort()).toEqual(FEEDBACK_VERDICTS.map((v) => v.id).sort());
  });

  describe.each(COMPONENT_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [
        ...item.split.map((r) => r.id),
        ...item.trace.map((r) => r.id),
        ...item.feedback.map((r) => r.id),
      ];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.owners).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(item.owners[item.ownerAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
    });

    it('proposes PascalCase components, each named once', () => {
      const names = item.split.map((row) => componentName(row.text));
      for (const [index, name] of names.entries())
        expect(name, item.split[index]!.text).toBeTruthy();
      expect(new Set(names).size).toBe(names.length);
    });

    it('has at least one unconfirmed guess and one row of each kind it needs', () => {
      expect(item.trace.some((row) => row.verdict === 'guess')).toBe(true);
      expect(item.trace.some((row) => row.verdict === 'event')).toBe(true);
      expect(item.split.some((row) => row.verdict === 'keep')).toBe(true);
    });

    it('agrees with the own-project error check on every Error message', () => {
      // “Wrong for this state” depends on what happened, not on the words, so text cannot tell.
      for (const row of item.feedback.filter((f) => f.state === 'Error' && f.verdict !== 'wrong')) {
        const check = componentFlow({ stateNotes: `Error: ${row.text}` }).checks.find(
          (c) => c.id === 'states-error',
        )!;
        expect(check.state, row.id).toBe(row.verdict === 'ok' ? 'ok' : 'warn');
      }
    });

    it('sketches the screen in short monospace lines', () => {
      expect(item.sketch.length).toBeGreaterThanOrEqual(3);
      for (const line of item.sketch) expect(line.length).toBeLessThanOrEqual(56);
    });

    it('keeps every answer in its grading key', () => {
      for (const row of [...item.split, ...item.trace, ...item.feedback])
        expect(item.answerKey).toContain(row.text);
      expect(item.answerKey).toContain(item.owners[item.ownerAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'split',
        'trace',
        'owner',
        'feedback',
        'twist',
        ...item.split.map((r) => r.id),
        ...item.trace.map((r) => r.id),
        ...item.feedback.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
