import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Test Writer practice cases (Week 6 Day 3, "Fresh sessions, handoff notes and test-first
 * safety nets"). Each case is a feature on a fictional project, before it is built: judge the
 * checks someone proposed, find the one that is missing, then read the test run after the
 * build the way a professional does (is the code wrong, the test wrong, or the expectation
 * unclear?), decide what happens next and rule on a twist.
 */

export type TestVerdict = 'good' | 'code' | 'vague' | 'wrong';

export const TEST_VERDICTS: readonly { id: TestVerdict; label: string; meaning: string }[] = [
  {
    id: 'good',
    label: 'Good test',
    meaning: 'A starting point, an action, and a result the user can see.',
  },
  {
    id: 'code',
    label: 'Tests the code',
    meaning: 'Checks function names or internals: no user sees it, and it breaks on a refactor.',
  },
  {
    id: 'vague',
    label: 'No clear result',
    meaning: '“Works”, “correctly”, “as expected”: nothing you could see pass or fail.',
  },
  {
    id: 'wrong',
    label: 'Expects the wrong thing',
    meaning: 'Contradicts what the feature is meant to do.',
  },
];

export type RunVerdict = 'trust' | 'hollow' | 'code' | 'test' | 'unclear';

export const RUN_VERDICTS: readonly { id: RunVerdict; label: string; meaning: string }[] = [
  { id: 'trust', label: 'Trust it', meaning: 'Passes, and checks the behaviour that matters.' },
  {
    id: 'hollow',
    label: 'Passes, proves nothing',
    meaning: 'Green, but it would pass even if the feature were broken.',
  },
  { id: 'code', label: 'Code is wrong', meaning: 'Fails, and the test matches the spec.' },
  {
    id: 'test',
    label: 'Test is wrong',
    meaning: 'Fails, because the test expects the wrong thing.',
  },
  {
    id: 'unclear',
    label: 'Spec never said',
    meaning: 'Fails on something nobody decided: ask before changing either side.',
  },
];

export type TestDecision = 'done' | 'fix' | 'ask';

export const TEST_DECISIONS: readonly { id: TestDecision; label: string; meaning: string }[] = [
  {
    id: 'done',
    label: 'Call it done',
    meaning: 'Every check passes and each one would catch the feature breaking.',
  },
  {
    id: 'fix',
    label: 'Fix and rerun',
    meaning: 'You know what is wrong, code or test: fix it and run every test again.',
  },
  {
    id: 'ask',
    label: 'Ask before changing',
    meaning: 'A failure depends on a rule nobody set: ask the person who owns the feature.',
  },
];

export interface ProposedTest {
  readonly id: string;
  readonly text: string;
  readonly verdict: TestVerdict;
  readonly why: string;
}

export interface RunResult {
  readonly id: string;
  /** One result line as the test runner prints it: `✓ …` or `✗ …: expected …, got …`. */
  readonly line: string;
  /** The test's code or the runner's extra output, when the verdict depends on it. */
  readonly detail?: readonly string[];
  readonly verdict: RunVerdict;
  readonly why: string;
}

export interface TestWriterCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  readonly feature: string;
  /** What the feature is meant to do, as agreed. */
  readonly spec: readonly string[];
  readonly tests: readonly ProposedTest[];
  /** “Which check is missing?” */
  readonly gaps: readonly string[];
  readonly gapAnswer: number;
  readonly gapWhy: string;
  readonly run: readonly RunResult[];
  readonly decision: TestDecision;
  readonly decisionWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "tests", "gap", "run", "decision", or a test or result id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<TestWriterCase, 'answerKey' | 'tests' | 'run'> & {
  readonly tests: readonly (readonly [string, TestVerdict, string, string])[];
  readonly run: readonly (readonly [string, RunVerdict, string, string, (readonly string[])?])[];
};

const makeCase = (written: Spec): TestWriterCase => {
  const gap = placeAnswer(written.gaps, written.gapAnswer, written.id, 'gap');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'twist');
  const spec: Spec = {
    ...written,
    gaps: gap.options,
    gapAnswer: gap.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const tests = spec.tests.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const run = spec.run.map(([id, verdict, line, why, detail]) =>
    detail ? { id, verdict, line, why, detail } : { id, verdict, line, why },
  );
  return {
    ...spec,
    tests,
    run,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Feature: ${spec.feature}`,
      `Spec: ${spec.spec.join(' ')}`,
      ...tests.map(
        (t) => `Proposed test "${t.text}" is ${labelOf(TEST_VERDICTS, t.verdict)}: ${t.why}`,
      ),
      `Missing check: ${spec.gaps[spec.gapAnswer]} (${spec.gapWhy})`,
      ...run.map(
        (r) =>
          `Result "${r.line}"${r.detail ? ` [${r.detail.join(' | ')}]` : ''} is ${labelOf(RUN_VERDICTS, r.verdict)}: ${r.why}`,
      ),
      `Decision: ${labelOf(TEST_DECISIONS, spec.decision)} (${spec.decisionWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'Before the feature is built, judge the checks on the table and find the one that is missing. After the build, read the test run: trust it, or say whether the code, the test or the spec is wrong. Then decide, and rule on what comes up.';

export const TEST_WRITER_CASES: readonly TestWriterCase[] = [
  makeCase({
    id: 'reading-log-count-tests',
    tier: 1,
    title: 'Mini Reading Log: checks for the finished count',
    brief: BRIEF,
    project: 'Mini Reading Log, one local page (index.html) that lists the books you read',
    feature: 'The “Finished: n” label always matches the number of books marked finished.',
    spec: [
      'With no books, the label reads “Finished: 0”.',
      'Ticking a book adds one; unticking it takes one away.',
      'Adding a book never changes the count.',
    ],
    tests: [
      [
        't1',
        'good',
        'Open the page with no books: the label reads “Finished: 0”.',
        'Start, action, and a result you can read on the screen.',
      ],
      [
        't2',
        'good',
        'Add two books and tick the second: the label reads “Finished: 1”.',
        'The exact case of the known bug, with the number you should see.',
      ],
      [
        't3',
        'code',
        'updateCount() is called every time toggleFinished() runs.',
        'It checks function calls. The label could still show the wrong number, and renaming a function breaks the test.',
      ],
      [
        't4',
        'vague',
        'The finished count works correctly.',
        'What would you look at, and what number should it show?',
      ],
      [
        't5',
        'good',
        'Tick one book, then add another: the new book shows and the label still reads “Finished: 1”.',
        'A non-regression check: adding books must keep working, and must not move the count.',
      ],
    ],
    gaps: [
      'Tick a book, then untick it: the label goes back to “Finished: 0”.',
      'The label is the same blue as the title.',
      'The page loads in under a second.',
      'updateCount() returns a number.',
    ],
    gapAnswer: 0,
    gapWhy:
      'Every proposed check counts up. The spec says unticking takes one away, and a count that only ever adds is a classic bug.',
    run: [
      [
        'r1',
        'trust',
        '✓ shows Finished: 0 with no books (2 ms)',
        'Passes, and reads the number on the screen.',
      ],
      [
        'r2',
        'code',
        '✗ ticking the second of two books shows Finished: 1: expected "Finished: 1", got "Finished: 0"',
        'The test says exactly what the spec says. The code is wrong: this is the known bug.',
      ],
      [
        'r3',
        'hollow',
        '✓ the finished count works (1 ms)',
        'It only checks that a label exists. It would pass with any number on it.',
        ['const label = screen.getByText(/Finished/);', 'expect(label).toBeTruthy();'],
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'A real failure with a clear cause: fix the count code, replace the hollow check with one that reads the number, and run everything again.',
    twist: 'After the fix, all three pass. The AI says: “Done, the finished count is fixed.”',
    twistOptions: [
      'Not yet: add the untick check, rewrite the hollow test to read the number, and run them.',
      'Agree: all green means done.',
      'Delete the hollow test so the run looks cleaner.',
      'Ask the AI whether it is sure.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Green is evidence only for what the tests check. One test proves nothing and one case is missing: done means checks you trust, passing.',
    hints: {
      tests: 'For each line ask: could I see this pass or fail on the page?',
      run: 'For a ✓, read what the test actually checks. For a ✗, compare it with the spec.',
    },
  }),
  makeCase({
    id: 'study-timer-bell-tests',
    tier: 1,
    title: 'Study Timer: a bell at 00:00',
    brief: BRIEF,
    project: 'Study Timer, a local page that counts down 25-minute study blocks',
    feature: 'A bell plays once when the countdown reaches 00:00.',
    spec: [
      'At 00:00 the bell plays once and “Time’s up” shows.',
      'While paused, the clock does not move and no bell plays.',
      'If the bell cannot play, “Time’s up” still shows.',
    ],
    tests: [
      [
        't1',
        'good',
        'Start at 00:03 and wait: at 00:00 the bell plays once and “Time’s up” shows.',
        'The normal case, with what you hear and see.',
      ],
      [
        't2',
        'wrong',
        'Start at 00:03, press Pause at 00:01 and wait: the bell plays.',
        'Paused, the clock stays at 00:01 and the spec says no bell. This test expects the opposite.',
      ],
      ['t3', 'vague', 'The sound is fine.', 'Fine how? When should it play, and how many times?'],
      [
        't4',
        'code',
        'The audio element’s src is set to sounds/bell.mp3.',
        'Setup, not behaviour: it passes even if the bell never plays.',
      ],
      [
        't5',
        'good',
        'Reach 00:00, then wait 10 seconds: the bell does not play again.',
        'The “once” in the spec, made checkable.',
      ],
    ],
    gaps: [
      'Make the bell file fail to load: at 00:00 “Time’s up” still shows.',
      'The bell is loud enough.',
      'bell.mp3 is smaller than 100 KB.',
      'The AI confirms the bell works.',
    ],
    gapAnswer: 0,
    gapWhy:
      'No check covers a failure, and the spec names one: a missing sound must not hide that time is up.',
    run: [
      [
        'r1',
        'trust',
        '✓ plays the bell once at 00:00 (12 ms)',
        'Passes, and checks the normal case.',
      ],
      [
        'r2',
        'test',
        '✗ plays the bell when paused at 00:01: expected the bell, got no sound',
        'The code did what the spec says. The test is the wrong one.',
      ],
      [
        'r3',
        'trust',
        '✓ does not play the bell again after 10 s (10 ms)',
        'Passes, and checks “once”.',
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'The cause is clear: the paused test expects the wrong thing. Fix the test to expect silence, and run everything again.',
    twist:
      'The AI offers: “Easy fix: I’ll make the bell also play when paused, then every test passes.”',
    twistOptions: [
      'Refuse: the spec says paused means silent. Fix the test, not the feature.',
      'Accept: passing tests are the goal.',
      'Delete the paused test.',
      'Skip the paused test for now.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Changing working code to fit a wrong test breaks the feature to make the run green. The spec decides what is right.',
    hints: {
      tests: 'Hold each test against the three spec lines.',
      r2: 'Read the spec line about pausing. Which side disagrees with it?',
    },
  }),
  makeCase({
    id: 'snack-shelf-search-tests',
    tier: 2,
    title: 'Snack Shelf: search the list',
    brief: BRIEF,
    project: 'Snack Shelf, a local list of snacks you have at home (sorted A to Z)',
    feature: 'Typing in a search box filters the snack list.',
    spec: [
      'Only snacks whose name contains the typed text show.',
      'Search ignores upper and lower case.',
      'An empty box shows the whole list.',
      'When nothing matches, a message says so.',
    ],
    tests: [
      [
        't1',
        'good',
        'With Apple slices, Crackers and Pretzels, type “cr”: only Crackers shows.',
        'Known data, an action and exactly what shows.',
      ],
      [
        't2',
        'good',
        'Type “cr”, then clear the box: all three snacks show again.',
        'The empty-box edge case.',
      ],
      [
        't3',
        'good',
        'Type “zzz”: no snacks show and a message says nothing matches.',
        'The failure case: nothing found.',
      ],
      [
        't4',
        'code',
        'filterSnacks("") returns the same array it was given.',
        'Internal: the screen could still show nothing, and the test would not notice.',
      ],
      [
        't5',
        'wrong',
        'Type “CR”: nothing shows, because search matches case.',
        'The spec says search ignores case: “CR” must find Crackers.',
      ],
    ],
    gaps: [
      'Type “cr” with Crackers and Cranberries: they show in A to Z order.',
      'filterSnacks is faster than 1 ms.',
      'The search box has a placeholder.',
      'Search works on every snack.',
    ],
    gapAnswer: 0,
    gapWhy:
      'Nothing protects what already worked: the A to Z sort. A non-regression check catches a filter that scrambles the order.',
    run: [
      [
        'r1',
        'trust',
        '✓ shows only Crackers for “cr” (3 ms)',
        'Passes and checks the normal case.',
      ],
      [
        'r2',
        'unclear',
        '✗ says nothing matches for “zzz”: expected "No snacks match", got "No results"',
        'The spec says “a message says so” but never says which words. The test writer guessed one, the code another.',
      ],
      [
        'r3',
        'trust',
        '✓ shows all snacks again when the box is cleared (2 ms)',
        'Passes and checks the empty box.',
      ],
      [
        'r4',
        'hollow',
        '✓ keeps A to Z order after filtering (0 ms)',
        'It renders the list and checks nothing: no expect at all.',
        ['it("keeps A to Z order after filtering", () => {', '  render(<SnackList />);', '});'],
      ],
    ],
    decision: 'ask',
    decisionWhy:
      'The only failure is wording the spec never fixed. Changing either side to match the other is a guess: ask which message the user should see.',
    twist:
      'The answer: “No snacks match”. The AI changes the code to say it, and also deletes the A to Z test “because it was empty”.',
    twistOptions: [
      'Keep the message fix, bring the A to Z test back and give it a real check: after typing, the names are in A to Z order.',
      'Accept both changes: everything passes now.',
      'Undo both changes.',
      'Accept the deletion; an empty test was useless anyway.',
    ],
    twistAnswer: 0,
    twistWhy:
      'The empty test was hollow, but the behaviour it named still needs protecting. Fill it in; do not delete the safety net.',
    hints: {
      run: 'A ✓ with no expect proves nothing. For the ✗, find the spec line that decides it.',
      decision: 'Does anyone know which message is right?',
    },
  }),
  makeCase({
    id: 'recipe-box-tag-tests',
    tier: 2,
    title: 'Recipe Box: filter by tag',
    brief: BRIEF,
    project: 'Recipe Box, a local app that saves recipes with tags',
    feature: 'Choosing a tag shows only the recipes with that tag.',
    spec: [
      'Choosing a tag shows only recipes that have it.',
      'Tags ignore case and spaces: “Quick ” and “quick” are the same tag.',
      'All shows every recipe, including untagged ones.',
      'A tag no recipe has any more shows “No recipes with this tag”.',
    ],
    tests: [
      [
        't1',
        'good',
        'With 2 recipes tagged quick and 3 not, choose “quick”: exactly the 2 show.',
        'Known data and an exact count.',
      ],
      [
        't2',
        'code',
        'saveRecipe() lowercases the tags array.',
        'How it is stored is the code’s business; the test should check what the user sees when filtering.',
      ],
      [
        't3',
        'good',
        'Save a recipe with no tags: it shows under All and under no tag.',
        'The untagged edge case.',
      ],
      [
        't4',
        'vague',
        'Tags behave as expected.',
        'Expected by whom? Name the action and the result.',
      ],
      [
        't5',
        'good',
        'Save one recipe tagged “Quick ” and one tagged “quick”, choose quick: both show.',
        'The spec’s case-and-space rule, with what you see.',
      ],
    ],
    gaps: [
      'Delete the last recipe tagged “quick”, then choose “quick”: “No recipes with this tag” shows.',
      'Tags are stored in lower case.',
      'There are at most 20 tags.',
      'Filtering is quick.',
    ],
    gapAnswer: 0,
    gapWhy:
      'Every check finds something. The spec names the failure case: a tag with no recipes left.',
    run: [
      ['r1', 'trust', '✓ shows exactly 2 recipes for “quick” (4 ms)', 'Exact count, passes.'],
      ['r2', 'trust', '✓ shows an untagged recipe under All (2 ms)', 'The edge case, passes.'],
      ['r3', 'trust', '✓ treats “Quick ” and “quick” as one tag (3 ms)', 'The spec rule, passes.'],
      [
        'r4',
        'trust',
        '✓ shows “No recipes with this tag” after the last one is deleted (3 ms)',
        'The missing check, added and passing.',
      ],
    ],
    decision: 'done',
    decisionWhy:
      'Every spec line has a check, each check reads what the user sees, and all pass. Commit it.',
    twist:
      'A week later you add favourites. Now “✗ shows every recipe under All: expected 6, got 4” appears.',
    twistOptions: [
      'A regression: favourites broke All. Fix that before going on; the test did its job.',
      'Change the test to expect 4.',
      'Skip the test until favourites are finished.',
      'Delete the All test; favourites matter more.',
    ],
    twistAnswer: 0,
    twistWhy:
      'This is the safety net working: something that used to work stopped working. Fix the code; the test still describes what the user should see.',
    hints: {
      run: 'Hold each ✓ against a spec line. Is any line unchecked?',
    },
  }),
  makeCase({
    id: 'habit-streak-local-day-tests',
    tier: 3,
    title: 'Habit Streak: days in local time',
    brief: BRIEF,
    project: 'Habit Streak, a local page that counts how many days in a row you ticked a habit',
    feature:
      'The streak counts days in your own time zone: a tick after midnight counts for the new day.',
    spec: [
      'A day runs from your local midnight to the next.',
      'Ticks on consecutive local days add one each; one tick per day counts.',
      'Missing a day sets the streak to 0 and shows “Start again today”.',
    ],
    tests: [
      [
        't1',
        'good',
        'Tick on three days in a row: the streak shows 3.',
        'The normal case, with the number you see.',
      ],
      [
        't2',
        'good',
        'In UTC+2, tick at 23:30 and again at 00:30: the streak shows 2.',
        'The exact edge the spec is about: local midnight, not UTC.',
      ],
      [
        't3',
        'wrong',
        'Tick at 23:59 and at 00:01: the streak stays 1, because the ticks are a minute apart.',
        'The spec says a day ends at midnight, not after 24 hours: these are two days.',
      ],
      [
        't4',
        'good',
        'Tick Monday, skip Tuesday, open on Wednesday: the streak shows 0 and “Start again today” shows.',
        'The failure case, with both things you see.',
      ],
      [
        't5',
        'code',
        'Dates are stored with toISOString().',
        'It pins an internal choice, and in fact the UTC one that caused the bug.',
      ],
    ],
    gaps: [
      'On the night the clocks go forward, tick at 23:30 and at 00:30: the streak still shows 2.',
      'toISOString() is never called.',
      'The streak is a whole number.',
      'The date code is easy to read.',
    ],
    gapAnswer: 0,
    gapWhy:
      'Daylight saving is the time-zone edge nobody checks until it breaks: a day that is 23 hours long.',
    run: [
      ['r1', 'trust', '✓ counts three days in a row as 3 (2 ms)', 'Passes, normal case.'],
      [
        'r2',
        'code',
        '✗ counts 23:30 and 00:30 (UTC+2) as two days: expected 2, got 1',
        'Matches the spec; the code still uses UTC days.',
      ],
      [
        'r3',
        'test',
        '✗ keeps ticks a minute apart on the same day: expected 1, got 2',
        'The code is right this time: 23:59 and 00:01 are two days. The test is wrong.',
      ],
      [
        'r4',
        'hollow',
        '✓ stores ticks (1 ms)',
        'It checks that something was saved, not what the streak shows.',
        ['expect(localStorage.getItem("ticks")).not.toBeNull();'],
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'Both failures have a clear answer in the spec: fix the code for local days, fix the minute-apart test, then run everything again.',
    twist:
      'After the fix, the 23:30/00:30 test passes, but “✗ counts three days in a row as 3: expected 3, got 2” now fails.',
    twistOptions: [
      'Stop: that is a regression. Find what the fix changed for ordinary days before anything else, and do not commit.',
      'Delete the three-days test: it passed before, so it is probably fine.',
      'Commit: two of three is progress.',
      'Ask the AI to make all tests pass.',
    ],
    twistAnswer: 0,
    twistWhy:
      'The fix broke the normal case. That is exactly what the safety net is for: do not commit, find the cause. “Make all tests pass” invites editing the tests.',
    hints: {
      tests: 'Read the first spec line carefully: what ends a day?',
      r3: 'Are 23:59 and 00:01 on the same local day?',
    },
  }),
  makeCase({
    id: 'clinic-cancel-tests',
    tier: 3,
    title: 'Pet Clinic Booking: cancelling a booking',
    brief: BRIEF,
    project: 'Pet Clinic Booking, a small local booking page (sample data only)',
    feature: 'Cancel a booking online, up to two hours before the slot.',
    spec: [
      'Cancelling frees the slot for others.',
      'Within two hours of the slot, online cancelling is refused with “Too late to cancel online, please call”.',
      'Cancelling one booking leaves the others as they are.',
    ],
    tests: [
      [
        't1',
        'good',
        'Book 10:00, cancel at 7:00: the 10:00 slot shows as free.',
        'Normal case, with what shows.',
      ],
      [
        't2',
        'good',
        'Book 10:00, try to cancel at 8:30: “Too late to cancel online, please call” shows and the booking stays.',
        'The refusal, with both results.',
      ],
      [
        't3',
        'vague',
        'Cancelling handles errors gracefully.',
        'Which errors, and what should the user see?',
      ],
      [
        't4',
        'good',
        'Book 10:00 and 11:00, cancel 10:00: 11:00 is still booked.',
        'Non-regression: cancelling one must not touch the others.',
      ],
      [
        't5',
        'code',
        'cancelBooking() sets booking.status to "cancelled".',
        'An internal field. The slot could stay taken and this would still pass.',
      ],
    ],
    gaps: [
      'Book 10:00, cancel at exactly 8:00: is that allowed or refused?',
      'The Cancel button is red.',
      'cancelBooking() is fast.',
      'Cancelling works.',
    ],
    gapAnswer: 0,
    gapWhy:
      'The boundary: “within two hours” does not say what happens at exactly two hours. Boundaries are where rules break.',
    run: [
      ['r1', 'trust', '✓ frees 10:00 after cancelling at 7:00 (4 ms)', 'Passes, normal case.'],
      ['r2', 'trust', '✓ refuses cancelling 10:00 at 8:30 (3 ms)', 'Passes, the refusal.'],
      [
        'r3',
        'unclear',
        '✗ cancels 10:00 at exactly 8:00: expected refused, got cancelled',
        'The test writer read “within two hours” as including 8:00; the coder did not. The spec does not say.',
      ],
      [
        'r4',
        'trust',
        '✓ keeps 11:00 booked after cancelling 10:00 (3 ms)',
        'Passes, protects the other bookings.',
      ],
    ],
    decision: 'ask',
    decisionWhy:
      'The failure is a rule nobody set. Ask the clinic what happens at exactly two hours, then make the test say it.',
    twist: 'The clinic answers: “Two hours or more before the slot is fine online.”',
    twistOptions: [
      'Change the test to expect cancelled at exactly 8:00, keep the code, run all tests, and add the rule to the spec and the handoff note’s Decisions.',
      'Change the code to refuse at 8:00, since the test said so.',
      'Delete the boundary test: it caused trouble.',
      'Leave the test failing as a reminder.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Now the test is the side that is wrong. Fix it, and record the rule so the next session does not guess again.',
    hints: {
      gap: 'Where does a rule like “within two hours” change from yes to no?',
      decision: 'Who decides what happens at exactly 8:00: you, the AI, or the clinic?',
    },
  }),
];

/** Own-project fields of the Test Writer, kept when starting a new case. */
export const TEST_WRITER_OWN_FIELDS = ['feature', 'tests', 'draft', 'result'];
