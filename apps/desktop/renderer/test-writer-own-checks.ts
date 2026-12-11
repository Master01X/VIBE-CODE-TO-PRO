import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the Test Writer (Week 6 Day 3): before building one feature
 * of the learner's project, write the checks that will show it works, as things a user could
 * see. Stages: the feature, the normal case, edge cases, failure cases, checks that protect
 * what already works, then (after building) tick the checks that pass. Local and pure: no AI
 * calls, nothing is run, and it never blocks saving.
 *
 * Saved fields: `tests` (JSON list of `{ text, done }`) and `draft` keep their names; each test
 * may now carry a `kind`, and a test saved without one counts as a normal case. `feature` is
 * new; `result` is always `testWriterResult(session)`.
 */

export type TestKind = 'normal' | 'edge' | 'failure' | 'regression';

export const TEST_KINDS: readonly { id: TestKind; label: string }[] = [
  { id: 'normal', label: 'Normal case' },
  { id: 'edge', label: 'Edge case' },
  { id: 'failure', label: 'Failure case' },
  { id: 'regression', label: 'Protects what works' },
];

export const TEST_WRITER_STAGES: readonly FlowStage[] = [
  {
    id: 'feature',
    label: 'Feature',
    question: 'Which feature are you about to build?',
    help: 'One feature of your project that is not built yet, as the user would see it: “The finished count always matches the ticked books.”',
  },
  {
    id: 'normal',
    label: 'Normal case',
    question: 'What should happen when it is used the ordinary way?',
    help: 'Starting point, action, result you can see: “With two books, tick one: the label reads “Finished: 1”.”',
  },
  {
    id: 'edge',
    label: 'Edge cases',
    question: 'Where could it break at the edges?',
    help: 'Empty input, zero, one, the limit, twice in a row, midnight, a long name.',
  },
  {
    id: 'failure',
    label: 'Failure cases',
    question: 'What should the user see when something goes wrong?',
    help: 'Nothing found, a bad value, a missing file, not allowed: the message or state they see.',
  },
  {
    id: 'regression',
    label: 'Protect what works',
    question: 'What already works that this feature must not break?',
    help: 'A check on existing behaviour near the change: “Adding a book still adds it to the list.”',
  },
  {
    id: 'run',
    label: 'Run them',
    question: 'After building it: which checks pass?',
    help: 'Try each check in your app or run your tests, and tick the ones that pass. Never edit a check just to make it pass.',
  },
];

/** The stage whose tests are of each kind. */
export const KIND_OF_STAGE: Readonly<Record<string, TestKind>> = {
  normal: 'normal',
  edge: 'edge',
  failure: 'failure',
  regression: 'regression',
};

export interface WrittenTest {
  readonly text: string;
  readonly done: boolean;
  readonly kind: TestKind;
}

type Session = Readonly<Record<string, string | undefined>>;

const KIND_IDS = new Set<string>(TEST_KINDS.map((kind) => kind.id));

/** The saved tests. Bad data reads as none; a test saved without a kind is a normal case. */
export const writtenTests = (session: Session): WrittenTest[] => {
  try {
    const parsed: unknown = JSON.parse(session.tests ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item: unknown): WrittenTest[] => {
      if (typeof item !== 'object' || item === null) return [];
      const raw = item as { text?: unknown; done?: unknown; kind?: unknown };
      if (typeof raw.text !== 'string' || !raw.text.trim()) return [];
      const kind = typeof raw.kind === 'string' && KIND_IDS.has(raw.kind) ? raw.kind : 'normal';
      return [{ text: raw.text, done: raw.done === true, kind: kind as TestKind }];
    });
  } catch {
    return [];
  }
};

const save = (tests: readonly WrittenTest[]): string => JSON.stringify(tests);

/** `tests` with one more test of this kind, or unchanged when the text is blank. */
export const addTest = (session: Session, kind: TestKind, text: string): string => {
  const tests = writtenTests(session);
  return text.trim() ? save([...tests, { text: text.trim(), done: false, kind }]) : save(tests);
};

/** `tests` with the test at this index (in the full list) ticked or unticked. */
export const tickTest = (session: Session, index: number, done: boolean): string =>
  save(writtenTests(session).map((test, at) => (at === index ? { ...test, done } : test)));

/** `tests` without the test at this index (in the full list). */
export const removeTest = (session: Session, index: number): string =>
  save(writtenTests(session).filter((_, at) => at !== index));

