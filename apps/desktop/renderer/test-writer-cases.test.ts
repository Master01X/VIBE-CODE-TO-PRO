import { describe, expect, it } from 'vitest';
import {
  RUN_VERDICTS,
  TEST_DECISIONS,
  TEST_VERDICTS,
  TEST_WRITER_CASES,
} from './test-writer-cases.js';
import { testIssue } from './test-writer-own-checks.js';

describe('Test Writer practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(TEST_WRITER_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(TEST_WRITER_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every verdict and decision somewhere', () => {
    const tests = new Set(TEST_WRITER_CASES.flatMap((c) => c.tests.map((t) => t.verdict)));
    const runs = new Set(TEST_WRITER_CASES.flatMap((c) => c.run.map((r) => r.verdict)));
    const decisions = new Set(TEST_WRITER_CASES.map((c) => c.decision));
    expect([...tests].sort()).toEqual(TEST_VERDICTS.map((v) => v.id).sort());
    expect([...runs].sort()).toEqual(RUN_VERDICTS.map((v) => v.id).sort());
    expect([...decisions].sort()).toEqual(TEST_DECISIONS.map((d) => d.id).sort());
  });

  describe.each(TEST_WRITER_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [...item.tests.map((t) => t.id), ...item.run.map((r) => r.id)];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.gaps[item.gapAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
      expect(item.gaps).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
    });

    it('agrees with the own-project checker on good, code and vague tests', () => {
      for (const test of item.tests) {
        if (test.verdict === 'good') expect(testIssue(test.text), test.text).toBeNull();
        if (test.verdict === 'code') expect(testIssue(test.text), test.text).toBe('code');
        if (test.verdict === 'vague') expect(testIssue(test.text), test.text).toBe('vague');
      }
      // The missing check is itself a good test.
      expect(testIssue(item.gaps[item.gapAnswer]!), item.gaps[item.gapAnswer]).toBeNull();
    });

    it('prints results the way a test runner does', () => {
      for (const row of item.run) {
        expect(row.line).toMatch(/^[✓✗] /);
        if (row.line.startsWith('✗')) expect(row.line).toMatch(/expected .+, got .+$/);
        else expect(row.verdict === 'trust' || row.verdict === 'hollow').toBe(true);
        if (row.verdict === 'hollow') expect(row.detail?.length, row.id).toBeGreaterThan(0);
      }
    });

    it('decides in line with the run', () => {
      const failing = item.run.filter((r) => r.line.startsWith('✗')).map((r) => r.verdict);
      const hollow = item.run.some((r) => r.verdict === 'hollow');
      if (item.decision === 'done') {
        expect(failing).toEqual([]);
        expect(hollow).toBe(false);
      }
      if (item.decision === 'ask') expect(failing).toContain('unclear');
      if (item.decision === 'fix') {
        expect(failing.length).toBeGreaterThan(0);
        expect(failing).not.toContain('unclear');
      }
    });

    it('keeps every answer in its grading key', () => {
      for (const test of item.tests) expect(item.answerKey).toContain(test.text);
      for (const row of item.run) expect(item.answerKey).toContain(row.line);
      expect(item.answerKey).toContain(item.gaps[item.gapAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'tests',
        'gap',
        'run',
        'decision',
        ...item.tests.map((t) => t.id),
        ...item.run.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
