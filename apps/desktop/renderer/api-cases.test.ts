import { describe, expect, it } from 'vitest';
import {
  API_CASES,
  REQUEST_VERDICTS,
  RESPONSE_VERDICTS,
  VALIDATION_VERDICTS,
} from './api-cases.js';
import { errorLeakReason, parseFieldRules, simulateRequest } from './api-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

describe('API Builder and Tester practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(API_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(API_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every verdict somewhere', () => {
    const validation = new Set(API_CASES.flatMap((c) => c.validation.map((v) => v.verdict)));
    const requests = new Set(API_CASES.flatMap((c) => c.requests.map((r) => r.verdict)));
    const responses = new Set(API_CASES.flatMap((c) => c.responses.map((r) => r.verdict)));
    expect([...validation].sort()).toEqual(VALIDATION_VERDICTS.map((v) => v.id).sort());
    // 204 answers only a DELETE endpoint, and no case has one: it stays a choice to rule out.
    const statuses = REQUEST_VERDICTS.map((v) => v.id).filter((id) => id !== '204');
    expect([...requests].sort()).toEqual(statuses.sort());
    expect([...responses].sort()).toEqual(RESPONSE_VERDICTS.map((v) => v.id).sort());
  });

  describe.each(API_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [
        ...item.validation.map((r) => r.id),
        ...item.requests.map((r) => r.id),
        ...item.responses.map((r) => r.id),
      ];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.endpoints).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(new Set(item.endpoints).size).toBe(4);
      expect(item.endpoints[item.endpointAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
      expect(item.requests.length).toBeGreaterThanOrEqual(4);
      expect(item.requests.length).toBeLessThanOrEqual(6);
    });

    it('offers its own endpoint as the right one', () => {
      expect(item.endpoints[item.endpointAnswer]).toBe(
        `${item.endpoint.method} ${item.endpoint.route}`,
      );
    });

    it('writes every field rule in the grammar the tester reads', () => {
      expect(item.rules.length).toBeGreaterThan(0);
      expect(parseFieldRules(item.rules.join('\n'))).toHaveLength(item.rules.length);
    });

    it('agrees with the request simulator on every request', () => {
      const rules = item.rules.join('\n');
      for (const row of item.requests) {
        const result = simulateRequest(item.endpoint, rules, {
          method: row.method,
          path: row.path,
          body: row.body,
        });
        expect(String(result.status), `${row.id}: ${result.reason}`).toBe(row.verdict);
      }
    });

    it('agrees with the leak check on every response', () => {
      for (const row of item.responses)
        expect(errorLeakReason(row.text) !== null, row.id).toBe(row.verdict === 'leaks');
    });

    it('keeps secrets and personal data out of everything but the leaking responses', () => {
      const texts = [
        item.brief,
        item.project,
        item.feature,
        ...item.rules,
        ...item.endpoints,
        item.endpointWhy,
        ...item.validation.flatMap((r) => [r.text, r.why]),
        ...item.requests.flatMap((r) => [r.path, r.body, r.why]),
        ...item.responses.flatMap((r) =>
          r.verdict === 'leaks' ? [r.label, r.why] : [r.label, r.text, r.why],
        ),
        item.twist,
        ...item.twistOptions,
        item.twistWhy,
        ...Object.values(item.hints ?? {}),
      ];
      for (const text of texts) expect(sensitiveReason(text), text).toBeNull();
    });

    it('keeps every answer in its grading key', () => {
      for (const row of [...item.validation, ...item.responses])
        expect(item.answerKey).toContain(row.text);
      for (const row of item.requests) {
        expect(item.answerKey).toContain(`${row.method} ${row.path}`);
        if (row.body) expect(item.answerKey).toContain(row.body);
        expect(item.answerKey).toContain(row.why);
      }
      expect(item.answerKey).toContain(item.endpoints[item.endpointAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'endpoint',
        'validation',
        'requests',
        'responses',
        'twist',
        ...item.validation.map((r) => r.id),
        ...item.requests.map((r) => r.id),
        ...item.responses.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
