import { format } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  CODE_READER_CASES,
  type CodeSnippet,
  type DrillRound,
  type TracePoint,
} from './code-reader-cases.js';

/** A value as the state panel shows it: strings quoted, lists and objects spelled out. */
const show = (value: unknown): string => {
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  if (typeof value === 'function') return 'function';
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    return entries.length ? `{ ${entries.map(([k, v]) => `${k}: ${show(v)}`).join(', ')} }` : '{}';
  }
  return String(value);
};

/** The watched expressions at one moment (missing when not in scope yet), and what was printed. */
interface Snapshot {
  readonly line: number;
  readonly values: ReadonlyMap<string, string>;
  readonly printed: readonly string[];
}

interface Run {
  /** Every traced line as it was about to run, in order. */
  readonly hits: readonly Snapshot[];
  readonly end: Snapshot;
  /** What the code shows: printed lines, or the page's label after two clicks. */
  readonly output: readonly string[];
  readonly error: unknown;
}

type Getter = () => Record<string, { v: unknown } | undefined>;

const watchedOf = (s: CodeSnippet) => [
  ...new Set(s.rounds.flatMap((r) => [...Object.keys(r.stateAfter), ...(r.ask ? [r.ask] : [])])),
];

/**
 * Runs a snippet. With `trace`, each traced line first records the watched expressions (each in a
 * try, since a `let` before its line is not readable yet). Async work and timers are let finish,
 * and a page snippet gets two clicks on its button, before the end is recorded.
 */
const execute = async (
  s: CodeSnippet,
  { edit, trace = true }: { edit?: (lines: string[]) => string[]; trace?: boolean } = {},
): Promise<Run> => {
  const printed: string[] = [];
  const hits: Snapshot[] = [];
  const watched = watchedOf(s);
  const getter = `() => ({ ${watched
    .map(
      (e) =>
        `${JSON.stringify(e)}: (() => { try { return { v: (${e}) }; } catch { return undefined; } })()`,
    )
    .join(', ')} })`;
  const snap = (line: number, get: Getter): Snapshot => {
    const values = new Map<string, string>();
    for (const [key, found] of Object.entries(get())) if (found) values.set(key, show(found.v));
    return { line, values, printed: [...printed] };
  };
  let lines = s.code.split('\n');
  // A page: only the script runs; the HTML lines stay as blank lines so line numbers hold.
  if (s.env === 'dom-two-clicks') lines = lines.map((text) => (/^\s*</.test(text) ? '' : text));
  if (edit) lines = edit(lines);
  if (trace)
    lines = lines.map((text, index) =>
      s.trace.includes(index + 1) ? `__line(${index + 1}, ${getter}); ${text}` : text,
    );
  const body = `${lines.join('\n')}${trace ? `\n__end(${getter});` : ''}`;

  let end: Getter = () => ({});
  const add = { textContent: 'Add', listeners: [] as (() => void)[] };
  const label = { textContent: 'Clicks: 0' };
  const env: Record<string, unknown> = {
    console: { log: (...values: unknown[]) => printed.push(format(...values)) },
    __line: (line: number, get: Getter) => hits.push(snap(line, get)),
    __end: (get: Getter) => {
      end = get;
    },
    fetch: async () => ({ ok: false, status: 404 }),
    setTimeout,
    document: {
      getElementById: (id: string) =>
        id === 'add'
          ? {
              addEventListener: (type: string, listener: () => void) => {
                if (type === 'click') add.listeners.push(listener);
              },
            }
          : id === 'count'
            ? label
            : null,
    },
  };
  let error: unknown;
  try {
    new Function(...Object.keys(env), body)(...Object.values(env));
  } catch (caught) {
    error = caught;
  }
  await new Promise((resolve) => setTimeout(resolve, 5));
  if (s.env === 'dom-two-clicks')
    for (let click = 0; click < 2; click += 1) for (const listener of add.listeners) listener();
  return {
    hits,
    end: snap(0, end),
    output: s.env === 'dom-two-clicks' ? [label.textContent] : printed,
    error,
  };
};

