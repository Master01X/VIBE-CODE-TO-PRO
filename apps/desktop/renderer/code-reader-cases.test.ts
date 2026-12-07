import { describe, expect, it } from 'vitest';
import { CODE_READER_CASES, type CodeSnippet } from './code-reader-cases.js';

const runPlainSnippet = async (snippet: CodeSnippet) => {
  const output: string[] = [];
  const consoleStub = {
    log: (...values: unknown[]) => {
      for (const value of values) {
        if (Array.isArray(value)) output.push(`[ ${value.join(', ')} ]`);
        else output.push(String(value));
      }
    },
  };
  new Function('console', snippet.code)(consoleStub);
  await Promise.resolve();
  return output;
};

const consoleStubForCheck = () => ({ log: () => undefined });

describe('Code Reader cases', () => {
  it('has the eight required levels and 2-3 snippets with 4-8 rounds each', () => {
    expect(CODE_READER_CASES.map((item) => item.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    for (const item of CODE_READER_CASES) {
      expect(item.snippets.length).toBeGreaterThanOrEqual(2);
      expect(item.snippets.length).toBeLessThanOrEqual(3);
      for (const snippet of item.snippets) {
        expect(snippet.rounds.length).toBeGreaterThanOrEqual(4);
        expect(snippet.rounds.length).toBeLessThanOrEqual(8);
      }
    }
  });

  it('round line numbers exist and option answers stay valid', () => {
    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        const lineCount = snippet.code.split('\n').length;
        for (const round of snippet.rounds) {
          expect(round.line, `${item.id}/${snippet.id}/${round.id}`).toBeGreaterThanOrEqual(1);
          expect(round.line, `${item.id}/${snippet.id}/${round.id}`).toBeLessThanOrEqual(lineCount);
          if (round.kind !== 'fail') {
            expect(round.options, `${item.id}/${snippet.id}/${round.id} options`).toBeDefined();
            expect(round.options).toContain(round.answer);
          }
          if (round.failOptions) expect(round.failOptions).toContain(round.failReason);
          if (round.kind === 'ai') expect(round.proofLine).toBeDefined();
          if (round.kind === 'ai') {
            expect(round.proofLine!, `${item.id}/${snippet.id}/${round.id}`).toBeGreaterThanOrEqual(
              1,
            );
            expect(round.proofLine!, `${item.id}/${snippet.id}/${round.id}`).toBeLessThanOrEqual(
              lineCount,
            );
          }
        }
      }
    }
  });

  it('keeps hints at levels 1-2 and gives none at level 3', () => {
    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        for (const round of snippet.rounds) {
          if (item.tier <= 2) expect(round.hint, `${item.id}/${round.id}`).toBeTruthy();
          else expect(round.hint, `${item.id}/${round.id}`).toBeUndefined();
        }
      }
    }
  });

  it('does not keep answers first and uses an explicit next-line mode', () => {
    const optionRounds = CODE_READER_CASES.flatMap((item) =>
      item.snippets.flatMap((snippet) =>
        snippet.rounds.filter((round) => round.kind !== 'fail').map((round) => ({ item, round })),
      ),
    );
    const firstAnswer = optionRounds.filter(
      ({ round }) => round.options?.[0] === round.answer,
    ).length;
    expect(firstAnswer / optionRounds.length).toBeLessThanOrEqual(0.4);

    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        for (const round of snippet.rounds) {
          if (round.kind !== 'next') continue;
          expect(round.pick, `${item.id}/${snippet.id}/${round.id}`).toBe(
            /^Line \d+$/.test(round.answer) ? 'line' : 'option',
          );
        }
      }
    }
  });

  it('purpose and what-if rounds keep state and output honest', () => {
    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        for (const round of snippet.rounds) {
          if (round.kind === 'purpose') {
            expect(round.stateBefore).toEqual({});
            expect(round.stateAfter).toEqual({});
            expect(round.outputBefore).toEqual([]);
            expect(round.outputAfter).toEqual([]);
          }
          if (round.kind === 'remove' || round.kind === 'ai') {
            expect(round.stateAfter).toEqual(round.stateBefore);
            expect(round.outputAfter).toEqual(round.outputBefore);
          }
        }
      }
    }
  });

  it('level 2 and 3 sets contain fail and AI rounds', () => {
    for (const item of CODE_READER_CASES) {
      if (item.tier < 2) continue;
      const rounds = item.snippets.flatMap((snippet) => snippet.rounds);
      expect(rounds.some((round) => round.kind === 'fail')).toBe(true);
      expect(rounds.some((round) => round.kind === 'ai')).toBe(true);
    }
  });

  it('answerKey mentions every round and every snippet purpose', () => {
    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        expect(item.answerKey).toContain(snippet.purpose);
        for (const round of snippet.rounds) expect(item.answerKey).toContain(round.id);
      }
    }
  });

  it('runs plain JavaScript snippets and verifies final output and recorded values', async () => {
    for (const item of CODE_READER_CASES) {
      for (const snippet of item.snippets) {
        if (!snippet.runnable) {
          for (const round of snippet.rounds) {
            if (round.options) expect(round.options).toContain(round.answer);
          }
          continue;
        }
        const output = await runPlainSnippet(snippet);
        expect(output, `${item.id}/${snippet.id}`).toEqual(snippet.finalOutput);

        for (const round of snippet.rounds) {
          if (round.kind === 'value') {
            const expression = snippet.checkpoints?.[round.id];
            if (expression && !expression.endsWith('()')) {
              const actual = new Function('console', `${snippet.code}\nreturn (${expression});`)(
                consoleStubForCheck(),
              );
              const normalized = Array.isArray(actual) ? `[${actual.join(',')}]` : String(actual);
              expect(normalized.replaceAll(' ', ''), `${item.id}/${snippet.id}/${round.id}`).toBe(
                round.answer.replaceAll(' ', ''),
              );
            } else {
              const inState = Object.values({ ...round.stateBefore, ...round.stateAfter }).includes(
                round.answer,
              );
              expect(
                inState || snippet.finalOutput.includes(round.answer),
                `${item.id}/${snippet.id}/${round.id} has no runnable value check`,
              ).toBe(true);
            }
          } else if (round.kind === 'output') {
            const realOutput = [
              ...round.outputBefore,
              ...round.outputAfter,
              ...snippet.finalOutput,
            ];
            expect(
              realOutput.some((line) => line === round.answer || round.answer.includes(line)),
              `${item.id}/${snippet.id}/${round.id} output`,
            ).toBe(true);
          }
        }
      }
    }
  });
});