const IMPLEMENTATION =
  /\b\w+\(\)|\b(function|method|variable|array|useState|setState|props|returns? (true|false|null|undefined|an? \w+)|is called|calls \w+|mock\w*|localStorage|sessionStorage|querySelector|getElementById|innerHTML|src|attribute|element|database|sql|endpoint|json)\b/i;
const VAGUE =
  /\b(works?( fine| well| correctly| properly)?|correctly|properly|as expected|is fine|behaves?|gracefully|no (bugs|errors|issues))\b/i;
const CONCRETE = /[“"‘'].+[”"’']|\d/;
const RESULT =
  /[“"‘'].+[”"’']|\d|\b(shows?|shown|see|sees|displays?|appears?|reads?|says?|lists?|plays?|hears?|stays?|remains?|goes back|returns to|is (disabled|enabled|empty|hidden|visible|free|booked|selected|checked|unchecked|ticked|saved|kept|refused|blocked)|becomes?|disappears?|redirects?|opens?|closes?|downloads?|keeps?|still|refused|blocked|nothing (happens|changes))\b/i;
const ACTION =
  /\b(given|with|when|if|after|then|start\w*|click\w*|press\w*|tap\w*|type\w*|enter\w*|add\w*|tick\w*|untick\w*|open\w*|reload\w*|refresh\w*|submit\w*|choose\w*|select\w*|drag\w*|wait\w*|delete\w*|remov\w*|cancel\w*|book\w*|sav\w*|log\w* in|sign\w* in|paus\w*|search\w*|clear\w*|scroll\w*|upload\w*|go(es)? to|visit\w*|skip\w*|miss\w*|leave|send\w*|edit\w*|change\w*|resiz\w*|make|load\w*|break\w*|disconnect\w*|turn\w* off)\b/i;

export type TestIssue = 'code' | 'vague' | 'no-result' | 'no-action';

/** What is wrong with a written check, or null when a user could see it pass or fail. */
export const testIssue = (text: string): TestIssue | null => {
  if (IMPLEMENTATION.test(text)) return 'code';
  if (VAGUE.test(text) && !CONCRETE.test(text)) return 'vague';
  if (!RESULT.test(text)) return 'no-result';
  if (!ACTION.test(text)) return 'no-action';
  return null;
};

const ISSUE_HINT: Readonly<Record<TestIssue, string>> = {
  code: 'describes the code (a function, variable or call). Write what the user does and sees instead.',
  vague:
    'cannot fail: “works”, “correctly” and “as expected” name no result. Say the text, number or screen the user sees.',
  'no-result':
    'has no result to look for. End with what shows, such as: the label reads “Finished: 1”.',
  'no-action': 'has no action. Say what the user does: type, click, tick, wait, open.',
};

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const normalise = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const FEATURE_CODE =
  /\b(function|component|endpoint|refactor\w*|database|schema|class|module|api)\b|\b\w+\(\)/i;
const FEATURE_SEEN =
  /\b(shows?|see|can|user|learner|list|page|screen|button|count|label|message|plays?|saves?|filters?|sorts?|search\w*|book\w*|cancel\w*|add\w*|tick\w*|log\w* in|opens?|displays?|always|never)\b/i;

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const testWriterFlow = (session: Session): OwnFlow => {
  const feature = session.feature?.trim() ?? '';
  const tests = writtenTests(session);
  const ofKind = (kind: TestKind) => tests.filter((test) => test.kind === kind);
  const firstIssue = (kind: TestKind) => {
    for (const test of ofKind(kind)) {
      const issue = testIssue(test.text);
      if (issue) return { test, issue };
    }
    return null;
  };
  const seen = new Set<string>();
  const duplicate = tests.find((test) => {
    const key = normalise(test.text);
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
  const passing = tests.filter((test) => test.done).length;
  const unsafe =
    [feature, ...tests.map((test) => test.text)]
      .map((text) => (text ? sensitiveReason(text) : null))
      .find(Boolean) ?? null;

  const kindChecks = (kind: TestKind, written: string): FlowCheck[] => {
    const issue = firstIssue(kind);
    const count = ofKind(kind).length;
    return [
      {
        id: `${kind}-written`,
        stage: kind,
        label: 'At least one check',
        state: count ? 'ok' : 'todo',
        hint: written,
      },
      {
        id: `${kind}-observable`,
        stage: kind,
        label: 'Each check is something a user could see',
        state: !count ? 'todo' : issue ? 'warn' : 'ok',
        hint: issue ? `${quote(issue.test.text)} ${ISSUE_HINT[issue.issue]}` : '',
      },
    ];
  };

  const runState: FlowState = !tests.length || passing < tests.length ? 'todo' : 'ok';

  const checks: FlowCheck[] = [
    {
      id: 'feature-written',
      stage: 'feature',
      label: 'Written',
      state: feature ? 'ok' : 'todo',
      hint: 'Not written yet. Name one feature that is not built yet.',
    },
    {
      id: 'feature-seen',
      stage: 'feature',
      label: 'Described as the user sees it',
      state: !feature
        ? 'todo'
        : FEATURE_CODE.test(feature) || !FEATURE_SEEN.test(feature)
          ? 'warn'
          : 'ok',
      hint: 'Describe what the user will be able to do or see, not the code: “The list can be filtered by typing in a search box.”',
    },
    {
      id: 'feature-one',
      stage: 'feature',
      label: 'One feature',
      state: !feature
        ? 'todo'
        : (feature.match(/\b(and|also|plus)\b/gi)?.length ?? 0) >= 2
          ? 'warn'
          : 'ok',
      hint: 'That reads like several features. Pick one: its checks stay small and its build stays one slice.',
    },
    ...kindChecks('normal', 'Write the ordinary use: a starting point, an action and what shows.'),
    ...kindChecks('edge', 'Write at least one edge: empty, zero, the limit, twice, midnight.'),
    ...kindChecks(
      'failure',
      'Write what the user sees when it goes wrong: nothing found, a bad value.',
    ),
    ...kindChecks(
      'regression',
      'Write one check on something that already works and must keep working.',
    ),
    {
      id: 'regression-enough',
      stage: 'regression',
      label: 'Four checks or more',
      state: !tests.length ? 'todo' : tests.length >= 4 ? 'ok' : 'warn',
      hint: `${tests.length} checks so far. It takes at least four to show a feature works: normal, edge, failure and one that protects what works.`,
    },
    {
      id: 'regression-distinct',
      stage: 'regression',
      label: 'No check repeated',
      state: !tests.length ? 'todo' : duplicate ? 'warn' : 'ok',
      hint: `${quote(duplicate?.text ?? '')} is written twice. Make the second one test something new.`,
    },
    {
      id: 'run-passing',
      stage: 'run',
      label: 'Every check passes',
      state: runState,
      hint: tests.length
        ? `${passing} of ${tests.length} passing. Build it, try each check, and tick it only when you saw it pass.`
        : 'Write your checks first.',
    },
    {
      id: 'run-safe',
      stage: 'run',
      label: 'No keys or personal data',
      state: !feature && !tests.length ? 'todo' : unsafe ? 'warn' : 'ok',
      hint: `A check ${unsafe ?? 'holds something sensitive'}. Use sample data, such as “Example Book”.`,
    },
  ];
  return { stages: TEST_WRITER_STAGES, checks };
};

/** The message that hands the checks to the AI before it writes any code. */
export const testWriterPrompt = (session: Session): string => {
  const feature = session.feature?.trim();
  const tests = writtenTests(session);
  if (!tests.length) return '';
  return [
    `Before writing any code${feature ? ` for: ${feature}` : ''}, here are the checks it must pass:`,
    ...tests.map((test, index) => `${index + 1}. ${test.text}`),
    'Write the smallest change that passes all of them. Do not change, skip or delete a check: if one looks wrong, tell me why instead.',
  ].join('\n');
};

/** What the Test Writer exports: the feature, the checks by kind, how many pass, the prompt. */
export const testWriterResult = (session: Session): string => {
  const feature = session.feature?.trim();
  const tests = writtenTests(session);
  const groups = TEST_KINDS.map((kind) => {
    const mine = tests.filter((test) => test.kind === kind.id);
    return mine.length
      ? `${kind.label}\n${mine.map((test) => `${test.done ? '[x]' : '[ ]'} ${test.text}`).join('\n')}`
      : '';
  }).filter(Boolean);
  const prompt = testWriterPrompt(session);
  return [
    feature ? `Feature: ${feature}` : '',
    ...groups,
    tests.length ? `Passing: ${tests.filter((test) => test.done).length} of ${tests.length}` : '',
    prompt ? `Ask the AI with:\n${prompt}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
};
