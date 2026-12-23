import { format } from 'node:util';
import { describe, expect, it } from 'vitest';
import type { CaseTier } from './lab-engine.js';
import type {
  CodeReaderCase,
  CodeSnippet,
  DrillRound,
  DrillStep,
  DrillSteps,
  TracePoint,
} from './code-reader-cases.js';

/*
 * The checks every trace-drill bank must pass (Code Reader, Building Blocks Bug Hunt): each round
 * answerable, wrong options real misreadings, hints by level, and every trace, bug fix and
 * removed line checked by running the code itself.
 */

/** A value as the state panel shows it: strings quoted, lists and objects spelled out. */
const show = (value: unknown): string => {
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  if (typeof value === 'function') return 'function';
  // The fake page's elements: shown by what they are, not by their test doubles.
  if (
    value &&
    typeof value === 'object' &&
    Object.values(value).some((v) => typeof v === 'function')
  )
    return 'element on the page';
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
  {
    edit,
    trace = true,
    watch = watchedOf(s),
  }: { edit?: (lines: string[]) => string[]; trace?: boolean; watch?: readonly string[] } = {},
): Promise<Run> => {
  const printed: string[] = [];
  const hits: Snapshot[] = [];
  const watched = watch;
  const getter = `() => ({ ${watched
    .map(
      (e) =>
        `${JSON.stringify(e)}: (() => { try { return { v: (${e}) }; } catch { return undefined; } })()`,
    )
    .join(', ')} })`;
  const snap = (line: number, get: Getter): Snapshot => {
    const values = new Map<string, string>();
    for (const [key, found] of Object.entries(get()))
      if (found && typeof found.v !== 'function') values.set(key, show(found.v));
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

const ENV_NAMES = new Set(['console', 'document', 'fetch', 'setTimeout']);

/** Every name the code declares (variables, loop variables and parameters), in the order written. */
const declaredNames = (s: CodeSnippet): string[] => {
  const code = s.code
    .split('\n')
    .filter((text) => !(s.env === 'dom-two-clicks' && /^\s*</.test(text)))
    .join('\n');
  const names: { at: number; name: string }[] = [];
  const add = (at: number, list: string) => {
    for (const part of list.split(',')) {
      const name = /^\s*\.{0,3}([A-Za-z_$][\w$]*)/.exec(part)?.[1];
      if (name) names.push({ at, name });
    }
  };
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)) add(m.index, m[1]!);
  for (const m of code.matchAll(/\b(?:const|let|var)\s*[{[]([^}\]]*)[}\]]/g)) add(m.index, m[1]!);
  for (const m of code.matchAll(/function\s*[\w$]*\s*\(([^)]*)\)/g)) add(m.index, m[1]!);
  return [
    ...new Set(
      names
        .sort((a, b) => a.at - b.at)
        .map(({ name }) => name)
        .filter((name) => !ENV_NAMES.has(name)),
    ),
  ];
};

/**
 * The step-through for one snippet, from a real run, as a debugger shows it: each traced line
 * about to run, with every variable in scope there and everything printed so far, then one last
 * step (line 0) once the code has finished. `reach` is how many steps each round lets the learner
 * see once answered: up to that round's pause, so stepping never shows a coming answer.
 */
const stepsOf = async (s: CodeSnippet): Promise<DrillSteps> => {
  const run = await execute(s, { watch: declaredNames(s) });
  const steps: DrillStep[] = [...run.hits, run.end].map((hit) => ({
    line: hit.line,
    vars: [...hit.values],
    out: hit.printed,
  }));
  const reach: Record<string, number> = {};
  let reached = 0;
  for (const [index, r] of s.rounds.entries()) {
    if (r.at) {
      const found = locate(run, r.at);
      reached = found && Number.isFinite(found.index) ? found.index + 1 : steps.length;
    }
    reach[r.id] = index === s.rounds.length - 1 ? steps.length : reached;
  }
  return { steps, reach };
};

const label = (item: { id: string }, s: CodeSnippet, r?: DrillRound) =>
  [item.id, s.id, r?.id].filter(Boolean).join('/');

const EXECUTION = (r: DrillRound) =>
  r.kind === 'value' || r.kind === 'output' || (r.kind === 'next' && r.pick === 'line');

export interface DrillBankRules {
  /** The level of each set, in order. */
  readonly tiers: readonly CaseTier[];
  /** From this level on, every set has a bug to find and an AI claim to check. */
  readonly bugsFromTier: CaseTier;
  /** The generated step-through file, beside the test, and the name it exports. */
  readonly steps: { readonly file: string; readonly name: string; readonly data: StepBank };
}

type StepBank = Readonly<Record<string, DrillSteps>>;

export const describeDrillBank = (
  name: string,
  cases: readonly CodeReaderCase[],
  rules: DrillBankRules,
): void => {
  const allRounds = cases.flatMap((item) =>
    item.snippets.flatMap((s) => s.rounds.map((r) => ({ item, s, r }))),
  );
  describe(name, () => {
    it(`has ${rules.tiers.length} sets over three levels, 2-3 snippets each and 4-8 rounds per snippet`, () => {
      expect(cases.map((item) => item.tier)).toEqual(rules.tiers);
      for (const item of cases) {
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

    it(`each set from level ${rules.bugsFromTier} has a real bug to find and an AI claim to check`, () => {
      for (const item of cases.filter((c) => c.tier >= rules.bugsFromTier)) {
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
      for (const item of cases) {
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

    for (const item of cases)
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
              expect(r.outputAfter.slice(r.outputBefore.length).join(' then '), r.id).toBe(
                r.answer,
              );
            if (r.kind === 'next') {
              const from = locate(run, [r.line, r.occurrence ?? 1]);
              expect(from, `${r.id}: the paused line runs`).toBeDefined();
              expect(run.hits[from!.index + 1]?.line, `${r.id}: the line that runs next`).toBe(
                Number(r.answer.slice(5)),
              );
            }
          }
        });

    it('the stored step-through matches a real run of every snippet', async () => {
      const bank: Record<string, DrillSteps> = {};
      for (const item of cases)
        for (const s of item.snippets) bank[`${item.id}/${s.id}`] = await stepsOf(s);
      const source = [
        '// Generated by drill-bank-checks.ts from a real run of every snippet. Do not edit by hand.',
        '// After changing a set, update it with: corepack pnpm exec vitest run <its test file> -u',
        "import type { DrillSteps } from './code-reader-cases.js';",
        '',
        `export const ${rules.steps.name}: Readonly<Record<string, DrillSteps>> = ${JSON.stringify(bank, null, 2)};`,
        '',
      ].join('\n');
      await expect(source).toMatchFileSnapshot(rules.steps.file);
      expect(rules.steps.data, 'the app reads the same steps').toEqual(bank);
    });

    it('a step shows the same values as the panel at every pause', async () => {
      for (const item of cases)
        for (const s of item.snippets) {
          const { steps, reach } = rules.steps.data[`${item.id}/${s.id}`]!;
          for (const r of s.rounds) {
            if (!r.at) continue;
            const step = steps[reach[r.id]! - 1]!;
            if (r.at !== 'end') expect(step.line, r.id).toBe(r.at[0]);
            const vars = new Map(step.vars);
            for (const [key, value] of Object.entries(r.stateAfter))
              if (vars.has(key)) expect(vars.get(key), `${r.id}: ${key}`).toBe(value);
            expect(step.out, r.id).toEqual(r.outputAfter);
          }
        }
    });
  });
};
