import type { LabCase } from './lab-engine.js';

/** The lesson's sections of a project rules file. */
export type RuleSection =
  'overview' | 'stack' | 'conventions' | 'constraints' | 'quality' | 'safety' | 'working';

export const RULE_SECTIONS: readonly { id: RuleSection; label: string; meaning: string }[] = [
  {
    id: 'overview',
    label: 'Overview and goals',
    meaning: 'What the project does and its current goal.',
  },
  {
    id: 'stack',
    label: 'Stack and structure',
    meaning: 'Languages, frameworks, key folders and files.',
  },
  {
    id: 'conventions',
    label: 'Conventions',
    meaning: 'Naming, formatting and patterns to follow.',
  },
  {
    id: 'constraints',
    label: 'Constraints',
    meaning: 'What must not change; dependency and tooling limits.',
  },
  {
    id: 'quality',
    label: 'Review and testing',
    meaning: 'How a change is checked before it is done.',
  },
  {
    id: 'safety',
    label: 'Safety and data',
    meaning: 'No secrets or personal data; redaction rules.',
  },
  {
    id: 'working',
    label: 'Working agreement',
    meaning: 'Plan first, small slices, state assumptions.',
  },
];

export type RuleVerdict = 'keep' | 'vague' | 'wrong' | 'unsafe' | 'task';

export const RULE_VERDICTS: readonly { id: RuleVerdict; label: string; meaning: string }[] = [
  { id: 'keep', label: 'Keep', meaning: 'True for this project, concrete and checkable.' },
  { id: 'vague', label: 'Too vague', meaning: 'Nobody could tell whether it was followed.' },
  { id: 'wrong', label: 'Wrong for this project', meaning: 'Contradicts the project facts.' },
  { id: 'unsafe', label: 'Unsafe', meaning: 'Holds a secret or personal data: remove it.' },
  {
    id: 'task',
    label: 'One-off task',
    meaning: 'A job or a note for today, not a lasting rule: put it in a prompt.',
  },
];

export interface DraftRule {
  readonly id: string;
  readonly section: RuleSection;
  readonly text: string;
  readonly verdict: RuleVerdict;
  readonly why: string;
}

export interface RulesCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** What is true about the project, to judge the rules against. */
  readonly facts: readonly string[];
  /** A teammate's draft rules file, in file order. */
  readonly rules: readonly DraftRule[];
  /** A good rule for each section that no kept rule covers. */
  readonly suggestions: Readonly<Partial<Record<RuleSection, string>>>;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "rules", "sections", rule id or section id. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** Sections with no rule worth keeping: what the file still needs. */
export const missingSections = (item: Pick<RulesCase, 'rules'>): RuleSection[] =>
  RULE_SECTIONS.map(({ id }) => id).filter(
    (section) => !item.rules.some((rule) => rule.section === section && rule.verdict === 'keep'),
  );

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<RulesCase, 'answerKey' | 'rules'> & {
  readonly rules: readonly (readonly [string, RuleSection, RuleVerdict, string, string])[];
};

