import { describe, expect, it } from 'vitest';
import { ALERT_AFTER_RATINGS, LOCKDOWN_CASES } from './account-lockdown-cases.js';

const items = LOCKDOWN_CASES.flatMap((item) => item.items.map((account) => ({ item, account })));

describe('Account Lockdown cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(LOCKDOWN_CASES.map((item) => item.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(LOCKDOWN_CASES.map((item) => item.id)).size).toBe(LOCKDOWN_CASES.length);
    for (const item of LOCKDOWN_CASES)
      expect(new Set(item.items.map(({ id }) => id)).size, item.id).toBe(item.items.length);
  });

  it('every case mixes urgent, waiting and already-fine items, enough for the alert to land', () => {
    for (const item of LOCKDOWN_CASES) {
      expect(item.items.length, item.id).toBeGreaterThanOrEqual(ALERT_AFTER_RATINGS + 2);
      for (const urgency of ['now', 'soon', 'fine'] as const)
        expect(
          item.items.some((account) => account.urgency === urgency),
          `${item.id}: ${urgency}`,
        ).toBe(true);
    }
  });

  it('each item has exactly one best fix among three, and the best fix moves around', () => {
    for (const { item, account } of items) {
      const where = `${item.id}/${account.id}`;
      expect(account.fixes, where).toHaveLength(3);
      expect(
        account.fixes.filter((fix) => fix.verdict === 'best'),
        where,
      ).toHaveLength(1);
      expect(new Set(account.fixes.map((fix) => fix.text)).size, where).toBe(3);
      expect(account.facts.length, where).toBeGreaterThan(0);
      for (const fix of account.fixes) expect(fix.why.length, where).toBeGreaterThan(10);
    }
    const positions = items.map(({ account }) =>
      account.fixes.findIndex((fix) => fix.verdict === 'best'),
    );
    for (const position of [0, 1, 2])
      expect(positions.filter((p) => p === position).length / positions.length).toBeLessThan(0.5);
  });

  it('an item that is fine is fixed by leaving it, and a risky one never is', () => {
    for (const { item, account } of items) {
      const best = account.fixes.find((fix) => fix.verdict === 'best')!;
      expect(best.text === 'Leave it as it is', `${item.id}/${account.id}`).toBe(
        account.urgency === 'fine',
      );
    }
  });

  it('each alert has one first step, needed steps and wrong ones, with the first step not first', () => {
    for (const item of LOCKDOWN_CASES) {
      const roles = item.alert.steps.map((s) => s.role);
      expect(
        roles.filter((role) => role === 'first'),
        item.id,
      ).toHaveLength(1);
      expect(roles.filter((role) => role === 'needed').length, item.id).toBeGreaterThanOrEqual(2);
      expect(roles.filter((role) => role === 'wrong').length, item.id).toBeGreaterThanOrEqual(2);
      expect(roles[0], `${item.id}: the first step is not simply listed first`).not.toBe('first');
    }
  });

  it('the answer key names every item, its urgency and best fix, and the alert plan', () => {
    for (const item of LOCKDOWN_CASES) {
      for (const account of item.items) {
        expect(item.answerKey, item.id).toContain(account.title);
        expect(item.answerKey, item.id).toContain(
          account.fixes.find((fix) => fix.verdict === 'best')!.text,
        );
      }
      for (const s of item.alert.steps) expect(item.answerKey, item.id).toContain(s.text);
      expect(item.brief, item.id).not.toContain('Fix now');
      expect(item.twist, item.id).toContain(item.alert.title);
    }
  });
});
