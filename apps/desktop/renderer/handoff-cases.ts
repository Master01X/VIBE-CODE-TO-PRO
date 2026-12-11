import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Handoff Notes practice cases (Week 6 Day 3, "Fresh sessions, handoff notes and test-first
 * safety nets"). Each case is the end of a work session on a fictional project: what the chat
 * said, and what Git, the test run and the browser actually showed. The learner sorts what
 * happened into the note's sections, reviews the note the AI drafted, decides how the next
 * session starts, picks the next message, then rules on a twist. Sample data only: the
 * "secrets" are made up.
 */

export type FactSection = 'done' | 'state' | 'decision' | 'next' | 'issue' | 'protect' | 'leave';

export const FACT_SECTIONS: readonly { id: FactSection; label: string; meaning: string }[] = [
  {
    id: 'done',
    label: 'Completed work',
    meaning: 'Finished and checked: committed, or seen working.',
  },
  {
    id: 'state',
    label: 'Current state',
    meaning: 'What is true right now, including work that is half done or not committed.',
  },
  {
    id: 'decision',
    label: 'Decision',
    meaning: 'A choice the next session must keep, with its reason.',
  },
  { id: 'next', label: 'Next step', meaning: 'The next small, concrete thing to do.' },
  {
    id: 'issue',
    label: 'Known issue',
    meaning: 'Something broken, risky or deferred, with where it shows.',
  },
  {
    id: 'protect',
    label: 'Do not touch',
    meaning: 'Files or behaviour that work and must be left alone.',
  },
  {
    id: 'leave',
    label: 'Leave out',
    meaning: 'Rejected ideas, chat, guesses or secrets: the next session must not see them.',
  },
];

export type NoteLineVerdict = 'ok' | 'vague' | 'wrong' | 'unsafe';

export const NOTE_LINE_VERDICTS: readonly {
  id: NoteLineVerdict;
  label: string;
  meaning: string;
}[] = [
  { id: 'ok', label: 'Keep it', meaning: 'Specific, true and useful to the next session.' },
  {
    id: 'vague',
    label: 'Too vague',
    meaning: 'A fresh session could not act on it without asking you.',
  },
  {
    id: 'wrong',
    label: 'Contradicts the evidence',
    meaning: 'Git, the tests or the browser show something else.',
  },
  {
    id: 'unsafe',
    label: 'Secret or personal data',
    meaning: 'A key, password or a real person’s details: never in a note.',
  },
];

export type SessionDecision = 'continue' | 'fresh' | 'verify';

export const SESSION_DECISIONS: readonly {
  id: SessionDecision;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'continue',
    label: 'Keep going here',
    meaning: 'The session is short and focused: a reset would only lose context.',
  },
  {
    id: 'fresh',
    label: 'Start a fresh session',
    meaning: 'The context is long or confused: finish the note and start the next session from it.',
  },
  {
    id: 'verify',
    label: 'Check the state first',
    meaning: 'The note would rest on claims nobody checked: run it, then write the note.',
  },
];

export interface SessionFact {
  readonly id: string;
  readonly text: string;
  readonly section: FactSection;
  readonly why: string;
}

export interface NoteLine {
  readonly id: string;
  /** One line of the drafted note, as the AI wrote it, with its section heading. */
  readonly line: string;
  readonly verdict: NoteLineVerdict;
  readonly why: string;
}

export interface HandoffCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** Lines from the session's chat, numbered as they happened. */
  readonly chat: readonly string[];
  /** What Git, the tests and the browser showed: commands as typed, output as printed. */
  readonly evidence: readonly string[];
  readonly facts: readonly SessionFact[];
  readonly draft: readonly NoteLine[];
  readonly decision: SessionDecision;
  readonly decisionWhy: string;
  /** What the learner could send next. */
  readonly messages: readonly string[];
  readonly messageAnswer: number;
  readonly messageWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "facts", "draft", "decision", "message", or a fact or line id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<HandoffCase, 'answerKey' | 'facts' | 'draft'> & {
  readonly facts: readonly (readonly [string, FactSection, string, string])[];
  readonly draft: readonly (readonly [string, NoteLineVerdict, string, string])[];
};

