import { describe, expect, it } from 'vitest';
import {
  LIBRARY_CASES,
  LIBRARY_OWN_FIELDS,
  SLOT_VERDICTS,
  TEMPLATE_TYPES,
} from './library-cases.js';
import { keepsField, labFor } from './spec-pack-labs.js';

/** Marks of a secret, personal data, or unauthorised work. */
const SENSITIVE =
  /key|password|@|phone|07\d{3}|NHS|born \d|card ending|Lane|attack|hosting company|\.env/i;
const VAGUE =
  /^(it’s broken|stuff|make it secure|looks better|fix it properly|use your judgement)/i;

describe('Prompt Library practice cases', () => {
  it('has two cases per level, unique ids, varied twist answers', () => {
    expect(LIBRARY_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(LIBRARY_CASES.map((c) => c.id)).size).toBe(LIBRARY_CASES.length);
    expect(new Set(LIBRARY_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
  });

  describe.each(LIBRARY_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('is well formed and gets harder by level', () => {
      expect(item.requests).toHaveLength(item.tier + 2);
      expect(item.filled.slots).toHaveLength(item.tier * 2 + 3);
      const templates = new Set(TEMPLATE_TYPES.map((t) => t.id));
      for (const request of item.requests) {
        expect(templates.has(request.template), request.id).toBe(true);
        expect(request.why.length, request.id).toBeGreaterThan(5);
      }
      // Each request in a case needs a different template.
      expect(new Set(item.requests.map((r) => r.template)).size).toBe(item.requests.length);
      expect(item.requests.some((r) => r.id === item.filled.requestId)).toBe(true);
      const ids = [...item.requests.map((r) => r.id), ...item.filled.slots.map((s) => s.id)];
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('uses the slot verdicts, with an unsafe slot in every case', () => {
      const verdicts = new Set(SLOT_VERDICTS.map((v) => v.id));
      const used = new Set(item.filled.slots.map((s) => s.verdict));
      for (const slot of item.filled.slots) {
        expect(verdicts.has(slot.verdict), slot.id).toBe(true);
        expect(slot.why.length, slot.id).toBeGreaterThan(5);
      }
      expect(used.has('good')).toBe(true);
      expect(used.has('unsafe')).toBe(true);
      expect(used.size).toBeGreaterThanOrEqual(item.tier === 3 ? 4 : 3);
      // Good slots are at least half: the template is mostly usable.
      expect(
        item.filled.slots.filter((s) => s.verdict === 'good').length * 2,
      ).toBeGreaterThanOrEqual(item.filled.slots.length);
      const order = item.filled.slots.map((s) => s.verdict);
      expect(order.join()).not.toBe([...order].sort().join());
    });

    it('marks sensitive slots unsafe and vague ones vague, both ways', () => {
      for (const slot of item.filled.slots) {
        expect(SENSITIVE.test(slot.text), slot.id).toBe(slot.verdict === 'unsafe');
        expect(VAGUE.test(slot.text), slot.id).toBe(slot.verdict === 'vague');
        // Placeholders only: no token-like runs of letters and digits.
        expect(slot.text, slot.id).not.toMatch(/[A-Za-z0-9]{16,}/);
      }
    });

    it('the filled template matches its request', () => {
      const request = item.requests.find((r) => r.id === item.filled.requestId)!;
      const slots = item.filled.slots.map((s) => s.slot);
      if (request.template === 'bug')
        for (const slot of ['Expected', 'Actual']) expect(slots, slot).toContain(slot);
      if (request.template === 'security') expect(slots).toContain('Authorised');
      if (request.template === 'refactor') expect(slots).toContain('Must not change');
    });

    it('gives the Scorer every request, slot and the twist', () => {
      for (const request of item.requests) expect(item.answerKey).toContain(request.text);
      for (const slot of item.filled.slots) expect(item.answerKey).toContain(slot.text);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
      expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
      expect(item.twistWhy.length).toBeGreaterThan(20);
    });
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of LIBRARY_CASES) {
      const keys = new Set([
        'requests',
        'slots',
        ...item.requests.map((r) => r.id),
        ...item.filled.slots.map((s) => s.id),
      ]);
      if (item.tier === 3) expect(item.hints, item.id).toBeUndefined();
      else {
        expect(Object.keys(item.hints ?? {}).length, item.id).toBeGreaterThan(0);
        for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
      }
    }
  });

  it('keeps the learner’s own library apart from practice', () => {
    const lab = { ...labFor('prompt-library')!, keepFields: LIBRARY_OWN_FIELDS };
    for (const field of ['saved', 'search', 'selected', 'title', 'result'])
      expect(keepsField(lab, field), field).toBe(true);
    for (const field of ['practiceRequests', 'practiceSlots', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
