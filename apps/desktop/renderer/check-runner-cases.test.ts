import { describe, expect, it } from 'vitest';
import { CHECK_CASES, TWIST_AFTER } from './check-runner-cases.js';

const findings = CHECK_CASES.flatMap((item) => item.findings.map((f) => ({ item, f })));

/** No position may hold the right answer half the time or more. */
const expectSpread = (positions: readonly number[]) => {
  for (const position of [0, 1, 2])
    expect(positions.filter((x) => x === position).length / positions.length).toBeLessThan(0.5);
};

describe('Check Runner cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(CHECK_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(CHECK_CASES.map((item) => item.id)).size).toBe(CHECK_CASES.length);
    for (const item of CHECK_CASES) {
      expect(new Set(item.findings.map(({ id }) => id)).size, item.id).toBe(item.findings.length);
      expect(new Set(item.changes.map(({ id }) => id)).size, item.id).toBe(item.changes.length);
    }
  });

  it('every case uses all three checks and has work left when the twist lands', () => {
    for (const item of CHECK_CASES) {
      expect(new Set(item.findings.map((f) => f.check)).size, item.id).toBe(3);
      expect(item.findings.length, item.id).toBeGreaterThan(TWIST_AFTER);
    }
  });

  it('each finding has one best fix and poor ones to avoid, and the answers move around', () => {
    for (const { item, f } of findings) {
      const where = `${item.id}/${f.id}`;
      expect(new Set(f.causes).size, where).toBe(3);
      expect(new Set(f.fixes.map(({ text }) => text)).size, where).toBe(3);
      f.fixes.forEach((fix, index) => {
        expect(['cause', 'rule'].includes(fix.kind), `${where}: ${fix.text}`).toBe(
          index === f.best,
        );
        expect(fix.why.length, where).toBeGreaterThan(10);
        expect(fix.diff.length, where).toBeGreaterThan(0);
      });
      expect(
        f.fixes.some(({ kind }) => kind === 'silence'),
        `${where}: one fix only silences the check`,
      ).toBe(true);
    }
    expectSpread(findings.map(({ f }) => f.cause));
    expectSpread(findings.map(({ f }) => f.best));
  });

  it('the output points at the line shown', () => {
    for (const { item, f } of findings) {
      const where = `${item.id}/${f.id}`;
      expect(f.output, where).toContain(f.file);
      expect(f.line, where).toBeGreaterThanOrEqual(f.from);
      expect(f.line, where).toBeLessThan(f.from + f.code.length);
      if (f.check !== 'formatter') expect(f.output, where).toContain(`${f.line}:`);
    }
  });

  it('the agent’s changes mix sound and hidden ones, not always in the same place', () => {
    for (const item of CHECK_CASES) {
      expect(item.changes.filter((c) => c.accept).length, item.id).toBe(1);
      for (const c of item.changes)
        expect(Boolean(c.instead), `${item.id}/${c.id}`).toBe(!c.accept);
    }
    expectSpread(CHECK_CASES.map((item) => item.changes.findIndex((c) => c.accept)));
  });

  it('the answer key names every finding, best fix, change and the request', () => {
    for (const item of CHECK_CASES) {
      for (const f of item.findings) {
        expect(item.answerKey, item.id).toContain(f.causes[f.cause]!);
        expect(item.answerKey, item.id).toContain(f.fixes[f.best]!.text);
      }
      for (const c of item.changes) expect(item.answerKey, item.id).toContain(c.why);
      expect(item.answerKey, item.id).toContain(item.modelRequest);
      expect(item.modelRequest, item.id).toContain('npm run check');
    }
  });
});
