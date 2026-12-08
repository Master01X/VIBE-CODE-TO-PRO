import { describe, expect, it } from 'vitest';
import {
  ANATOMY_CASES,
  ANATOMY_OWN_FIELDS,
  FRAGMENT_KINDS,
  PROMPT_PARTS,
} from './anatomy-cases.js';
import { keepsField, labFor } from './spec-pack-labs.js';

/** Words that make an acceptance line or constraint vague rather than checkable. */
const VAGUE = /\b(well|nice|properly|accurate|careful|simple|best|smart|whatever|however)\b/i;
/** Marks of a secret or someone's personal data. */
const SENSITIVE = /key|password|login|@|diabetes|pregnant|real member|patients waiting/i;

describe('Prompt Anatomy practice cases', () => {
  it('has two cases per level, unique ids, varied twist answers', () => {
    expect(ANATOMY_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(ANATOMY_CASES.map((c) => c.id)).size).toBe(ANATOMY_CASES.length);
    expect(new Set(ANATOMY_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
  });

  describe.each(ANATOMY_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('is well formed and gets harder by level', () => {
      expect(item.fragments).toHaveLength(item.tier * 2 + 4);
      expect(item.fixes).toHaveLength(item.tier + 1);
      const kinds = new Set(FRAGMENT_KINDS.map((k) => k.id));
      for (const fragment of item.fragments) {
        expect(kinds.has(fragment.kind), fragment.id).toBe(true);
        expect(fragment.why.length, fragment.id).toBeGreaterThan(8);
      }
      const ids = [...item.fragments.map((f) => f.id), ...item.fixes.map((f) => f.id)];
      expect(new Set(ids).size).toBe(ids.length);
      // Filler in every case; something unsafe from level 2.
      expect(item.fragments.some((f) => f.kind === 'filler')).toBe(true);
      expect(item.fragments.some((f) => f.kind === 'unsafe')).toBe(item.tier >= 2);
      // No part appears twice: each sentence is a different part.
      const parts = item.fragments.filter((f) => f.kind !== 'filler' && f.kind !== 'unsafe');
      expect(new Set(parts.map((f) => f.kind)).size).toBe(parts.length);
      expect(item.fragments.map((f) => f.kind).join()).not.toBe(
        [...item.fragments.map((f) => f.kind)].sort().join(),
      );
    });

    it('unsafe sentences are sensitive and never carry a real-looking secret', () => {
      for (const fragment of item.fragments) {
        expect(SENSITIVE.test(fragment.text) && fragment.kind !== 'examples', fragment.id).toBe(
          fragment.kind === 'unsafe',
        );
        // Placeholders only: no token-like strings of 16+ letters and digits.
        expect(fragment.text, fragment.id).not.toMatch(/[A-Za-z0-9_-]{16,}/);
      }
    });

    it('fixes target a weak sentence of that part, or a part that is missing', () => {
      const present = new Set(item.fragments.map((f) => f.kind));
      for (const fix of item.fixes) {
        expect(fix.options, fix.id).toHaveLength(3);
        expect(new Set(fix.options).size, fix.id).toBe(3);
        expect(fix.options[fix.answer], fix.id).toBeDefined();
        expect(fix.why.length, fix.id).toBeGreaterThan(8);
        if (fix.fragmentId) {
          const fragment = item.fragments.find((f) => f.id === fix.fragmentId);
          expect(fragment, fix.id).toBeDefined();
          // An unsafe sentence is repaired as context; otherwise the part matches.
          expect(fragment!.kind === 'unsafe' ? 'context' : fragment!.kind, fix.id).toBe(fix.part);
        } else expect(present.has(fix.part), fix.id).toBe(false);
        // The best rewrite is never vague and never sensitive.
        const best = fix.options[fix.answer]!;
        expect(best, fix.id).not.toMatch(VAGUE);
        expect(best, fix.id).not.toMatch(/\.env|password|real key|keep the names|dates of birth/i);
      }
      expect(new Set(item.fixes.map((f) => f.answer)).size).toBeGreaterThanOrEqual(2);
    });

    it('weak sentences are the ones being fixed', () => {
      const fixed = new Set(item.fixes.map((f) => f.fragmentId));
      for (const fragment of item.fragments)
        if (
          (fragment.kind === 'acceptance' || fragment.kind === 'constraints') &&
          VAGUE.test(fragment.text)
        )
          expect(fixed.has(fragment.id), fragment.id).toBe(true);
    });

    it('gives the Scorer every sentence, fix and the twist', () => {
      for (const fragment of item.fragments) expect(item.answerKey).toContain(fragment.text);
      for (const fix of item.fixes) expect(item.answerKey).toContain(fix.options[fix.answer]!);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
      expect(item.twistWhy.length).toBeGreaterThan(20);
    });
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of ANATOMY_CASES) {
      const keys = new Set([
        'parts',
        'fixes',
        ...item.fragments.map((f) => f.id),
        ...item.fixes.map((f) => f.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });

  it('keeps the learner’s own seven parts and result apart from practice', () => {
    const lab = { ...labFor('prompt-anatomy')!, keepFields: ANATOMY_OWN_FIELDS };
    for (const { id } of PROMPT_PARTS) expect(keepsField(lab, id), id).toBe(true);
    expect(keepsField(lab, 'result')).toBe(true);
    for (const field of ['practiceFragments', 'practiceFixes', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
