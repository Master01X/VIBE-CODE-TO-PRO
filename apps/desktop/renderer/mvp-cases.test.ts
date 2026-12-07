import { describe, expect, it } from 'vitest';
import { MVP_BUCKETS, MVP_CASES, MVP_OWN_FIELDS } from './mvp-cases.js';

describe('MVP Cutter practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(MVP_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(MVP_CASES.map((c) => c.id)).size).toBe(MVP_CASES.length);
  });

  it.each(MVP_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const known = new Set(MVP_BUCKETS.map((b) => b.id));
    expect(item.coreUser.length).toBeGreaterThan(8);
    expect(item.coreProblem.length).toBeGreaterThan(8);

    expect(item.assumptions).toHaveLength(3);
    expect(new Set(item.assumptions).size).toBe(3);
    expect(item.assumptions[item.assumptionAnswer]).toBeDefined();
    expect(item.assumptionWhy.length).toBeGreaterThan(20);

    expect(new Set(item.features.map((f) => f.id)).size).toBe(item.features.length);
    expect(new Set(item.features.map((f) => f.text)).size).toBe(item.features.length);
    for (const feature of item.features) {
      expect(known.has(feature.bucket), feature.id).toBe(true);
      expect(feature.why.length, feature.id).toBeGreaterThan(20);
    }
    // The lesson's rule: keep no more than half; and every group is used, so sorting is real.
    const essential = item.features.filter((f) => f.bucket === 'essential').length;
    expect(essential).toBeGreaterThanOrEqual(3);
    expect(essential).toBeLessThanOrEqual(item.features.length / 2);
    expect(item.features.filter((f) => f.bucket === 'later').length).toBeGreaterThanOrEqual(2);
    expect(item.features.filter((f) => f.bucket === 'out').length).toBeGreaterThanOrEqual(2);

    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(item.twistWhy.length).toBeGreaterThan(20);
  });

  it('teaches "do it by hand first": some nice-to-haves are a by-hand stand-in', () => {
    const byHand = MVP_CASES.flatMap((c) => c.features).filter(
      (f) => f.bucket === 'later' && /by hand/i.test(f.why),
    );
    expect(byHand.length).toBeGreaterThanOrEqual(5);
  });

  it('gets harder: level 3 cases have a longer wishlist', () => {
    for (const item of MVP_CASES) expect(item.features.length).toBe(item.tier === 3 ? 10 : 8);
  });

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(MVP_CASES.map((c) => c.assumptionAnswer)).size).toBe(3);
    expect(new Set(MVP_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of MVP_CASES) {
      const order = item.features.map((f) => f.bucket);
      expect(order.join(), item.id).not.toBe([...order].sort().join());
      expect(order.join(), item.id).not.toBe([...order].sort().reverse().join());
      // Essentials are spread out, never all at the top.
      expect(
        order.slice(0, 3).every((b) => b === 'essential'),
        item.id,
      ).toBe(false);
    }
  });

  it('fades hints: levels 1 and 2 point at real features, level 3 has none', () => {
    for (const item of MVP_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const ids = new Set([...item.features.map((f) => f.id), 'assumption']);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const id of Object.keys(item.hints ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it('gives the Scorer the assumption, every sorting and the twist ruling', () => {
    for (const item of MVP_CASES) {
      expect(item.answerKey).toContain(item.assumptions[item.assumptionAnswer]!);
      for (const feature of item.features) expect(item.answerKey).toContain(`"${feature.text}" is`);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps the learner’s own project apart from practice', () => {
    expect(MVP_OWN_FIELDS).toEqual(['features', 'result']);
    expect(MVP_OWN_FIELDS.every((field) => !field.startsWith('practice'))).toBe(true);
  });
});
