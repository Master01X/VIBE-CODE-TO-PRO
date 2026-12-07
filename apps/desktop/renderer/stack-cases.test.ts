import { describe, expect, it } from 'vitest';
import { STACK_CASES, STACK_LAYERS, STACK_OWN_FIELDS } from './stack-cases.js';

describe('Stack Explorer practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(STACK_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(STACK_CASES.map((c) => c.id)).size).toBe(STACK_CASES.length);
  });

  it.each(STACK_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const layers = new Set(STACK_LAYERS.map((l) => l.id));
    for (const layer of layers) expect(item.stack[layer], layer).toBeTruthy();

    expect(new Set(item.jobs.map((j) => j.id)).size).toBe(item.jobs.length);
    for (const job of item.jobs) {
      expect(layers.has(job.layer), job.id).toBe(true);
      expect(job.why.length, job.id).toBeGreaterThan(15);
      // A job never lands on a layer the app does not use.
      expect(item.stack[job.layer], job.id).not.toBe('Not used');
    }
    // Real sorting: most layers appear among the jobs.
    expect(new Set(item.jobs.map((j) => j.layer)).size).toBeGreaterThanOrEqual(5);

    const ids = item.flow.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const step of item.flow) {
      expect(layers.has(step.layer), step.id).toBe(true);
      expect(item.stack[step.layer], step.id).not.toBe('Not used');
    }
    // The flow starts with the user and goes through more than the screen.
    expect(item.flow[0]!.layer).toBe('frontend');
    expect(item.flow.some((s) => s.layer === 'database')).toBe(true);
    expect(new Set(item.flow.map((s) => s.layer)).size).toBeGreaterThanOrEqual(3);
    // Storage comes after the server's checks.
    const firstStore = item.flow.findIndex((s) => s.layer === 'database');
    const firstCheck = item.flow.findIndex((s) => s.layer === 'backend');
    expect(firstCheck).toBeGreaterThan(-1);
    expect(firstCheck).toBeLessThan(firstStore);
    expect(item.flowWhy.length).toBeGreaterThan(20);

    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(item.twistWhy.length).toBeGreaterThan(20);
    // Every option names a layer first, so the learner rules on a layer.
    for (const option of item.twistOptions)
      expect(
        STACK_LAYERS.some((l) => option.startsWith(`${l.label}:`)),
        option,
      ).toBe(true);
  });

  it('shows each flow shuffled, never in the right order or simply reversed', () => {
    for (const item of STACK_CASES) {
      const ids = item.flow.map((s) => s.id);
      expect([...item.flowShown].sort(), item.id).toEqual([...ids].sort());
      expect(item.flowShown.join(), item.id).not.toBe(ids.join());
      expect(item.flowShown.join(), item.id).not.toBe([...ids].reverse().join());
      expect(item.flowShown[0], item.id).not.toBe(ids[0]);
    }
  });

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(STACK_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    // The fault is not always in the same layer.
    const faultLayers = STACK_CASES.map((c) => c.twistOptions[c.twistAnswer]!.split(':')[0]);
    expect(new Set(faultLayers).size).toBeGreaterThanOrEqual(4);
    for (const item of STACK_CASES) {
      const order = item.jobs.map((j) => j.layer);
      expect(order.join(), item.id).not.toBe([...order].sort().join());
    }
  });

  it('gets harder: level 3 has more jobs and a longer flow', () => {
    for (const item of STACK_CASES) {
      if (item.tier === 1) {
        expect(item.jobs).toHaveLength(5);
        expect(item.flow).toHaveLength(5);
      }
      if (item.tier === 3) {
        expect(item.jobs).toHaveLength(8);
        expect(item.flow).toHaveLength(7);
      }
    }
  });

  it('fades hints: levels 1 and 2 point at real jobs, level 3 has none', () => {
    for (const item of STACK_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const keys = new Set([...item.jobs.map((j) => j.id), 'flow']);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    }
  });

  it('gives the Scorer the stack, every job, the ordered flow and the twist', () => {
    for (const item of STACK_CASES) {
      for (const job of item.jobs) expect(item.answerKey).toContain(`"${job.text}" is`);
      item.flow.forEach((step, index) =>
        expect(item.answerKey).toContain(`${index + 1}. ${step.text}`),
      );
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps the learner’s own exploration apart from practice', () => {
    expect(STACK_OWN_FIELDS).toEqual(['layer', 'quizAnswer', 'result']);
  });
});
