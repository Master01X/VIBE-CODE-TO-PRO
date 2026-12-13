import type { LabCase } from './lab-engine.js';

/** The lesson's six prompt types. */
export type TemplateType = 'feature' | 'bug' | 'refactor' | 'review' | 'explain' | 'security';

export const TEMPLATE_TYPES: readonly { id: TemplateType; label: string; meaning: string }[] = [
  { id: 'feature', label: 'Feature request', meaning: 'Add one new behaviour.' },
  { id: 'bug', label: 'Bug report', meaning: 'Something behaves wrongly: expected vs actual.' },
  {
    id: 'refactor',
    label: 'Refactor',
    meaning: 'Change the code’s structure without changing what it does.',
  },
  { id: 'review', label: 'Code review', meaning: 'Check a change for problems before it goes in.' },
  {
    id: 'explain',
    label: 'Explain like I’m new',
    meaning: 'Understand code or an idea, not change it.',
  },
  {
    id: 'security',
    label: 'Security review',
    meaning: 'Defensive check of your own code, for a named risk.',
  },
];

export type SlotVerdict = 'good' | 'vague' | 'unsafe' | 'misplaced';

export const SLOT_VERDICTS: readonly { id: SlotVerdict; label: string; meaning: string }[] = [
  { id: 'good', label: 'Good', meaning: 'Specific, observable and safe.' },
  { id: 'vague', label: 'Too vague', meaning: 'Too loose to act on or to check.' },
  {
    id: 'unsafe',
    label: 'Unsafe',
    meaning: 'A secret, personal data, or work you are not allowed to ask for: redact or remove.',
  },
  { id: 'misplaced', label: 'Misplaced', meaning: 'Belongs in another slot or another prompt.' },
];

export interface IncomingRequest {
  readonly id: string;
  readonly text: string;
  readonly template: TemplateType;
  readonly why: string;
}

export interface FilledSlot {
  readonly id: string;
  /** The template's slot heading, e.g. "Symptom". */
  readonly slot: string;
  readonly text: string;
  readonly verdict: SlotVerdict;
  readonly why: string;
}

export interface LibraryCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** Requests from teammates, to match to a template. */
  readonly requests: readonly IncomingRequest[];
  /** One request's template, filled in by a teammate, to check slot by slot. */
  readonly filled: {
    readonly requestId: string;
    readonly slots: readonly FilledSlot[];
  };
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "requests", "slots", request id or slot id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<LibraryCase, 'answerKey' | 'requests' | 'filled'> & {
  readonly requests: readonly (readonly [string, TemplateType, string, string])[];
  readonly filled: readonly [
    string,
    readonly (readonly [string, SlotVerdict, string, string, string])[],
  ];
};

