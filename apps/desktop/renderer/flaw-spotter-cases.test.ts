import { describe, expect, it } from 'vitest';
import {
  ATTACKS,
  FLAW_CASES,
  INSTRUMENTS,
  SPARE_CHECKS,
  attackLabel,
  markedLines,
} from './flaw-spotter-cases.js';

const all = FLAW_CASES.flatMap((item) => markedLines(item).map((line) => ({ item, line })));
const flaws = all.flatMap(({ item, line }) =>
  line.flaw ? [{ where: `${item.id}/${line.id}`, item, line, flaw: line.flaw }] : [],
);

describe('Flaw Spotter cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(FLAW_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(FLAW_CASES.map(({ id }) => id)).size).toBe(6);
    for (const item of FLAW_CASES)
      for (const list of [markedLines(item), item.promises])
        expect(new Set(list.map(({ id }) => id)).size, item.id).toBe(list.length);
  });

  it('every case mixes flaws with lines that only look dangerous', () => {
    for (const item of FLAW_CASES) {
      const lines = markedLines(item);
      expect(lines.length, item.id).toBeGreaterThanOrEqual(5);
      expect(lines.filter((line) => line.flaw).length, item.id).toBeGreaterThanOrEqual(2);
      expect(lines.filter((line) => !line.flaw).length, item.id).toBeGreaterThanOrEqual(2);
      // Fewer checks than there are answers to find: the learner has to choose.
      expect(lines.length + SPARE_CHECKS).toBeLessThan(lines.length * INSTRUMENTS.length);
    }
    // The number of flaws does not give the answer away.
    expect(new Set(FLAW_CASES.map((i) => markedLines(i).filter((l) => l.flaw).length)).size).toBe(
      3,
    );
  });

  it('every instrument says something about every line', () => {
    for (const { item, line } of all)
      for (const { id } of INSTRUMENTS)
        expect(line.checks[id].length, `${item.id}/${line.id}/${id}`).toBeGreaterThan(15);
  });

  it('covers every attack, and each flaw has one safe version among three', () => {
    expect(new Set(flaws.map(({ flaw }) => flaw.attack))).toEqual(
      new Set(ATTACKS.map(({ id }) => id)),
    );
    for (const { where, flaw } of flaws) {
      expect(new Set(flaw.fixes.map(({ code }) => code)).size, where).toBe(3);
      for (const { why } of flaw.fixes) expect(why.length, where).toBeGreaterThan(15);
    }
    for (const position of [0, 1, 2])
      expect(flaws.filter(({ flaw }) => flaw.best === position).length / flaws.length).toBeLessThan(
        0.5,
      );
  });

  it('safe versions never join a person’s text into a page, a query or a shell command', () => {
    for (const { where, flaw } of flaws) {
      const { code } = flaw.fixes[flaw.best]!;
      expect(code, where).not.toMatch(/innerHTML|InnerHTML|\.raw\(|exec\(|shell: true/);
      expect(code, where).not.toMatch(/req\.(query|body|cookies)[.\w]* \+|\+ req\.(query|body)/);
    }
  });

  it('holds no working attack, only harmless test text', () => {
    const text = JSON.stringify(FLAW_CASES);
    expect(text).not.toMatch(
      /javascript:|onerror|onload|alert\(|<\/script|drop table|union select|or 1=1|' or '|&&\s*rm|rm -|; ?(cat|curl|wget)|\$\(/i,
    );
    expect(text).toContain("O'Brien");
  });

  it('each case has one promise that helps, and it is not always in the same place', () => {
    for (const item of FLAW_CASES)
      expect(
        item.promises.filter(({ safer }) => safer),
        item.id,
      ).toHaveLength(1);
    const places = FLAW_CASES.map((item) => item.promises.findIndex(({ safer }) => safer));
    for (const position of [0, 1, 2])
      expect(places.filter((p) => p === position).length).toBeLessThanOrEqual(4);
    expect(new Set(places).size).toBe(3);
  });

  it('the answer key names every line, attack, safe version, promise and a request', () => {
    for (const { item, line } of all) {
      expect(item.answerKey).toContain(line.code.trim());
      expect(item.answerKey).toContain(line.why);
    }
    for (const { item, flaw } of flaws) {
      expect(item.answerKey).toContain(attackLabel(flaw.attack));
      expect(item.answerKey).toContain(flaw.fixes[flaw.best]!.code);
    }
    for (const item of FLAW_CASES) {
      for (const p of item.promises) expect(item.answerKey).toContain(p.why);
      expect(item.answerKey).toContain(item.modelRequest);
      // The example request names every file that has a flaw.
      for (const { file, lines } of item.files)
        if (lines.some((line) => typeof line !== 'string' && line.flaw))
          expect(item.modelRequest, item.id).toContain(file);
    }
  });
});
