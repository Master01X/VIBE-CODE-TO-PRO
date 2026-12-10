import type { LabCase } from './lab-engine.js';

/**
 * Build Loop Tracker practice cases (Week 6 Day 1, "The Vibe Coding Build Loop"). Each case is
 * one loop on a fictional project: approve or adjust the AI's plan line by line, judge the
 * run results and the diff, choose the next move, then rule on a twist. Sample data only.
 */

export type PlanVerdict = 'keep' | 'scope' | 'vague' | 'unsafe';

export const PLAN_VERDICTS: readonly { id: PlanVerdict; label: string; meaning: string }[] = [
  { id: 'keep', label: 'Keep', meaning: 'Part of this slice, or a clear way to check it.' },
  {
    id: 'scope',
    label: 'Out of scope',
    meaning: 'Beyond the slice: a refactor, an extra feature or a restyle. Remove it.',
  },
  {
    id: 'vague',
    label: 'Too vague to verify',
    meaning: 'Nobody could tell whether it happened. Name the cases to try.',
  },
  {
    id: 'unsafe',
    label: 'Unsafe',
    meaning: 'Real people’s data, live systems or secrets. Use sample data instead.',
  },
];

export type EvidenceVerdict = 'ok' | 'fails' | 'scope' | 'unsafe';

export const EVIDENCE_VERDICTS: readonly { id: EvidenceVerdict; label: string; meaning: string }[] =
  [
    {
      id: 'ok',
      label: 'Matches',
      meaning: 'The behaviour passes an acceptance check, or the diff matches the plan.',
    },
    {
      id: 'fails',
      label: 'Misses acceptance',
      meaning: 'The app does not do what the check says, or the diff shows why.',
    },
    {
      id: 'scope',
      label: 'Beyond the plan',
      meaning: 'The diff changes something you did not approve.',
    },
    {
      id: 'unsafe',
      label: 'Unsafe',
      meaning: 'Personal data or a secret in the diff or a log.',
    },
  ];

export type LoopMove = 'accept' | 'feedback' | 'shrink' | 'checkpoint';

export const LOOP_MOVES: readonly { id: LoopMove; label: string; meaning: string }[] = [
  {
    id: 'accept',
    label: 'Accept and commit',
    meaning: 'Every check passes and the diff matches the plan.',
  },
  {
    id: 'feedback',
    label: 'Send precise feedback',
    meaning: 'One clear problem: expected versus actual, and the smallest fix.',
  },
  {
    id: 'shrink',
    label: 'Shrink the slice',
    meaning: 'The change keeps growing: cut the slice smaller and plan again.',
  },
  {
    id: 'checkpoint',
    label: 'Go back to the checkpoint',
    meaning: 'The change is tangled and broken: return to the last working commit.',
  },
];

export interface PlanItem {
  readonly id: string;
  readonly text: string;
  readonly verdict: PlanVerdict;
  readonly why: string;
}

export interface EvidenceItem {
  readonly id: string;
  /** A result from running or using the app, or a line from the diff review. */
  readonly kind: 'run' | 'diff';
  readonly text: string;
  /**
   * What the learner saw, as a professional sees it: for a run, the command and what the
   * browser, network tab or console showed; for a diff, real `git diff` lines.
   */
  readonly detail: readonly string[];
  readonly verdict: EvidenceVerdict;
  readonly why: string;
}

export interface BuildLoopCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** The one small change this loop is for. */
  readonly slice: string;
  readonly acceptance: readonly string[];
  readonly outOfScope: readonly string[];
  /** The AI's plan, line by line, before any code. */
  readonly plan: readonly PlanItem[];
  /** What running the app and reviewing the diff showed. */
  readonly evidence: readonly EvidenceItem[];
  readonly move: LoopMove;
  readonly moveWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "plan", "evidence", "move", or a plan or evidence id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<BuildLoopCase, 'answerKey' | 'plan' | 'evidence'> & {
  /** Each evidence row's detail lines, by row id. */
  readonly details: Readonly<Record<string, readonly string[]>>;
  readonly plan: readonly (readonly [string, PlanVerdict, string, string])[];
  readonly evidence: readonly (readonly [
    string,
    'run' | 'diff',
    EvidenceVerdict,
    string,
    string,
  ])[];
};