const makeCase = (spec: Spec): RulesCase => {
  const rules = spec.rules.map(([id, section, verdict, text, why]) => ({
    id,
    section,
    verdict,
    text,
    why,
  }));
  const missing = missingSections({ rules });
  return {
    ...spec,
    rules,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Facts: ${spec.facts.join(' ')}`,
      ...rules.map((r) => `Rule "${r.text}" is ${labelOf(RULE_VERDICTS, r.verdict)}: ${r.why}`),
      `Missing sections: ${missing.map((s) => `${labelOf(RULE_SECTIONS, s)} (for example: ${spec.suggestions[s] ?? ''})`).join('; ')}`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const RULES_CASES: readonly RulesCase[] = [
  makeCase({
    id: 'plant-swap-rules',
    tier: 1,
    title: 'Plant Swap rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule against the project facts, find the sections still missing, then rule on what comes up.',
    project: 'Plant Swap, a board where neighbours swap cuttings',
    facts: [
      'Plain HTML, CSS and JavaScript, with no backend yet.',
      'Files: index.html, styles.css, app.js, and sample data in data/plants.js.',
      'Changes are tested by hand in the browser.',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Plant Swap: neighbours list and swap spare cuttings. Current goal: a working listing form.',
        'What it is and what matters now.',
      ],
      [
        'r2',
        'stack',
        'wrong',
        'Stack: React 18 with a Node backend.',
        'The project is plain JavaScript with no backend.',
      ],
      [
        'r3',
        'stack',
        'keep',
        'Key files: index.html, styles.css, app.js; sample data in data/plants.js.',
        'True and useful.',
      ],
      ['r4', 'conventions', 'vague', 'Write clean, nice code.', 'Nobody can check “nice”.'],
      [
        'r5',
        'conventions',
        'keep',
        'Keep styles in styles.css; no inline event handlers in the HTML.',
        'Concrete patterns you can check.',
      ],
      [
        'r6',
        'constraints',
        'keep',
        'No new libraries or build tools; do not change the format of data/plants.js.',
        'Clear limits.',
      ],
      [
        'r7',
        'working',
        'task',
        'Today: fix the broken Save button.',
        'A job for one prompt, not a lasting rule.',
      ],
    ],
    suggestions: {
      quality:
        'Test by hand: an empty form, a very long plant name and a valid listing; check the console for errors.',
      safety:
        'Never put real names, addresses or keys in prompts or sample data; use placeholders.',
      working:
        'Plan first for anything bigger than one file; keep each change small; state your assumptions.',
    },
    twist: 'The project will get a small Supabase backend next month.',
    twistOptions: [
      'Update the stack and constraint rules when the backend is actually added, not before.',
      'Add Supabase to the rules now, in advance.',
      'Leave the rules; the AI will notice.',
      'Delete the rules file.',
    ],
    twistAnswer: 0,
    twistWhy: 'A rules file describes the project as it is now; it changes when the project does.',
    hints: {
      rules: 'Hold each rule up against the facts card: true? checkable? lasting?',
      r2: 'What does the facts card say about the stack?',
      sections: 'A section counts only if a rule you kept covers it.',
    },
  }),
  makeCase({
    id: 'recipe-box-rules',
    tier: 1,
    title: 'Recipe Box rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule, find the sections still missing, then rule on what comes up.',
    project: 'Recipe Box, a family recipe collection',
    facts: [
      'React with Vite; components in src/components.',
      'Recipes are stored in src/data/recipes.json.',
      'Tests run with npm test (Vitest).',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Recipe Box: save and search family recipes. Current goal: search by ingredient.',
        'What it is and the current goal.',
      ],
      [
        'r2',
        'stack',
        'keep',
        'React with Vite; components in src/components; recipes in src/data/recipes.json.',
        'True and specific.',
      ],
      [
        'r3',
        'conventions',
        'keep',
        'One component per file, named like RecipeCard.jsx; follow the existing props style.',
        'A pattern you can check.',
      ],
      ['r4', 'constraints', 'vague', 'Don’t do anything silly.', 'Names no limit.'],
      [
        'r5',
        'quality',
        'keep',
        'Run npm test before saying a change is done.',
        'A check anyone can run.',
      ],
      [
        'r6',
        'safety',
        'unsafe',
        'Our image service key is [the real key pasted here]; use it for photos.',
        'A key in a rules file is a key in every prompt.',
      ],
      [
        'r7',
        'working',
        'keep',
        'Plan first for changes that touch more than one component.',
        'A clear working agreement.',
      ],
    ],
    suggestions: {
      constraints: 'No new libraries without asking; do not change the shape of recipes.json.',
      safety: 'Keys live in .env, which is never committed or pasted; use <IMAGE_KEY> in examples.',
    },
    twist: 'A friend’s rules file says “Always use Tailwind”. Should you copy it into yours?',
    twistOptions: [
      'Yes; more rules are better.',
      'Only if your project actually uses Tailwind: rules must describe your project.',
      'Yes, and switch the project to Tailwind.',
      'Copy their whole file.',
    ],
    twistAnswer: 1,
    twistWhy: 'A rule that is not true for your project is a wrong rule, wherever it came from.',
    hints: {
      rules: 'One rule should never be written down anywhere.',
      sections: 'Which sections lost their only rule?',
    },
  }),
  makeCase({
    id: 'bake-sale-rules',
    tier: 2,
    title: 'Bake sale rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule, find the sections still missing, then rule on what comes up.',
    project: 'a school bake sale pre-order site',
    facts: [
      'Plain JavaScript with Supabase; pages in /pages; order logic in order.js.',
      'Tables: items and orders. Prices are stored in pence.',
      'Secrets live in .env, which is not committed.',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Bake sale pre-orders for one school. Current goal: stock and totals on the order page.',
        'What and why now.',
      ],
      [
        'r2',
        'stack',
        'keep',
        'Plain JavaScript with Supabase; pages in /pages; order logic in order.js.',
        'True and specific.',
      ],
      ['r3', 'stack', 'wrong', 'We use Firebase for the database.', 'The project uses Supabase.'],
      [
        'r4',
        'conventions',
        'keep',
        'Prices are stored in pence; format money only when displaying it.',
        'A concrete, checkable convention.',
      ],
      [
        'r5',
        'conventions',
        'vague',
        'Make the code readable.',
        'Readable to whom, by what measure?',
      ],
      [
        'r6',
        'constraints',
        'keep',
        'Never change the items or orders tables without asking first.',
        'A clear limit.',
      ],
      [
        'r7',
        'safety',
        'unsafe',
        'Test login for the admin page: [a real email and password].',
        'Logins never go in a rules file.',
      ],
      [
        'r8',
        'quality',
        'task',
        'Also, the totals look wrong on Fridays, so have a look.',
        'A bug to report in a prompt, not a rule.',
      ],
      [
        'r9',
        'quality',
        'keep',
        'After a change, place a test order with made-up names and check the total by hand.',
        'A check anyone can repeat.',
      ],
    ],
    suggestions: {
      safety:
        'Secrets stay in .env; never paste keys, logins or parents’ details; use placeholders.',
      working: 'Plan first; one small change at a time; list your assumptions.',
    },
    twist: 'Your AI assistant still added a library your rules ban.',
    twistOptions: [
      'Rules files guarantee obedience, so this cannot happen.',
      'Delete the rule, since it did not work.',
      'Accept the change to save time.',
      'Reject the change: the rules help, but you still review every change.',
    ],
    twistAnswer: 3,
    twistWhy: 'A rules file guides the AI; it never replaces your review.',
    hints: {
      rules: 'Two rules are true but should not be in this file for different reasons.',
      sections: 'Safety has a rule, but is it one you kept?',
    },
  }),
  makeCase({
    id: 'gym-site-rules',
    tier: 2,
    title: 'Gym site rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule, find the sections still missing, then rule on what comes up.',
    project: 'a community gym booking site',
    facts: [
      'Next.js with TypeScript; components in components/; API routes in app/api.',
      'Playwright tests cover booking.',
      'Members’ details are private.',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Community gym booking site. Current goal: show spaces left on classes.',
        'What and why now.',
      ],
      [
        'r2',
        'stack',
        'keep',
        'Next.js with TypeScript; components in components/; API routes in app/api.',
        'True and specific.',
      ],
      [
        'r3',
        'conventions',
        'keep',
        'Use the existing pill and button classes; add no CSS framework.',
        'Checkable.',
      ],
      [
        'r4',
        'constraints',
        'keep',
        'Do not change API response shapes without asking.',
        'A clear limit.',
      ],
      ['r5', 'quality', 'vague', 'Test things properly.', 'Which tests, when?'],
      [
        'r6',
        'safety',
        'keep',
        'Use made-up member names in examples; never paste real members’ details.',
        'A clear privacy rule.',
      ],
      [
        'r7',
        'working',
        'keep',
        'Explain the plan before editing more than two files.',
        'A clear working agreement.',
      ],
      ['r8', 'stack', 'wrong', 'The site runs on WordPress.', 'It is a Next.js app.'],
      [
        'r9',
        'overview',
        'task',
        'Note: Marcus thinks the colours should be blue; discuss at Tuesday’s meeting.',
        'A meeting note, not a rule.',
      ],
    ],
    suggestions: {
      quality: 'Run the Playwright booking tests before saying a change is done.',
    },
    twist: 'Six months later, the gym moves its API to a separate service.',
    twistOptions: [
      'Update the stack and constraint rules that week, and remove the old API path.',
      'Leave the old rules; they were right once.',
      'Add the new service next to the old one, to be safe.',
      'Stop using a rules file.',
    ],
    twistAnswer: 0,
    twistWhy: 'A stale rule sends the AI to code that no longer exists.',
    hints: {
      sections: 'Only one section is left without a rule you kept.',
      r9: 'Would this still be true next month?',
    },
  }),
  makeCase({
    id: 'clinic-screen-rules',
    tier: 3,
    title: 'Clinic screen rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule, find the sections still missing, then rule on what comes up.',
    project: 'a clinic’s waiting-room screen',
    facts: [
      'Plain HTML and JavaScript; queue.js holds the tickets; styles in screen.css.',
      'The screen runs offline, with no network calls.',
      'Tested by hand on the screen itself; there is no automated test suite.',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Waiting-room screen: shows tickets and estimated waits. Current goal: highlight the next ticket.',
        'What and why now.',
      ],
      [
        'r2',
        'stack',
        'keep',
        'Plain HTML and JavaScript; queue.js holds the tickets; styles in screen.css.',
        'True and specific.',
      ],
      [
        'r3',
        'stack',
        'wrong',
        'Data comes live from the hospital’s patient records system.',
        'The screen runs offline.',
      ],
      [
        'r4',
        'conventions',
        'keep',
        'Ticket numbers look like A12; times show as HH:MM, 24-hour.',
        'Checkable formats.',
      ],
      ['r5', 'conventions', 'vague', 'Keep it clean.', 'Nothing to check.'],
      [
        'r6',
        'constraints',
        'keep',
        'No network calls and no new libraries: the screen runs offline.',
        'A clear limit, with its reason.',
      ],
      [
        'r7',
        'constraints',
        'task',
        'Fix the flicker before Monday’s clinic.',
        'A job for a prompt.',
      ],
      [
        'r8',
        'safety',
        'keep',
        'Never show or log patient names or conditions; tickets only.',
        'A clear privacy rule.',
      ],
      [
        'r9',
        'safety',
        'unsafe',
        'Example data: Amir Khan, A12, diabetes.',
        'A patient’s name and condition; use made-up tickets.',
      ],
      ['r10', 'quality', 'vague', 'Make sure it works.', 'Works how, and checked how?'],
      [
        'r11',
        'quality',
        'wrong',
        'Tests run with Jest on every commit.',
        'There is no automated test suite.',
      ],
    ],
    suggestions: {
      quality:
        'Test by hand on the screen: no tickets, one ticket, a called ticket; watch for errors.',
      working: 'Plan first; one small change at a time; state assumptions about times.',
    },
    twist: 'A new volunteer asks: “If it’s in the rules file, can I skip reading queue.js?”',
    twistOptions: [
      'Yes; the rules file describes everything.',
      'No: the rules set the ground rules, but you still read the current code before changing it.',
      'Yes, if the rules are recent.',
      'Only for small changes.',
    ],
    twistAnswer: 1,
    twistWhy:
      'The lesson is explicit: a rules file never replaces reading current code and reviewing.',
  }),
  makeCase({
    id: 'tool-library-rules',
    tier: 3,
    title: 'Tool library rules file',
    brief:
      'A teammate drafted the project’s rules file. Judge each rule, find the sections still missing, then rule on what comes up.',
    project: 'a community tool library',
    facts: [
      'Flask with SQLite; templates in templates/; staff pages use staff_base.html.',
      'Tests run with pytest.',
      'The live database login is held by the coordinator only.',
    ],
    rules: [
      [
        'r1',
        'overview',
        'keep',
        'Tool library loans for one community group. Current goal: an overdue list for staff.',
        'What and why now.',
      ],
      [
        'r2',
        'stack',
        'keep',
        'Flask with SQLite; templates in templates/; staff pages use staff_base.html.',
        'True and specific.',
      ],
      [
        'r3',
        'conventions',
        'keep',
        'Staff routes live under /staff/<name>, one route per page.',
        'A checkable pattern.',
      ],
      ['r4', 'conventions', 'wrong', 'Use Django class-based views.', 'The app is Flask.'],
      [
        'r5',
        'constraints',
        'keep',
        'Do not change the database schema without a migration I have approved.',
        'A clear limit.',
      ],
      ['r6', 'constraints', 'vague', 'Be careful with the database.', 'Careful how?'],
      ['r7', 'quality', 'vague', 'Test as needed.', 'Who decides what is needed?'],
      [
        'r8',
        'safety',
        'unsafe',
        'Live database: [the real username and password].',
        'Only the coordinator holds it; it never goes in a file.',
      ],
      [
        'r9',
        'working',
        'keep',
        'Plan first, change one route at a time, and list your assumptions.',
        'A clear working agreement.',
      ],
      [
        'r10',
        'overview',
        'task',
        'Dee wants a dark theme some day.',
        'A wish for later, not a rule.',
      ],
      [
        'r11',
        'quality',
        'wrong',
        'There are no tests in this project.',
        'The project does have tests: they run with pytest.',
      ],
    ],
    suggestions: {
      quality: 'Run pytest, and add a test for every new route, before saying a change is done.',
      safety:
        'Never put logins, keys or members’ details in prompts or files; use the test database.',
    },
    twist: 'Over a year, the rules file has grown to six pages.',
    twistOptions: [
      'Good; more is safer.',
      'Split it into one file per rule.',
      'Cut it back to short, current, project-specific rules, and move long explanations to the docs.',
      'Ask the AI to summarise it every session.',
    ],
    twistAnswer: 2,
    twistWhy: 'Long rules files go stale and get skimmed; short, current ones get followed.',
  }),
];

/** The learner's own rules file, kept when a practice case starts. */
export const RULES_OWN_FIELDS: readonly string[] = ['text', 'result'];