/** Where a trace point falls in the run (the end comes after every line). */
const locate = (run: Run, at: TracePoint): { index: number; snapshot: Snapshot } | undefined => {
  if (at === 'end') return { index: Number.POSITIVE_INFINITY, snapshot: run.end };
  const [line, occurrence] = at;
  let seen = 0;
  for (const [index, hit] of run.hits.entries())
    if (hit.line === line && (seen += 1) === occurrence) return { index, snapshot: hit };
  return undefined;
};

const label = (item: { id: string }, s: CodeSnippet, r?: DrillRound) =>
  [item.id, s.id, r?.id].filter(Boolean).join('/');

const allRounds = CODE_READER_CASES.flatMap((item) =>
  item.snippets.flatMap((s) => s.rounds.map((r) => ({ item, s, r }))),
);

const EXECUTION = (r: DrillRound) =>
  r.kind === 'value' || r.kind === 'output' || (r.kind === 'next' && r.pick === 'line');

describe('Code Reader cases', () => {
  it('has eight sets over three levels, 2-3 snippets each and 4-8 rounds per snippet', () => {
    expect(CODE_READER_CASES.map((item) => item.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    for (const item of CODE_READER_CASES) {
      expect(item.snippets.length, item.id).toBeGreaterThanOrEqual(2);
      expect(item.snippets.length, item.id).toBeLessThanOrEqual(3);
      for (const s of item.snippets) {
        expect(s.rounds.length, label(item, s)).toBeGreaterThanOrEqual(4);
        expect(s.rounds.length, label(item, s)).toBeLessThanOrEqual(8);
        expect(s.rounds[0]!.kind, label(item, s)).toBe('purpose');
      }
    }
    expect(new Set(allRounds.map(({ r }) => r.id)).size).toBe(allRounds.length);
  });

  it('every round is answerable: options hold the answer, lines exist, each kind has its parts', () => {
    for (const { item, s, r } of allRounds) {
      const where = label(item, s, r);
      const lines = s.code.split('\n').length;
      expect(r.line, where).toBeGreaterThanOrEqual(1);
      expect(r.line, where).toBeLessThanOrEqual(lines);
      if (r.kind === 'fail') {
        expect(s.fix, `${where}: a bug hunt needs a real bug and its fix`).toBeDefined();
        expect(r.answer, where).toBe(String(s.fix!.line));
        expect(r.failOptions, where).toContain(r.failReason);
        expect(new Set(r.failOptions).size, where).toBe(r.failOptions!.length);
      } else if (r.kind === 'next' && r.pick === 'line') {
        expect(r.answer, where).toMatch(/^Line \d+$/);
        expect(Number(r.answer.slice(5)), where).toBeLessThanOrEqual(lines);
        expect(r.options, where).toBeUndefined();
      } else {
        expect(r.options, where).toContain(r.answer);
        expect(new Set(r.options).size, where).toBe(r.options!.length);
      }
      if (r.kind === 'next') expect(r.pick, where).toBeDefined();
      if (r.kind === 'ai') {
        expect(r.options, where).toEqual(['True', 'False']);
        expect(r.proofLine, where).toBeGreaterThanOrEqual(1);
        expect(r.proofLine, where).toBeLessThanOrEqual(lines);
      }
      if (r.kind === 'remove') expect(r.removed, where).toBeDefined();
      if (r.kind === 'value') expect(r.ask, where).toBeDefined();
      expect(Boolean(r.at), `${where}: only rounds that move the trace pause it`).toBe(
        EXECUTION(r),
      );
    }
  });

  it('wrong options are real misreadings, not stock decoys, and the answer moves around', () => {
    const purposes = allRounds.filter(({ r }) => r.kind === 'purpose');
    for (const { r } of purposes) expect(r.options, r.id).toHaveLength(3);
    const decoys = purposes.flatMap(({ r }) => r.options!.filter((o) => o !== r.answer));
    expect(new Set(decoys).size, 'each purpose decoy is written for its snippet').toBe(
      decoys.length,
    );
    const choice = allRounds.filter(({ r }) => r.options && r.kind !== 'ai');
    const first = choice.filter(({ r }) => r.options![0] === r.answer).length;
    expect(first / choice.length).toBeLessThanOrEqual(0.4);
    const aiAnswers = allRounds.filter(({ r }) => r.kind === 'ai').map(({ r }) => r.answer);
    expect(aiAnswers.length).toBeGreaterThan(0);
  });

  it('hints at levels 1 and 2 on every round, none at level 3', () => {
    for (const { item, r } of allRounds)
      if (item.tier === 3) expect(r.hint, r.id).toBeUndefined();
      else expect(r.hint?.length, r.id).toBeGreaterThan(10);
  });

  it('each set from level 2 has a real bug to find and an AI claim to check', () => {
    for (const item of CODE_READER_CASES.filter((c) => c.tier >= 2)) {
      const rounds = item.snippets.flatMap((s) => s.rounds);
      expect(
        rounds.some((r) => r.kind === 'fail'),
        item.id,
      ).toBe(true);
      expect(
        rounds.some((r) => r.kind === 'ai'),
        item.id,
      ).toBe(true);
    }
  });

  it('the answer key names every round and snippet purpose, and stays out of the brief', () => {
    for (const item of CODE_READER_CASES) {
      for (const s of item.snippets) {
        expect(item.answerKey).toContain(s.purpose);
        for (const r of s.rounds) expect(item.answerKey).toContain(r.id);
      }
      expect(item.answerKey).toContain('Common wrong answers');
    }
  });

  it('the panels only change on rounds that move the trace, and never show a coming answer', () => {
    for (const { s, r } of allRounds) {
      const index = s.rounds.indexOf(r);
      const previous = s.rounds[index - 1];
      expect(r.stateBefore, r.id).toEqual(previous?.stateAfter ?? {});
      expect(r.outputBefore, r.id).toEqual(previous?.outputAfter ?? []);
      if (!r.at) {
        expect(r.stateAfter, r.id).toEqual(r.stateBefore);
        expect(r.outputAfter, r.id).toEqual(r.outputBefore);
      }
      if (r.kind === 'value')
        expect(r.stateBefore[r.ask!], `${r.id}: the panel already shows the answer`).not.toBe(
          r.answer,
        );
    }
  });

  for (const item of CODE_READER_CASES)
    for (const s of item.snippets)
      it(`${label(item, s)}: every trace matches the code when it really runs`, async () => {
        const run = await execute(s);
        expect(run.error, 'the snippet runs without an uncaught error').toBeUndefined();
        expect(run.output).toEqual(s.finalOutput);
        if (s.fix) {
          const fixed = await execute(s, {
            trace: false,
            edit: (lines) => lines.map((t, i) => (i + 1 === s.fix!.line ? s.fix!.text : t)),
          });
          expect(fixed.output, 'the one-line fix gives the right result').toEqual(s.fix.output);
        }
        let last = -1;
        for (const r of s.rounds) {
          if (r.kind === 'remove') {
            const without = await execute(s, {
              trace: false,
              edit: (lines) => lines.map((t, i) => (i + 1 === r.line ? '' : t)),
            });
            if ('throws' in r.removed!)
              expect((without.error as Error | undefined)?.name, r.id).toBe(r.removed.throws);
            else {
              expect(without.error, r.id).toBeUndefined();
              expect(without.output, r.id).toEqual(r.removed!.prints);
            }
          }
          if (!r.at) continue;
          const found = locate(run, r.at);
          expect(found, `${r.id}: the trace reaches ${String(r.at)}`).toBeDefined();
          const { index, snapshot } = found!;
          expect(index, `${r.id}: rounds follow the run order`).toBeGreaterThanOrEqual(last);
          last = index;
          for (const [key, value] of Object.entries(r.stateAfter))
            expect(snapshot.values.get(key), `${r.id}: ${key}`).toBe(value);
          expect(r.outputAfter, `${r.id}: printed so far`).toEqual(snapshot.printed);
          if (r.kind === 'value') expect(snapshot.values.get(r.ask!), r.id).toBe(r.answer);
          if (r.kind === 'output')
            expect(r.outputAfter.slice(r.outputBefore.length).join(' then '), r.id).toBe(r.answer);
          if (r.kind === 'next') {
            const from = locate(run, [r.line, r.occurrence ?? 1]);
            expect(from, `${r.id}: the paused line runs`).toBeDefined();
            expect(run.hits[from!.index + 1]?.line, `${r.id}: the line that runs next`).toBe(
              Number(r.answer.slice(5)),
            );
          }
        }
      });
});
