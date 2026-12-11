import type { LabCase } from './lab-engine.js';

/**
 * Diff Reviewer practice cases (Week 6 Day 2, "Commits, branches and safe experiments"). Each
 * case is the moment before a commit on a fictional project: read `git status`, read the diff
 * hunk by hunk, decide whether to commit, fix forward or abandon the experiment, choose the
 * commit message, then rule on a twist. Sample data only: the "secrets" are made up.
 */

export type FileVerdict = 'commit' | 'unrelated' | 'leftover' | 'unsafe';

export const FILE_VERDICTS: readonly { id: FileVerdict; label: string; meaning: string }[] = [
  { id: 'commit', label: 'Commit it', meaning: 'This file’s change belongs to the slice.' },
  {
    id: 'unrelated',
    label: 'Not this slice',
    meaning: 'A change the slice did not need: leave it out of this commit.',
  },
  {
    id: 'leftover',
    label: 'Leftover',
    meaning: 'A log, temporary or generated file that should never be committed.',
  },
  {
    id: 'unsafe',
    label: 'Never commit',
    meaning: 'A secret or personal data: keep it out of Git entirely.',
  },
];

export type HunkVerdict = 'ok' | 'scope' | 'breaks' | 'debug' | 'unsafe';

export const HUNK_VERDICTS: readonly { id: HunkVerdict; label: string; meaning: string }[] = [
  { id: 'ok', label: 'Matches the plan', meaning: 'Exactly the change the slice asked for.' },
  {
    id: 'scope',
    label: 'Beyond the plan',
    meaning: 'A rename, refactor, restyle or new dependency nobody approved.',
  },
  {
    id: 'breaks',
    label: 'Breaks something',
    meaning: 'Removes a check or changes behaviour that used to work.',
  },
  {
    id: 'debug',
    label: 'Debug leftover',
    meaning: 'A console.log, debugger or commented-out code left behind.',
  },
  {
    id: 'unsafe',
    label: 'Secret or personal data',
    meaning: 'A password, key or a real person’s details in the code.',
  },
];

export type ReviewDecision = 'commit' | 'fix' | 'abandon';

export const REVIEW_DECISIONS: readonly { id: ReviewDecision; label: string; meaning: string }[] = [
  {
    id: 'commit',
    label: 'Commit the slice',
    meaning: 'It works, and the files you stage hold only the slice.',
  },
  {
    id: 'fix',
    label: 'Fix forward',
    meaning: 'Mostly right: fix the flagged lines in one small step, then review again.',
  },
  {
    id: 'abandon',
    label: 'Abandon the experiment',
    meaning: 'Tangled or broken: go back to the last good commit and start smaller.',
  },
];

export interface StatusFile {
  readonly id: string;
  /** The line as `git status --short` prints it, such as ` M src/list.js` or `?? debug.log`. */
  readonly line: string;
  readonly verdict: FileVerdict;
  readonly why: string;
}

export interface DiffHunk {
  readonly id: string;
  readonly file: string;
  /** Real unified diff lines: `@@ … @@`, `+…`, `-…` and ` context`. */
  readonly lines: readonly string[];
  readonly verdict: HunkVerdict;
  readonly why: string;
}

export interface DiffReviewCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  readonly slice: string;
  /** The files the approved plan said the change would touch. */
  readonly scope: readonly string[];
  readonly acceptance: readonly string[];
  /** What running the app showed, as the learner saw it: the command and its output. */
  readonly run: readonly string[];
  readonly status: readonly StatusFile[];
  readonly hunks: readonly DiffHunk[];
  readonly decision: ReviewDecision;
  readonly decisionWhy: string;
  /** Commit messages to choose from, once the slice is clean. */
  readonly messages: readonly string[];
  readonly messageAnswer: number;
  readonly messageWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "status", "diff", "decision", "message", or a file or hunk id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<DiffReviewCase, 'answerKey' | 'status' | 'hunks'> & {
  readonly status: readonly (readonly [string, FileVerdict, string, string])[];
  readonly hunks: readonly (readonly [string, HunkVerdict, string, readonly string[], string])[];
};

