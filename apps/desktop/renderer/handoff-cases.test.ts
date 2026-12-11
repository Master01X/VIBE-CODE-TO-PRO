import { describe, expect, it } from 'vitest';
import {
  FACT_SECTIONS,
  HANDOFF_CASES,
  NOTE_LINE_VERDICTS,
  SESSION_DECISIONS,
} from './handoff-cases.js';
import { handoffFlow } from './handoff-own-checks.js';

/** The saved field and the line-level checks for each heading the drafted notes use. */
const HEADINGS: Readonly<Record<string, { field: string; checks: readonly string[] }>> = {
  'Completed work': { field: 'done', checks: ['done-specific'] },
  'Current state': { field: 'state', checks: [] },
  'How to run': { field: 'state', checks: [] },
  Decisions: { field: 'decisions', checks: ['decisions-why'] },
  'Next steps': { field: 'next', checks: ['next-concrete'] },
  'Known issues': { field: 'issues', checks: ['issues-where'] },
  'Do not touch': { field: 'doNotTouch', checks: ['protect-named'] },
};

const parseLine = (line: string) => {
  const match = line.match(/^## ([^:]+): (.+)$/);
  expect(match, line).not.toBeNull();
  const heading = HEADINGS[match![1]!];
  expect(heading, match![1]).toBeDefined();
  return { ...heading!, text: match![2]! };
};

describe('Handoff Notes practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(HANDOFF_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(HANDOFF_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every section, line verdict and decision somewhere', () => {
    const sections = new Set(HANDOFF_CASES.flatMap((c) => c.facts.map((f) => f.section)));
    const lines = new Set(HANDOFF_CASES.flatMap((c) => c.draft.map((d) => d.verdict)));
    const decisions = new Set(HANDOFF_CASES.map((c) => c.decision));
    expect([...sections].sort()).toEqual(FACT_SECTIONS.map((s) => s.id).sort());
    expect([...lines].sort()).toEqual(NOTE_LINE_VERDICTS.map((v) => v.id).sort());
    expect([...decisions].sort()).toEqual(SESSION_DECISIONS.map((d) => d.id).sort());
  });

  describe.each(HANDOFF_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    it('has unique row ids and in-range answers', () => {
      const ids = [...item.facts.map((f) => f.id), ...item.draft.map((d) => d.id)];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.messages).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(item.messages[item.messageAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
    });

    it('sorts the facts into at least four sections, one of them Leave out', () => {
      const sections = new Set(item.facts.map((f) => f.section));
      expect(sections.size).toBeGreaterThanOrEqual(4);
      expect(sections.has('leave')).toBe(true);
    });

    it('shows Git output the way Git prints it', () => {
      for (const [index, line] of item.evidence.entries()) {
        if (!line.startsWith('$ git log --oneline')) continue;
        const count = Number(line.match(/-(\d+)$/)?.[1] ?? 0);
        for (const commit of item.evidence.slice(index + 1, index + 1 + count))
          expect(commit).toMatch(/^[0-9a-f]{7} [A-Z]/);
      }
      for (const line of item.evidence.filter((l) => /^( M|\?\?|A |D ) /.test(l)))
        expect(line).toMatch(/^( M|\?\?|A |D ) \S+$/);
    });

    it('cites only commits the evidence shows', () => {
      const shown = new Set(item.evidence.join(' ').match(/\b[0-9a-f]{7}\b/g) ?? []);
      const cited = [...item.facts.map((f) => f.text), ...item.draft.map((d) => d.line)]
        .join(' ')
        .match(/\b[0-9a-f]{7}\b/g);
      for (const hash of cited ?? []) expect(shown.has(hash), hash).toBe(true);
    });

    it('agrees with the own-project checks on the drafted lines', () => {
      for (const row of item.draft) {
        const { field, checks, text } = parseLine(row.line);
        const flow = handoffFlow({ [field]: text });
        const warned = flow.checks.filter((c) => c.state === 'warn').map((c) => c.id);
        if (row.verdict === 'ok')
          for (const id of checks) expect(warned, `${row.id} ${id}`).not.toContain(id);
        if (row.verdict === 'vague')
          expect(
            checks.some((id) => warned.includes(id)),
            row.id,
          ).toBe(true);
        if (row.verdict === 'unsafe') expect(warned, row.id).toContain('protect-safe');
      }
    });

    it('keeps every answer in its grading key', () => {
      for (const fact of item.facts) expect(item.answerKey).toContain(fact.text);
      for (const row of item.draft) expect(item.answerKey).toContain(row.line);
      expect(item.answerKey).toContain(item.messages[item.messageAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'facts',
        'draft',
        'decision',
        'message',
        ...item.facts.map((f) => f.id),
        ...item.draft.map((d) => d.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
