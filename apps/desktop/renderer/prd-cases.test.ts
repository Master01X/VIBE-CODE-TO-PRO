import { describe, expect, it } from 'vitest';
import { PRD_SECTIONS } from './prd-doc.js';
import { PRD_CASES, PRD_FLAWS, PRD_OWN_FIELDS } from './prd-cases.js';

describe('PRD Builder practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(PRD_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(PRD_CASES.map((c) => c.id)).size).toBe(PRD_CASES.length);
  });

  it.each(PRD_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const known = new Set(PRD_FLAWS.map((f) => f.id));
    expect(new Set(item.draft.map((l) => l.id)).size).toBe(item.draft.length);
    expect(new Set(item.draft.map((l) => l.text)).size).toBe(item.draft.length);
    for (const line of item.draft) {
      expect(known.has(line.flaw), line.id).toBe(true);
      expect(line.why.length, line.id).toBeGreaterThan(8);
    }
    // Real review: several different flaws, and sound lines so flagging everything is wrong.
    const flaws = new Set(item.draft.map((l) => l.flaw).filter((f) => f !== 'sound'));
    expect(flaws.size).toBeGreaterThanOrEqual(5);
    expect(item.draft.filter((l) => l.flaw === 'sound').length).toBeGreaterThanOrEqual(3);
    // Every scope clash has the line it clashes with: a must-have or goal against an exclusion.
    if (flaws.has('scope-clash'))
      expect(item.draft.some((l) => l.section === 'Out of scope')).toBe(true);

    const needed = item.triage.filter((t) => t.need);
    expect(needed.length).toBeGreaterThanOrEqual(3);
    expect(needed.length).toBeLessThanOrEqual(5);
    expect(item.triage.length - needed.length).toBeGreaterThanOrEqual(3);
    expect(new Set(item.triage.map((t) => t.id)).size).toBe(item.triage.length);
    for (const t of item.triage) expect(t.why.length, t.id).toBeGreaterThan(8);

    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistWhy.length).toBeGreaterThan(20);
  });

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(PRD_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of PRD_CASES) {
      const order = item.draft.map((l) => l.flaw);
      expect(order.join()).not.toBe([...order].sort().join());
      // Needed and not-needed must-haves are mixed, not grouped.
      const needs = item.triage.map((t) => t.need);
      expect(needs.join()).not.toBe([...needs].sort().join());
      expect(needs.join()).not.toBe([...needs].sort().reverse().join());
    }
  });

  it('teaches that not every late request is scope creep', () => {
    const rulings = PRD_CASES.map((c) => c.twistOptions[c.twistAnswer]!.toLowerCase());
    expect(rulings.some((r) => r.startsWith('out of scope'))).toBe(true);
    expect(rulings.some((r) => !r.includes('out of scope'))).toBe(true);
  });

  it('fades hints: levels 1 and 2 have hints that point at real lines, level 3 none', () => {
    for (const item of PRD_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const ids = new Set([...item.draft.map((l) => l.id), 'triage']);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const id of Object.keys(item.hints ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it('gives the Scorer every flaw, every triage call and the twist ruling', () => {
    for (const item of PRD_CASES) {
      for (const line of item.draft)
        expect(item.answerKey).toContain(`"${line.text}" is ${line.flaw}`);
      for (const t of item.triage)
        expect(item.answerKey).toContain(`"${t.text}": ${t.need ? 'needed' : 'not needed'}`);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps every own PRD field, and no practice field', () => {
    for (const { id } of PRD_SECTIONS) expect(PRD_OWN_FIELDS).toContain(id);
    expect(PRD_OWN_FIELDS).toContain('result');
    expect(PRD_OWN_FIELDS.some((f) => f.startsWith('practice') || f.startsWith('lab'))).toBe(false);
  });
});
