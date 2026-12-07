import { describe, expect, it } from 'vitest';
import { IDEA_CASES, STATEMENT_KINDS } from './idea-cases.js';

describe('Idea to Spec practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(IDEA_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(IDEA_CASES.map((c) => c.id)).size).toBe(IDEA_CASES.length);
  });

  it.each(IDEA_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const all = [...item.statements, ...item.twistStatements];
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    expect(new Set(all.map((s) => s.text)).size).toBe(all.length);
    const kinds = new Set(item.statements.map((s) => s.kind));
    // Every case makes the learner tell evidence from belief, and spot a solution and a vague goal.
    for (const kind of [
      'evidence',
      'assumption',
      'solution',
      'vague-success',
      'measurable-success',
    ])
      expect(kinds.has(kind as never), kind).toBe(true);
    expect(item.statements.length).toBeGreaterThanOrEqual(7);
    expect(item.twistStatements.length).toBeGreaterThan(0);
    expect(item.twistStatements.every((s) => s.kind === 'out-of-scope')).toBe(true);
    expect(item.cores[item.core]).toBeDefined();
    expect(new Set(item.cores).size).toBe(item.cores.length);
    for (const s of all) expect(s.why.length, s.id).toBeGreaterThan(8);
  });

  it('only uses known kinds, and the right first version moves around', () => {
    const known = new Set(STATEMENT_KINDS.map((k) => k.id));
    for (const item of IDEA_CASES)
      for (const s of [...item.statements, ...item.twistStatements])
        expect(known.has(s.kind)).toBe(true);
    const places = IDEA_CASES.map((c) => c.core);
    expect(new Set(places).size).toBeGreaterThanOrEqual(3);
  });

  it('never orders statements by kind (no pattern to copy)', () => {
    for (const item of IDEA_CASES) {
      const order = item.statements.map((s) => s.kind);
      expect(order.join()).not.toBe([...order].sort().join());
    }
  });

  it('fades hints: levels 1 and 2 have hints that point at real statements, level 3 none', () => {
    for (const item of IDEA_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const ids = new Set([...item.statements.map((s) => s.id), 'core']);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const id of Object.keys(item.hints ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it('gives the Scorer every ruling, its reason and the right first version', () => {
    for (const item of IDEA_CASES) {
      for (const s of [...item.statements, ...item.twistStatements])
        expect(item.answerKey).toContain(`"${s.text}" is ${s.kind}: ${s.why}`);
      expect(item.answerKey).toContain(item.cores[item.core]!);
    }
  });
});