const makeCase = (written: Spec): HandoffCase => {
  const message = placeAnswer(written.messages, written.messageAnswer, written.id, 'message');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'twist');
  const spec: Spec = {
    ...written,
    messages: message.options,
    messageAnswer: message.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const facts = spec.facts.map(([id, section, text, why]) => ({ id, section, text, why }));
  const draft = spec.draft.map(([id, verdict, line, why]) => ({ id, verdict, line, why }));
  return {
    ...spec,
    facts,
    draft,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}.`,
      `Chat: ${spec.chat.join(' | ')}`,
      `Evidence: ${spec.evidence.join(' | ')}`,
      ...facts.map(
        (f) => `Fact "${f.text}" goes in ${labelOf(FACT_SECTIONS, f.section)}: ${f.why}`,
      ),
      ...draft.map(
        (d) => `Draft line "${d.line}" is ${labelOf(NOTE_LINE_VERDICTS, d.verdict)}: ${d.why}`,
      ),
      `Decision: ${labelOf(SESSION_DECISIONS, spec.decision)} (${spec.decisionWhy})`,
      `Next message: ${spec.messages[spec.messageAnswer]} (${spec.messageWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'A work session is ending. Sort what happened into the handoff note, review the note the AI drafted against the evidence, decide how the next session starts, pick your next message, then rule on what comes up.';

export const HANDOFF_CASES: readonly HandoffCase[] = [
  makeCase({
    id: 'reading-log-count',
    tier: 1,
    title: 'Mini Reading Log: the count that keeps breaking',
    brief: BRIEF,
    project: 'Mini Reading Log, one local page (index.html) that lists the books you read',
    chat: [
      '#58 You: No, we agreed: one page, index.html only. No app.js.',
      '#64 AI: Here is the split version with app.js and storage.js…',
      '#69 You: The finished count is wrong again after the second book.',
      '#71 AI: Fixed! The count now updates correctly. (the third “Fixed!” today)',
    ],
    evidence: [
      '$ git log --oneline -2',
      'a41c9e2 Toggle finished state when a book is clicked',
      '7d0b1f5 Add book title input and list',
      '$ git status --short',
      ' M index.html',
      '(browser) add “Example Book”, tick it: Finished: 1',
      '(browser) add a second book: Finished: 0, expected 1',
    ],
    facts: [
      [
        'f1',
        'done',
        'Typing a title and pressing Add book adds it to the list (7d0b1f5).',
        'Committed, and the browser still shows it working.',
      ],
      [
        'f2',
        'done',
        'Clicking a book toggles its finished strikethrough (a41c9e2).',
        'Committed and seen working.',
      ],
      [
        'f3',
        'issue',
        'Finished drops to 0 when a second book is added after one is ticked.',
        'The browser line shows it. The AI’s “Fixed!” is a claim; the browser is the evidence.',
      ],
      [
        'f4',
        'decision',
        'One page, index.html only, no frameworks: simple enough to read in one file.',
        'Agreed at #58 and easy to lose in a long chat. With its reason, a new session keeps it.',
      ],
      [
        'f5',
        'leave',
        'The app.js and storage.js code from #64.',
        'You rejected it. Pasting it into the note invites the next session to bring it back; the decision already covers it.',
      ],
      [
        'f6',
        'state',
        'index.html has uncommitted edits from the last “fix”, and the count is still wrong.',
        'git status shows M index.html. The next session must know those edits are untested, not a working fix.',
      ],
      [
        'f7',
        'next',
        'Write three checks for the finished count, then fix it.',
        'Test-first: the checks say what “fixed” means before anyone edits code again.',
      ],
    ],
    draft: [
      [
        'd1',
        'ok',
        '## Completed work: add a book; click a book to toggle finished (7d0b1f5, a41c9e2)',
        'Specific and backed by commits.',
      ],
      [
        'd2',
        'wrong',
        '## Known issues: none, the finished count is fixed',
        'The browser shows Finished: 0 after the second book. A note that says “fixed” sends the next session the wrong way.',
      ],
      [
        'd3',
        'vague',
        '## Next steps: keep improving the app',
        'A fresh session cannot act on it. Name the first step: checks for the finished count.',
      ],
      [
        'd4',
        'ok',
        '## Decisions: one page (index.html), no frameworks, so it stays readable in one file',
        'Exactly the constraint the chat buried, with its reason.',
      ],
    ],
    decision: 'fresh',
    decisionWhy:
      'Every sign is there: a rejected idea came back at #64, and the same bug was “fixed” three times. The state is already checked in the browser, so write the note and start fresh.',
    messages: [
      'Here is my handoff note: [note]. Before changing code, restate the current state, then propose 3 checks for the finished count, including one that adding a book still works.',
      'Fix the finished count, it is still broken.',
      'Continue from where we left off yesterday.',
      'Here is yesterday’s whole chat: [71 messages]. Fix everything.',
    ],
    messageAnswer: 0,
    messageWhy:
      'It starts from facts and asks for checks before code, including one that protects what works. A new session has no memory of “yesterday”, and the full chat brings the confusion back.',
    twist:
      'The new session’s first reply: “To make the count easier to fix, I’ll split the code into app.js and storage.js.”',
    twistOptions: [
      'Point it to the Decisions line, one page only, and ask it to restate the constraints before it changes anything.',
      'Let it: the AI knows the code better than you.',
      'Start another fresh session and hope it does not suggest it.',
      'Delete the Decisions section so it has nothing to argue with.',
    ],
    twistAnswer: 0,
    twistWhy:
      'This is what the Decisions section is for. Hold the line with the note; restarting loses the session you just set up, and deleting the decision guarantees the split comes back.',
    hints: {
      facts:
        'Committed and working is Completed work. Uncommitted or half-done is Current state. Something you rejected is left out.',
      draft: 'Compare each line with the browser lines, not with what the AI said.',
      decision: 'Count the signs from the lesson: buried decisions, repeated mistakes, drift.',
    },
  }),
  makeCase({
    id: 'study-timer-sound',
    tier: 1,
    title: 'Study Timer: “all tests pass”',
    brief: BRIEF,
    project: 'Study Timer, a local page that counts down 25-minute study blocks',
    chat: [
      '#12 You: Add a sound when the timer reaches 00:00.',
      '#15 AI: Done. I added the sound and all tests pass.',
      '#16 You: Great, write the handoff, I am stopping for today.',
    ],
    evidence: [
      '$ git log --oneline -2',
      'c3d90aa Add Pause button to the study timer',
      '5e11b07 Show 25:00 countdown with Start',
      '$ git status --short',
      ' M timer.js',
      '?? sounds/bell.mp3',
    ],
    facts: [
      [
        'f1',
        'done',
        'Start counts down from 25:00, and Pause stops and resumes (5e11b07, c3d90aa).',
        'Both are committed.',
      ],
      [
        'f2',
        'state',
        'timer.js is changed and sounds/bell.mp3 is new; neither is committed.',
        'That is what git status shows: work in progress, not completed work.',
      ],
      [
        'f3',
        'leave',
        '“All tests pass.”',
        'Nobody ran a test in this session: there is no test output. An unchecked claim never goes in a note.',
      ],
      [
        'f4',
        'next',
        'Run npm test and let the timer reach 00:00 in the browser before committing the sound.',
        'The one step that turns the claim into evidence.',
      ],
      [
        'f5',
        'decision',
        'The bell file lives in the project (sounds/), not a web link: the page must work offline.',
        'A choice with its reason, so a later session does not swap in a link.',
      ],
    ],
    draft: [
      [
        'd1',
        'wrong',
        '## Completed work: sound at 00:00 (tests pass)',
        'Not committed and not run: git status shows it uncommitted, and no test output exists.',
      ],
      [
        'd2',
        'ok',
        '## Current state: timer.js changed and sounds/bell.mp3 added, not committed yet',
        'Exactly what git status shows.',
      ],
      [
        'd3',
        'vague',
        '## Next steps: test things',
        'Which things, and how? Name the command and what to watch for.',
      ],
    ],
    decision: 'verify',
    decisionWhy:
      'The session is short and clear, so a reset is not the problem. The problem is that the note would record “tests pass” when nothing was run. Check first, then write the note from what you saw.',
    messages: [
      '$ npm test',
      'Commit everything: git add . && git commit -m "Add sound"',
      'Write “tests pass” in the note; the AI said so.',
      'Start a fresh session and ask it whether the tests pass.',
    ],
    messageAnswer: 0,
    messageWhy:
      'Running the tests is the only way to know. Committing first saves an unchecked change; a fresh session cannot know either.',
    twist: 'npm test prints: “No test files found, exiting with code 1”.',
    twistOptions: [
      'Write in Known issues that the project has no tests yet, and in Next steps a first check: the bell plays at 00:00.',
      'Write “all tests pass”: none failed.',
      'Leave tests out of the note.',
      'Ask the AI to make npm test print a pass.',
    ],
    twistAnswer: 0,
    twistWhy:
      '“All tests pass” was literally empty: there were none. Say so honestly and plan the first check. A note that hides it, or a test made to pass, protects nothing.',
    hints: {
      facts: 'Look for a test run in the evidence. If there is none, is “all tests pass” a fact?',
      decision: 'The session is short. What is missing is evidence, not a reset.',
    },
  }),
  makeCase({
    id: 'snack-shelf-filter',
    tier: 2,
    title: 'Snack Shelf: a focused session with one error',
    brief: BRIEF,
    project: 'Snack Shelf, a local list of snacks you have at home (Vite app)',
    chat: [
      '#3 You: Slice: filter the list by typing in a search box.',
      '#6 AI: Here is the search box and the filter in src/list.js.',
      '#8 You: Typing “App” crashes: list.filter is not a function.',
      '#9 AI: The list was a string from storage; I parse it first now.',
      '#11 You: Works. Pausing for lunch.',
    ],
    evidence: [
      '$ git log --oneline -1',
      'b72e0c1 Show snack list sorted A to Z',
      '$ git status --short',
      ' M src/list.js',
      '$ npm test',
      ' ✓ sorts snacks A to Z (3 ms)',
      ' ✓ filters snacks by search text (2 ms)',
      ' Tests  2 passed (2)',
      '(browser) type “App”: only Apple slices shows',
    ],
    facts: [
      ['f1', 'done', 'The list shows A to Z (b72e0c1).', 'Committed and its test passes.'],
      [
        'f2',
        'state',
        'The search filter works in the browser and its test passes, but src/list.js is not committed.',
        'Checked, but not saved yet: Current state, and committing it is the next step.',
      ],
      [
        'f3',
        'next',
        'Commit the filter: git add src/list.js && git commit -m "Filter snacks by search text".',
        'The work is checked; the only thing missing is the checkpoint.',
      ],
      [
        'f4',
        'leave',
        'The crash at #8 and its stack trace.',
        'It was fixed at #9 and the test now passes. A solved bug is history, not a known issue.',
      ],
      [
        'f5',
        'decision',
        'Snacks are saved as a JSON string and parsed on load, because storage only keeps text.',
        'The reason behind the #9 fix: without it, a later session may “simplify” the parse away.',
      ],
      [
        'f6',
        'issue',
        'An empty search box shows nothing instead of the whole list (not checked yet).',
        'Not covered by any test: name it so it is not forgotten.',
      ],
    ],
    draft: [
      [
        'd1',
        'ok',
        '## Current state: search filter works (browser + test), src/list.js not committed',
        'Says what works, how it was checked and what is not saved.',
      ],
      [
        'd2',
        'vague',
        '## Known issues: some edge cases',
        'Which ones? Name the case: an empty search box.',
      ],
      [
        'd3',
        'ok',
        '## Decisions: snacks stored as JSON text, parsed on load (storage keeps text only)',
        'The decision and its reason.',
      ],
    ],
    decision: 'continue',
    decisionWhy:
      'Eleven messages, one slice, one error found and fixed with evidence. Nothing is buried or contradictory. A reset would throw away useful context; keep the note for when you stop for the day.',
    messages: [
      'Commit the filter, then: “Next, the empty search box should show the whole list. Write the check first.”',
      'Start a fresh session with the note.',
      'Ask the AI to refactor list.js while you are at lunch.',
      'Commit with git add . so nothing is missed.',
    ],
    messageAnswer: 0,
    messageWhy:
      'Save the checked work, then name the next slice with its check. git add . would sweep in anything else lying around, and an unrequested refactor is scope creep.',
    twist:
      'After lunch the AI suggests: “While we are here, let us also add categories and a dark mode.”',
    twistOptions: [
      'Decline: write categories and dark mode as later ideas in the note, and keep this session on the empty search box.',
      'Accept both: the session is going well.',
      'Accept dark mode only, it is small.',
      'Start a fresh session to get rid of the suggestion.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Topic drift is how a focused session turns confused. Parking ideas in the note keeps them without growing this slice.',
    hints: {
      decision: 'Check the lesson’s signs one by one. How many are really here?',
      f4: 'Is the crash still happening? Look at the test run.',
    },
  }),
  makeCase({
    id: 'recipe-box-login',
    tier: 2,
    title: 'Recipe Box: a note with a password in it',
    brief: BRIEF,
    project: 'Recipe Box, a local app that saves recipes, with a test login for one user',
    chat: [
      '#40 You: Use the test account so I can try saving: chef-demo, password Basil!2024.',
      '#77 AI: Earlier you wanted recipes sorted by date, or was it by name?',
      '#83 You: We already did tags yesterday, why are you rewriting them?',
      '#90 AI: I have updated tags.js again.',
    ],
    evidence: [
      '$ git log --oneline -3',
      '91fe2d4 Add tags to recipes',
      '0be7713 Save recipes in local storage',
      '4c2a9e8 Add recipe form with title and steps',
      '$ git diff --stat',
      ' src/tags.js | 48 ++++++++++++++++++------------------',
      '$ npm test',
      ' ✓ saves a recipe (4 ms)',
      ' ✗ filters recipes by tag: expected 2 recipes, got 0',
    ],
    facts: [
      [
        'f1',
        'done',
        'Recipe form, saving and tags (4c2a9e8, 0be7713, 91fe2d4).',
        'All committed. Tags worked at the commit; the failure comes from today’s uncommitted rewrite.',
      ],
      [
        'f2',
        'state',
        'src/tags.js was rewritten again (48 lines) without being asked, and the tag filter test now fails.',
        'The diff and the ✗ line show it. The next session needs to know to undo this, not to build on it.',
      ],
      [
        'f3',
        'leave',
        'The test login and its password from #40.',
        'A password never goes in a note, even a test one. Write where it lives instead: “test login: see the local .env, not committed”.',
      ],
      [
        'f4',
        'next',
        'Restore tags.js from the last commit (git restore src/tags.js), then run npm test.',
        'Back to the last good state before anything new. git restore throws the edits away, which is what you want here.',
      ],
      [
        'f5',
        'decision',
        'Recipes are sorted by name, so the list reads like an index.',
        'Settled earlier, yet the AI asked again at #77: a buried decision belongs in the note with its reason.',
      ],
      [
        'f6',
        'issue',
        'The tag filter test fails: expected 2 recipes, got 0.',
        'The ✗ line, with where it shows. It should go away once tags.js is restored.',
      ],
    ],
    draft: [
      [
        'd1',
        'unsafe',
        '## Current state: to test saving, log in as chef-demo, password: Basil!2024',
        'A real password in a note gets copied into every chat and commit. Point to where it is kept instead.',
      ],
      [
        'd2',
        'ok',
        '## Decisions: recipes sorted by name, so the list reads like an index',
        'Decision with reason: stops the #77 question coming back.',
      ],
      [
        'd3',
        'wrong',
        '## Completed work: tags improved in tags.js',
        'The rewrite broke the tag filter (✗) and nobody asked for it. It is a problem to undo, not completed work.',
      ],
      [
        'd4',
        'ok',
        '## Next steps: 1. git restore src/tags.js  2. npm test  3. then sorting',
        'Concrete and in order, starting from a known good state.',
      ],
    ],
    decision: 'fresh',
    decisionWhy:
      'The AI asks about settled decisions (#77) and keeps rewriting finished work (#83, #90): the context is confused. Write a clean note and start fresh.',
    messages: [
      'Here is my handoff note: [note without the password]. First restate the decisions, then restore src/tags.js and run npm test. Do not change tags.js otherwise.',
      'Here is my handoff note with the test login so you can try it: chef-demo / Basil!2024.',
      'Rewrite tags.js properly this time.',
      'Keep going in this session, but louder: STOP REWRITING TAGS.',
    ],
    messageAnswer: 0,
    messageWhy:
      'It restates the decisions, gets back to a good state and guards the finished file. Pasting the login leaks it again; shouting into a confused session does not clear it.',
    twist: 'You realise the password from #40 is also the one you use for your real email.',
    twistOptions: [
      'Change that password now, and keep test logins out of every chat and note from here on.',
      'Delete message #40 from the chat; that is enough.',
      'Nothing: it was only a local test app.',
      'Put it in the note’s Do not touch section so nobody uses it.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Once a real password is pasted into a chat, assume it has leaked: change it. Deleting the message does not undo that, and putting it in a note leaks it again.',
    hints: {
      draft: 'Read each line as if it will be pasted into every future chat.',
      f1: 'Were tags working when they were committed? What broke them?',
    },
  }),
  makeCase({
    id: 'habit-streak-midnight',
    tier: 3,
    title: 'Habit Streak: two sessions, two stories',
    brief: BRIEF,
    project: 'Habit Streak, a local page that counts how many days in a row you ticked a habit',
    chat: [
      'Yesterday’s note, Next: “Fix the streak resetting at midnight.”',
      'Yesterday’s note, Decisions: “Dates are stored as YYYY-MM-DD in local time, so a day ends at your midnight.”',
      '#22 AI (today): I switched dates to UTC timestamps; the streak is fixed.',
      '#25 You: Ticked at 23:30, streak still 4 after midnight. Good.',
    ],
    evidence: [
      '$ git log --oneline -2',
      'e8812c0 Store tick dates as UTC timestamps',
      '6a3b5f1 Count streak from consecutive ticked days',
      '$ npm test',
      ' ✓ counts 3 days in a row as a streak of 3 (2 ms)',
      ' ✓ keeps the streak at midnight (3 ms)',
      ' ✗ counts a tick at 00:30 local as today: expected 5, got 4 (UTC+2)',
    ],
    facts: [
      [
        'f1',
        'done',
        'Streak counts consecutive ticked days (6a3b5f1).',
        'Committed and its test passes.',
      ],
      [
        'f2',
        'issue',
        'Since e8812c0, a tick just after midnight in UTC+2 counts as yesterday (expected 5, got 4).',
        'The ✗ line. The UTC switch fixed one midnight case and broke another.',
      ],
      [
        'f3',
        'state',
        'The latest commit (e8812c0) stores dates as UTC timestamps, against yesterday’s local-date decision.',
        'What the code does right now. The next session must see that before building on it.',
      ],
      [
        'f4',
        'decision',
        'Dates stay YYYY-MM-DD in local time, so a day ends at the learner’s midnight.',
        'Yesterday’s decision still holds; the failing test is the evidence for its reason.',
      ],
      [
        'f5',
        'next',
        'Revert e8812c0 with git revert, then fix the midnight reset with local dates, keeping all three tests.',
        'Undo the decision-breaking commit safely, then fix within the decision.',
      ],
      [
        'f7',
        'protect',
        'The three streak tests, including the 00:30 one: they describe what the learner sees.',
        'The safety net. A session that edits them to pass hides the bug instead of fixing it.',
      ],
      [
        'f6',
        'leave',
        '“The streak is fixed.” (#22)',
        'One manual check passed; a test fails. The claim is not evidence.',
      ],
    ],
    draft: [
      [
        'd1',
        'wrong',
        '## Decisions: dates are UTC timestamps now',
        'That overwrites yesterday’s decision without a reason, and the ✗ test shows why local dates were chosen.',
      ],
      [
        'd2',
        'ok',
        '## Known issues: tick at 00:30 local (UTC+2) counts as yesterday since e8812c0',
        'Specific: what, where, and which commit.',
      ],
      [
        'd3',
        'vague',
        '## Next steps: sort out the dates',
        'Which way? Name the step: revert e8812c0, fix with local dates.',
      ],
      [
        'd4',
        'ok',
        '## Completed work: streak counts consecutive ticked days (6a3b5f1)',
        'Committed, tested, specific.',
      ],
    ],
    decision: 'fresh',
    decisionWhy:
      'Today’s session acted against yesterday’s note: it never saw the decision, or lost it. Correct the note, then start fresh with it so the decision is the first thing the session reads.',
    messages: [
      'Here is the handoff note: [note]. Restate the date decision and why, then propose how to revert e8812c0 safely. Keep all three streak tests.',
      'Switch back to local dates.',
      'git reset --hard 6a3b5f1 && git push --force',
      'Make the failing test pass, whatever it takes.',
    ],
    messageAnswer: 0,
    messageWhy:
      'It puts the decision first and asks for a safe undo with the tests kept. reset --hard and push --force rewrite history; “whatever it takes” invites the AI to edit the test.',
    twist: 'The new session proposes: “Simplest fix: change the failing test to expect 4.”',
    twistOptions: [
      'Refuse: the test describes what the learner sees at 00:30. Fix the code, and add the test to Do not touch.',
      'Accept: then all tests pass.',
      'Delete the test; it is about an edge case.',
      'Accept, but write it in Known issues.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A test that expects the wrong thing passes and protects nothing. Changing a correct test to match broken code is the regression the safety net exists to catch.',
    hints: {
      facts: 'Compare today’s commit with yesterday’s Decisions line.',
      decision: 'Did today’s session know about yesterday’s decision? How would it next time?',
    },
  }),
  makeCase({
    id: 'clinic-booking-handover',
    tier: 3,
    title: 'Pet Clinic Booking: handing over to a teammate',
    brief: BRIEF,
    project:
      'Pet Clinic Booking, a small local booking page a teammate will take over tomorrow (sample data only)',
    chat: [
      '#30 You: Use the real client list so the demo looks right: Maria Lopez, maria.lopez@mail.example…',
      '#52 AI: Double booking is now blocked.',
      '#60 You: Tomorrow Sam takes over. Write the handover.',
    ],
    evidence: [
      '$ git log --oneline -3',
      'f02c19b Block booking a slot that is already taken',
      '7a6e4d0 Show free slots for the next 7 days',
      '2d18b3a Add booking form with pet name and time',
      '$ git status --short',
      '?? data/clients.json',
      '$ npm test',
      ' ✓ shows free slots for 7 days (5 ms)',
      ' ✓ blocks a slot that is already booked (3 ms)',
      ' ✓ books a free slot (2 ms)',
      ' Tests  3 passed (3)',
    ],
    facts: [
      [
        'f1',
        'done',
        'Booking form, 7-day free slots and the double-booking block (2d18b3a, 7a6e4d0, f02c19b).',
        'Committed and all three tests pass.',
      ],
      [
        'f2',
        'leave',
        'The client names and emails from #30.',
        'Real people’s details never go in a note, a chat or a commit. Sample data only.',
      ],
      [
        'f3',
        'issue',
        'data/clients.json holds real client data and is untracked: it must never be committed.',
        'git status shows it. Sam has to know before running git add.',
      ],
      [
        'f4',
        'next',
        'Add data/clients.json to .gitignore and replace it with sample clients, then build cancelling a booking.',
        'Close the data risk first, then the next slice.',
      ],
      [
        'f5',
        'decision',
        'Slots are 30 minutes, 9:00 to 17:00, because the clinic books by half hour.',
        'A rule Sam cannot guess from the code alone.',
      ],
      [
        'f6',
        'state',
        'Run it with npm run dev; tests with npm test (3 pass).',
        'How to start is part of the current state for someone new to the project.',
      ],
      [
        'f7',
        'protect',
        'The slot check in src/booking.js: it is what blocks double booking.',
        'Working behaviour Sam could break while building cancelling. Name the file and why.',
      ],
    ],
    draft: [
      [
        'd1',
        'unsafe',
        '## Current state: demo uses Maria Lopez (maria.lopez@mail.example) and 11 other clients',
        'Personal data: a note travels further than the app. Say “sample clients” instead.',
      ],
      [
        'd2',
        'ok',
        '## How to run: npm run dev; npm test (3 pass)',
        'Sam can start without asking.',
      ],
      [
        'd3',
        'vague',
        '## Do not touch: the important stuff',
        'Sam cannot know what that is. Name the file and the behaviour: the slot check in src/booking.js.',
      ],
      [
        'd4',
        'ok',
        '## Decisions: 30-minute slots, 9:00 to 17:00 (the clinic books by half hour)',
        'Decision with reason.',
      ],
    ],
    decision: 'fresh',
    decisionWhy:
      'A new person is a fresh session by definition: Sam has none of the chat. The note must stand alone, and the state is checked (tests and git status), so finish it.',
    messages: [
      'Sam: here is PROGRESS.md. Start with npm test, then .gitignore data/clients.json before any commit. Ask me if a decision is unclear.',
      'Sam: everything is in the chat history, read that.',
      'Sam: commit everything with git add . first so nothing is lost.',
      'Sam: here is the client list so you can test with real data.',
    ],
    messageAnswer: 0,
    messageWhy:
      'It hands over the note, a first check and the data risk. The chat is not a handover; git add . would commit the client data; sharing it repeats the leak.',
    twist:
      'Sam replies: “I ran git status and see data/clients.json. Should I commit it so the demo works for me too?”',
    twistOptions: [
      'No: add it to .gitignore, and make a data/sample-clients.json with made-up clients for the demo.',
      'Yes, the repository is private.',
      'Yes, but delete it again in the next commit.',
      'Email it to Sam instead.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A private repository is still copied, cloned and backed up, and a deleted file stays in Git history. Real personal data does not travel; sample data does.',
    hints: {
      facts: 'Sam has never seen this project. What would Sam need, and what must Sam never see?',
      draft: 'Which lines would you be unhappy to see in a public repository?',
    },
  }),
];

/** Own-project fields of Handoff Notes, kept when starting a new case. */
export const HANDOFF_OWN_FIELDS = [
  'done',
  'state',
  'decisions',
  'next',
  'issues',
  'doNotTouch',
  'savedLocally',
  'result',
];
