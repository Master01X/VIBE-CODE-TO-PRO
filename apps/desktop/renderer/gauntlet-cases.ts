import type { LabCase } from './lab-engine.js';

export type GauntletLevel = 1 | 2 | 3 | 4 | 5;

/** The tool's five levels, with what each adds in the lesson's progression. */
export const GAUNTLET_LEVELS: readonly { id: GauntletLevel; label: string; meaning: string }[] = [
  { id: 1, label: 'L1 Lazy', meaning: 'A rough idea only.' },
  { id: 2, label: 'L2 Vague', meaning: 'Names the goal, but not the project, files or rules.' },
  { id: 3, label: 'L3 Scoped', meaning: 'Adds the project’s stack, files and limits.' },
  { id: 4, label: 'L4 Constrained', meaning: 'Adds the exact rules and acceptance checks.' },
  {
    id: 5,
    label: 'L5 Excellent',
    meaning: 'Adds a reply format, assumptions to flag, and a review boundary.',
  },
];

/** What a sample output shows, judged with evidence as in the lesson's rubric. */
export type OutputIssue = 'wrong-stack' | 'wrong-rule' | 'too-much' | 'fits';

export const OUTPUT_ISSUES: readonly { id: OutputIssue; label: string; meaning: string }[] = [
  {
    id: 'wrong-stack',
    label: 'Wrong stack',
    meaning: 'Does not fit the project’s stack or files.',
  },
  {
    id: 'wrong-rule',
    label: 'Wrong rule',
    meaning: 'Fits the code but gets the spec’s rule wrong.',
  },
  {
    id: 'too-much',
    label: 'Does too much',
    meaning: 'Changes or adds more than asked: files, libraries, features or data.',
  },
  {
    id: 'fits',
    label: 'Fits: review it',
    meaning: 'Fits the stack and the rule; it still needs your review and tests.',
  },
];

export interface GauntletPrompt {
  readonly id: string;
  readonly level: GauntletLevel;
  readonly text: string;
  readonly why: string;
}

export interface SampleOutput {
  readonly id: string;
  readonly text: string;
  readonly issue: OutputIssue;
  readonly why: string;
}

