import { describe, expect, it } from 'vitest';
import {
  RULES_CASES,
  RULES_OWN_FIELDS,
  RULE_SECTIONS,
  RULE_VERDICTS,
  missingSections,
} from './rules-cases.js';
import { keepsField, labFor } from './spec-pack-labs.js';

const VAGUE = /clean|nice|silly|readable|properly|careful|make sure|as needed/i;
const SENSITIVE = /service key|password|login|Amir|diabetes|username/i;
const ONE_OFF = /today|before monday|on fridays|tuesday|some day/i;

describe('Rules File Editor practice cases', () => {
  it('has two cases per level, unique ids, varied twist answers', () => {
    expect(RULES_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(RULES_CASES.map((c) => c.id)).size).toBe(RULES_CASES.length);
    expect(new Set(RULES_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
  });

  describe.each(RULES_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('is well formed and gets harder by level', () => {
      expect(item.rules).toHaveLength(item.tier * 2 + 5);
      expect(new Set(item.rules.map((r) => r.id)).size).toBe(item.rules.length);
      const sections = new Set(RULE_SECTIONS.map((s) => s.id));
      const verdicts = new Set(RULE_VERDICTS.map((v) => v.id));
      for (const rule of item.rules) {
        expect(sections.has(rule.section), rule.id).toBe(true);
        expect(verdicts.has(rule.verdict), rule.id).toBe(true);
        expect(rule.why.length, rule.id).toBeGreaterThan(5);
      }
      const used = new Set(item.rules.map((r) => r.verdict));
      expect(used.size).toBeGreaterThanOrEqual(item.tier === 3 ? 5 : 3);
      // Enough sound rules to build on.
      expect(item.rules.filter((r) => r.verdict === 'keep').length).toBeGreaterThanOrEqual(4);
      expect(item.facts.length).toBeGreaterThanOrEqual(3);
    });

    it('labels vague, unsafe and one-off rules both ways, with placeholders only', () => {
      for (const rule of item.rules) {
        expect(VAGUE.test(rule.text), rule.id).toBe(rule.verdict === 'vague');
        expect(SENSITIVE.test(rule.text), rule.id).toBe(rule.verdict === 'unsafe');
        expect(ONE_OFF.test(rule.text), rule.id).toBe(rule.verdict === 'task');
        expect(rule.text, rule.id).not.toMatch(/[A-Za-z0-9]{16,}/);
      }
    });

    it('wrong rules contradict a fact; kept stack rules repeat one', () => {
      const facts = item.facts.join(' ');
      for (const rule of item.rules.filter((r) => r.verdict === 'wrong'))
        expect(rule.why, rule.id).toMatch(/project|app|screen|runs|uses|is |are |no /i);
      for (const rule of item.rules.filter((r) => r.section === 'stack' && r.verdict === 'keep')) {
        const words = rule.text.match(/[A-Za-z][\w./]{3,}/g) ?? [];
        expect(words.filter((w) => facts.includes(w)).length, rule.id).toBeGreaterThanOrEqual(3);
      }
    });

    it('suggests a rule for exactly the sections still missing', () => {
      const missing = missingSections(item);
      expect(missing.length).toBeGreaterThanOrEqual(1);
      expect(Object.keys(item.suggestions).sort()).toEqual([...missing].sort());
      for (const text of Object.values(item.suggestions)) {
        expect(text, text).not.toMatch(VAGUE);
        expect(text!.length).toBeGreaterThan(20);
      }
      // The overview and the stack are always covered, so the case is about the gaps.
      expect(missing).not.toContain('overview');
      expect(missing).not.toContain('stack');
    });

    it('gives the Scorer every rule, the missing sections and the twist', () => {
      for (const rule of item.rules) expect(item.answerKey).toContain(rule.text);
      for (const text of Object.values(item.suggestions)) expect(item.answerKey).toContain(text!);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
      expect(item.twistWhy.length).toBeGreaterThan(20);
    });
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of RULES_CASES) {
      const keys = new Set([
        'rules',
        'sections',
        ...item.rules.map((r) => r.id),
        ...RULE_SECTIONS.map((s) => s.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });

  it('keeps the learner’s own rules file apart from practice', () => {
    const lab = { ...labFor('rules-file-editor')!, keepFields: RULES_OWN_FIELDS };
    expect(keepsField(lab, 'text')).toBe(true);
    expect(keepsField(lab, 'result')).toBe(true);
    for (const field of ['practiceRules', 'practiceSections', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