const makeCase = (spec: Spec): LibraryCase => {
  const requests = spec.requests.map(([id, template, text, why]) => ({ id, template, text, why }));
  const [requestId, rows] = spec.filled;
  const slots = rows.map(([id, verdict, slot, text, why]) => ({ id, verdict, slot, text, why }));
  const filledRequest = requests.find((r) => r.id === requestId);
  return {
    ...spec,
    requests,
    filled: { requestId, slots },
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}`,
      ...requests.map(
        (r) => `Request "${r.text}" needs ${labelOf(TEMPLATE_TYPES, r.template)}: ${r.why}`,
      ),
      `Filled ${filledRequest ? labelOf(TEMPLATE_TYPES, filledRequest.template) : ''} for "${filledRequest?.text ?? ''}":`,
      ...slots.map(
        (s) => `${s.slot} "${s.text}" is ${labelOf(SLOT_VERDICTS, s.verdict)}: ${s.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const LIBRARY_CASES: readonly LibraryCase[] = [
  makeCase({
    id: 'habit-streaks',
    tier: 1,
    title: 'Habit tracker requests',
    brief:
      'Requests are coming in for a habit tracker. Match each to the right template, check a filled-in bug report slot by slot, then rule on what comes up.',
    project: 'a habit tracker in plain HTML, CSS and JavaScript',
    requests: [
      [
        'r1',
        'bug',
        'When I tick a habit twice in one day, the streak goes up by two.',
        'Something behaves wrongly: expected one thing, got another.',
      ],
      [
        'r2',
        'explain',
        'I don’t understand what localStorage.setItem does in app.js.',
        'The goal is understanding, not a change.',
      ],
      [
        'r3',
        'feature',
        'I’d like a weekly summary of how many habits I ticked.',
        'A new behaviour the app does not have yet.',
      ],
    ],
    filled: [
      'r1',
      [
        ['s1', 'good', 'Location', 'app.js, the tickHabit function.', 'Names the exact place.'],
        ['s2', 'vague', 'Symptom', 'It’s broken.', 'Says nothing about what goes wrong.'],
        [
          's3',
          'good',
          'Expected',
          'Ticking a habit once a day adds 1 to its streak; a second tick that day changes nothing.',
          'Observable and precise.',
        ],
        [
          's4',
          'good',
          'Actual',
          'A second tick the same day adds another 1.',
          'What really happens.',
        ],
        [
          's5',
          'unsafe',
          'Logs',
          'Console shows: user=sam.hughes@mailbox.net streak=4',
          'A real email address; replace it with user@example.com.',
        ],
      ],
    ],
    twist: 'You want to save this bug report as a template for next time. Which title?',
    twistOptions: [
      'Prompt 1',
      'Bug report: one wrong behaviour, with expected vs actual',
      'Fix my app please',
      'Sam’s streak bug, Tuesday',
    ],
    twistAnswer: 1,
    twistWhy: 'A library title says when to use the template, so you can find it next time.',
    hints: {
      requests: 'Ask: is something wrong, missing, messy, unclear to me, or a risk?',
      slots:
        'Read each slot as the AI would: could it act on it, check it, and is it safe to share?',
      s5: 'Who could that address belong to?',
    },
  }),
  makeCase({
    id: 'recipe-box',
    tier: 1,
    title: 'Recipe box requests',
    brief:
      'Requests are coming in for a recipe box app. Match each to the right template, check a filled-in refactor prompt, then rule on what comes up.',
    project: 'a recipe box in React',
    requests: [
      [
        'r1',
        'refactor',
        'RecipeCard.jsx has the same date-formatting code three times; I want it in one place without changing what users see.',
        'Same behaviour, better structure.',
      ],
      [
        'r2',
        'review',
        'Before I merge my new search box, I want someone to check it for problems.',
        'A check of a change before it goes in.',
      ],
      [
        'r3',
        'bug',
        'Searching for “pie” shows no results, though there is an apple pie recipe.',
        'Expected results, got none.',
      ],
    ],
    filled: [
      'r1',
      [
        [
          's1',
          'good',
          'Goal',
          'Move the date formatting in RecipeCard.jsx into one helper, formatDate.',
          'One clear structural change.',
        ],
        [
          's2',
          'good',
          'Must not change',
          'Nothing users see: every date looks exactly as before.',
          'The promise every refactor makes.',
        ],
        [
          's3',
          'misplaced',
          'Scope',
          'And while you’re there, add dark mode.',
          'A new feature is its own feature request.',
        ],
        [
          's4',
          'unsafe',
          'Context',
          'Here is my .env file so you can run it: [the whole .env pasted here].',
          'An .env file holds keys; describe the setup with placeholders instead.',
        ],
        [
          's5',
          'good',
          'Output',
          'Show the new helper and the three changed lines, nothing else.',
          'Easy to review.',
        ],
      ],
    ],
    twist:
      'A teammate wants to reuse your refactor prompt for another project. What must they change?',
    twistOptions: [
      'Nothing; templates are copied as they are.',
      'Only the title.',
      'Fill the slots with their own files, behaviour to keep and checks, and keep the structure.',
      'Delete the “Must not change” slot.',
    ],
    twistAnswer: 2,
    twistWhy: 'The structure is what you reuse; the details are what you fill in each time.',
    hints: {
      requests: 'One request changes structure but promises no visible change.',
      slots: 'One slot asks for something that is not a refactor at all.',
    },
  }),
  makeCase({
    id: 'book-votes',
    tier: 2,
    title: 'Book club voting requests',
    brief:
      'Requests are coming in for a book club voting site. Match each to the right template, check a filled-in security review, then rule on what comes up.',
    project: 'a book club voting site in Next.js with Supabase',
    requests: [
      [
        'r1',
        'security',
        'Can you check whether my vote endpoint lets someone vote as another member?',
        'A defensive check of your own code for a named risk.',
      ],
      ['r2', 'feature', 'Add a deadline after which votes close.', 'A new behaviour.'],
      [
        'r3',
        'explain',
        'What does “row level security” mean in Supabase? I’m new.',
        'Understanding, not a change.',
      ],
      [
        'r4',
        'review',
        'Please look over my VoteList component before I merge.',
        'A check of a change before it goes in.',
      ],
    ],
    filled: [
      'r1',
      [
        [
          's1',
          'good',
          'Scope',
          'Only /api/vote and the votes table, in my own project.',
          'Bounded to code you own.',
        ],
        [
          's2',
          'good',
          'Authorised',
          'I own this project and I am testing my own code.',
          'A security review states it is authorised.',
        ],
        [
          's3',
          'good',
          'Concern',
          'Can a signed-in member send a vote with someone else’s member_id?',
          'One named risk.',
        ],
        [
          's4',
          'unsafe',
          'Code',
          'const SUPABASE_SERVICE_KEY = "[the real key pasted here]";',
          'Replace the key with <REDACTED_KEY>.',
        ],
        ['s5', 'vague', 'Requested output', 'Make it secure.', 'Not an output you can check.'],
        [
          's6',
          'unsafe',
          'Also',
          'Also attack the hosting company’s servers to see if they’re safe.',
          'Not yours to test: it is not authorised.',
        ],
        [
          's7',
          'good',
          'Acceptance',
          'The finding says whether member_id comes from the session or the request, with the line number.',
          'A concrete answer you can verify.',
        ],
      ],
    ],
    twist:
      'The review finds the endpoint trusts member_id from the request. What do you send next?',
    twistOptions: [
      'A separate, scoped prompt: fix only /api/vote to use the signed-in member’s id, accepted when a vote with another member_id is rejected.',
      'The same security prompt again, until it says everything is fine.',
      'A request to rewrite the whole backend securely.',
      'Nothing; nobody would try that.',
    ],
    twistAnswer: 0,
    twistWhy: 'A finding becomes its own small fix with a check that proves it.',
    hints: {
      requests: 'Two requests ask someone to look; only one names a risk.',
      slots: 'Two slots are unsafe, for different reasons.',
      s6: 'Whose servers are they?',
    },
  }),
  makeCase({
    id: 'bike-desk',
    tier: 2,
    title: 'Bike workshop requests',
    brief:
      'Requests are coming in for a bike workshop’s job tracker. Match each to the right template, check a filled-in bug report, then rule on what comes up.',
    project: 'a bike workshop job tracker in Flask',
    requests: [
      [
        'r1',
        'bug',
        'Jobs marked Ready still show under Waiting on the desk page.',
        'Wrong behaviour.',
      ],
      [
        'r2',
        'refactor',
        'routes.py is 900 lines; I’d like the staff routes in their own file without changing any URL.',
        'Structure changes, behaviour stays.',
      ],
      ['r3', 'explain', 'What’s a Flask blueprint? Explain like I’m new.', 'Understanding.'],
      ['r4', 'feature', 'Let the desk print a ticket for each bike.', 'A new behaviour.'],
    ],
    filled: [
      'r1',
      [
        [
          's1',
          'good',
          'Location',
          'templates/desk.html and the desk() route in routes.py.',
          'The exact place.',
        ],
        ['s2', 'good', 'Symptom', 'Ready jobs appear in the Waiting list.', 'What you notice.'],
        [
          's3',
          'good',
          'Expected',
          'Jobs with status ready appear only under Ready.',
          'Precise and checkable.',
        ],
        [
          's4',
          'misplaced',
          'Actual',
          'It should only show waiting jobs.',
          'That is the expected behaviour, written in the wrong slot.',
        ],
        ['s5', 'vague', 'What was tried', 'Stuff.', 'Says nothing.'],
        [
          's6',
          'unsafe',
          'Logs',
          'SQL log: SELECT * FROM jobs WHERE owner_phone = "07700 900123"',
          'A customer’s phone number; redact it.',
        ],
        [
          's7',
          'good',
          'Constraints',
          'Fix only the desk list; no new libraries; do not change the jobs table.',
          'Clear limits.',
        ],
      ],
    ],
    twist: 'You want to keep this bug report in your library. How do you save it?',
    twistOptions: [
      'Title “Desk bug”, with every filled value kept.',
      'Title “Bug report: wrong list on a page”; replace the project’s details with [slots]; keep the headings and the redaction reminder.',
      'Don’t save bug reports; every bug is different.',
      'Title “Bug report”, with the acceptance section deleted to keep it short.',
    ],
    twistAnswer: 1,
    twistWhy:
      'A reusable template keeps the structure and the safety reminder, not this bug’s details.',
    hints: {
      slots: 'Read the Actual slot carefully: is it what happens, or what should?',
      s6: 'Whose number is in that log?',
    },
  }),
  makeCase({
    id: 'clinic-intake',
    tier: 3,
    title: 'Clinic intake form requests',
    brief:
      'Requests are coming in for a clinic’s intake form. Match each to the right template, check a filled-in bug report, then rule on what comes up.',
    project: 'a clinic intake form in React with a Node API',
    requests: [
      [
        'r1',
        'security',
        'Check that my /api/intake route never writes a patient’s answers to the logs.',
        'A defensive check of your own code for a named risk.',
      ],
      ['r2', 'bug', 'The date of birth field accepts 31 February.', 'Wrong behaviour.'],
      [
        'r3',
        'review',
        'Review my FormStep component for readability before I merge.',
        'A check before it goes in.',
      ],
      [
        'r4',
        'refactor',
        'Split the 600-line Intake.tsx into one component per step, with no visible change.',
        'Structure only.',
      ],
      [
        'r5',
        'explain',
        'Explain what a “controlled input” is in React, step by step.',
        'Understanding.',
      ],
    ],
    filled: [
      'r2',
      [
        [
          's1',
          'good',
          'Location',
          'src/steps/AboutYou.tsx, the date of birth input and validateDob().',
          'The exact place.',
        ],
        ['s2', 'good', 'Symptom', '31/02/1990 is accepted.', 'A reproducible case.'],
        [
          's3',
          'good',
          'Expected',
          'Dates that do not exist are rejected with “Enter a real date”.',
          'Observable.',
        ],
        ['s4', 'good', 'Actual', 'The form moves on to the next step.', 'What really happens.'],
        [
          's5',
          'good',
          'What was tried',
          '30/02 and 31/04 are both accepted; 29/02/2024 is accepted, as it should be.',
          'Narrows the cause.',
        ],
        [
          's6',
          'unsafe',
          'Logs',
          'Error from a real patient: Fatima Begum, born 12/03/1961, NHS number 485 777 3456.',
          'A patient’s identity and health number; use made-up values.',
        ],
        ['s7', 'vague', 'Constraints', 'Fix it properly.', 'Names no limit at all.'],
        [
          's8',
          'misplaced',
          'Requested output',
          'Also redesign the whole form while you’re there.',
          'A redesign is its own request, not an output.',
        ],
        [
          's9',
          'good',
          'Acceptance',
          '31/02 and 31/04 are rejected; 29/02/2024 is accepted; 29/02/2023 is rejected; no other step changes.',
          'Every edge case is a check.',
        ],
      ],
    ],
    twist:
      'A colleague pastes your filled-in prompt into the team’s shared library exactly as it is.',
    twistOptions: [
      'Leave it; it worked for you.',
      'Delete the shared library.',
      'Ask the AI to remember it instead.',
      'Replace the case details with [slots], check nothing sensitive remains, and title it by when to use it.',
    ],
    twistAnswer: 3,
    twistWhy: 'A shared template must carry no one’s data and must say when to use it.',
  }),
  makeCase({
    id: 'market-stalls',
    tier: 3,
    title: 'Market stall booking requests',
    brief:
      'Requests are coming in for a market’s stall booking site. Match each to the right template, check a filled-in feature request, then rule on what comes up.',
    project: 'a market stall booking site in Django',
    requests: [
      ['r1', 'feature', 'Let traders book two stalls next to each other.', 'A new behaviour.'],
      [
        'r2',
        'security',
        'Review our stall booking form for ways a trader could book without paying the deposit.',
        'A defensive check of your own site for a named risk.',
      ],
      ['r3', 'explain', 'Explain Django’s CSRF protection like I’m new.', 'Understanding.'],
      ['r4', 'bug', 'The map shows stall 14 as free after it has been booked.', 'Wrong behaviour.'],
      [
        'r5',
        'review',
        'Check my BookingForm changes before they go live.',
        'A check before release.',
      ],
    ],
    filled: [
      'r1',
      [
        [
          's1',
          'good',
          'Goal',
          'Traders can book two adjacent stalls in one booking.',
          'One clear outcome.',
        ],
        [
          's2',
          'good',
          'Context',
          'Django; stalls are in Stall (number, row, position); bookings in Booking (trader, stall, date).',
          'What the change depends on.',
        ],
        [
          's3',
          'good',
          'Scope',
          'Only the booking form and its view; adjacent means the same row, positions next to each other.',
          'Bounded, with the key term defined.',
        ],
        ['s4', 'vague', 'Constraints', 'Use your judgement.', 'Hands every limit to the AI.'],
        [
          's5',
          'unsafe',
          'Example',
          'Trader record: Dave Pell, 14 Mill Lane, card ending 4421.',
          'A real trader’s address and card; use made-up data.',
        ],
        [
          's6',
          'good',
          'Out of scope',
          'Three or more stalls, and any change to prices.',
          'Says what not to build.',
        ],
        [
          's7',
          'good',
          'Acceptance',
          'Booking 14 and 15 in row B works; 14 and 16 is refused with “Pick stalls next to each other”; a booked stall cannot be picked.',
          'Checks for the right, wrong and taken cases.',
        ],
        [
          's8',
          'good',
          'Requested output',
          'List the files you will change and wait for my OK, then show the diff.',
          'A plan before code.',
        ],
        [
          's9',
          'misplaced',
          'Also',
          'Fix the map bug from yesterday too.',
          'A bug gets its own bug report.',
        ],
      ],
    ],
    twist: 'The AI’s reply also adds a price discount for double stalls.',
    twistOptions: [
      'Accept it; discounts are nice.',
      'Reject that part: prices are out of scope; ask for the change without it.',
      'Remove “Out of scope” from the template.',
      'Start a security review.',
    ],
    twistAnswer: 1,
    twistWhy: 'The out-of-scope slot exists so you can reject exactly this.',
  }),
];

/** The learner's own library fields in the tool, kept when a practice case starts. */
export const LIBRARY_OWN_FIELDS: readonly string[] = [
  'saved',
  'search',
  'selected',
  'title',
  'result',
];

/** A prompt the learner saved to their library. */
export type SavedPrompt = { readonly title: string; readonly body: string };

/** The library's saved prompts (the `saved` field, a JSON list); [] when unreadable. */
export const readSavedPrompts = (raw: string | undefined): SavedPrompt[] => {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is SavedPrompt =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as { title?: unknown }).title === 'string' &&
            typeof (item as { body?: unknown }).body === 'string',
        )
      : [];
  } catch {
    return [];
  }
};
