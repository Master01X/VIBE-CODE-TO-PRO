/**
 * Test-only: runs each Debug Lab case's code for real, so every result and probe the lab
 * shows is what JavaScript gives. Used by debug-cases.test.ts; never imported by the app
 * (the renderer's content policy forbids running code from strings).
 */
import type { DebugCase, DebugOutcomes, DebugPatch } from './debug-cases.js';

const show = (value: unknown, depth = 0): string => {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === undefined) return 'undefined';
  if (value instanceof Promise) return 'Promise { <pending> }';
  if (Array.isArray(value))
    return depth > 1 ? '[…]' : `[${value.map((item) => show(item, depth + 1)).join(', ')}]`;
  if (typeof value === 'object' && value !== null)
    return `{ ${Object.entries(value)
      .map(([key, item]) => `${key}: ${show(item, depth + 1)}`)
      .join(', ')} }`;
  return String(value);
};

/** The case's code with a patch applied; a deleted line stays as an empty line. */
export const patchedCode = (item: DebugCase, patch?: DebugPatch): string[] =>
  item.code.map((line, index) => patch?.lines[index + 1] ?? line);

const run = async (
  code: readonly string[],
  call: string,
  probes: DebugCase['probes'] = [],
): Promise<{ result: string; seen: Record<string, Record<string, string>[]> }> => {
  const seen: Record<string, Record<string, string>[]> = {};
  const lines = code.map((line, index) => {
    const probe = probes.find((p) => p.line === index + 1);
    if (!probe) return line;
    const watch = probe.watch.map((name) => `${JSON.stringify(name)}: __show(${name})`).join(', ');
    return `__probe(${probe.line}, { ${watch} }); ${line}`;
  });
  const probe = (line: number, values: Record<string, string>) => {
    (seen[String(line)] ??= []).push(values);
  };
  try {
    const value: unknown = await (
      new Function('__probe', '__show', `${lines.join('\n')}\nreturn (${call});`) as (
        p: typeof probe,
        s: typeof show,
      ) => unknown
    )(probe, show);
    return { result: show(value), seen };
  } catch (error) {
    return {
      result: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
      seen,
    };
  }
};

/** Every patch's result for every scenario, and the probes on the unpatched code. */
export const computeOutcomes = async (item: DebugCase): Promise<DebugOutcomes> => {
  const results: Record<string, Record<string, string>> = {};
  for (const patch of [undefined, ...item.patches]) {
    const row: Record<string, string> = {};
    for (const scenario of item.scenarios)
      row[scenario.id] = (await run(patchedCode(item, patch), scenario.call)).result;
    results[patch?.id ?? 'none'] = row;
  }
  const probes: Record<string, Record<string, Record<string, string>[]>> = {};
  for (const scenario of item.scenarios)
    probes[scenario.id] = (await run(item.code, scenario.call, item.probes)).seen;
  return { results, probes };
};
