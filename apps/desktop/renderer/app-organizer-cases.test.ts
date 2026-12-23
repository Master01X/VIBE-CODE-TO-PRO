import { describe, expect, it } from 'vitest';
import { HOMES, ORGANIZER_CASES, SETTINGS_GROUPS, questionsOf } from './app-organizer-cases.js';

describe('App Organizer cases', () => {
  it('has six cases over three levels, each with its own ids', () => {
    expect(ORGANIZER_CASES.map(({ tier }) => tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(ORGANIZER_CASES.map(({ id }) => id)).size).toBe(6);
    for (const item of ORGANIZER_CASES) {
      const ids = questionsOf(item).map(({ field, id }) => `${field}/${id}`);
      expect(new Set(ids).size, item.id).toBe(ids.length);
    }
  });

  it('every case uses all four homes, and sorts each setting into a group', () => {
    for (const { id, features } of ORGANIZER_CASES) {
      expect(new Set(features.map(({ home }) => home)).size, id).toBe(HOMES.length);
      for (const { id: feature, home, group, groupReason } of features) {
        const setting = HOMES[home] === 'In Settings';
        expect(group !== undefined, `${id}/${feature}`).toBe(setting);
        expect(groupReason !== undefined, `${id}/${feature}`).toBe(setting);
      }
    }
    const groups = ORGANIZER_CASES.flatMap(({ features }) => features.map(({ group }) => group));
    SETTINGS_GROUPS.forEach((_, group) => expect(groups).toContain(group));
    // The first feature does not always go to the same home.
    const first = ORGANIZER_CASES.map(({ features }) => features[0]!.home);
    expect(new Set(first).size).toBeGreaterThanOrEqual(3);
  });

  it('every question has a right answer, a reason and different options', () => {
    for (const item of ORGANIZER_CASES)
      for (const q of questionsOf(item)) {
        const where = `${item.id}/${q.field}/${q.id}`;
        expect(q.options[q.right], where).toBeTruthy();
        expect(new Set(q.options).size, where).toBe(q.options.length);
        expect([1, q.options.length], where).toContain(q.reasons.length);
        for (const reason of q.reasons) expect(reason.length, where).toBeGreaterThan(10);
      }
  });

  it('spreads the place of the best answer', () => {
    const rights = ORGANIZER_CASES.flatMap(questionsOf)
      .filter(({ field }) => field === 'nav' || field === 'labels' || field === 'steps')
      .map(({ right }) => right);
    for (const position of [0, 1, 2]) {
      const share = rights.filter((right) => right === position).length / rights.length;
      expect(share).toBeGreaterThan(0.1);
      expect(share).toBeLessThan(0.6);
    }
  });

  it('the answer key holds every question, the request and the example', () => {
    for (const item of ORGANIZER_CASES) {
      for (const q of questionsOf(item)) {
        expect(item.answerKey).toContain(q.options[q.right]);
        expect(item.answerKey).toContain(q.reasons[q.right] ?? q.reasons[0]);
      }
      expect(item.answerKey).toContain(item.message.text);
      expect(item.answerKey).toContain(item.modelReply);
    }
  });

  it('names no real address', () => {
    expect(JSON.stringify(ORGANIZER_CASES)).not.toMatch(/[\w.]+@[\w.]+|https?:/);
  });
});
