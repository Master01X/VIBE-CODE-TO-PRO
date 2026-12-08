import type { LabCase } from './lab-engine.js';

/** The seven parts of a prompt, in the lesson's order and with the tool's own field names. */
export type PromptPart =
  'role' | 'context' | 'task' | 'constraints' | 'examples' | 'acceptance' | 'format';

export const PROMPT_PARTS: readonly { id: PromptPart; label: string; meaning: string }[] = [
  {
    id: 'role',
    label: 'Role and goal',
    meaning: 'Who the AI should act as, and the outcome wanted.',
  },
  {
    id: 'context',
    label: 'Context',
    meaning: 'Files, stack, patterns and background the task depends on.',
  },
  { id: 'task', label: 'Task', meaning: 'One specific, scoped request.' },
  {
    id: 'constraints',
    label: 'Constraints',
    meaning: 'What to use, what not to touch, what to avoid.',
  },
  {
    id: 'examples',
    label: 'Examples',
    meaning: 'Real snippets, paths or naming from the project.',
  },
  { id: 'acceptance', label: 'Acceptance', meaning: 'Observable checks that say when it is done.' },
  { id: 'format', label: 'Output format', meaning: 'How the answer should be delivered.' },
];

/** What a sentence of a prompt is: one of the seven parts, or something that should go. */
export type FragmentKind = PromptPart | 'unsafe' | 'filler';

export const FRAGMENT_KINDS: readonly { id: FragmentKind; label: string; meaning: string }[] = [
  ...PROMPT_PARTS,
  {
    id: 'unsafe',
    label: 'Unsafe: redact',
    meaning:
      'Shares a secret or someone’s personal data. Replace it with a placeholder or made-up data.',
  },
  {
    id: 'filler',
    label: 'Filler',
    meaning: 'Flattery, pressure or “magic words”: nothing the AI can use.',
  },
];

export interface PromptFragment {
  readonly id: string;
  readonly text: string;
  readonly kind: FragmentKind;
  /** Shown once the row is right (or revealed). */
  readonly why: string;
}

export interface PartFix {
  readonly id: string;
  readonly part: PromptPart;
  /** The weak fragment this fix replaces; absent when the part is missing from the prompt. */
  readonly fragmentId?: string;
  /** Three possible rewrites; exactly one is the best. */
  readonly options: readonly string[];
  readonly answer: number;
  readonly why: string;
}