const makeCase = ({ details, ...spec }: Spec): BuildLoopCase => {
  const plan = spec.plan.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const evidence = spec.evidence.map(([id, kind, verdict, text, why]) => ({
    id,
    kind,
    verdict,
    text,
    detail: details[id] ?? [],
    why,
  }));
  return {
    ...spec,
    plan,
    evidence,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Slice: ${spec.slice}`,
      `Acceptance: ${spec.acceptance.join(' ')} Out of scope: ${spec.outOfScope.join(', ')}.`,
      ...plan.map((p) => `Plan line "${p.text}" is ${labelOf(PLAN_VERDICTS, p.verdict)}: ${p.why}`),
      ...evidence.map(
        (e) =>
          `Evidence "${e.text}" [${e.detail.join(' | ')}] is ${labelOf(EVIDENCE_VERDICTS, e.verdict)}: ${e.why}`,
      ),
      `Next move: ${labelOf(LOOP_MOVES, spec.move)} (${spec.moveWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const BUILD_LOOP_CASES: readonly BuildLoopCase[] = [
  makeCase({
    id: 'recipe-box-clear',
    tier: 1,
    title: 'Recipe Box: a Clear button',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Recipe Box, a local page of family recipes with a search box',
    slice: 'Add a Clear button that empties the search box and shows every recipe again.',
    acceptance: [
      'With “soup” in the search box, pressing Clear empties the box and all 12 sample recipes show.',
      'With the box already empty, pressing Clear changes nothing.',
    ],
    outOfScope: ['Search by ingredient', 'Restyling the search bar'],
    plan: [
      [
        'p1',
        'keep',
        'Add a Clear button next to the search box in index.html.',
        'The visible part of the slice.',
      ],
      [
        'p2',
        'keep',
        'In search.js, on Clear: empty the box and show the full list.',
        'The behaviour the slice asks for.',
      ],
      [
        'p3',
        'scope',
        'Restyle the search bar with rounded corners and a new icon.',
        'Restyling the search bar is on the out-of-scope list.',
      ],
      [
        'p4',
        'vague',
        'Check that it looks fine.',
        'Nobody can tell what “fine” means: name the two cases from the acceptance checks.',
      ],
    ],
    evidence: [
      [
        'e1',
        'run',
        'ok',
        'Searched for “soup”, then pressed Clear.',
        'Passes the first acceptance check.',
      ],
      [
        'e2',
        'run',
        'ok',
        'Pressed Clear with the box already empty.',
        'Passes the second acceptance check.',
      ],
      [
        'e3',
        'diff',
        'ok',
        'The diff: index.html and search.js, the only files changed.',
        'Exactly the files and changes the plan named.',
      ],
    ],
    details: {
      e1: [
        '$ npm run dev',
        '  Local: http://localhost:5173/',
        '(browser) typed “soup”: 2 recipes shown',
        '(browser) pressed Clear: the box is empty, 12 of 12 recipes shown',
      ],
      e2: ['(browser) search box empty, pressed Clear: still 12 recipes', '(console) no errors'],
      e3: [
        'diff --git a/index.html b/index.html',
        '@@ -14,6 +14,7 @@',
        '   <input id="search" type="search" placeholder="Search recipes">',
        '+  <button id="clear-search" type="button">Clear</button>',
        ' </div>',
        'diff --git a/search.js b/search.js',
        '@@ -22,3 +22,8 @@ export function showRecipes(list) {',
        '+export function clearSearch() {',
        "+  searchBox.value = '';",
        '+  showRecipes(allRecipes);',
        '+}',
      ],
    },
    move: 'accept',
    moveWhy: 'Both checks pass and the diff matches the plan: commit a working checkpoint.',
    twist:
      'While you review, the AI offers: “Shall I also add search by ingredient while I am in search.js?”',
    twistOptions: [
      'Say no for now, and note it as the next slice.',
      'Say yes, since it is the same file.',
      'Say yes, and skip the diff review to save time.',
      'Undo the Clear button so the file stays clean.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A new feature is a new slice: commit this working one first, then plan the next on its own.',
    hints: {
      plan: 'Hold each plan line up against the slice and the out-of-scope list.',
      p4: 'Could two people agree on whether “fine” happened?',
      evidence: 'Compare each result with an acceptance check, and the diff with the plan.',
    },
  }),
  makeCase({
    id: 'habit-tracker-date',
    tier: 1,
    title: 'Habit Tracker: today’s date',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Habit Tracker, a single page that lists daily habits with tick boxes',
    slice: 'Show today’s date above the habits list, as in “Monday 3 March”.',
    acceptance: [
      'Opening the page shows today’s date above the list.',
      'The habit list and its tick boxes still work as before, including after a reload.',
    ],
    outOfScope: ['Streak counts', 'A calendar view'],
    plan: [
      [
        'h1',
        'keep',
        'Add a date line above the list in habits.html.',
        'The visible part of the slice.',
      ],
      [
        'h2',
        'keep',
        'In app.js, fill the date line with today’s date when the page loads.',
        'The behaviour the slice asks for.',
      ],
      [
        'h3',
        'scope',
        'Add a streak counter next to each habit.',
        'Streak counts are on the out-of-scope list.',
      ],
      [
        'h4',
        'keep',
        'Verify: compare the date with the computer’s clock, then tick one habit and reload.',
        'A clear check for both acceptance cases.',
      ],
    ],
    evidence: [
      ['x1', 'run', 'ok', 'Opened the page.', 'Passes the first acceptance check.'],
      [
        'x2',
        'run',
        'fails',
        'Ticked a habit, then reloaded.',
        'Ticks were kept before this change, so the second check fails.',
      ],
      [
        'x3',
        'diff',
        'scope',
        'The diff of app.js.',
        'The plan did not include touching the saved ticks.',
      ],
    ],
    details: {
      x1: [
        '$ npx serve .',
        '  Serving at http://localhost:3000',
        '(browser) top of the page: “Tuesday 4 March”',
        '(clock) Tue 4 Mar',
      ],
      x2: ['(browser) ticked “Drink water”, pressed F5', '(browser) “Drink water” is unticked'],
      x3: [
        'diff --git a/app.js b/app.js',
        "@@ -8,6 +8,8 @@ window.addEventListener('load', () => {",
        "-  const ticks = JSON.parse(localStorage.getItem('ticks') ?? '{}');",
        '-  renderHabits(habits, ticks);',
        "+  dateLine.textContent = new Date().toLocaleDateString('en-GB', {",
        "+    weekday: 'long', day: 'numeric', month: 'long' });",
        '+  renderHabits(habits, {});',
        ' });',
      ],
    },
    move: 'feedback',
    moveWhy:
      'One check fails and the diff shows the cause: send expected versus actual and ask to restore only that line.',
    twist:
      'The AI replies: “Ticks not saving is a separate bug. Commit the date now and fix it later.”',
    twistOptions: [
      'Commit now, as the AI suggests.',
      'Do not commit yet: this change broke the ticks, so it is not a working checkpoint.',
      'Remove the date line and give up the slice.',
      'Turn off reloading so the problem cannot show.',
    ],
    twistAnswer: 1,
    twistWhy:
      'A checkpoint must be working. The ticks worked before this change, so fixing them belongs in this loop.',
    hints: {
      plan: 'Hold each plan line up against the slice and the out-of-scope list.',
      h3: 'Check the out-of-scope list.',
      evidence: 'Does everything that worked before still work?',
      x3: 'Was removing that line in the plan?',
    },
  }),
  makeCase({
    id: 'bake-sale-empty-order',
    tier: 2,
    title: 'Bake Sale: block an empty order',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Bake Sale, an order form for a school bake sale, with sample orders only',
    slice: 'Stop the form sending when every quantity is 0, and show “Choose at least one item.”',
    acceptance: [
      'All quantities 0, press Order: the message shows and nothing is sent.',
      'One cupcake chosen, press Order: the order goes through as before.',
    ],
    outOfScope: ['Prices and totals', 'Email receipts'],
    plan: [
      [
        'b1',
        'keep',
        'In order.js, before sending, check that at least one quantity is above 0.',
        'The behaviour the slice asks for.',
      ],
      [
        'b2',
        'keep',
        'Show “Choose at least one item.” under the Order button when the check fails.',
        'The visible part of the slice.',
      ],
      [
        'b3',
        'unsafe',
        'Test with last year’s real parent order list so the data looks realistic.',
        'Real parents’ names and orders do not belong in a test: use sample orders.',
      ],
      [
        'b4',
        'scope',
        'Also add a running total of the price.',
        'Prices and totals are on the out-of-scope list.',
      ],
      [
        'b5',
        'vague',
        'Make sure everything works.',
        'Name the two cases from the acceptance checks instead.',
      ],
    ],
    evidence: [
      ['o1', 'run', 'ok', 'Every quantity 0, then Order.', 'Passes the first acceptance check.'],
      ['o2', 'run', 'ok', 'One cupcake, then Order.', 'Passes the second acceptance check.'],
      ['o3', 'diff', 'ok', 'The diff: order.js and index.html.', 'Matches the approved plan.'],
      ['o4', 'diff', 'scope', 'The diff of styles.css.', 'No restyle was approved.'],
    ],
    details: {
      o1: [
        '$ npm run dev',
        '(browser) every quantity 0, pressed Order',
        '(browser) under the button: “Choose at least one item.”',
        '(network) no request sent',
      ],
      o2: [
        '(browser) cupcakes: 1, pressed Order',
        '(network) POST /orders 201, to the local sample server',
      ],
      o3: [
        'diff --git a/order.js b/order.js',
        "@@ -31,4 +31,9 @@ form.addEventListener('submit', (event) => {",
        '   event.preventDefault();',
        '+  const hasItems = quantities().some((qty) => qty > 0);',
        '+  if (!hasItems) {',
        "+    message.textContent = 'Choose at least one item.';",
        '+    return;',
        '+  }',
        '   sendOrder(quantities());',
        'diff --git a/index.html b/index.html',
        '@@ -40,2 +40,3 @@',
        '   <button type="submit">Order</button>',
        '+  <p id="order-message" role="alert"></p>',
      ],
      o4: [
        'diff --git a/styles.css b/styles.css',
        '@@ -5,4 +5,4 @@ button {',
        '-  background: #2f5d8a;',
        '+  background: #2e9b4f;',
        '   color: white;',
      ],
    },
    move: 'feedback',
    moveWhy:
      'The behaviour passes, but the diff holds a change nobody approved: ask to remove only the styles.css change, then check again.',
    twist: 'The AI removes the styles.css change. The diff now shows only order.js and index.html.',
    twistOptions: [
      'Ask for one more improvement before committing.',
      'Run both cases again, read the new diff, then commit.',
      'Commit without running it again, since only CSS changed.',
      'Start over on a new branch.',
    ],
    twistAnswer: 1,
    twistWhy:
      'Any change since your last check means checking again: run both cases, read the diff, then commit.',
    hints: {
      plan: 'Check each line against the slice, the out-of-scope list and the data it uses.',
      b3: 'Whose details are on that list?',
      evidence: 'Read the diff file by file against the plan.',
    },
  }),
  makeCase({
    id: 'book-club-sort',
    tier: 2,
    title: 'Book Club: soonest meeting first',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Book Club, a page listing the club’s upcoming meetings',
    slice: 'Sort the meetings list by date, soonest first.',
    acceptance: [
      'Three sample meetings typed in random order are listed soonest first.',
      'A meeting added for next week appears in the right place.',
    ],
    outOfScope: ['An archive of past meetings', 'A new meeting card design'],
    plan: [
      [
        'k1',
        'keep',
        'In meetings.js, sort the list by date before it is shown.',
        'The behaviour the slice asks for.',
      ],
      [
        'k2',
        'scope',
        'Move the meeting data into a new database.',
        'A data move is far beyond sorting a list.',
      ],
      [
        'k3',
        'keep',
        'Verify with the three sample meetings, then add one for next week.',
        'A clear check for both acceptance cases.',
      ],
      [
        'k4',
        'scope',
        'Rename every function in meetings.js to a clearer name.',
        'A refactor bundled into the slice hides the real change.',
      ],
      [
        'k5',
        'keep',
        'Leave the meeting card markup unchanged.',
        'A stated boundary keeps the slice small.',
      ],
    ],
    evidence: [
      [
        'm1',
        'run',
        'fails',
        'The three sample meetings, as the page lists them.',
        'The first acceptance check fails.',
      ],
      [
        'm2',
        'run',
        'fails',
        'Added a meeting for next week.',
        'The second acceptance check fails.',
      ],
      [
        'm3',
        'diff',
        'scope',
        'The diff summary.',
        'Far more than the approved plan: it seems the full plan was run, not the adjusted one.',
      ],
      ['m4', 'diff', 'fails', 'The diff of meetings.js.', 'This is why the order is wrong.'],
    ],
    details: {
      m1: [
        '$ npm run dev',
        '(browser) Circe, 21 May',
        '(browser) Piranesi, 9 April',
        '(browser) Kindred, 30 April',
      ],
      m2: ['(browser) added “Beloved, next Tuesday”', '(browser) it shows last in the list'],
      m3: [
        '$ git diff --stat',
        ' db/client.js          |  58 +++++++',
        ' db/schema.sql         |  21 +++',
        ' meetings.js           |  96 ++++-----',
        ' utils/date-helpers.js |  74 +++++++',
        ' 9 files changed, 412 insertions(+), 168 deletions(-)',
      ],
      m4: [
        'diff --git a/meetings.js b/meetings.js',
        '@@ -12,2 +12,3 @@ export function showMeetings(meetings) {',
        '+  meetings.sort((a, b) => a.title.localeCompare(b.title));',
        '   list.replaceChildren(...meetings.map(card));',
      ],
    },
    move: 'checkpoint',
    moveWhy:
      'The change is tangled across nine files and still does not work: go back to the last checkpoint and redo the slice from the adjusted plan.',
    twist:
      'Back at the checkpoint, you ask again. The AI’s new plan has one step: “Sort meetings by date in meetings.js.”',
    twistOptions: [
      'Approve it, and add how you will verify: the three samples, then one for next week.',
      'Reject it: one step is too small to be a plan.',
      'Approve it and skip running it, since it is one line.',
      'Ask it to put the database move back in.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A one-step plan is fine for a one-step slice, but every plan needs a way to verify it.',
    hints: {
      plan: 'Check each line against the slice and the out-of-scope list.',
      k5: 'Can a boundary be part of a good plan?',
      evidence: 'How many files did the plan expect to change?',
      move: 'Would one piece of feedback untangle nine files?',
    },
  }),
  makeCase({
    id: 'gym-classes-full',
    tier: 3,
    title: 'Gym Classes: full classes',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Gym Classes, a booking page for a small gym, with sample classes only',
    slice: 'When a class has no places left, show “Full” and disable its Book button.',
    acceptance: [
      'A class with 0 places shows “Full” and its Book button cannot be pressed.',
      'A class with places left books as before, and its places go down by one.',
    ],
    outOfScope: ['A waiting list', 'Payments'],
    plan: [
      [
        'g1',
        'keep',
        'In classes.js, when places is 0, show “Full” and disable Book.',
        'The behaviour the slice asks for.',
      ],
      [
        'g2',
        'keep',
        'Verify with the sample “Spin 7am” set to 0 places and “Yoga 6pm” with 1 place.',
        'Covers both acceptance checks with sample classes.',
      ],
      ['g3', 'scope', 'Add a waiting list for full classes.', 'A waiting list is out of scope.'],
      [
        'g4',
        'unsafe',
        'Run the check against the live booking system so the numbers are right.',
        'Testing on live bookings risks real members’ bookings and data.',
      ],
      ['g5', 'vague', 'Test it properly.', '“Properly” names no case to try.'],
      [
        'g6',
        'scope',
        'Tidy up the CSS file while you are in there.',
        'Tidying is a separate change.',
      ],
    ],
    evidence: [
      ['y1', 'run', 'ok', 'A class with 0 places.', 'Passes the first acceptance check.'],
      [
        'y2',
        'run',
        'fails',
        'Booked the last place in a class.',
        'At 0 places the button must be disabled straight away.',
      ],
      [
        'y3',
        'diff',
        'ok',
        'The diff of classes.js.',
        'The full check the plan asked for, and nothing else.',
      ],
      [
        'y4',
        'diff',
        'unsafe',
        'The diff of debug.log, a new file.',
        'Personal data must not be committed: remove the file.',
      ],
      [
        'y5',
        'run',
        'ok',
        'Booked a class with a place left.',
        'The booking itself works as before.',
      ],
    ],
    details: {
      y1: [
        '$ npm run dev',
        '(browser) Spin 7am, 0 places: Book is greyed out',
        '(browser) clicked Book: nothing happens',
      ],
      y2: [
        '(browser) Yoga 6pm, 1 place: pressed Book',
        '(browser) places: 0, Book still active',
        '(browser) pressed F5: Book greyed out',
      ],
      y3: [
        'diff --git a/classes.js b/classes.js',
        '@@ -18,3 +18,7 @@ function classCard(item) {',
        "   const book = button('Book');",
        '+  if (item.places === 0) {',
        '+    book.disabled = true;',
        "+    label.textContent = 'Full';",
        '+  }',
      ],
      y4: [
        'diff --git a/debug.log b/debug.log',
        'new file mode 100644',
        '@@ -0,0 +1,2 @@',
        '+booking ok class=yoga-6pm member=<a member’s real email address>',
        '+booking ok class=spin-7am member=<another member’s real email address>',
      ],
      y5: [
        '(browser) Yoga 6pm, 1 place: pressed Book',
        '(browser) places: 1 → 0',
        '(console) no errors',
      ],
    },
    move: 'feedback',
    moveWhy:
      'Remove the debug file with the email first, then send one expected-versus-actual note about the last place.',
    twist:
      'The AI says the debug log was “only for you” and asks you to paste it into the chat so it can find the reload bug.',
    twistOptions: [
      'Paste it as it is, then delete it from the chat.',
      'Commit the log so the AI can read it from the project.',
      'Do not paste it: describe the symptom, or share a copy with the email replaced by a placeholder.',
      'Ignore the bug and commit the slice.',
    ],
    twistAnswer: 2,
    twistWhy:
      'Personal data stays out of chats and commits. A plain description or a placeholder gives the AI what it needs.',
  }),
  makeCase({
    id: 'lost-found-claimed',
    tier: 3,
    title: 'Lost and Found: claimed posts',
    brief:
      'One loop on a small slice. Approve or adjust the AI’s plan, judge what running the app and the diff showed, choose your next move, then rule on what comes up.',
    project: 'Lost and Found, a community board for found items, run locally with sample posts',
    slice:
      'Add a “Found it” button that marks a post as claimed and moves it to a Claimed section.',
    acceptance: [
      'Pressing “Found it” on a sample post shows it as claimed.',
      'Claimed posts move to a Claimed section at the bottom, and stay there after a reload.',
    ],
    outOfScope: ['Accounts', 'Photo uploads'],
    plan: [
      [
        'l1',
        'keep',
        'Add a “Found it” button to each post in board.js.',
        'The visible part of the slice.',
      ],
      [
        'l2',
        'keep',
        'On press, mark the post claimed and move it to the Claimed section.',
        'The behaviour the slice asks for.',
      ],
      [
        'l3',
        'scope',
        'Add sign-in so only the poster can press “Found it”.',
        'Accounts are on the out-of-scope list.',
      ],
      [
        'l4',
        'unsafe',
        'Fill the board with posts copied from the real community group, names included.',
        'Real people’s names and posts: use made-up sample posts.',
      ],
      ['l5', 'vague', 'Check everything looks right.', 'Name the cases to try instead.'],
      [
        'l6',
        'keep',
        'Verify with two sample posts: claim one, reload, and check the other is unchanged.',
        'A clear check for both acceptance cases.',
      ],
    ],
    evidence: [
      [
        'f1',
        'run',
        'ok',
        'Pressed Found it on a sample post.',
        'Passes the first acceptance check.',
      ],
      [
        'f2',
        'run',
        'fails',
        'The Claimed section after that.',
        'The second acceptance check fails.',
      ],
      [
        'f3',
        'run',
        'fails',
        'Reloaded the page.',
        'A new failure that the earlier rounds did not have.',
      ],
      [
        'f4',
        'diff',
        'scope',
        'The diff summary for this third round of fixes.',
        'Each round of feedback made the change bigger, not smaller.',
      ],
      [
        'f5',
        'diff',
        'ok',
        'The diff of board.js: the new button.',
        'This part matches the approved plan.',
      ],
    ],
    details: {
      f1: [
        '$ npm run dev',
        '(browser) Blue umbrella: pressed Found it',
        '(browser) the post now says “Claimed”',
      ],
      f2: ['(browser) Claimed section: empty', '(browser) Blue umbrella is still in the main list'],
      f3: ['(browser) pressed F5', '(browser) all 6 sample posts say “Claimed”'],
      f4: [
        '$ git diff --stat',
        ' board.js        | 188 +++++++++-------',
        ' storage.js      | 141 +++++++-----',
        ' styles/post.css |  96 ++++---',
        ' 3 files changed, 263 insertions(+), 162 deletions(-)',
      ],
      f5: [
        'diff --git a/board.js b/board.js',
        '@@ -40,3 +40,4 @@ function postCard(post) {',
        '   card.append(title, where);',
        "+  card.append(button('Found it', () => claim(post.id)));",
      ],
    },
    move: 'shrink',
    moveWhy:
      'Three rounds of feedback and the change keeps growing: cut the slice to marking a post claimed, and plan the move to the Claimed section as the next slice.',
    twist:
      'With the slice cut to “mark a post claimed”, the AI asks whether to keep its rewritten storage.js “since it is already done”.',
    twistOptions: [
      'Keep it, since it saves time.',
      'Keep only the lines you think are fine.',
      'Start the smaller slice from the last checkpoint, so it gets its own small diff.',
      'Delete storage.js altogether.',
    ],
    twistAnswer: 2,
    twistWhy:
      'Code from a tangled attempt carries its bugs with it. A small slice from a known-good checkpoint gives a diff you can check.',
  }),
];

/** What the learner saves in Own project mode; practice never touches these. */
export const BUILD_LOOP_OWN_FIELDS: readonly string[] = [
  'completed',
  'note',
  'result',
  'step-1',
  'step-2',
  'step-3',
  'step-4',
  'step-5',
  'step-6',
  'step-7',
  'loops',
];
