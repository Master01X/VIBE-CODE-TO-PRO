import { describe, expect, it } from 'vitest';
import {
  countStepTry,
  stepRevealed,
  stepTries,
  STEP_TRIES_FIELD,
  caseBest,
  caseClosed,
  caseStats,
  currentCase,
  drawCase,
  highestOpenTier,
  placeAnswer,
  isRetry,
  readCaseLog,
  reopenCase,
  recordCaseScore,
  serializeCaseLog,
  tierOpen,
  type CaseRecord,
  type LabCase,
} from './lab-engine.js';
import { COMPONENT_CASES } from './component-cases.js';
import { HANDOFF_CASES } from './handoff-cases.js';
import { TEST_WRITER_CASES } from './test-writer-cases.js';
import { API_CASES } from './api-cases.js';
import { PAYMENT_CASES } from './payment-cases.js';
import { SCHEMA_CASES } from './schema-cases.js';
import { AUTH_CASES } from './auth-cases.js';

const make = (id: string, tier: 1 | 2 | 3): LabCase => ({
  id,
  tier,
  title: id,
  brief: `${id} brief`,
  answerKey: `${id} key`,
});

const bank = [make('a', 1), make('b', 1), make('c', 1), make('d', 2), make('e', 3)];
const at = (n: number) => `2026-12-07T10:00:0${n}.000Z`;

describe('lab engine', () => {
  it('reads the case log safely and keeps only the latest entries', () => {
    expect(readCaseLog(undefined)).toEqual([]);
    expect(readCaseLog({ labCaseLog: 'not json' })).toEqual([]);
    expect(readCaseLog({ labCaseLog: '[{"caseId":1}]' })).toEqual([]);
    const log = recordCaseScore([], bank[0]!, 80, at(1));
    expect(readCaseLog({ labCaseLog: serializeCaseLog(log) })).toEqual(log);
    const long = Array.from({ length: 70 }, (_, i) => ({
      caseId: `x${i}`,
      tier: 1 as const,
      score: 50,
      at: at(0),
    }));
    expect(JSON.parse(serializeCaseLog(long))).toHaveLength(60);
  });

  it('plays the saved case, or the first level-1 case', () => {
    expect(currentCase(bank, {})?.id).toBe('a');
    expect(currentCase(bank, { labCase: 'd' })?.id).toBe('d');
    expect(currentCase(bank, { labCase: 'gone' })?.id).toBe('a');
  });

  it('draws an unplayed case at the level, never the one in play', () => {
    const log = [...recordCaseScore([], bank[0]!, 60, at(1))];
    // b and c are unplayed; with random 0 the first of them is drawn.
    expect(drawCase(bank, 1, log, 'a', () => 0)?.id).toBe('b');
    expect(drawCase(bank, 1, log, 'a', () => 0.99)?.id).toBe('c');
  });

  it('when every case has been played, draws the one played longest ago', () => {
    let log: CaseRecord[] = [];
    log = recordCaseScore(log, bank[1]!, 60, at(1));
    log = recordCaseScore(log, bank[0]!, 60, at(2));
    log = recordCaseScore(log, bank[2]!, 60, at(3));
    expect(drawCase(bank, 1, log, 'c', () => 0)?.id).toBe('b');
  });

  it('keeps a lone case at its level drawable', () => {
    expect(drawCase(bank, 2, [], 'd')?.id).toBe('d');
    expect(drawCase([make('a', 1)], 2, [], undefined)).toBeUndefined();
  });

  it('opens a level when a case below it passes on its first verdict', () => {
    expect(tierOpen([], 1)).toBe(true);
    expect(tierOpen([], 2)).toBe(false);
    const failed = recordCaseScore([], bank[0]!, 50, at(1));
    expect(tierOpen(failed, 2)).toBe(false);
    // A later score on the same case does not count: its debrief already showed the answers.
    const rescored = recordCaseScore(failed, bank[0]!, 95, at(2));
    expect(tierOpen(rescored, 2)).toBe(false);
    const passed = recordCaseScore(rescored, bank[1]!, 75, at(3));
    expect(tierOpen(passed, 2)).toBe(true);
    expect(tierOpen(passed, 3)).toBe(false);
    expect(highestOpenTier(passed)).toBe(2);
    expect(highestOpenTier(recordCaseScore(passed, bank[3]!, 80, at(4)))).toBe(3);
  });

  it('closes a case at its verdict and reports stats from verdicts', () => {
    let log = recordCaseScore([], bank[0]!, 50, at(1));
    log = recordCaseScore(log, bank[0]!, 99, at(2));
    log = recordCaseScore(log, bank[1]!, 80, at(3));
    expect(caseClosed(log, 'a')).toBe(true);
    expect(caseClosed(log, 'c')).toBe(false);
    expect(caseBest(log, 'a')).toBe(50);
    expect(caseBest(log, 'c')).toBeNull();
    expect(caseStats(log)).toEqual({ solved: 1, played: 2, best: 80 });
    expect(caseStats([])).toEqual({ solved: 0, played: 0, best: null });
  });
});

