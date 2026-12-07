import { describe, expect, it } from 'vitest';
import { DATA_CASES, readPath, showValue, type DataCase, type DataTask } from './data-cases.js';

/** Test-only: runs a task's check, or a path, as real JavaScript over the payload. */
const run = (source: string, payload: unknown): string => {
  try {
    return showValue((new Function(`return (${source});`)() as (d: unknown) => unknown)(payload));
  } catch (error) {
    return `throws ${(error as Error).name}`;
  }
};
const viaJs = (path: string, payload: unknown) => run(`(d) => d.${path}`, payload);
const payloadFor = (item: DataCase, task: DataTask) =>
  task.twist ? item.twistPayload : item.payload;

describe('Data and API Lab cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(DATA_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(DATA_CASES.map((c) => c.id)).size).toBe(DATA_CASES.length);
  });

  it.each(DATA_CASES.map((c) => [c.id, c] as const))(
    '%s: every answer is proved by the data',
    (_, item) => {
      expect(new Set(item.tasks.map((t) => t.id)).size).toBe(item.tasks.length);
      for (const task of item.tasks) {
        const payload = payloadFor(item, task);
        expect(run(task.check, payload), task.id).toBe(task.answer);
        if (task.kind === 'path') {
          // The lab's reader and real JavaScript agree on the canonical path.
          expect(showValue(readPath(payload, task.path)?.value), task.id).toBe(task.answer);
          expect(viaJs(task.path, payload), task.id).toBe(task.answer);
        }
        if (task.kind === 'choice') {
          expect(task.options[task.correct], task.id).toBeDefined();
          expect(new Set(task.options).size).toBe(task.options.length);
        }
      }
    },
  );

  it.each(DATA_CASES.map((c) => [c.id, c] as const))(
    '%s: the twist really changes the data',
    (_, item) => {
      const before = item.tasks.filter((t) => !t.twist);
      const after = item.tasks.filter((t) => t.twist);
      expect(before.length).toBeGreaterThanOrEqual(3);
      expect(after.length).toBeGreaterThanOrEqual(1);
      // Some check that held before the twist gives a different result on the new payload.
      expect(before.some((t) => run(t.check, item.twistPayload) !== t.answer)).toBe(true);
    },
  );

  it('does not put the right option in the same place every time', () => {
    const places = DATA_CASES.flatMap((c) => c.tasks).flatMap((t) =>
      t.kind === 'choice' ? [t.correct] : [],
    );
    for (const place of new Set(places))
      expect(places.filter((p) => p === place).length).toBeLessThanOrEqual(
        Math.ceil(places.length / 2),
      );
  });

  it('fades hints: on every task at levels 1 and 2, none at level 3', () => {
    for (const item of DATA_CASES)
      if (item.tier === 3) expect(item.hints).toBeUndefined();
      else for (const task of item.tasks) expect(item.hints?.[task.id], task.id).toBeTruthy();
  });

  it('reads paths like JavaScript, and refuses anything that is not a plain path', () => {
    const payload = DATA_CASES[0]!.payload;
    for (const path of [
      'data[0].name',
      'data[2].archived',
      'meta.count',
      'data[9].name',
      'meta.nope.deeper',
    ])
      expect(showValue(readPath(payload, path)?.value), path).toBe(
        viaJs(path, payload).replace(/^throws .*/, 'undefined'),
      );
    for (const bad of [
      '',
      'data[0]["name"]',
      'data.0',
      'alert(1)',
      'data[0].name; x',
      'constructor',
    ])
      expect(
        bad === 'constructor' ? readPath(payload, bad)?.value : readPath(payload, bad),
        bad,
      ).toBe(bad === 'constructor' ? undefined : null);
  });

  it('says when real JavaScript would crash, with the same message', () => {
    const payload = DATA_CASES[0]!.payload;
    expect(readPath(payload, 'meta.nope.deeper')?.crash).toBe(
      run('(d) => { try { d.meta.nope.deeper } catch (e) { return e.message } }', payload)
        .replace(/^"|"$/g, '')
        .replace(/^/, 'TypeError: '),
    );
    expect(readPath(payload, 'data[9]')?.crash).toBeUndefined();
  });

  it('gives the Scorer every answer and never ships a real-looking secret', () => {
    for (const item of DATA_CASES)
      for (const task of item.tasks) expect(item.answerKey).toContain(task.prompt);
    expect(JSON.stringify(DATA_CASES)).not.toMatch(/sk_(live|test)|Bearer [A-Za-z0-9]/);
  });
});