export interface AnatomyCase extends LabCase {
  readonly twist: string;
  /** Whose prompt it is and what they want. */
  readonly author: { readonly name: string; readonly project: string };
  readonly want: string;
  /** The prompt as written, sentence by sentence, in order. */
  readonly fragments: readonly PromptFragment[];
  readonly fixes: readonly PartFix[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "parts", "fixes", fragment id or fix id: level 1 shown, level 2 counted, 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<AnatomyCase, 'answerKey' | 'fragments' | 'fixes'> & {
  readonly fragments: readonly (readonly [string, FragmentKind, string, string])[];
  readonly fixes: readonly (readonly [
    string,
    PromptPart,
    string | null,
    readonly string[],
    number,
    string,
  ])[];
};

const makeCase = (spec: Spec): AnatomyCase => {
  const fragments = spec.fragments.map(([id, kind, text, why]) => ({ id, kind, text, why }));
  const fixes = spec.fixes.map(([id, part, fragmentId, options, answer, why]) => ({
    id,
    part,
    ...(fragmentId && { fragmentId }),
    options,
    answer,
    why,
  }));
  return {
    ...spec,
    fragments,
    fixes,
    answerKey: [
      `Case: ${spec.title}. ${spec.author.name}, ${spec.author.project}. Wants: ${spec.want}`,
      ...fragments.map(
        (f) => `Sentence "${f.text}" is ${labelOf(FRAGMENT_KINDS, f.kind)}: ${f.why}`,
      ),
      ...fixes.map(
        (fix) =>
          `${labelOf(PROMPT_PARTS, fix.part)} ${fix.fragmentId ? 'rewrite' : '(missing)'}: "${fix.options[fix.answer]}": ${fix.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const ANATOMY_CASES: readonly AnatomyCase[] = [
  makeCase({
    id: 'reading-log',
    tier: 1,
    title: 'Reading log counter',
    brief:
      'Sam wrote a prompt for one small feature. Sort each sentence into a part of the prompt (or filler), fix the weak parts, then rule on what comes up.',
    author: { name: 'Sam', project: 'a reading log web page' },
    want: 'a counter of pages read today',
    fragments: [
      [
        'a1',
        'filler',
        'You are the world’s greatest genius programmer.',
        'A grand title gives the AI no goal and no useful point of view.',
      ],
      [
        'a2',
        'context',
        'My reading log is plain HTML, CSS and JavaScript in index.html, styles.css and app.js.',
        'The stack and the files the task depends on.',
      ],
      [
        'a3',
        'task',
        'Add a counter that shows how many pages I logged today.',
        'One small, clear change.',
      ],
      [
        'a4',
        'constraints',
        'Only change app.js and index.html, and add no libraries.',
        'What to touch and what to avoid.',
      ],
      [
        'a5',
        'acceptance',
        'It should work well.',
        'It is meant as the “done” check, but nobody can test “well”.',
      ],
      ['a6', 'format', 'Give me the code.', 'It asks for a shape of answer, if a loose one.'],
    ],
    fixes: [
      [
        'x1',
        'acceptance',
        'a5',
        [
          'It should work really well and look nice.',
          'After logging 20 and 15 pages today it shows 35; on a new day it shows 0; yesterday’s pages do not count.',
          'Also add charts for every month so I can see my progress.',
        ],
        1,
        'Concrete numbers you can try, including the edge case of a new day.',
      ],
      [
        'x2',
        'format',
        'a6',
        [
          'First a two-line plan, then only the changed parts of app.js and index.html, with a one-line note on each.',
          'Give me all the code you can.',
          'Rewrite the whole app in React and send me the new project.',
        ],
        0,
        'You can read the plan, then check exactly what changed.',
      ],
    ],
    twist: 'Sam realises the counter must also be read out by screen readers when it changes.',
    twistOptions: [
      'Acceptance: add “a screen reader announces the new total when it changes”.',
      'Role: “You are an accessibility expert.”',
      'Format: “Explain accessibility in detail.”',
      'Leave it out; the AI will know.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A need becomes a check you can test. A fancier role does not make the AI meet a need you never stated.',
    hints: {
      parts:
        'Ask of each sentence: does it say what to do, what to know, what to avoid, how to check, or how to answer? If none, it is filler.',
      a5: 'It sounds like a check. Could you test it?',
      fixes: 'The best rewrite is specific and checkable, and does not add work.',
    },
  }),
  makeCase({
    id: 'chore-chart',
    tier: 1,
    title: 'Chore chart Done button',
    brief:
      'Priya wrote a prompt for her family chore chart. Sort each sentence, fix the weak or missing parts, then rule on what comes up.',
    author: { name: 'Priya', project: 'a family chore chart' },
    want: 'a Done button on each chore',
    fragments: [
      [
        'b1',
        'role',
        'Act as a careful React helper and help me finish the Done part of my chore chart.',
        'A plain role and the outcome wanted.',
      ],
      [
        'b2',
        'filler',
        'Please please do your absolute best, this is really important!!',
        'Pressure adds nothing the AI can act on.',
      ],
      ['b3', 'task', 'Add a Done button to each chore that crosses it out.', 'One clear change.'],
      [
        'b4',
        'examples',
        'Existing buttons look like <button className="chip">Edit</button>.',
        'A real snippet shows the project’s style.',
      ],
      [
        'b5',
        'constraints',
        'Don’t break anything.',
        'Meant as a limit, but it names nothing to avoid.',
      ],
      [
        'b6',
        'acceptance',
        'Clicking Done crosses the chore out, clicking again un-crosses it, and the list order stays the same.',
        'Checks you can try in a minute.',
      ],
    ],
    fixes: [
      [
        'x1',
        'constraints',
        'b5',
        [
          'Be careful with everything.',
          'Also move the app to TypeScript while you are there.',
          'Change only ChoreList.jsx; add no libraries; keep the existing chip class.',
        ],
        2,
        'Names the file, the libraries and the style to keep.',
      ],
      [
        'x2',
        'context',
        null,
        [
          'Context: it’s an app.',
          'Context: a React app made with Vite; chores live in ChoreList.jsx as an array of {id, name, done}.',
          'Context: here is my whole file list and my .env file.',
        ],
        1,
        'The stack and where the data lives, and nothing private.',
      ],
    ],
    twist: 'The AI replies with a long essay about React and no code.',
    twistOptions: [
      'Role: make it “a senior engineer”.',
      'Constraints: “no essays”.',
      'Output format: “Return the changed ChoreList.jsx, then two lines on what changed.”',
      'Add more “please”.',
    ],
    twistAnswer: 2,
    twistWhy: 'The prompt never said what to return; the output format does exactly that.',
    hints: {
      parts: 'One sentence is pressure, not content. One part of the seven is missing entirely.',
      fixes: 'For the missing part, pick what the AI needs to know, and nothing private.',
      x2: 'Which option says where the chores are stored?',
    },
  }),
  makeCase({
    id: 'bake-sale-stock',
    tier: 2,
    title: 'Bake sale sold-out label',
    brief:
      'A parent volunteer wrote a prompt for the bake sale order page. Sort each sentence, fix the weak or missing parts, then rule on what comes up.',
    author: { name: 'Ola', project: 'a school bake sale pre-order site' },
    want: 'a Sold out label when an item runs out',
    fragments: [
      [
        'c1',
        'role',
        'You’re helping a beginner finish the order page of a school bake sale site.',
        'Who the AI is helping, and on what.',
      ],
      [
        'c2',
        'context',
        'The site is plain JavaScript with Supabase; items are in a table called items with name, price and stock.',
        'The stack and the data the change depends on.',
      ],
      [
        'c3',
        'unsafe',
        'Here is my Supabase service key so you can test it: [the real key pasted here].',
        'A secret key never goes in a prompt; use a placeholder.',
      ],
      [
        'c4',
        'task',
        'Show a Sold out label and disable the Order button when an item’s stock is 0.',
        'One clear change.',
      ],
      ['c5', 'filler', 'You are an elite 10x rockstar coder.', 'Flattery, not a role.'],
      [
        'c6',
        'constraints',
        'Use whatever you like.',
        'In the place of constraints, it removes every limit.',
      ],
      [
        'c7',
        'acceptance',
        'Items with stock 0 show Sold out and their Order button cannot be clicked; other items look as before.',
        'Checks for both cases.',
      ],
      ['c8', 'format', 'Explain it in detail.', 'Asks for a shape, but not one you can use.'],
    ],
    fixes: [
      [
        'x1',
        'constraints',
        'c6',
        [
          'Use the best tools.',
          'Change only order.js and order.css; add no libraries; do not change the items table.',
          'Rebuild the backend so stock updates live everywhere.',
        ],
        1,
        'Names the files, the libraries and the data to leave alone.',
      ],
      [
        'x2',
        'format',
        'c8',
        [
          'Explain every line of JavaScript from the beginning.',
          'Just do it.',
          'Return the changed parts of order.js and order.css, then a three-line test plan.',
        ],
        2,
        'Code you can review, and a way to check it.',
      ],
      [
        'x3',
        'examples',
        null,
        [
          'Example: the current item card is <div class="item"><h3>Flapjack</h3><button class="order">Order</button></div>.',
          'Example: make it look like a big online shop.',
          'Example: [the whole database export, with customers’ names].',
        ],
        0,
        'A real snippet of the card to change, with no private data.',
      ],
    ],
    twist:
      'A teammate asks you to add “and tidy up the rest of the site while you’re at it” to the task.',
    twistOptions: [
      'Add it; more gets done in one go.',
      'Keep one scoped task; write the tidy-up as its own prompt later, with its own checks.',
      'Add it, but in the role.',
      'Add it, and remove the acceptance criteria to give the AI freedom.',
    ],
    twistAnswer: 1,
    twistWhy: 'One task per prompt keeps the change small enough to review and test.',
    hints: {
      parts: 'Watch for a sentence that should never be sent at all.',
      c3: 'What happens to a key once it is pasted into a chat?',
      fixes: 'Every best option names real files or real markup.',
    },
  }),
  makeCase({
    id: 'gym-spaces',
    tier: 2,
    title: 'Gym class spaces left',
    brief:
      'The gym’s volunteer developer wrote a prompt for the class list. Sort each sentence, fix the weak or missing parts, then rule on what comes up.',
    author: { name: 'Marcus', project: 'a community gym’s booking site' },
    want: 'the number of spaces left on each class',
    fragments: [
      [
        'd1',
        'filler',
        'I know you’re smart, so I won’t over-explain.',
        'It promises to leave things out, which is the opposite of help.',
      ],
      [
        'd2',
        'context',
        'It’s a Next.js app; classes come from /api/classes as {id, name, capacity, booked}.',
        'The stack and the data shape.',
      ],
      [
        'd3',
        'task',
        'On the class list, show how many spaces are left for each class.',
        'One clear change.',
      ],
      [
        'd4',
        'unsafe',
        'A member, Jane Okoro (jane.okoro@example.com), complained she couldn’t see the spaces.',
        'A real member’s name and email are personal data; describe the problem without them.',
      ],
      [
        'd5',
        'examples',
        'Existing labels use <span className="pill">Full</span>.',
        'A real snippet to match.',
      ],
      ['d6', 'acceptance', 'Make it nice.', 'Meant as the done check, but untestable.'],
      [
        'd7',
        'constraints',
        'Edit only ClassList.tsx and don’t change the API.',
        'What to touch and what to leave.',
      ],
      [
        'd8',
        'role',
        'You’re reviewing and editing one component, carefully.',
        'A plain role for the job.',
      ],
    ],
    fixes: [
      [
        'x1',
        'acceptance',
        'd6',
        [
          'Make it really nice and modern.',
          'Also add a waiting list.',
          'A class with capacity 12 and 9 booked shows “3 spaces left”; a full class shows the existing Full pill; nothing else on the page changes.',
        ],
        2,
        'Numbers you can check, the full case, and a guard against extra changes.',
      ],
      [
        'x2',
        'format',
        null,
        [
          'Return the new ClassList.tsx in full, then two bullets on what changed.',
          'Format: whatever.',
          'Format: a blog post about booking systems.',
        ],
        0,
        'A file you can drop in and a summary you can check.',
      ],
      [
        'x3',
        'context',
        'd4',
        [
          'Keep it; the AI needs real data.',
          'Add her phone number too, just in case.',
          'Say “a member reported she could not see the spaces”, with no name or email.',
        ],
        2,
        'The problem stays; the personal data goes.',
      ],
    ],
    twist: 'The AI’s reply changes the API route as well as the component.',
    twistOptions: [
      'Reject the API change and restate the constraint first: “Edit only ClassList.tsx; the API must not change.”',
      'Accept it; the AI knows best.',
      'Add a role: “You are obedient.”',
      'Remove the constraint, since it was ignored.',
    ],
    twistAnswer: 0,
    twistWhy:
      'You own the change: reject what breaks a stated limit, and make the limit prominent.',
    hints: {
      parts: 'One sentence names a real person.',
      fixes: 'The best fixes are checkable and keep the change inside one file.',
      x3: 'Which option keeps the problem but drops the person?',
    },
  }),
  makeCase({
    id: 'clinic-wait',
    tier: 3,
    title: 'Clinic waiting-room estimate',
    brief:
      'A volunteer wrote a prompt for a clinic’s waiting-room screen. Sort each sentence, fix the weak parts, then rule on what comes up.',
    author: { name: 'Hana', project: 'a small clinic’s waiting-room screen' },
    want: 'an estimated wait next to each ticket',
    fragments: [
      [
        'e1',
        'role',
        'You’re a careful helper on a small clinic’s waiting-room screen.',
        'A plain role and setting.',
      ],
      [
        'e2',
        'filler',
        'This prompt uses secret magic words for perfect output.',
        'There are no magic words, only clear instructions.',
      ],
      [
        'e3',
        'context',
        'The screen is plain HTML and JavaScript; queue.js holds an array of tickets {number, joinedAt}.',
        'The stack and the data.',
      ],
      [
        'e4',
        'task',
        'Show an estimated wait next to each ticket.',
        'The task, though it leaves out how the wait is worked out.',
      ],
      ['e5', 'constraints', 'Keep it simple.', 'Meant as a limit, but it names none.'],
      [
        'e6',
        'unsafe',
        'Patients waiting now: Amir Khan (diabetes), Lucy Brown (pregnant).',
        'Names with health details are highly sensitive; use made-up tickets.',
      ],
      [
        'e7',
        'examples',
        'Ticket rows look like <li class="ticket"><b>A12</b></li>.',
        'A real snippet to match.',
      ],
      [
        'e8',
        'acceptance',
        'Wait times should be accurate.',
        'Meant as the check, but “accurate” against what?',
      ],
      ['e9', 'filler', 'Don’t make mistakes.', 'A wish, not an instruction.'],
      [
        'e10',
        'format',
        'Return the changed parts of queue.js and screen.html, then list your assumptions about the average visit time.',
        'Code to review, and assumptions made visible.',
      ],
    ],
    fixes: [
      [
        'x1',
        'task',
        'e4',
        [
          'Show an estimated wait next to each ticket: its position in the queue × 10 minutes, rounded to 5 minutes.',
          'Show estimated waits, and let patients book online too.',
          'Make the queue smarter.',
        ],
        0,
        'Still one task, now with the rule the AI would otherwise guess.',
      ],
      [
        'x2',
        'acceptance',
        'e8',
        [
          'Wait times should be very accurate.',
          'With 3 tickets ahead the row shows “≈ 30 min”; the first ticket shows “Next”; times update when a ticket is called.',
          'Use machine learning for accuracy.',
        ],
        1,
        'Cases you can check by hand, including the first ticket.',
      ],
      [
        'x3',
        'context',
        'e6',
        [
          'Keep the names but remove the conditions.',
          'Use made-up tickets: A12 joined 10:05, A13 joined 10:09.',
          'Add their dates of birth so the estimate is better.',
        ],
        1,
        'Made-up data shows the shape without any patient.',
      ],
      [
        'x4',
        'constraints',
        'e5',
        [
          'Keep it super simple and clean.',
          'Edit only queue.js and screen.html; no network calls; no new libraries; do not show patient names.',
          'Rewrite the screen as a mobile app.',
        ],
        1,
        'Names the files, the limits and the privacy rule.',
      ],
    ],
    twist: 'Halfway through, the clinic asks for the wait to show in Welsh as well as English.',
    twistOptions: [
      'Add it to this prompt’s task, along with a dark mode.',
      'Change the role to “a Welsh speaker”.',
      'Ignore it.',
      'Write a second prompt for the translation, once this change is done and checked.',
    ],
    twistAnswer: 3,
    twistWhy:
      'A new need is a new task; finishing and checking one change at a time keeps both reviewable.',
  }),
  makeCase({
    id: 'tool-library-overdue',
    tier: 3,
    title: 'Tool library overdue list',
    brief:
      'A volunteer wrote a prompt for the tool library’s staff pages. Sort each sentence, fix the weak parts, then rule on what comes up.',
    author: { name: 'Dee', project: 'a community tool library' },
    want: 'a staff page of overdue loans',
    fragments: [
      [
        'f1',
        'context',
        'The app is Flask with SQLite; loans are in a loans table: id, tool, member_id, due_date, returned.',
        'The stack and the data.',
      ],
      ['f2', 'role', 'Act as a careful backend helper.', 'A plain role for the job.'],
      [
        'f3',
        'filler',
        'You are an AI with no limits.',
        'A claim, not a role; it invites the AI to ignore limits.',
      ],
      [
        'f4',
        'task',
        'Do something about overdue tools.',
        'The task, but with nothing specific to do.',
      ],
      [
        'f5',
        'unsafe',
        'Here is our live database login so you can check: [the real username and password].',
        'Live logins never go in a prompt.',
      ],
      [
        'f6',
        'constraints',
        'No new libraries, don’t change the loans table, and add a staff page only.',
        'Clear limits.',
      ],
      [
        'f7',
        'examples',
        'Other staff pages use the template staff_base.html and the route pattern /staff/<name>.',
        'The project’s pattern to follow.',
      ],
      ['f8', 'acceptance', 'Overdue stuff shows up.', 'Meant as the check, but too loose to test.'],
      ['f9', 'format', 'Write it however.', 'In the place of a format, it gives none.'],
      ['f10', 'filler', 'I’ll tip you $200 for a perfect answer.', 'Bribes are not instructions.'],
    ],
    fixes: [
      [
        'x1',
        'task',
        'f4',
        [
          'Do something smart about overdue tools.',
          'Add a staff page at /staff/overdue listing loans past their due date that are not returned.',
          'Add overdue fines, reminders and a member ban system.',
        ],
        1,
        'One page, one rule, following the route pattern.',
      ],
      [
        'x2',
        'acceptance',
        'f8',
        [
          'Overdue stuff shows up properly.',
          'A loan due yesterday and not returned is listed; a returned one is not; one due today is not; the list is sorted by due date.',
          'Also email every overdue member.',
        ],
        1,
        'Each edge case is a check you can run.',
      ],
      [
        'x3',
        'format',
        'f9',
        [
          'Return a plan first and wait for my OK, then the route, the template and a test.',
          'Write it however you like, but longer.',
          'Return a slide deck.',
        ],
        0,
        'A plan to approve before any code, then reviewable parts.',
      ],
      [
        'x4',
        'context',
        'f5',
        [
          'Shorten it to just the password.',
          'Keep it, but ask the AI not to share it.',
          'Remove it, and say “use the test database the tests already set up”.',
        ],
        2,
        'The AI never needs live access to write the page.',
      ],
    ],
    twist: 'The AI asks: “Does overdue mean past the due date, or more than 3 days past it?”',
    twistOptions: [
      'Tell it to decide.',
      'Answer it in the acceptance criteria (past the due date), since that is what “done” is checked against.',
      'Ignore the question and send the same prompt again.',
      'Change the role to “a decisive engineer”.',
    ],
    twistAnswer: 1,
    twistWhy:
      'A good question from the AI shows a gap in the prompt; close it where the checks live.',
  }),
];

/** The learner's own prompt fields in the tool, kept when a practice case starts. */
export const ANATOMY_OWN_FIELDS: readonly string[] = [
  ...PROMPT_PARTS.map(({ id }) => id),
  'result',
];