describe('retrying closed cases', () => {
  const pair = [make('a', 1), make('b', 1), make('d', 2)];
  const failedA = recordCaseScore([], pair[0]!, 10, at(1));
  const failedBoth = recordCaseScore(failedA, pair[1]!, 7, at(2));

  it('is a retry only once every case at the level has had a verdict', () => {
    expect(isRetry(pair, failedA, pair[0]!)).toBe(false);
    expect(isRetry(pair, failedA, pair[1]!)).toBe(false);
    expect(isRetry(pair, failedBoth, pair[0]!)).toBe(true);
  });

  it('opens the case again, and a pass on the retry opens the next level', () => {
    const open = reopenCase(failedBoth, pair[0]!, at(3));
    expect(caseClosed(open, 'a')).toBe(false);
    expect(caseClosed(open, 'b')).toBe(true);
    expect(caseBest(open, 'a')).toBeNull();
    expect(isRetry(pair, open, pair[1]!)).toBe(true);
    expect(readCaseLog({ labCaseLog: serializeCaseLog(open) })).toEqual(open);

    const passed = recordCaseScore(open, pair[0]!, 85, at(4));
    expect(caseClosed(passed, 'a')).toBe(true);
    expect(caseBest(passed, 'a')).toBe(85);
    expect(tierOpen(passed, 2)).toBe(true);
    expect(caseStats(passed)).toEqual({ solved: 1, played: 2, best: 85 });
  });

  it('never takes a pass away when a retry goes worse', () => {
    let log = recordCaseScore(failedA, pair[1]!, 80, at(2));
    log = recordCaseScore(reopenCase(log, pair[1]!, at(3)), pair[1]!, 20, at(4));
    expect(tierOpen(log, 2)).toBe(true);
    expect(caseStats(log)).toEqual({ solved: 1, played: 2, best: 80 });
  });
});

describe('practice tries per step', () => {
  it('counts each step separately, so one step never reveals another', () => {
    let session: Record<string, string> = {};
    for (let i = 0; i < 3; i += 1) session = { ...session, ...countStepTry(session, 'review') };
    expect(stepTries(session, 'review')).toBe(3);
    expect(stepRevealed(session, 'review')).toBe(true);
    expect(stepTries(session, 'triage')).toBe(0);
    expect(stepRevealed(session, 'triage')).toBe(false);
    session = { ...session, ...countStepTry(session, 'triage') };
    expect(stepTries(session, 'review')).toBe(3);
    expect(stepTries(session, 'triage')).toBe(1);
  });

  it('treats bad saved data as no tries, and is cleared with the practice fields', () => {
    for (const bad of ['{bad', '[3]', 'null', '{"review":"3"}', '{"review":-2}'])
      expect(stepTries({ [STEP_TRIES_FIELD]: bad }, 'review')).toBe(0);
    expect(STEP_TRIES_FIELD.startsWith('practice')).toBe(true);
  });
});

describe('placeAnswer', () => {
  it('moves the right option to a stable position and keeps every option once', () => {
    const options = ['right', 'b', 'c', 'd'];
    const placed = placeAnswer(options, 0, 'case-a', 'twist');
    expect(placed.options[placed.answer]).toBe('right');
    expect([...placed.options].sort()).toEqual([...options].sort());
    expect(placeAnswer(options, 0, 'case-a', 'twist')).toEqual(placed);
    expect(placeAnswer(['only'], 0, 'case-a', 'twist')).toEqual({ options: ['only'], answer: 0 });
  });

  it('keeps the right answer off a single fixed position across a lab', () => {
    // Content writes the right option first; without placing it, it was always the first button.
    const sets: [string, readonly { options: readonly string[]; answer: number }[]][] = [
      ['owners', COMPONENT_CASES.map((c) => ({ options: c.owners, answer: c.ownerAnswer }))],
      [
        'component twist',
        COMPONENT_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer })),
      ],
      ['messages', HANDOFF_CASES.map((c) => ({ options: c.messages, answer: c.messageAnswer }))],
      [
        'handoff twist',
        HANDOFF_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer })),
      ],
      ['gaps', TEST_WRITER_CASES.map((c) => ({ options: c.gaps, answer: c.gapAnswer }))],
      [
        'writer twist',
        TEST_WRITER_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer })),
      ],
      ['endpoints', API_CASES.map((c) => ({ options: c.endpoints, answer: c.endpointAnswer }))],
      ['api twist', API_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer }))],
      ['auth kind', AUTH_CASES.map((c) => ({ options: c.kindOptions, answer: c.kindAnswer }))],
      ['auth twist', AUTH_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer }))],
      ['queries', SCHEMA_CASES.map((c) => ({ options: c.queryOptions, answer: c.queryAnswer }))],
      [
        'schema twist',
        SCHEMA_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer })),
      ],
      [
        'payment choice',
        PAYMENT_CASES.map((c) => ({ options: c.choiceOptions, answer: c.choiceAnswer })),
      ],
      [
        'payment twist',
        PAYMENT_CASES.map((c) => ({ options: c.twistOptions, answer: c.twistAnswer })),
      ],
    ];
    for (const [name, cases] of sets) {
      const positions = new Set(cases.map((c) => c.answer));
      expect(positions.size, name).toBeGreaterThan(1);
      for (const c of cases) expect(c.options[c.answer], name).toBeTruthy();
    }
  });
});
