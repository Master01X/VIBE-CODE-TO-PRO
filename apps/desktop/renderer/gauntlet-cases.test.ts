import { describe, expect, it } from 'vitest';
import {
  GAUNTLET_CASES,
  GAUNTLET_LEVELS,
  GAUNTLET_OWN_FIELDS,
  OUTPUT_ISSUES,
} from './gauntlet-cases.js';
import { keepsField, labFor } from './spec-pack-labs.js';

/** What each level must show, cumulatively, so the levels really differ. */
const FILES = /\.(js|jsx|ts|tsx|css|html|py)\b|table|localStorage|\/api\//;
const CHECKS = /Acceptance/;
const REVIEW = /review/i;

describe('Prompt Gauntlet practice cases', () => {
  it('has two cases per level, unique ids, varied twist answers', () => {
    expect(GAUNTLET_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(GAUNTLET_CASES.map((c) => c.id)).size).toBe(GAUNTLET_CASES.length);
    expect(new Set(GAUNTLET_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
  });

  describe.each(GAUNTLET_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has one prompt per level, shown out of order', () => {
      expect(item.prompts.map((p) => p.level).sort()).toEqual(GAUNTLET_LEVELS.map((l) => l.id));
      expect(item.prompts.map((p) => p.level).join()).not.toBe('1,2,3,4,5');
      expect(item.prompts.map((p) => p.level).join()).not.toBe('5,4,3,2,1');
      for (const prompt of item.prompts) expect(prompt.why.length, prompt.id).toBeGreaterThan(5);
    });

    it('each level adds what its name says', () => {
      const at = (level: number) => item.prompts.find((p) => p.level === level)!.text;
      // L1 and L2 name no files; L1 is the shortest.
      for (const level of [1, 2]) expect(at(level), `L${level}`).not.toMatch(FILES);
      expect(at(1).length).toBeLessThan(at(2).length);
      // L3 names the stack and files, but has no acceptance checks.
      expect(at(3)).toMatch(FILES);
      expect(at(3)).not.toMatch(CHECKS);
      // L4 builds on L3 and adds acceptance; L5 builds on L4 and adds a reply and a review.
      expect(at(4)).toMatch(/^The L3 prompt/);
      expect(at(4)).toMatch(CHECKS);
      expect(at(5)).toMatch(/L4 prompt/);
      expect(at(5)).toMatch(/reply/i);
      expect(at(5)).toMatch(REVIEW);
    });

    it('sample outputs get harder by level and use every judgement at level 3', () => {
      expect(item.outputs).toHaveLength(item.tier + 2);
      const issues = new Set(OUTPUT_ISSUES.map((i) => i.id));
      const used = new Set(item.outputs.map((o) => o.issue));
      for (const output of item.outputs) {
        expect(issues.has(output.issue), output.id).toBe(true);
        expect(output.why.length, output.id).toBeGreaterThan(5);
      }
      expect(used.has('fits')).toBe(true);
      expect(used.size).toBe(item.tier === 1 ? 3 : 4);
    });

    it('a fitting output names the project’s files or asks, and a wrong stack names another', () => {
      for (const output of item.outputs) {
        if (output.issue === 'fits')
          expect(output.text, output.id).toMatch(/\.(js|jsx|ts|tsx|css)|route|Asks/);
        if (output.issue === 'wrong-stack')
          expect(output.text, output.id).toMatch(/React|Vue|Django|jQuery|Express/);
      }
    });

    it('gives the Scorer every prompt, output and the twist', () => {
      for (const prompt of item.prompts) expect(item.answerKey).toContain(prompt.text);
      for (const output of item.outputs) expect(item.answerKey).toContain(output.text);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
      expect(item.twistWhy.length).toBeGreaterThan(20);
    });
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of GAUNTLET_CASES) {
      const keys = new Set([
        'levels',
        'outputs',
        ...item.prompts.map((p) => p.id),
        ...item.outputs.map((o) => o.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });

  it('keeps the learner’s own five prompts apart from practice', () => {
    const lab = { ...labFor('prompt-gauntlet')!, keepFields: GAUNTLET_OWN_FIELDS };
    for (const field of ['prompt-1', 'prompt-5', 'result'])
      expect(keepsField(lab, field), field).toBe(true);
    for (const field of ['practiceLevels', 'practiceOutputs', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