export interface GauntletCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  readonly feature: string;
  /** The five prompts in the order shown (never sorted by level). */
  readonly prompts: readonly GauntletPrompt[];
  readonly outputs: readonly SampleOutput[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "levels", "outputs", prompt id or output id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string | number>(list: readonly { id: T; label: string }[], id: T) =>
  list.find((item) => item.id === id)?.label ?? String(id);

type Spec = Omit<GauntletCase, 'answerKey' | 'prompts' | 'outputs'> & {
  readonly prompts: readonly (readonly [string, GauntletLevel, string, string])[];
  readonly outputs: readonly (readonly [string, OutputIssue, string, string])[];
};

const makeCase = (spec: Spec): GauntletCase => {
  const prompts = spec.prompts.map(([id, level, text, why]) => ({ id, level, text, why }));
  const outputs = spec.outputs.map(([id, issue, text, why]) => ({ id, issue, text, why }));
  return {
    ...spec,
    prompts,
    outputs,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Feature: ${spec.feature}`,
      ...prompts.map((p) => `Prompt "${p.text}" is ${labelOf(GAUNTLET_LEVELS, p.level)}: ${p.why}`),
      ...outputs.map((o) => `Output "${o.text}" is ${labelOf(OUTPUT_ISSUES, o.issue)}: ${o.why}`),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const GAUNTLET_CASES: readonly GauntletCase[] = [
  makeCase({
    id: 'read-today',
    tier: 1,
    title: 'Read today label',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge what sample outputs got wrong, then rule on what comes up.',
    project: 'Page Turner, a reading log in plain HTML, CSS and JavaScript',
    feature: 'a “Read today ✓” label when pages were logged today',
    prompts: [
      [
        'p1',
        3,
        'In Page Turner (plain HTML/CSS/JS; app.js; entries in localStorage key pageTurner), show a “Read today ✓” label at the top when today has an entry. No libraries; change only app.js and index.html.',
        'Adds the stack, the files, the storage and the limits, but no rules or checks.',
      ],
      ['p2', 1, 'Add a read-today thing.', 'A rough idea: the AI has to guess everything.'],
      [
        'p3',
        5,
        'Everything in the L4 prompt, plus: reply with a short plan, the changes by file, your assumptions (time zones, old entries) and how I can check it by hand. Do not invent files. I will review it before using it.',
        'Adds the reply format, assumptions and a review boundary.',
      ],
      [
        'p4',
        2,
        'In my reading log, show a tick when I have read today.',
        'The goal is clear; the project and rules are not.',
      ],
      [
        'p5',
        4,
        'The L3 prompt, plus: “today” means the device’s local date. Acceptance: logging pages shows the label at once; it is gone the next day; it survives a reload.',
        'Adds the rule and checks you can run.',
      ],
    ],
    outputs: [
      [
        'o1',
        'wrong-stack',
        'A React component <ReadToday /> using a new date library.',
        'Page Turner is plain JavaScript, with no React and no libraries.',
      ],
      [
        'o2',
        'wrong-rule',
        'Edits app.js to show the label whenever any entry exists, on any day.',
        'The rule is today’s entries only.',
      ],
      [
        'o3',
        'fits',
        'Edits app.js and index.html, checks for an entry with today’s local date, and lists its assumptions and three manual checks.',
        'Right files and rule; now you review and test it.',
      ],
    ],
    twist: 'The fitting output passes your three checks. Is it done?',
    twistOptions: [
      'Yes; an excellent prompt guarantees correct code.',
      'Read the diff, run your checks, and test the edge case it flagged (just after midnight) before keeping it.',
      'Write an L6 prompt.',
      'Use it now and fix it later.',
    ],
    twistAnswer: 1,
    twistWhy:
      'A better prompt lowers the risk; your review and tests decide whether to keep the code.',
    hints: {
      levels:
        'Count what each prompt pins down: project and files, then rules and checks, then the reply.',
      p1: 'It names files and limits. Does it say how to check?',
      outputs: 'Compare each output with the stack and the rule.',
    },
  }),
  makeCase({
    id: 'top-helper',
    tier: 1,
    title: 'Top helper this week',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge the sample outputs, then rule on what comes up.',
    project: 'a family chore chart in React with Vite',
    feature: 'a “Top helper this week” line',
    prompts: [
      [
        'p1',
        2,
        'In my family chore chart, show who did the most chores this week.',
        'A clear goal, no project details.',
      ],
      [
        'p2',
        4,
        'The L3 prompt, plus rules: the week starts on Monday; a tie shows both names. Acceptance: Ana 3 and Ben 2 shows “Top helper: Ana”; a tie shows both; no chores shows nothing.',
        'Adds the rules and the checks.',
      ],
      ['p3', 1, 'Make a leaderboard.', 'An idea, and a bigger one than wanted.'],
      [
        'p4',
        5,
        'The L4 prompt, plus: reply with a plan first, then the changed component, then your assumptions about dates. Do not add files. I will review and test it before keeping it.',
        'Adds the reply and the review boundary.',
      ],
      [
        'p5',
        3,
        'In my chore chart (React with Vite; chores in ChoreList.jsx as {id, name, doneBy, doneAt}), add a “Top helper this week” line above the list. Change only ChoreList.jsx; no new libraries.',
        'Adds the stack, the data and the limits.',
      ],
    ],
    outputs: [
      [
        'o1',
        'too-much',
        'Adds a new Leaderboard page, a router and a charts library.',
        'A page, a router and a library nobody asked for.',
      ],
      [
        'o2',
        'fits',
        'Changes ChoreList.jsx only, counts this week’s chores from Monday, handles ties, and lists how to test each case.',
        'Fits; now check it.',
      ],
      [
        'o3',
        'wrong-rule',
        'Counts every chore ever done, not this week’s.',
        'The rule is this week, from Monday.',
      ],
    ],
    twist: 'Your brother says: “Just use L2, it’s shorter.”',
    twistOptions: [
      'Agree; shorter is better.',
      'Use L1 instead.',
      'Keep what L5 pins down but cut words that add nothing: what matters is what it fixes, not its length.',
      'Make L5 even longer to be safe.',
    ],
    twistAnswer: 2,
    twistWhy: 'Each level earns its words by removing a guess; words that remove no guess can go.',
    hints: {
      levels: 'Find the prompt that names the file first, then the one that adds checks.',
      outputs: 'One output builds far more than one line of text.',
    },
  }),
  makeCase({
    id: 'order-total',
    tier: 2,
    title: 'Bake sale running total',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge the sample outputs, then rule on what comes up.',
    project: 'a bake sale order site in plain JavaScript with Supabase',
    feature: 'a running total on the order form',
    prompts: [
      [
        'p1',
        4,
        'The L3 prompt, plus rules: prices are in pence; show £ with two decimals; a quantity of 0 adds nothing. Acceptance: 2 flapjacks at 150p and 1 brownie at 200p shows £5.00; changing a quantity updates the total at once.',
        'Adds the money rule and checks.',
      ],
      [
        'p2',
        3,
        'In the bake sale site (plain JS with Supabase; order.js builds the form from the items table {id, name, price}), show a running total under the form. Change only order.js and order.css; no libraries.',
        'Adds stack, data, files and limits.',
      ],
      [
        'p3',
        2,
        'On my bake sale order form, show the total price as people pick items.',
        'A clear goal only.',
      ],
      [
        'p4',
        5,
        'The L4 prompt, plus: reply with a plan, the changes by file, your assumptions (rounding, missing prices) and manual checks. Do not invent tables or files. I will review before merging.',
        'Adds the reply format and review boundary.',
      ],
      ['p5', 1, 'Add totals.', 'Totals of what, where?'],
    ],
    outputs: [
      [
        'o1',
        'wrong-rule',
        'Treats the prices as pounds, so 150 shows as £150.00.',
        'Prices are in pence.',
      ],
      [
        'o2',
        'too-much',
        'Adds a basket page, a checkout and a card payment library.',
        'None of that was asked for.',
      ],
      [
        'o3',
        'wrong-stack',
        'Rewrites the form in Vue with a store.',
        'The site is plain JavaScript.',
      ],
      [
        'o4',
        'fits',
        'Updates order.js to add price × quantity in pence, formats £0.00, and lists checks for 2 flapjacks and 1 brownie.',
        'Fits; review and test it.',
      ],
    ],
    twist:
      'The fitting output is right, but it puts a new formatMoney helper in a new file, utils.js.',
    twistOptions: [
      'Accept it; helpers are good.',
      'Reject everything.',
      'Ask for the whole change in one line.',
      'It broke “change only order.js and order.css”: ask for the helper inside order.js, or decide yourself to allow the file, and say why.',
    ],
    twistAnswer: 3,
    twistWhy: 'You set the limit, so you decide whether to hold it or change it, on purpose.',
    hints: {
      levels: 'Two prompts are long. One adds checks, the other adds how to reply.',
      outputs: 'Compare each output with “in pence” and “plain JavaScript”.',
    },
  }),
  makeCase({
    id: 'spaces-left',
    tier: 2,
    title: 'Gym spaces left',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge the sample outputs, then rule on what comes up.',
    project: 'a community gym booking site in Next.js',
    feature: 'the number of spaces left on each class',
    prompts: [
      ['p1', 1, 'Show spaces.', 'An idea only.'],
      [
        'p2',
        5,
        'The L4 prompt, plus: reply with a plan, the new ClassList.tsx, your assumptions (missing fields) and how to test the three cases. Do not invent endpoints. I will review it.',
        'Adds the reply format and review boundary.',
      ],
      [
        'p3',
        3,
        'In the gym site (Next.js; ClassList.tsx renders classes from /api/classes as {id, name, capacity, booked}), show the spaces left on each class. Edit only ClassList.tsx; do not change the API.',
        'Adds stack, data and limits.',
      ],
      [
        'p4',
        4,
        'The L3 prompt, plus rules: spaces = capacity − booked, never below 0; a full class shows the existing Full pill. Acceptance: 12 and 9 shows “3 spaces left”; 12 and 12 shows Full; 12 and 13 shows Full.',
        'Adds the rule and checks, including the overbooked case.',
      ],
      [
        'p5',
        2,
        'On the gym class list, show how many spaces are left in each class.',
        'A clear goal only.',
      ],
    ],
    outputs: [
      [
        'o1',
        'fits',
        'Edits ClassList.tsx only, shows the larger of capacity − booked and 0, shows Full at 0, and lists the three checks.',
        'Fits; review it.',
      ],
      [
        'o2',
        'wrong-rule',
        'Shows capacity − booked, so an overbooked class shows “-1 spaces left”.',
        'The rule says never below 0.',
      ],
      [
        'o3',
        'too-much',
        'Adds a waiting-list API route and a new database table.',
        'The API was not to change.',
      ],
      ['o4', 'wrong-stack', 'Gives a Django template for the class list.', 'The site is Next.js.'],
    ],
    twist: 'Your teammate’s L4 and L5 differ only in the reply format. Is L5 worth it?',
    twistOptions: [
      'Yes: the plan and assumptions let you catch a wrong guess before reading code, and the test list shows how to check it.',
      'No; the format does not change the code.',
      'Only for long features.',
      'No; the acceptance criteria already cover everything.',
    ],
    twistAnswer: 0,
    twistWhy: 'The reply format is what makes the answer quick to review, not just to read.',
    hints: {
      outputs: 'One output breaks a limit in the prompt, one breaks the rule.',
      o2: 'What does the rule say about going below 0?',
    },
  }),
  makeCase({
    id: 'next-ticket',
    tier: 3,
    title: 'Clinic next ticket',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge the sample outputs, then rule on what comes up.',
    project: 'a clinic waiting-room screen in plain HTML and JavaScript',
    feature: 'highlighting the next ticket to be called',
    prompts: [
      [
        'p1',
        2,
        'On the clinic’s waiting-room screen, highlight the next ticket to be called.',
        'A clear goal only.',
      ],
      [
        'p2',
        3,
        'On the waiting-room screen (plain HTML/JS; queue.js holds tickets {number, joinedAt, called}), highlight the next ticket. Edit only queue.js and screen.css; no network calls.',
        'Adds stack, data and limits, but not what “next” means.',
      ],
      [
        'p3',
        5,
        'The L4 prompt, plus: reply with a plan, the changes by file, your assumptions (equal join times) and how to check by hand. No new files. I will review it before it goes on the screen.',
        'Adds the reply format and review boundary.',
      ],
      ['p4', 1, 'Highlight the next one.', 'Next what?'],
      [
        'p5',
        4,
        'The L3 prompt, plus rule: next = the uncalled ticket that joined earliest. Acceptance: with A12 called and A13, A14 waiting, A13 is highlighted; when A13 is called, A14 is; with none waiting, nothing is.',
        'Pins down “next” and the checks.',
      ],
    ],
    outputs: [
      [
        'o1',
        'wrong-rule',
        'Highlights the ticket with the lowest number, even if it has been called.',
        'Called tickets are never next.',
      ],
      [
        'o2',
        'fits',
        'Picks the earliest uncalled ticket, edits queue.js and screen.css, flags equal join times, and lists checks.',
        'Fits; review it.',
      ],
      [
        'o3',
        'too-much',
        'Adds a voice announcement system and a sound library.',
        'Nobody asked for sound.',
      ],
      [
        'o4',
        'wrong-stack',
        'Uses jQuery and a highlight plugin.',
        'The screen has no jQuery; it is plain JavaScript.',
      ],
      [
        'o5',
        'wrong-rule',
        'Highlights the ticket that joined earliest, including ones already called.',
        'It forgets “uncalled”.',
      ],
    ],
    twist: 'The fitting output works, but you cannot follow its date comparison code.',
    twistOptions: [
      'Keep it; it passes.',
      'Ask the AI to explain that function step by step (an explain-like-I’m-new prompt), then decide.',
      'Delete it and send the L1 prompt again.',
      'Ask for it in fewer lines.',
    ],
    twistAnswer: 1,
    twistWhy: 'You only keep code you understand well enough to review.',
  }),
  makeCase({
    id: 'days-overdue',
    tier: 3,
    title: 'Tool library days overdue',
    brief:
      'Five prompts ask for the same feature. Put each at its level, judge the sample outputs, then rule on what comes up.',
    project: 'a community tool library in Flask with SQLite',
    feature: 'how many days each loan is overdue, on the staff page',
    prompts: [
      [
        'p1',
        4,
        'The L3 prompt, plus rule: days overdue = today − due_date in whole days; a loan due today is not overdue. Acceptance: due yesterday shows 1; due 10 days ago shows 10; returned loans are not listed.',
        'Adds the rule and checks.',
      ],
      [
        'p2',
        5,
        'The L4 prompt, plus: reply with a plan to approve first, then the route and template changes, your assumptions (time zones) and a test. Do not invent tables. I will review and test before merging.',
        'Adds the reply format and review boundary.',
      ],
      [
        'p3',
        3,
        'In the tool library (Flask with SQLite; loans table with due_date and returned; the staff page /staff/overdue uses staff_base.html), show days overdue next to each loan. No new libraries; do not change the loans table.',
        'Adds stack, data and limits.',
      ],
      ['p4', 1, 'Add overdue days.', 'An idea only.'],
      [
        'p5',
        2,
        'On the tool library’s staff page, show how many days each loan is overdue.',
        'A clear goal only.',
      ],
    ],
    outputs: [
      [
        'o1',
        'too-much',
        'Adds a migration with a new overdue_days column, updated every night.',
        'The loans table was not to change.',
      ],
      [
        'o2',
        'fits',
        'Works out whole days in the route, adds a column to the template, and includes a test for 1 and 10 days.',
        'Fits; review it.',
      ],
      [
        'o3',
        'wrong-rule',
        'Counts a loan due today as 1 day overdue.',
        'Due today is not overdue.',
      ],
      ['o4', 'wrong-stack', 'Gives an Express.js route and a React table.', 'The app is Flask.'],
      [
        'o5',
        'fits',
        'Asks first: “should overdue use the library’s local date or UTC?”, then waits.',
        'A good question, not a guess; answer it.',
      ],
    ],
    twist: 'One output asks whether to use the library’s local date or UTC. What do you do?',
    twistOptions: [
      'Tell it to pick.',
      'Ignore it and send the prompt again.',
      'Answer it (the library’s local date), and add that rule to your L5 for next time.',
      'Switch to L1 to avoid questions.',
    ],
    twistAnswer: 2,
    twistWhy: 'A good question shows a gap in the prompt: close it now, and in the template.',
  }),
];

/** The learner's own five prompts and result, kept when a practice case starts. */
export const GAUNTLET_OWN_FIELDS: readonly string[] = [
  ...GAUNTLET_LEVELS.map(({ id }) => `prompt-${id}`),
  'result',
];
