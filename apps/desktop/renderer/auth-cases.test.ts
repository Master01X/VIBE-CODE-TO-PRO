import { describe, expect, it } from 'vitest';
import {
  ACCESS_OUTCOMES,
  AUTH_CASES,
  AUTH_OWN_FIELDS,
  FIELD_VERDICTS,
  FLOW_VERDICTS,
  accessLine,
  accessRequest,
} from './auth-cases.js';
import {
  AUTH_FIELDS,
  decideAccess,
  firstBadRule,
  matchingRule,
  parseAccessRules,
  recoveryLeak,
} from './auth-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

describe('Auth Flow Simulator practice cases', () => {
  it('has six cases over three levels with unique ids, StoryShelf first', () => {
    expect(AUTH_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(AUTH_CASES.map((c) => c.id)).size).toBe(6);
    expect(AUTH_CASES[0]!.app).toMatch(/^StoryShelf/);
  });

  it('uses every verdict and outcome somewhere', () => {
    const fields = new Set(AUTH_CASES.flatMap((c) => c.fields.map((r) => r.verdict)));
    const flow = new Set(AUTH_CASES.flatMap((c) => c.flow.map((r) => r.verdict)));
    const access = new Set(AUTH_CASES.flatMap((c) => c.access.map((r) => r.verdict)));
    expect([...fields].sort()).toEqual(FIELD_VERDICTS.map((v) => v.id).sort());
    expect([...flow].sort()).toEqual(FLOW_VERDICTS.map((v) => v.id).sort());
    expect([...access].sort()).toEqual(ACCESS_OUTCOMES.map((v) => v.id).sort());
  });

  it('keeps the own-project fields, old ones included', () => {
    for (const name of Object.values(AUTH_FIELDS)) expect(AUTH_OWN_FIELDS).toContain(name);
    for (const name of ['collect', 'exclude', 'sessionExpired', 'accessRuns', 'flow', 'result'])
      expect(AUTH_OWN_FIELDS).toContain(name);
  });

  it('teaches each kind of access decision somewhere', () => {
    const rows = AUTH_CASES.flatMap((c) => c.access.map((row) => ({ c, row })));
    const unmatched = rows.filter(
      ({ c, row }) => !matchingRule(parseAccessRules(c.rules.join('\n')), row.resource),
    );
    expect(unmatched.length).toBeGreaterThan(0);
    for (const { row } of unmatched) expect(row.verdict).toBe('denied');
    expect(
      rows.some(({ row }) => row.verdict === 'denied' && row.owner && row.owner !== row.who),
    ).toBe(true);
    expect(rows.some(({ row }) => row.session === 'expired' && row.verdict === 'sign-in')).toBe(
      true,
    );
    expect(rows.some(({ row }) => !row.who && row.verdict === 'allowed')).toBe(true);
    expect(
      rows.some(({ c, row }) => row.verdict === 'allowed' && (c.roles[row.who] ?? []).length > 0),
    ).toBe(true);
  });

  describe.each(AUTH_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [
        ...item.fields.map((r) => r.id),
        ...item.flow.map((r) => r.id),
        ...item.access.map((r) => r.id),
      ];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.kindOptions).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(item.kindOptions[item.kindAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
    });

    it('writes rules the simulator reads', () => {
      expect(firstBadRule(item.rules.join('\n'))).toBeNull();
      expect(parseAccessRules(item.rules.join('\n'))).toHaveLength(item.rules.length);
    });

    it('agrees with the access simulator on every request', () => {
      const rules = parseAccessRules(item.rules.join('\n'));
      for (const row of item.access) {
        const decision = decideAccess(rules, accessRequest(item, row));
        expect(decision.outcome, `${row.id}: ${decision.reason}`).toBe(row.verdict);
      }
    });

    it('mixes all three outcomes in its request log', () => {
      expect(new Set(item.access.map((row) => row.verdict)).size).toBe(3);
    });

    it('agrees with the recovery check on every drafted step', () => {
      for (const row of item.flow)
        expect(recoveryLeak(row.text) !== null, row.id).toBe(row.verdict === 'reveals-account');
    });

    it('gives roles only to people in the cast', () => {
      for (const name of Object.keys(item.roles))
        expect(
          item.cast.some((line) => line.startsWith(`${name}:`)),
          name,
        ).toBe(true);
      for (const row of item.access)
        if (row.who)
          expect(
            item.cast.some((line) => line.startsWith(`${row.who}:`)),
            row.who,
          ).toBe(true);
    });

    it('keeps secrets and personal data out of every text', () => {
      const texts = [
        item.brief,
        item.app,
        ...item.cast,
        ...item.rules,
        ...item.fields.flatMap((r) => [r.text, r.why]),
        ...item.flow.flatMap((r) => [r.text, r.why]),
        ...item.access.flatMap((r) => [r.resource, r.why]),
        item.kindQuestion,
        ...item.kindOptions,
        item.kindWhy,
        item.twist,
        ...item.twistOptions,
        item.twistWhy,
        ...Object.values(item.hints ?? {}),
      ];
      for (const text of texts) expect(sensitiveReason(text), text).toBeNull();
    });

    it('keeps every answer in its grading key', () => {
      for (const row of [...item.fields, ...item.flow]) {
        expect(item.answerKey).toContain(row.text);
        expect(item.answerKey).toContain(row.why);
      }
      for (const row of item.access) {
        expect(item.answerKey).toContain(accessLine(row));
        expect(item.answerKey).toContain(row.why);
      }
      expect(item.answerKey).toContain(item.kindOptions[item.kindAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
      for (const rule of item.rules) expect(item.answerKey).toContain(rule);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'fields',
        'flow',
        'access',
        'kind',
        'twist',
        ...item.fields.map((r) => r.id),
        ...item.flow.map((r) => r.id),
        ...item.access.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
