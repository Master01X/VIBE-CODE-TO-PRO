import { describe, expect, it } from 'vitest';
import { FILE_KINDS, PULL_REQUEST_CASES, decisionLabel } from './pull-request-cases.js';

const files = PULL_REQUEST_CASES.flatMap((item) => item.files.map((f) => ({ item, f })));
const issues = files.flatMap(({ item, f }) => (f.issue ? [{ item, f, issue: f.issue }] : []));

/** No position may hold the right answer half the time or more. */
const expectSpread = (positions: readonly number[]) => {
  for (const position of [0, 1, 2])
    expect(positions.filter((x) => x === position).length / positions.length).toBeLessThan(0.5);
};

describe('Pull Request Desk cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(PULL_REQUEST_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(PULL_REQUEST_CASES.map((item) => item.id)).size).toBe(6);
    for (const item of PULL_REQUEST_CASES)
      expect(new Set(item.files.map(({ id }) => id)).size, item.id).toBe(item.files.length);
  });

  it('every case has all three kinds of file, and only the problem files take a comment', () => {
    for (const item of PULL_REQUEST_CASES)
      for (const { id } of FILE_KINDS)
        expect(
          item.files.some((f) => f.kind === id),
          `${item.id}: ${id}`,
        ).toBe(true);
    for (const { item, f } of files)
      expect(Boolean(f.issue), `${item.id}/${f.id}`).toBe(f.kind !== 'belongs');
    // The file that belongs is not always the first one read.
    expect(PULL_REQUEST_CASES.some((item) => item.files[0]!.kind !== 'belongs')).toBe(true);
  });

  it('a comment points at a changed line, has one best wording, and the answers move around', () => {
    for (const { item, f, issue } of issues) {
      const where = `${item.id}/${f.id}`;
      expect(issue.lines.length, where).toBeGreaterThan(0);
      for (const line of issue.lines) expect(f.diff[line], where).toMatch(/^[+-]/);
      expect(new Set(issue.comments.map(({ text }) => text)).size, where).toBe(3);
      for (const { text, why } of issue.comments) {
        expect(text, where).toContain(f.file);
        expect(why.length, where).toBeGreaterThan(10);
      }
      expect(issue.reply.diff.length, where).toBeGreaterThan(0);
    }
    expectSpread(issues.map(({ issue }) => issue.best));
    expectSpread(PULL_REQUEST_CASES.flatMap(({ expect: before }) => before.map((q) => q.right)));
  });

  it('the decision follows from the second version, and all three decisions occur', () => {
    for (const item of PULL_REQUEST_CASES) {
      const open = issues.filter((x) => x.item === item && !x.issue.reply.fixed).length;
      const all = issues.filter((x) => x.item === item).length;
      expect(item.decision, item.id).toBe(
        open === 0 ? 'approve' : open === all ? 'over' : 'request',
      );
    }
    expect(new Set(PULL_REQUEST_CASES.map((item) => item.decision)).size).toBe(3);
  });

  it('the answer key names every judgement, comment, fix, the decision and a message', () => {
    for (const item of PULL_REQUEST_CASES) {
      for (const q of item.expect) expect(item.answerKey).toContain(q.options[q.right]!);
      for (const f of item.files) {
        expect(item.answerKey).toContain(f.why);
        if (f.issue) {
          expect(item.answerKey).toContain(f.issue.comments[f.issue.best]!.text);
          expect(item.answerKey).toContain(f.issue.reply.why);
        }
      }
      expect(item.answerKey).toContain(`Decision: ${decisionLabel(item.decision).toUpperCase()}`);
      expect(item.answerKey).toContain(item.modelMessage);
    }
  });
});
