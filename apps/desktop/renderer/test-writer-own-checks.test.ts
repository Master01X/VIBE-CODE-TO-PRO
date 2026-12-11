import { describe, expect, it } from 'vitest';
import { stagesReady } from './own-flows.js';
import {
  addTest,
  KIND_OF_STAGE,
  removeTest,
  TEST_WRITER_STAGES,
  testIssue,
  testWriterFlow,
  testWriterPrompt,
  testWriterResult,
  tickTest,
  writtenTests,
  type TestKind,
} from './test-writer-own-checks.js';

const tests = (...items: [TestKind, string, boolean?][]) =>
  JSON.stringify(items.map(([kind, text, done]) => ({ kind, text, done: done ?? false })));

const GOOD = {
  feature: 'The finished count always matches the books ticked as finished.',
  tests: tests(
    ['normal', 'With two books, tick one: the label reads “Finished: 1”.'],
    ['edge', 'Tick a book, then untick it: the label goes back to “Finished: 0”.'],
    ['failure', 'Add a book with an empty title: “Type a title first” shows and nothing is added.'],
    ['regression', 'Add a book: it still appears at the end of the list.'],
  ),
};

const warns = (session: Record<string, string>) =>
  testWriterFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

describe('Test Writer: judging a check', () => {
  it.each([
    ['Open the page with no books: the label reads “Finished: 0”.', null],
    ['Type “zzz”: no snacks show and a message says nothing matches.', null],
    ['Book 10:00, cancel at 7:00: the 10:00 slot shows as free.', null],
    ['updateCount() is called every time a book is ticked.', 'code'],
    ['The tags array is sorted.', 'code'],
    ['It reads the value from localStorage.', 'code'],
    ['The count works correctly.', 'vague'],
    ['Search behaves as expected.', 'vague'],
    ['Tick a book.', 'no-result'],
    ['The label reads “Finished: 1”.', 'no-action'],
  ] as const)('%s → %s', (text, issue) => {
    expect(testIssue(text)).toBe(issue);
  });
});

describe('Test Writer saved tests', () => {
  it('reads old saves without a kind as normal cases, and bad data as none', () => {
    expect(writtenTests({ tests: '[{"text":"Old test","done":true}]' })).toEqual([
      { text: 'Old test', done: true, kind: 'normal' },
    ]);
    expect(writtenTests({ tests: '{bad' })).toEqual([]);
    expect(writtenTests({ tests: '[1, null, {"text":""}, {"text":"ok","kind":"weird"}]' })).toEqual(
      [{ text: 'ok', done: false, kind: 'normal' }],
    );
  });

  it('adds, ticks and removes by index in the full list', () => {
    const one = addTest({}, 'edge', '  Empty box: all snacks show.  ');
    expect(JSON.parse(one)).toEqual([
      { text: 'Empty box: all snacks show.', done: false, kind: 'edge' },
    ]);
    expect(addTest({ tests: one }, 'normal', '   ')).toBe(one);
    const two = addTest({ tests: one }, 'failure', 'Type zzz: “No snacks match” shows.');
    expect(writtenTests({ tests: tickTest({ tests: two }, 1, true) })[1]!.done).toBe(true);
    expect(writtenTests({ tests: removeTest({ tests: two }, 0) }).map((t) => t.kind)).toEqual([
      'failure',
    ]);
  });
});

describe('Test Writer own flow', () => {
  it('has six stages, four of them for a kind of check', () => {
    expect(TEST_WRITER_STAGES.map((stage) => stage.id)).toEqual([
      'feature',
      'normal',
      'edge',
      'failure',
      'regression',
      'run',
    ]);
    expect(Object.keys(KIND_OF_STAGE)).toEqual(['normal', 'edge', 'failure', 'regression']);
  });

  it('starts with every check to do', () => {
    const flow = testWriterFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies five stages for a good plan, and the last once every check passes', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(testWriterFlow(GOOD))).toBe(5);
    const passed = JSON.stringify(writtenTests(GOOD).map((t) => ({ ...t, done: true })));
    expect(stagesReady(testWriterFlow({ ...GOOD, tests: passed }))).toBe(6);
  });

  it('wants the feature as the user sees it, and only one', () => {
    expect(warns({ ...GOOD, feature: 'Refactor the filterSnacks() function' })).toContain(
      'feature-seen',
    );
    expect(
      warns({ ...GOOD, feature: 'Search and sort and categories plus dark mode on the list' }),
    ).toContain('feature-one');
  });

  it('names the first unclear check on its own stage', () => {
    const session = {
      ...GOOD,
      tests: tests(['edge', 'Empty box works correctly.'], ['edge', 'Empty box: all show.']),
    };
    const check = testWriterFlow(session).checks.find((c) => c.id === 'edge-observable')!;
    expect(check.state).toBe('warn');
    expect(check.hint).toContain('“Empty box works correctly.”');
    expect(check.hint).toContain('cannot fail');
  });

  it('wants four checks or more, none repeated', () => {
    expect(
      warns({ ...GOOD, tests: tests(['normal', 'Tick one: “Finished: 1” shows.']) }),
    ).toContain('regression-enough');
    const twice = tests(
      ['normal', 'Tick one: “Finished: 1” shows.'],
      ['edge', 'tick one — “Finished: 1” shows'],
    );
    expect(warns({ ...GOOD, tests: twice })).toContain('regression-distinct');
  });

  it('never warns on the run stage, only waits for every check to pass', () => {
    const half = JSON.stringify(writtenTests(GOOD).map((t, i) => ({ ...t, done: i < 2 })));
    const run = testWriterFlow({ ...GOOD, tests: half }).checks.find(
      (c) => c.id === 'run-passing',
    )!;
    expect(run.state).toBe('todo');
    expect(run.hint).toContain('2 of 4 passing');
  });

  it('flags a secret or personal data in a check, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    const session = {
      ...GOOD,
      tests: addTest(GOOD, 'normal', `Log in with ${key}: the list shows.`),
    };
    expect(warns(session)).toContain('run-safe');
  });
});

describe('Test Writer export', () => {
  it('groups the checks by kind with their ticks, counts passing, and adds the prompt', () => {
    const session = { ...GOOD, tests: tickTest(GOOD, 0, true) };
    const result = testWriterResult(session);
    expect(result).toContain(`Feature: ${GOOD.feature}`);
    expect(result).toContain('Normal case\n[x] With two books, tick one');
    expect(result).toContain('Protects what works\n[ ] Add a book');
    expect(result).toContain('Passing: 1 of 4');
    expect(result).toContain(`Ask the AI with:\n${testWriterPrompt(session)}`);
  });

  it('exports an old save the way it did, without a feature', () => {
    expect(testWriterResult({ tests: '[{"text":"Old test","done":true}]' })).toContain(
      'Normal case\n[x] Old test',
    );
    expect(testWriterResult({})).toBe('');
  });

  it('asks the AI for the smallest change and forbids editing a check', () => {
    const prompt = testWriterPrompt(GOOD);
    expect(prompt).toMatch(/^Before writing any code for: The finished count/);
    expect(prompt).toContain('1. With two books');
    expect(prompt).toContain('4. Add a book');
    expect(prompt).toContain('Do not change, skip or delete a check');
    expect(testWriterPrompt({ feature: 'x' })).toBe('');
  });
});
