import { describe, expect, it } from 'vitest';
import {
  PAYMENT_CASES,
  PAYMENT_OUTCOMES,
  PAYMENT_OWN_FIELDS,
  PLAN_VERDICTS,
  caseEvent,
  caseHandler,
  caseOrders,
  eventLine,
} from './payment-cases.js';
import {
  PAYMENT_FIELDS,
  firstBadHandlerLine,
  parseHandlerRules,
  simulatePayments,
} from './payment-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

describe('Payment Sandbox practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(PAYMENT_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(PAYMENT_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every plan verdict and every event outcome somewhere', () => {
    const plan = new Set(PAYMENT_CASES.flatMap((c) => c.plan.map((r) => r.verdict)));
    const events = new Set(PAYMENT_CASES.flatMap((c) => c.events.map((r) => r.verdict)));
    expect([...plan].sort()).toEqual(PLAN_VERDICTS.map((v) => v.id).sort());
    expect([...events].sort()).toEqual(PAYMENT_OUTCOMES.map((v) => v.id).sort());
  });

  it('keeps the own-project fields, old ones included', () => {
    for (const name of Object.values(PAYMENT_FIELDS)) expect(PAYMENT_OWN_FIELDS).toContain(name);
    for (const name of ['signature', 'event', 'dedupe', 'paymentRuns', 'result'])
      expect(PAYMENT_OWN_FIELDS).toContain(name);
  });

  it('teaches each key handler lesson somewhere', () => {
    const rows = PAYMENT_CASES.flatMap((c) => c.events.map((row) => ({ c, row })));
    // A forged event changes an order only where signatures go unchecked.
    expect(
      rows.some(({ c, row }) => !c.handler.verify && !row.signed && row.verdict === 'applied'),
    ).toBe(true);
    // A repeated event ID delivers twice only where repeats are not skipped.
    expect(rows.some(({ c, row }) => !c.handler.dedupe && row.verdict === 'twice')).toBe(true);
    // Two different events about one payment get past event-ID checks.
    expect(rows.some(({ c, row }) => c.handler.dedupe && row.verdict === 'twice')).toBe(true);
    // A browser return is never proof.
    for (const { row } of rows)
      expect(row.source === 'browser', row.id).toBe(row.verdict === 'not-proof');
  });

  describe.each(PAYMENT_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [...item.plan.map((r) => r.id), ...item.events.map((r) => r.id)];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.choiceOptions).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(item.choiceOptions[item.choiceAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
    });

    it('writes handler rules the simulator reads', () => {
      expect(firstBadHandlerLine(item.handler.rules.join('\n'))).toBeNull();
      expect(parseHandlerRules(item.handler.rules.join('\n'))).toHaveLength(
        item.handler.rules.length,
      );
    });

    it('agrees with the handler simulator on every event', () => {
      const { steps } = simulatePayments(
        caseHandler(item),
        caseOrders(item),
        item.events.map(caseEvent),
      );
      item.events.forEach((row, index) => {
        const step = steps[index]!;
        expect(step.outcome, `${row.id}: ${step.reason}`).toBe(row.verdict);
      });
    });

    it('mixes at least three outcomes, on its own orders only', () => {
      expect(new Set(item.events.map((row) => row.verdict)).size).toBeGreaterThanOrEqual(3);
      for (const row of item.events) expect(item.orders, row.id).toContain(row.order);
      for (const row of item.events.filter((r) => r.source === 'browser')) {
        expect(row.eventId, row.id).toBe('');
        expect(row.type, row.id).toBe('');
      }
    });

    it('keeps secrets, card numbers and personal data out of every text', () => {
      const texts = [
        item.brief,
        item.app,
        item.product,
        ...item.handler.rules,
        ...item.orders,
        ...item.plan.flatMap((r) => [r.text, r.why]),
        ...item.events.flatMap((r) => [eventLine(r), r.why]),
        item.choiceQuestion,
        ...item.choiceOptions,
        item.choiceWhy,
        item.twist,
        ...item.twistOptions,
        item.twistWhy,
        ...Object.values(item.hints ?? {}),
      ];
      for (const text of texts) {
        expect(sensitiveReason(text), text).toBeNull();
        expect(text, text).not.toMatch(/\b(?:\d[ -]?){12,18}\d\b/);
      }
    });

    it('keeps every answer in its grading key', () => {
      for (const row of item.plan) {
        expect(item.answerKey).toContain(row.text);
        expect(item.answerKey).toContain(row.why);
      }
      for (const row of item.events) {
        expect(item.answerKey).toContain(eventLine(row));
        expect(item.answerKey).toContain(row.why);
      }
      expect(item.answerKey).toContain(item.choiceOptions[item.choiceAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
      for (const rule of item.handler.rules) expect(item.answerKey).toContain(rule);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'plan',
        'events',
        'choice',
        'twist',
        ...item.plan.map((r) => r.id),
        ...item.events.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
