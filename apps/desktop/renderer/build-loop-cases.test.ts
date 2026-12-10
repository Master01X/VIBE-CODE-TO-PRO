import { describe, expect, it } from 'vitest';
import {
  BUILD_LOOP_CASES,
  BUILD_LOOP_OWN_FIELDS,
  EVIDENCE_VERDICTS,
  LOOP_MOVES,
  PLAN_VERDICTS,
} from './build-loop-cases.js';
import { sensitiveReason } from './sensitive-text.js';
import { keepsField, labFor } from './spec-pack-labs.js';

const SCOPE = /restyle|streak|running total|database|rename|waiting list|tidy|sign-in/i;
const VAGUE = /looks? (fine|right)|make sure everything|properly/i;
const UNSAFE = /\breal\b|\blive\b/i;

describe('Build Loop Tracker practice cases', () => {
  it('has two cases per level, unique ids, every move used, varied twist answers', () => {
    expect(BUILD_LOOP_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(BUILD_LOOP_CASES.map((c) => c.id)).size).toBe(BUILD_LOOP_CASES.length);
    expect(new Set(BUILD_LOOP_CASES.map((c) => c.move))).toEqual(
      new Set(LOOP_MOVES.map((m) => m.id)),
    );
    expect(new Set(BUILD_LOOP_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
  });

  describe.each(BUILD_LOOP_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('is well formed and gets harder by level', () => {
      expect(item.plan).toHaveLength(item.tier + 3);
      expect(item.evidence).toHaveLength(item.tier + 2);
      const ids = [...item.plan, ...item.evidence].map((row) => row.id);
      expect(new Set(ids).size).toBe(ids.length);
      const planVerdicts = new Set(PLAN_VERDICTS.map((v) => v.id));
      const evidenceVerdicts = new Set(EVIDENCE_VERDICTS.map((v) => v.id));
      for (const row of item.plan) {
        expect(planVerdicts.has(row.verdict), row.id).toBe(true);
        expect(row.why.length, row.id).toBeGreaterThan(10);
      }
      for (const row of item.evidence) {
        expect(evidenceVerdicts.has(row.verdict), row.id).toBe(true);
        expect(row.why.length, row.id).toBeGreaterThan(10);
      }
      const used = new Set(item.plan.map((row) => row.verdict));
      expect(used.size).toBeGreaterThanOrEqual(item.tier === 3 ? 4 : 2);
      expect(item.plan.filter((row) => row.verdict === 'keep').length).toBeGreaterThanOrEqual(2);
      expect(item.acceptance).toHaveLength(2);
      expect(item.outOfScope.length).toBeGreaterThanOrEqual(2);
      // Both kinds of evidence, as the lesson asks: a run of the app and the diff.
      expect(new Set(item.evidence.map((row) => row.kind))).toEqual(new Set(['run', 'diff']));
    });

    it('shows evidence the way a professional sees it: commands, output and real diff lines', () => {
      const firstRun = item.evidence.find((row) => row.kind === 'run');
      expect(firstRun?.detail[0], 'the first run names its command').toMatch(/^\$ (npm|npx) /);
      for (const row of item.evidence) {
        expect(row.detail.length, row.id).toBeGreaterThanOrEqual(1);
        if (row.kind === 'diff') {
          expect(row.detail[0], row.id).toMatch(/^(diff --git a\/\S+ b\/\S+|\$ git diff --stat)$/);
          // A real diff has hunks with added or removed lines; a stat ends with its totals.
          if (row.detail[0]!.startsWith('diff'))
            expect(
              row.detail.some((line) => /^[+-][^+-]/.test(line)),
              row.id,
            ).toBe(true);
          else expect(row.detail.at(-1), row.id).toMatch(/files? changed/);
        } else {
          for (const line of row.detail)
            expect(line, row.id).toMatch(/^(\$ | {2}|\((browser|console|network|clock)\) )/);
        }
        // The row text says what was looked at; the lines hold the answer.
        expect(row.text, row.id).not.toMatch(/^Diff:/);
      }
    });

    it('labels out-of-scope, vague and unsafe plan lines both ways', () => {
      for (const row of item.plan) {
        expect(SCOPE.test(row.text), row.id).toBe(row.verdict === 'scope');
        expect(VAGUE.test(row.text), row.id).toBe(row.verdict === 'vague');
        expect(UNSAFE.test(row.text), row.id).toBe(row.verdict === 'unsafe');
      }
    });

    it('chooses a move the evidence supports', () => {
      const clean = item.evidence.every((row) => row.verdict === 'ok');
      expect(item.move === 'accept', item.move).toBe(clean);
      if (item.evidence.some((row) => row.verdict === 'unsafe'))
        expect(item.move).not.toBe('accept');
      expect(item.moveWhy.length).toBeGreaterThan(30);
    });

    it('holds sample data only', () => {
      const text = [
        item.slice,
        ...item.acceptance,
        ...item.plan.map((row) => row.text),
        ...item.evidence.flatMap((row) => [row.text, ...row.detail]),
        item.twist,
        ...item.twistOptions,
      ].join('\n');
      expect(sensitiveReason(text)).toBeNull();
    });

    it('gives the Scorer every line, the move and the twist', () => {
      for (const row of [...item.plan, ...item.evidence])
        expect(item.answerKey).toContain(row.text);
      expect(item.answerKey).toContain(item.slice);
      expect(item.answerKey).toContain(item.moveWhy);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
      expect(item.twistWhy.length).toBeGreaterThan(20);
    });
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of BUILD_LOOP_CASES) {
      const keys = new Set([
        'plan',
        'evidence',
        'move',
        ...item.plan.map((row) => row.id),
        ...item.evidence.map((row) => row.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });

  it('keeps the learner’s own loop apart from practice', () => {
    const lab = { ...labFor('build-loop-tracker')!, keepFields: BUILD_LOOP_OWN_FIELDS };
    for (const field of ['completed', 'note', 'result', 'step-1', 'step-7', 'loops'])
      expect(keepsField(lab, field), field).toBe(true);
    for (const field of ['practicePlan', 'practiceEvidence', 'practiceMove', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
