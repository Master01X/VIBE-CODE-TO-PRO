import { describe, expect, it } from 'vitest';
import {
  CHOICE_VERDICTS,
  CHOOSER_CASES,
  CHOOSER_CATEGORIES,
  CHOOSER_OWN_FIELDS,
  NOTE_LABELS,
} from './chooser-cases.js';

const categoryIds = CHOOSER_CATEGORIES.map((c) => c.id);
const flawsOf = (item: (typeof CHOOSER_CASES)[number]) =>
  item.draft.filter((line) => line.verdict !== 'fits');

describe('Stack Chooser practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(CHOOSER_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(CHOOSER_CASES.map((c) => c.id)).size).toBe(CHOOSER_CASES.length);
  });

  it('matches the tool’s six categories, in its order', () => {
    expect(CHOOSER_CATEGORIES.map((c) => c.label)).toEqual([
      'Frontend',
      'Backend',
      'Database',
      'Auth',
      'Hosting',
      'Payments',
    ]);
  });

  it.each(CHOOSER_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const labels = new Set(NOTE_LABELS.map((l) => l.id));
    const verdicts = new Set(CHOICE_VERDICTS.map((v) => v.id));

    expect(new Set(item.notes.map((n) => n.id)).size).toBe(item.notes.length);
    for (const note of item.notes) {
      expect(labels.has(note.label), note.id).toBe(true);
      expect(note.why.length, note.id).toBeGreaterThan(8);
    }
    // Real sorting: facts plus at least two other kinds of note.
    expect(item.notes.some((n) => n.label === 'fact')).toBe(true);
    expect(new Set(item.notes.map((n) => n.label)).size).toBeGreaterThanOrEqual(3);

    expect(item.draft.map((line) => line.category)).toEqual(categoryIds);
    for (const line of item.draft) {
      expect(verdicts.has(line.verdict), line.category).toBe(true);
      expect(line.choice.length, line.category).toBeGreaterThan(3);
      expect(line.reason.length, line.category).toBeGreaterThan(3);
      expect(line.why.length, line.category).toBeGreaterThan(10);
    }
    // Some lines are sound, so "everything is wrong" never works.
    expect(item.draft.filter((l) => l.verdict === 'fits').length).toBeGreaterThanOrEqual(2);

    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(item.twistWhy.length).toBeGreaterThan(20);
    for (const option of item.twistOptions)
      expect(
        CHOOSER_CATEGORIES.some((c) => option.startsWith(`${c.label}:`)),
        option,
      ).toBe(true);
  });

  it('gets harder: more notes and more problems at each level', () => {
    for (const item of CHOOSER_CASES) {
      expect(item.notes, item.id).toHaveLength(item.tier + 3);
      expect(flawsOf(item), item.id).toHaveLength(item.tier + 1);
    }
  });

  it('every verdict and note label is needed somewhere, and flaws vary within a case', () => {
    const used = new Set(CHOOSER_CASES.flatMap((c) => c.draft.map((l) => l.verdict)));
    for (const verdict of CHOICE_VERDICTS) expect(used.has(verdict.id), verdict.id).toBe(true);
    const labels = new Set(CHOOSER_CASES.flatMap((c) => c.notes.map((n) => n.label)));
    for (const label of NOTE_LABELS) expect(labels.has(label.id), label.id).toBe(true);
    for (const item of CHOOSER_CASES)
      expect(new Set(flawsOf(item).map((l) => l.verdict)).size, item.id).toBeGreaterThanOrEqual(2);
  });

  it('explains a twist that settles an open note as that note being decided', () => {
    for (const item of CHOOSER_CASES) {
      const open = item.notes.filter((n) => n.label === 'open');
      // A twist that settles an open note must say so in its explanation.
      if (open.length > 0 && /decided/.test(item.twist))
        expect(item.twistWhy, item.id).toMatch(/open note|assumption/i);
    }
  });

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(CHOOSER_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    const flawCategories = CHOOSER_CASES.flatMap((c) => flawsOf(c).map((l) => l.category));
    expect(new Set(flawCategories).size).toBeGreaterThanOrEqual(5);
    // The note order is not grouped by label.
    for (const item of CHOOSER_CASES) {
      const order = item.notes.map((n) => n.label);
      expect(order.join(), item.id).not.toBe([...order].sort().join());
    }
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of CHOOSER_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const keys = new Set<string>(['notes', ...item.notes.map((n) => n.id), ...categoryIds]);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    }
  });

  it('gives the Scorer every note, every line and the twist', () => {
    for (const item of CHOOSER_CASES) {
      for (const note of item.notes) expect(item.answerKey).toContain(`Note "${note.text}" is`);
      for (const line of item.draft) expect(item.answerKey).toContain(`"${line.choice}" is`);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps the learner’s own decisions apart from practice', () => {
    expect(CHOOSER_OWN_FIELDS).toEqual([
      'choice-frontend',
      'why-frontend',
      'choice-backend',
      'why-backend',
      'choice-database',
      'why-database',
      'choice-auth',
      'why-auth',
      'choice-hosting',
      'why-hosting',
      'choice-payments',
      'why-payments',
      'dataFlow',
      'result',
    ]);
  });
});
