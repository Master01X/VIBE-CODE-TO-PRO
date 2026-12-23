import { describe, expect, it } from 'vitest';
import { LICENCE_CALLS, PRIVACY_CASES, ROW_CALLS, questionsOf } from './privacy-desk-cases.js';

describe('Privacy Desk cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(PRIVACY_CASES.map(({ tier }) => tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(PRIVACY_CASES.map(({ id }) => id)).size).toBe(6);
    for (const item of PRIVACY_CASES)
      for (const list of [item.rows, item.claims, item.licences, item.steps])
        expect(new Set(list.map(({ id }) => id)).size, item.id).toBe(list.length);
  });

  it('every data map mixes good rows with rows to repair, and shows the repair', () => {
    for (const { id, rows } of PRIVACY_CASES) {
      expect(new Set(rows.map(({ call }) => call)).size, id).toBeGreaterThanOrEqual(3);
      for (const row of rows) expect(Boolean(row.repaired), `${id}/${row.id}`).toBe(row.call !== 0);
    }
    const calls = PRIVACY_CASES.flatMap(({ rows }) => rows.map(({ call }) => call));
    ROW_CALLS.forEach((_, call) => expect(calls).toContain(call));
    // The first row is not always the same answer.
    expect(new Set(PRIVACY_CASES.map(({ rows }) => rows[0]!.call)).size).toBeGreaterThanOrEqual(3);
  });

  it('every untrue sentence has a proof that is still in the case file', () => {
    for (const item of PRIVACY_CASES) {
      const untrue = item.claims.filter(({ proof }) => proof);
      expect(untrue.length, item.id).toBeGreaterThan(0);
      expect(untrue.length, item.id).toBeLessThan(item.claims.length);
      for (const { proof, id } of untrue)
        if (proof !== 'people')
          expect(item.rows.find((row) => row.id === proof)?.call, `${item.id}/${id}`).not.toBeOneOf(
            [1, undefined],
          );
    }
  });

  it('every question has a right answer, a reason and different options', () => {
    for (const item of PRIVACY_CASES)
      for (const q of questionsOf(item)) {
        const where = `${item.id}/${q.field}/${q.id}`;
        expect(q.options[q.right], where).toBeTruthy();
        expect(new Set(q.options).size, where).toBe(q.options.length);
        for (const reason of q.reasons) expect(reason.length, where).toBeGreaterThan(10);
      }
  });

  it('spreads the best inbox answer and uses every licence answer', () => {
    const steps = PRIVACY_CASES.flatMap((item) => item.steps);
    for (const position of [0, 1, 2]) {
      const share = steps.filter(({ best }) => best === position).length / steps.length;
      expect(share).toBeGreaterThan(0.1);
      expect(share).toBeLessThan(0.6);
    }
    const calls = PRIVACY_CASES.flatMap(({ licences }) => licences.map(({ call }) => call));
    LICENCE_CALLS.forEach((_, call) => expect(calls).toContain(call));
  });

  it('the answer key holds every question, the message and the example', () => {
    for (const item of PRIVACY_CASES) {
      for (const q of questionsOf(item)) {
        expect(item.answerKey).toContain(q.options[q.right]);
        expect(item.answerKey).toContain(q.reasons[q.right] ?? q.reasons[0]);
      }
      expect(item.answerKey).toContain(item.message.text);
      expect(item.answerKey).toContain(item.modelReply);
    }
  });

  it('names no real address, and a legal time limit only where the lesson does', () => {
    const text = JSON.stringify(PRIVACY_CASES);
    expect(text).not.toMatch(/[\w.]+@[\w.]+|https?:/);
    expect([...text.matchAll(/(\d+) hours/g)].every(([, hours]) => hours === '72')).toBe(true);
  });
});
