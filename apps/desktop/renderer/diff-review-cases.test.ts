import { describe, expect, it } from 'vitest';
import {
  DIFF_REVIEW_CASES,
  DIFF_REVIEW_OWN_FIELDS,
  FILE_VERDICTS,
  HUNK_VERDICTS,
  REVIEW_DECISIONS,
} from './diff-review-cases.js';
import { PAST_OR_ING, VAGUE_COMMIT } from './build-loop-own-checks.js';
import { inScope, inspectDiff, statusFiles } from './diff-review-own-checks.js';

const hunkDiff = (file: string, lines: readonly string[]) =>
  [`diff --git a/${file} b/${file}`, ...lines].join('\n');

describe('Diff Reviewer practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(DIFF_REVIEW_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(DIFF_REVIEW_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every verdict and decision somewhere', () => {
    const files = new Set(DIFF_REVIEW_CASES.flatMap((c) => c.status.map((s) => s.verdict)));
    const hunks = new Set(DIFF_REVIEW_CASES.flatMap((c) => c.hunks.map((h) => h.verdict)));
    const decisions = new Set(DIFF_REVIEW_CASES.map((c) => c.decision));
    expect([...files].sort()).toEqual(FILE_VERDICTS.map((v) => v.id).sort());
    expect([...hunks].sort()).toEqual(
      HUNK_VERDICTS.map((v) => v.id)
        .filter((id) => id !== 'debug')
        .sort(),
    );
    expect([...decisions].sort()).toEqual(REVIEW_DECISIONS.map((d) => d.id).sort());
  });

  describe.each(DIFF_REVIEW_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('prints git status the way Git does, and the files parse', () => {
      for (const row of item.status) expect(row.line).toMatch(/^( M|M |A |\?\?|D |R ) \S+$/);
      expect(statusFiles(item.status.map((s) => s.line).join('\n'))).toHaveLength(
        item.status.length,
      );
    });

    it('marks planned files to commit and the others not', () => {
      for (const row of item.status) {
        const path = row.line.slice(3);
        if (row.verdict === 'commit') expect(inScope(path, item.scope), path).toBe(true);
        else if (row.verdict === 'unrelated') expect(inScope(path, item.scope), path).toBe(false);
      }
    });

    it('shows real diff hunks', () => {
      for (const hunk of item.hunks) {
        expect(hunk.lines[0]).toMatch(/^@@ -\d+(,\d+)? \+\d+(,\d+)? @@/);
        for (const line of hunk.lines.slice(1))
          expect(line).toMatch(/^[+\- ]|^\(… \d+ more lines\)$/);
        expect(
          item.status.some((s) => s.line.endsWith(hunk.file)),
          hunk.file,
        ).toBe(true);
      }
    });

    it('agrees with what the own-project checks would flag', () => {
      for (const hunk of item.hunks) {
        const found = inspectDiff(hunkDiff(hunk.file, hunk.lines), item.scope);
        if (hunk.verdict === 'unsafe') expect(found.secret, hunk.id).not.toBeNull();
        if (hunk.verdict === 'ok') {
          expect(found.secret, hunk.id).toBeNull();
          expect(found.debug, hunk.id).toBeNull();
          expect(found.outOfScope, hunk.id).toEqual([]);
        }
      }
    });

    it('decides consistently with the evidence', () => {
      const clean = item.hunks.every((h) => h.verdict === 'ok');
      if (item.decision === 'commit') expect(clean).toBe(true);
      else expect(clean).toBe(false);
      expect(item.decisionWhy.length).toBeGreaterThan(40);
    });

    it('offers a professional commit message as the answer', () => {
      expect(item.messages).toHaveLength(4);
      const right = item.messages[item.messageAnswer]!;
      expect(right.length).toBeGreaterThanOrEqual(10);
      expect(right.length).toBeLessThanOrEqual(72);
      expect(right).not.toMatch(PAST_OR_ING);
      expect(right).not.toMatch(VAGUE_COMMIT);
      expect(right).not.toMatch(/\band\b/i);
      expect(item.messageWhy).toBeTruthy();
    });

    it('has a twist with four options and a reason', () => {
      expect(item.twist).toBeTruthy();
      expect(item.twistOptions).toHaveLength(4);
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
      expect(item.twistWhy).toBeTruthy();
    });

    it('never recommends a destructive command as the answer', () => {
      expect(item.twistOptions[item.twistAnswer]).not.toMatch(/reset --hard|push --force/);
    });

    it('puts every answer in the grading key, with the diff lines', () => {
      for (const row of item.status) expect(item.answerKey).toContain(row.line);
      for (const hunk of item.hunks) expect(item.answerKey).toContain(hunk.lines[1]!);
      expect(item.answerKey).toContain(item.messages[item.messageAnswer]!);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    });

    it('has hints only for known keys, fading by level', () => {
      const keys = ['status', 'diff', 'decision', 'message'];
      const ids = [...item.status.map((s) => s.id), ...item.hunks.map((h) => h.id)];
      for (const key of Object.keys(item.hints ?? {}))
        expect(keys.includes(key) || ids.includes(key), key).toBe(true);
      if (item.tier === 3) expect(item.hints).toBeUndefined();
      if (item.tier === 1) expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(1);
    });
  });

  it('varies where the right answers sit', () => {
    expect(new Set(DIFF_REVIEW_CASES.map((c) => c.messageAnswer)).size).toBeGreaterThan(1);
    expect(new Set(DIFF_REVIEW_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThan(1);
  });

  it('keeps the earlier tool fields as own-project work', () => {
    for (const field of ['scope', 'text', 'verdict', 'result', 'status', 'notes', 'message'])
      expect(DIFF_REVIEW_OWN_FIELDS).toContain(field);
    expect(DIFF_REVIEW_OWN_FIELDS.some((field) => field.startsWith('practice'))).toBe(false);
  });
});
