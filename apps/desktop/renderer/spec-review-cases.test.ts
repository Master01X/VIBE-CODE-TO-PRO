import { describe, expect, it } from 'vitest';
import {
  CHECK_RESULTS,
  FINDING_VERDICTS,
  REVIEW_CASES,
  REVIEW_CHECKS,
  SPEC_ARTIFACTS,
  SUMMARY_CASES,
  SUMMARY_CHECKS,
  type MiniPack,
} from './spec-review-cases.js';

const notSorted = (values: readonly string[]) => values.join() !== [...values].sort().join();
const packText = (pack: MiniPack) => pack.sections.map((s) => s.text).join('\n');
/** A finding's citations, e.g. "PRD (Non-goals)", "Flow (Main)". */
const citations = (text: string) => text.match(/[A-Z][A-Za-z]* \([A-Z][A-Za-z -]*\)/g) ?? [];

describe('Spec review practice cases', () => {
  it.each([
    ['summary', SUMMARY_CASES],
    ['review', REVIEW_CASES],
  ] as const)('%s bank: two cases per level, unique ids, varied twist answers', (_, bank) => {
    expect(bank.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(bank.map((c) => c.id)).size).toBe(bank.length);
    expect(new Set(bank.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of bank) {
      expect(new Set(item.twistOptions).size, item.id).toBe(item.twistOptions.length);
      expect(item.twistOptions[item.twistAnswer], item.id).toBeDefined();
      expect(item.twistWhy.length, item.id).toBeGreaterThan(20);
    }
  });

  it('every pack covers all six artifacts, with an open question and non-goals', () => {
    for (const item of [...SUMMARY_CASES, ...REVIEW_CASES]) {
      const artifacts = new Set(item.pack.sections.map((s) => s.artifact));
      expect(artifacts.size, item.id).toBe(SPEC_ARTIFACTS.length);
      const refs = item.pack.sections.map((s) => s.ref);
      expect(new Set(refs).size, item.id).toBe(refs.length);
      expect(refs, item.id).toContain('PRD (Non-goals)');
      expect(refs, item.id).toContain('PRD (Open questions)');
    }
  });

  describe.each(SUMMARY_CASES.map((c) => [c.id, c] as const))('summary case %s', (_, item) => {
    it('is well formed and gets harder by level', () => {
      expect(item.lines).toHaveLength(item.tier + 3);
      expect(new Set(item.lines.map((l) => l.check)).size).toBe(SUMMARY_CHECKS.length);
      expect(new Set(item.lines.map((l) => l.id)).size).toBe(item.lines.length);
      expect(notSorted(item.lines.map((l) => l.check))).toBe(true);
    });

    it('cites a source exactly when the pack settles the line', () => {
      const inPack = new Set(item.pack.sections.map((s) => s.artifact));
      for (const line of item.lines) {
        const settled = line.check === 'confirmed' || line.check === 'contradicts';
        expect(line.sources.length > 0, line.id).toBe(settled);
        for (const source of line.sources) expect(inPack.has(source), line.id).toBe(true);
        expect(line.why.length, line.id).toBeGreaterThan(5);
      }
    });

    it('open lines match the pack’s open question', () => {
      const open = item.pack.sections.find((s) => s.ref === 'PRD (Open questions)')!.text;
      for (const line of item.lines.filter((l) => l.check === 'open')) {
        // The open question's key words appear in the line ("Should teachers approve…").
        const key = open
          .toLowerCase()
          .match(/[a-z]{5,}/g)!
          .slice(0, 3);
        expect(
          key.filter((w) => line.text.toLowerCase().includes(w)).length,
          line.id,
        ).toBeGreaterThan(0);
        expect(line.text, line.id).toMatch(/still to be decided/);
      }
    });

    it('gives the Scorer every line and the twist', () => {
      for (const line of item.lines) expect(item.answerKey).toContain(line.text);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    });
  });

  describe.each(REVIEW_CASES.map((c) => [c.id, c] as const))('review case %s', (_, item) => {
    it('has one result per lesson check, more conflicts at higher levels', () => {
      expect(item.checks.map((c) => c.id)).toEqual(REVIEW_CHECKS.map((c) => c.id));
      const results = new Set(CHECK_RESULTS.map((r) => r.id));
      for (const check of item.checks) {
        expect(results.has(check.result), check.id).toBe(true);
        expect(check.why.length, check.id).toBeGreaterThan(10);
      }
      expect(item.checks.filter((c) => c.result === 'conflict')).toHaveLength(
        item.tier === 1 ? 2 : 3,
      );
    });

    it('findings get harder by level and use the verdicts', () => {
      expect(item.findings).toHaveLength(item.tier + 2);
      const used = new Set(item.findings.map((f) => f.verdict));
      expect(used.has('valid')).toBe(true);
      expect(used.size).toBeGreaterThanOrEqual(item.tier === 3 ? FINDING_VERDICTS.length : 3);
      expect(notSorted(item.findings.map((f) => f.verdict))).toBe(true);
    });

    it('findings cite real sections; invented ones quote facts the pack lacks', () => {
      const refs = new Set(item.pack.sections.map((s) => s.ref));
      const text = packText(item.pack);
      for (const finding of item.findings) {
        for (const cited of citations(finding.text))
          expect(refs.has(cited), `${finding.id} ${cited}`).toBe(true);
        if (finding.verdict === 'invented')
          // Research, surveys, figures or claims about who uses it, none of which the pack holds.
          expect(finding.text, finding.id).toMatch(/research|survey|%|most|need/i);
        if (finding.verdict === 'rewrites') expect(finding.text, finding.id).toMatch(/^I /);
        if (finding.verdict === 'valid' || finding.verdict === 'misquotes')
          expect(citations(finding.text).length, finding.id).toBeGreaterThanOrEqual(1);
      }
      // Invented findings never quote words that are actually in the pack as their evidence.
      for (const finding of item.findings.filter((f) => f.verdict === 'invented'))
        expect(text, finding.id).not.toMatch(/research|survey|%/i);
    });

    it('every valid finding points at a conflict the learner should have found', () => {
      const conflicts = item.checks.filter((c) => c.result === 'conflict').length;
      expect(item.findings.filter((f) => f.verdict === 'valid').length).toBeLessThanOrEqual(
        conflicts,
      );
    });

    it('gives the Scorer every check, finding and the twist', () => {
      for (const finding of item.findings) expect(item.answerKey).toContain(finding.text);
      for (const check of REVIEW_CHECKS) expect(item.answerKey).toContain(check.label);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    });
  });

  it('pairs each summary case with the review of the same pack', () => {
    expect(SUMMARY_CASES.map((c) => c.pack.project)).toEqual(
      REVIEW_CASES.map((c) => c.pack.project),
    );
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of SUMMARY_CASES) {
      const keys = new Set(['lines', 'sources', ...item.lines.map((l) => l.id)]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else
        for (const key of Object.keys(item.hints ?? { x: '' }))
          expect(keys.has(key), key).toBe(true);
    }
    for (const item of REVIEW_CASES) {
      const keys = new Set([
        'checks',
        'findings',
        ...item.checks.map((c) => c.id),
        ...item.findings.map((f) => f.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else
        for (const key of Object.keys(item.hints ?? { x: '' }))
          expect(keys.has(key), key).toBe(true);
    }
  });
});