const makeCase = (spec: Spec): DiffReviewCase => {
  const status = spec.status.map(([id, verdict, line, why]) => ({ id, verdict, line, why }));
  const hunks = spec.hunks.map(([id, verdict, file, lines, why]) => ({
    id,
    verdict,
    file,
    lines,
    why,
  }));
  return {
    ...spec,
    status,
    hunks,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Slice: ${spec.slice} Planned files: ${spec.scope.join(', ')}.`,
      `Acceptance: ${spec.acceptance.join(' ')} Run: ${spec.run.join(' | ')}`,
      ...status.map(
        (s) => `Status line "${s.line}" is ${labelOf(FILE_VERDICTS, s.verdict)}: ${s.why}`,
      ),
      ...hunks.map(
        (h) =>
          `Hunk in ${h.file} [${h.lines.join(' | ')}] is ${labelOf(HUNK_VERDICTS, h.verdict)}: ${h.why}`,
      ),
      `Decision: ${labelOf(REVIEW_DECISIONS, spec.decision)} (${spec.decisionWhy})`,
      `Commit message: ${spec.messages[spec.messageAnswer]} (${spec.messageWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'You are about to commit. Read git status and the diff the way a reviewer does, decide what happens to this change, pick the commit message, then rule on what comes up.';

export const DIFF_REVIEW_CASES: readonly DiffReviewCase[] = [
  makeCase({
    id: 'study-timer-pause',
    tier: 1,
    title: 'Study Timer: a Pause button',
    brief: BRIEF,
    project: 'Study Timer, a local page that counts down 25-minute study blocks',
    slice: 'Add a Pause button that stops the countdown and resumes from the same time.',
    scope: ['index.html', 'timer.js'],
    acceptance: [
      'At 18:42, pressing Pause stops the clock at 18:42; pressing it again resumes from 18:42.',
      'Pause does nothing before the timer starts.',
    ],
    run: [
      '$ npm run dev',
      '  Local: http://localhost:5173/',
      '(browser) started, paused at 18:42, waited 10 s: still 18:42',
      '(browser) pressed Pause again: counts down from 18:42',
      '(browser) Pause before Start: nothing happens',
    ],
    status: [
      [
        's1',
        'commit',
        ' M index.html',
        'The button the slice adds; index.html is in the planned files.',
      ],
      ['s2', 'commit', ' M timer.js', 'The pause logic; timer.js is in the planned files.'],
      [
        's3',
        'leftover',
        '?? debug.log',
        'An untracked log from testing. It is not part of the app: never commit logs.',
      ],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'index.html',
        [
          '@@ -9,6 +9,7 @@',
          '   <div id="clock">25:00</div>',
          '   <button id="start" type="button">Start</button>',
          '+  <button id="pause" type="button">Pause</button>',
          ' </main>',
        ],
        'The one button the slice asks for, next to Start.',
      ],
      [
        'h2',
        'ok',
        'timer.js',
        [
          '@@ -31,4 +31,12 @@ function tick() {',
          '+let paused = false;',
          '+',
          "+pauseButton.addEventListener('click', () => {",
          '+  if (!timerId && !paused) return;',
          '+  paused = !paused;',
          '+  paused ? stopTicking() : startTicking(remaining);',
          '+});',
        ],
        'Stops and resumes from `remaining`, and ignores Pause before Start: both checks.',
      ],
    ],
    decision: 'commit',
    decisionWhy:
      'Both checks pass and the diff is only the slice. Stage index.html and timer.js by name and leave debug.log out.',
    messages: [
      'Add Pause button to the study timer',
      'Updated stuff',
      'Added pause and some fixes',
      'WIP',
    ],
    messageAnswer: 0,
    messageWhy:
      'One line, written as a command, saying what now works. “Updated stuff” and “WIP” say nothing; “some fixes” hides what else changed.',
    twist:
      'After the commit, debug.log still shows as untracked in git status every time you check.',
    twistOptions: [
      'Add *.log to .gitignore so Git stops showing it, and commit that on its own.',
      'Commit debug.log so git status is clean.',
      'Run git reset --hard to make it go away.',
      'Ignore it; untracked files do not matter.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A .gitignore rule keeps logs out of every future commit. Committing a log pollutes history, and reset --hard is a destructive “panic button” that does not even remove untracked files.',
    hints: {
      status:
        'Lines starting with M are changed files Git tracks; ?? means a new file Git does not track yet. Compare each with the planned files.',
      diff: 'Read the + lines: do they do exactly what the slice says, no more?',
      decision:
        'You can commit only the right files: git add index.html timer.js. A leftover file does not block the commit.',
    },
  }),
  makeCase({
    id: 'snack-shelf-sort',
    tier: 1,
    title: 'Snack Shelf: sort A to Z',
    brief: BRIEF,
    project: 'Snack Shelf, a local list of snacks you have at home',
    slice: 'Show the snack list sorted A to Z.',
    scope: ['src/list.js', 'src/sort.js'],
    acceptance: [
      'With “Pretzels”, “Apple slices” and “Crackers”, the list shows Apple slices, Crackers, Pretzels.',
      'An empty list still shows “No snacks on the shelf yet.”',
    ],
    run: [
      '$ npm run dev',
      '(browser) list: Apple slices, Crackers, Pretzels',
      '(browser) removed all snacks: “No snacks on the shelf yet.”',
      '(console) no errors',
    ],
    status: [
      ['s1', 'commit', ' M src/list.js', 'The list now uses the sort; in the planned files.'],
      ['s2', 'commit', '?? src/sort.js', 'The new sort helper the plan named.'],
      [
        's3',
        'unsafe',
        '?? notes/passwords.txt',
        'A private notes file with passwords. It must never enter Git, even on a branch.',
      ],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'src/sort.js',
        [
          '@@ -0,0 +1,4 @@',
          '+export function sortByName(snacks) {',
          '+  return [...snacks].sort((a, b) => a.name.localeCompare(b.name));',
          '+}',
        ],
        'A small helper that sorts a copy, so the saved list is untouched.',
      ],
      [
        'h2',
        'scope',
        'src/list.js',
        [
          '@@ -3,14 +3,14 @@',
          '-export function renderList(items) {',
          '-  if (items.length === 0) return showEmpty();',
          '-  for (const item of items) addRow(item);',
          '+export function renderList(snackItems) {',
          '+  if (snackItems.length === 0) return showEmpty();',
          '+  for (const item of sortByName(snackItems)) addRow(item);',
        ],
        'The sort call is right, but renaming items to snackItems is a refactor nobody asked for: it makes the diff harder to read.',
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'The behaviour works, but the rename is outside the plan. Ask for the rename to be undone, review again, then commit without passwords.txt.',
    messages: [
      'Sorting',
      'Sort the snack list A to Z',
      'Sort snacks, rename variables and tidy list.js',
      'fix',
    ],
    messageAnswer: 1,
    messageWhy:
      'Once the rename is gone, the commit does one thing and the message says it. “Sorting” is not a command; the long one describes a bundle.',
    twist: 'The AI replies: “The rename is harmless, it reads better. Shall I keep it?”',
    twistOptions: [
      'Keep it: it is harmless.',
      'Keep the slice to the sort; if the rename is worth it, do it later as its own small commit.',
      'Accept it, but squash everything into one big commit at the end of the week.',
      'Stop using the AI for this project.',
    ],
    twistAnswer: 1,
    twistWhy:
      'Harmless or not, mixing a refactor into a slice makes the diff harder to review and the commit harder to undo. One logical change per commit.',
    hints: {
      s3: 'What is in a file called passwords.txt? Would you want it in the project’s history forever?',
      h2: 'Compare the - and + lines: which differences does sorting actually need?',
      decision: 'Does the diff hold only the slice?',
    },
  }),
  makeCase({
    id: 'bake-sale-total',
    tier: 2,
    title: 'Bake Sale: the order total',
    brief: BRIEF,
    project: 'Bake Sale, a local order form for a school bake sale',
    slice: 'Show the running total under the order list.',
    scope: ['cart.js', 'cart.test.js'],
    acceptance: [
      'Two brownies at 1.50 and one cookie at 0.75 show “Total: 3.75”.',
      'A quantity below zero is still refused, as before.',
    ],
    run: [
      '$ npm test',
      '  ✓ total adds line prices (2 ms)',
      '  Tests: 1 passed, 1 total',
      '(browser) 2 brownies + 1 cookie: Total: 3.75',
      '(browser) typed -2 brownies: Total: 0.75',
    ],
    status: [
      ['s1', 'commit', ' M cart.js', 'Where the total is computed; in the planned files.'],
      ['s2', 'commit', ' M cart.test.js', 'The test for the total; in the planned files.'],
      [
        's3',
        'unrelated',
        ' M package.json',
        'It adds a library the slice never needed. Leave it out, or plan it as its own decision.',
      ],
      [
        's4',
        'unrelated',
        ' M package-lock.json',
        'Changed only because of the new library: it goes wherever package.json goes.',
      ],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'cart.js',
        [
          '@@ -40,3 +40,7 @@ export function renderCart(lines) {',
          '+  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);',
          '+  totalEl.textContent = `Total: ${total.toFixed(2)}`;',
        ],
        'The total itself, as the slice asks.',
      ],
      [
        'h2',
        'breaks',
        'cart.js',
        [
          '@@ -12,7 +16,6 @@ export function setQty(line, qty) {',
          '-  if (qty < 0) return false;',
          '   line.qty = qty;',
          '   return true;',
        ],
        'The guard against negative quantities was removed. The run shows it: -2 brownies now gives a total of 0.75.',
      ],
      [
        'h3',
        'scope',
        'package.json',
        ['@@ -10,6 +10,7 @@', '   "dependencies": {', '+    "lodash": "^4.17.21",', '   }'],
        'A new dependency for one sum that reduce already does. New libraries are a decision, not a side effect.',
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'One precise problem (the removed guard) and one extra (lodash). Ask to restore the check and drop the library, add a test for -2, then review again.',
    messages: [
      'Add lodash and order total',
      'Show running total under the order list',
      'Total',
      'Changed cart.js',
    ],
    messageAnswer: 1,
    messageWhy:
      'After the fix the commit only adds the total. “Changed cart.js” describes the file, not what now works.',
    twist:
      'Your test passed, yet the guard was broken. The AI says: “All tests pass, so it is safe to commit.”',
    twistOptions: [
      'Agree: passing tests mean it works.',
      'Add a test for a negative quantity first, so the broken guard fails the suite, then fix it.',
      'Delete the test file so nothing fails later.',
      'Commit now and fix it next week.',
    ],
    twistAnswer: 1,
    twistWhy:
      'Tests only prove what they check. The run showed the bug; a test for it makes sure it never comes back unnoticed.',
    hints: {
      diff: 'Look for - lines too: what did the change take away?',
    },
  }),
  makeCase({
    id: 'book-club-vote',
    tier: 2,
    title: 'Book Club: one vote each',
    brief: BRIEF,
    project: 'Book Club, a small page where members vote on the next book',
    slice: 'Let each member vote only once per round.',
    scope: ['votes.js', 'votes.test.js'],
    acceptance: [
      'A second vote by the same member is refused with “You have already voted.”',
      'A new round lets everyone vote again.',
    ],
    run: [
      '$ npm test',
      '  ✓ refuses a second vote (3 ms)',
      '  ✓ a new round resets votes (1 ms)',
      '(browser) voted twice as member-2: “You have already voted.”',
    ],
    status: [
      ['s1', 'commit', ' M votes.js', 'The one-vote rule; in the planned files.'],
      ['s2', 'commit', ' M votes.test.js', 'The tests for it; in the planned files.'],
      [
        's3',
        'unsafe',
        ' M config.js',
        'It now holds a hard-coded admin password. Secrets go in an environment variable, never in a commit.',
      ],
      [
        's4',
        'unsafe',
        ' M members.json',
        'Sample members were replaced with what look like real names and email addresses.',
      ],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'votes.js',
        [
          '@@ -18,6 +18,9 @@ export function castVote(round, memberId, bookId) {',
          '+  if (round.voters.has(memberId)) {',
          "+    return { ok: false, message: 'You have already voted.' };",
          '+  }',
          '+  round.voters.add(memberId);',
        ],
        'Exactly the rule the slice asks for.',
      ],
      [
        'h2',
        'unsafe',
        'config.js',
        [
          '@@ -1,3 +1,4 @@',
          ' export const ROUND_LENGTH_DAYS = 14;',
          "+export const ADMIN_PASSWORD = 'clubnight-2026';",
        ],
        'A password in the code is visible to anyone who can read the repository, forever.',
      ],
      [
        'h3',
        'unsafe',
        'members.json',
        [
          '@@ -1,4 +1,4 @@',
          '-  { "id": "member-1", "name": "Sample Reader" },',
          '+  { "id": "member-1", "name": "Maria Lopez", "email": "maria.lopez@mailbox.test" },',
        ],
        'Real-looking personal data replaced the sample data. Keep test data obviously fictional.',
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'The rule itself is right. Remove the password and the personal data, use a placeholder from the environment, then review again before any commit.',
    messages: [
      'Add admin password and voting',
      'Votes',
      'Limit each member to one vote per round',
      'Fixed voting bug',
    ],
    messageAnswer: 2,
    messageWhy:
      'Says the behaviour, as a command. A message must never mention or contain a secret, and “Fixed” is past tense.',
    twist:
      'You find that yesterday the same password was already committed on your experiment branch.',
    twistOptions: [
      'Delete the line in a new commit; that removes it.',
      'Run git push --force to rewrite the history quickly.',
      'Treat it as leaked: change the password, remove it in a new commit, and ask for help before rewriting any history.',
      'Leave it: it is only a branch.',
    ],
    twistAnswer: 2,
    twistWhy:
      'Anything committed stays in history even after a new commit deletes it, so the password must be changed. Rewriting history with force is not a casual fix: get help first.',
  }),
  makeCase({
    id: 'snack-shelf-filter',
    tier: 3,
    title: 'Snack Shelf: the filter experiment',
    brief: BRIEF,
    project: 'Snack Shelf, on the branch experiment/snack-filter',
    slice: 'Add a filter box: typing narrows the snack list by name.',
    scope: ['src/snackListView.js', 'src/snackFilter.js'],
    acceptance: [
      'Typing “app” with Apple slices and Pretzels shows Apple slices only; clearing shows both.',
      'An empty list still shows “No snacks on the shelf yet.”',
    ],
    run: [
      '$ git branch --show-current',
      '  experiment/snack-filter',
      '$ npm run dev',
      '(browser) typed “app”: Apple slices',
      '(browser) cleared: Apple slices, Pretzels',
      '(browser) removed all snacks: a blank area, no message',
    ],
    status: [
      ['s1', 'commit', ' M src/snackListView.js', 'The filter input; in the planned files.'],
      ['s2', 'commit', '?? src/snackFilter.js', 'The matching helper; in the planned files.'],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'src/snackFilter.js',
        [
          '@@ -0,0 +1,4 @@',
          '+export function matches(snack, text) {',
          '+  return snack.name.toLowerCase().includes(text.trim().toLowerCase());',
          '+}',
        ],
        'The matching the slice asks for.',
      ],
      [
        'h2',
        'ok',
        'src/snackListView.js',
        [
          '@@ -5,3 +5,6 @@',
          "+  const filter = el('input', { type: 'search', placeholder: 'Filter snacks' });",
          "+  filter.addEventListener('input', () => render(filter.value));",
        ],
        'The filter box, wired to the list.',
      ],
      [
        'h3',
        'breaks',
        'src/snackListView.js',
        [
          '@@ -18,8 +21,6 @@ function render(text) {',
          '-  if (snacks.length === 0) {',
          '-    return showEmpty();',
          '-  }',
          '   list.replaceChildren(...snacks.filter((s) => matches(s, text)).map(row));',
        ],
        'The empty-state branch was removed: that is why the empty list now shows a blank area.',
      ],
    ],
    decision: 'fix',
    decisionWhy:
      'The filter works and the files are right; one known line broke the empty state. On the experiment branch, fix forward in one small step and run both checks again.',
    messages: [
      'Add snack name filter',
      'Filter (broken empty state)',
      'Add filter and remove empty check',
      'Experiment',
    ],
    messageAnswer: 0,
    messageWhy:
      'After the fix the commit adds the filter and nothing else is broken, so the message names the feature. Never commit with a known break.',
    twist:
      'The fix forward brought the empty message back, but now the filter ignores capital letters in what you type and two other screens fail to load.',
    twistOptions: [
      'Keep patching on the branch until it works.',
      'Run git reset --hard on main to start clean.',
      'Abandon the experiment: switch back to main, where the last good commit still works, and plan a smaller filter slice.',
      'Merge it into main and fix it there.',
    ],
    twistAnswer: 2,
    twistWhy:
      'When each fix breaks something else, the change is tangled. The branch kept main safe, so walk away from the experiment without any destructive command and start smaller.',
  }),
  makeCase({
    id: 'gym-classes-full',
    tier: 3,
    title: 'Gym Classes: show “Full”',
    brief: BRIEF,
    project: 'Gym Classes, a local timetable of fitness classes, on experiment/full-label',
    slice: 'Show “Full” on classes with no places left.',
    scope: ['classes.js'],
    acceptance: [
      'A class with 0 of 12 places left shows “Full” and no Book button.',
      'A class with places left still shows Book.',
    ],
    run: [
      '$ git diff --stat',
      ' api.js          |   2 +-',
      ' classes.js      |  14 +-',
      ' package.json    |   3 +-',
      ' styles.css      | 412 +++++++-------',
      ' 4 files changed, 220 insertions(+), 211 deletions(-)',
      '(browser) Yoga, 0 places: Full',
      '(console) Failed to fetch https://api.gym-example.com/classes',
    ],
    status: [
      ['s1', 'commit', ' M classes.js', 'The Full label; the only planned file.'],
      [
        's2',
        'unrelated',
        ' M styles.css',
        'Every line reformatted: a restyle nobody asked for, and it buries the real change.',
      ],
      [
        's3',
        'unrelated',
        ' M package.json',
        'A formatter was added as a dependency to restyle the CSS.',
      ],
      [
        's4',
        'unrelated',
        ' M api.js',
        'The data address was changed, which is outside the slice and broke loading.',
      ],
    ],
    hunks: [
      [
        'h1',
        'ok',
        'classes.js',
        [
          '@@ -27,5 +27,9 @@ function classRow(item) {',
          '+  if (item.placesLeft === 0) {',
          "+    return row(item.name, tag('Full'));",
          '+  }',
          "   return row(item.name, button('Book'));",
        ],
        'The label the slice asks for.',
      ],
      [
        'h2',
        'scope',
        'styles.css',
        [
          '@@ -1,412 +1,401 @@',
          '-.timetable{display:grid;gap:8px}',
          '+.timetable {',
          '+  display: grid;',
          '+  gap: 8px;',
          '+}',
          '(… 400 more lines)',
        ],
        'A whole-file reformat: nothing changes for the user, and the real change is lost in it.',
      ],
      [
        'h3',
        'breaks',
        'api.js',
        [
          '@@ -1,2 +1,2 @@',
          "-const BASE_URL = '/sample-data';",
          "+const BASE_URL = 'https://api.gym-example.com';",
        ],
        'It now points at a live service instead of the sample data, and the console shows it failing.',
      ],
    ],
    decision: 'abandon',
    decisionWhy:
      'Four files for a one-file slice, a 400-line restyle and a broken data source: too tangled to fix forward. Leave the branch, return to the last good commit, and redo only the Full label.',
    messages: [
      'Show Full on classes with no places left',
      'Big update',
      'Reformat CSS, add Full label and switch API',
      'Full label wip',
    ],
    messageAnswer: 0,
    messageWhy:
      'Redone as one small slice, the commit does one thing: the message says what the user now sees.',
    twist:
      'A friend suggests: “Just run git reset --hard and git push --force on main, it is faster.”',
    twistOptions: [
      'Do it: it is the quickest way back.',
      'Only run git push --force, to keep the local changes.',
      'No: main is untouched because the work was on a branch. Switch back to main and start the smaller slice there; delete the experiment branch later if it is no use.',
      'Merge the branch first, then reset.',
    ],
    twistAnswer: 2,
    twistWhy:
      'Destructive reset and force push rewrite history and can lose work, and they are not needed: the branch already kept main safe.',
  }),
];

/** Own-project fields of the Diff Reviewer, kept when starting a new case. */
export const DIFF_REVIEW_OWN_FIELDS = [
  'scope',
  'status',
  'text',
  'notes',
  'verdict',
  'message',
  'result',
];
