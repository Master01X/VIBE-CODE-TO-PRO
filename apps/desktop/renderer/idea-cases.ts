import type { LabCase } from './lab-engine.js';

/** How a sharp first spec files each thing a client says. */
export type StatementKind =
  'evidence' | 'assumption' | 'solution' | 'vague-success' | 'measurable-success' | 'out-of-scope';

export const STATEMENT_KINDS: readonly { id: StatementKind; label: string; meaning: string }[] = [
  {
    id: 'evidence',
    label: 'Evidence',
    meaning: 'Something seen or counted, with where it came from.',
  },
  { id: 'assumption', label: 'Assumption', meaning: 'A belief nobody has checked yet.' },
  {
    id: 'solution',
    label: 'Solution as problem',
    meaning: 'A feature described as if it were the need.',
  },
  { id: 'vague-success', label: 'Vague success', meaning: 'A goal nobody could watch happen.' },
  {
    id: 'measurable-success',
    label: 'Measurable success',
    meaning: 'Who does what, with a number or a time.',
  },
  {
    id: 'out-of-scope',
    label: 'Out of scope',
    meaning: 'Not needed for the smallest useful first version.',
  },
];

export interface PitchStatement {
  readonly id: string;
  readonly text: string;
  readonly kind: StatementKind;
  /** Why it is that kind: shown in the debrief and given to the Scorer. */
  readonly why: string;
}

export interface IdeaCase extends LabCase {
  readonly twist: string;
  /** Who pitches, and their one-line idea. */
  readonly client: { readonly name: string; readonly idea: string };
  readonly statements: readonly PitchStatement[];
  /** Candidate first versions; exactly one is the smallest useful action. */
  readonly cores: readonly string[];
  readonly core: number;
  readonly coreWhy: string;
  /** Requests the client adds once the core is chosen. */
  readonly twistStatements: readonly PitchStatement[];
  /** Hints by statement id (and "core"): level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<IdeaCase, 'answerKey' | 'statements' | 'twistStatements'> & {
  readonly statements: readonly (readonly [string, StatementKind, string, string])[];
  readonly twistStatements: readonly (readonly [string, StatementKind, string, string])[];
};

const toStatements = (rows: Spec['statements']): PitchStatement[] =>
  rows.map(([id, kind, text, why]) => ({ id, kind, text, why }));

const makeCase = (spec: Spec): IdeaCase => {
  const statements = toStatements(spec.statements);
  const twistStatements = toStatements(spec.twistStatements);
  return {
    ...spec,
    statements,
    twistStatements,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}: ${spec.client.idea}`,
      ...[...statements, ...twistStatements].map((s) => `"${s.text}" is ${s.kind}: ${s.why}`),
      `Smallest useful first version: ${spec.cores[spec.core]} (${spec.coreWhy})`,
    ].join('\n'),
  };
};

export const IDEA_CASES: readonly IdeaCase[] = [
  makeCase({
    id: 'gym-buddy',
    tier: 1,
    title: 'Gym buddy finder',
    brief:
      'A gym owner wants an app so members train together. Sort what they say before anyone builds.',
    twist: 'The owner is excited: “Can it also do payments and a leaderboard?”',
    client: {
      name: 'Rosa, gym owner',
      idea: 'An app that matches members who want a training partner.',
    },
    statements: [
      [
        'g1',
        'evidence',
        '12 of our 40 cancellations last month said “no one to train with” on the exit form.',
        'A count from a named source.',
      ],
      [
        'g2',
        'assumption',
        'Everyone wants a training partner.',
        'A belief about all members; nobody asked them.',
      ],
      [
        'g3',
        'solution',
        'The problem is that we do not have a matching algorithm.',
        'Names a feature, not what is hard for a member.',
      ],
      [
        'g4',
        'vague-success',
        'Members should feel more connected.',
        'No one could watch “feel connected” happen.',
      ],
      [
        'g5',
        'measurable-success',
        '20 members book a session with a partner in the first month.',
        'Who, what, a number and a time.',
      ],
      [
        'g6',
        'out-of-scope',
        'It needs a chat with voice notes.',
        'Not needed to find one partner for one session.',
      ],
      [
        'g7',
        'evidence',
        'Front desk staff wrote down 9 requests for a partner on the board in two weeks.',
        'Observed and counted, with where.',
      ],
    ],
    cores: [
      'A member posts a time they want to train and another member can join it',
      'Profiles, chat, matching, ratings and a calendar',
      'An AI coach that plans workouts for pairs',
      'A full social network for the gym',
    ],
    core: 0,
    coreWhy: 'One small action that already gets two people training together.',
    twistStatements: [
      [
        'g8',
        'out-of-scope',
        'Members pay for personal training in the app.',
        'Payments do not help find a partner; later, if at all.',
      ],
      [
        'g9',
        'out-of-scope',
        'A leaderboard of who trains most.',
        'Nice to have; not part of finding a partner.',
      ],
    ],
    hints: {
      g1: 'Is there a number and a source?',
      g3: 'Does it describe a person’s difficulty, or a feature?',
      g4: 'Could you film this happening?',
      core: 'Which option could you build in a week and still help one member?',
    },
  }),
  makeCase({
    id: 'recipe-waste',
    tier: 1,
    title: 'Leftover recipes',
    brief:
      'A student wants an app that stops food going to waste. Separate what is known from what is hoped.',
    twist: '“Could it also order groceries and track calories?”',
    client: {
      name: 'Jun, student',
      idea: 'An app that suggests recipes from what is left in the fridge.',
    },
    statements: [
      [
        'r1',
        'evidence',
        'In my flat we threw out 3 bags of food last week; I weighed them: 2.4 kg.',
        'Weighed and counted, first hand.',
      ],
      [
        'r2',
        'assumption',
        'Students would open an app before cooking.',
        'A guess about behaviour, not checked.',
      ],
      ['r3', 'solution', 'What we need is a smart fridge camera.', 'A device, not the difficulty.'],
      [
        'r4',
        'measurable-success',
        'My 4 flatmates log what they cook at least 3 times a week for 2 weeks.',
        'Who, what, how often, how long.',
      ],
      [
        'r5',
        'vague-success',
        'Less waste, more healthy eating.',
        'No number, no time, no one to watch.',
      ],
      ['r6', 'assumption', 'People know what is in their fridge.', 'Sounds true; not checked.'],
      ['r7', 'out-of-scope', 'Recipes in 12 languages.', 'The first users all share one language.'],
    ],
    cores: [
      'A grocery delivery app with recipes',
      'Type three ingredients, get two recipes that use them',
      'A camera that recognises food in the fridge',
      'A meal planner for the whole term',
    ],
    core: 1,
    coreWhy: 'The smallest action that turns leftovers into a meal today.',
    twistStatements: [
      [
        'r8',
        'out-of-scope',
        'Order groceries from the app.',
        'Buying more food is the opposite of using leftovers.',
      ],
      [
        'r9',
        'out-of-scope',
        'Track calories for every meal.',
        'A different problem (diet), not waste.',
      ],
    ],
    hints: {
      r1: 'Who measured this, and how?',
      r6: 'Has anyone checked this?',
      core: 'Which option needs no new device and works tonight?',
    },
  }),
  makeCase({
    id: 'clinic-queue',
    tier: 2,
    title: 'Waiting room queue',
    brief:
      'A clinic manager wants patients to stop crowding the waiting room. Some of the “facts” are not facts.',
    twist: '“The doctors also want video calls and an AI that diagnoses.”',
    client: {
      name: 'Dr Okafor, clinic manager',
      idea: 'Patients wait outside and get a text when it is their turn.',
    },
    statements: [
      [
        'c1',
        'evidence',
        'Reception counted 31 people in a room for 18 on Monday at 10:00.',
        'Counted, with a time and a place.',
      ],
      [
        'c2',
        'assumption',
        'All our patients have a phone that gets texts.',
        'Likely, but not checked, and some may not.',
      ],
      [
        'c3',
        'evidence',
        'Our booking log shows an average wait of 47 minutes in November.',
        'From a named record.',
      ],
      [
        'c4',
        'solution',
        'The problem is that we have no queue app.',
        'The missing app is a solution, not the need.',
      ],
      ['c5', 'vague-success', 'A calmer waiting room.', 'Who decides it is calm, and when?'],
      [
        'c6',
        'measurable-success',
        'At 10:00 on Mondays, no more than 18 people are in the room for 4 weeks.',
        'A number, a time, a period.',
      ],
      [
        'c7',
        'assumption',
        'Patients will come back on time when texted.',
        'The plan depends on it; nobody has tested it.',
      ],
      [
        'c8',
        'out-of-scope',
        'Patients rate the doctor after each visit.',
        'Does nothing for crowding.',
      ],
    ],
    cores: [
      'A full patient portal with records and bookings',
      'A kiosk that prints numbered tickets',
      'Reception adds a patient’s phone number and taps “Text now” when the room is ready',
      'A live map of every patient in the building',
    ],
    core: 2,
    coreWhy:
      'One action reception already does by hand; it tests whether patients come back on time.',
    twistStatements: [
      [
        'c9',
        'out-of-scope',
        'Video calls with the doctor.',
        'A different service; not the waiting room.',
      ],
      [
        'c10',
        'out-of-scope',
        'An AI that diagnoses patients while they wait.',
        'Unsafe and unrelated to the queue.',
      ],
    ],
    hints: {
      c2: 'Is this observed, or believed?',
      c7: 'What does the plan need to be true?',
      core: 'Which option tests the riskiest assumption cheapest?',
    },
  }),
  makeCase({
    id: 'tutor-match',
    tier: 2,
    title: 'Homework help line',
    brief:
      'A parent group wants older pupils to help younger ones with homework. Read closely: two claims sound like evidence.',
    twist: '“Parents want to pay tutors and see grades in the app too.”',
    client: {
      name: 'Parents’ association',
      idea: 'Year 11 pupils help Year 7 pupils with homework after school.',
    },
    statements: [
      [
        't1',
        'assumption',
        'Everyone knows Year 7s struggle with maths.',
        '“Everyone knows” is not a source.',
      ],
      [
        't2',
        'evidence',
        '17 Year 7 parents answered our form; 13 said homework takes over an hour.',
        'A count from a named form.',
      ],
      ['t3', 'assumption', 'Year 11 pupils have time after school.', 'Exam year; not checked.'],
      ['t4', 'solution', 'The school needs a tutoring platform.', 'A platform is a solution.'],
      [
        't5',
        'measurable-success',
        '10 Year 7 pupils get help at least once a week for the first 4 weeks.',
        'Who, what, how often, how long.',
      ],
      ['t6', 'vague-success', 'Pupils become more confident.', 'Not observable as written.'],
      [
        't7',
        'evidence',
        'The library logged 22 Year 7 visits asking for homework help in October.',
        'Logged by the library, with a month.',
      ],
      [
        't8',
        'out-of-scope',
        'Badges and levels for helpers.',
        'Not needed to get the first help sessions running.',
      ],
    ],
    cores: [
      'A Year 7 pupil picks a subject and a time; a Year 11 helper accepts it',
      'A marketplace where parents pay tutors',
      'Video lessons recorded by Year 11s',
      'An app that tracks every pupil’s grades',
    ],
    core: 0,
    coreWhy: 'The smallest action that gets one helper and one pupil together.',
    twistStatements: [
      [
        't9',
        'out-of-scope',
        'Parents pay tutors in the app.',
        'Payments change who helps and why; not the first version.',
      ],
      [
        't10',
        'out-of-scope',
        'Show each pupil’s grades to helpers.',
        'Private data the first version does not need.',
      ],
    ],
    hints: {
      t1: 'Who checked it?',
      t7: 'Is there a source and a count?',
      core: 'Which option needs no money and no recording?',
    },
  }),
  makeCase({
    id: 'farm-orders',
    tier: 3,
    title: 'Farm box orders',
    brief: 'A farmer sells veg boxes by phone and wants an app. Every statement sounds reasonable.',
    twist: '“And the drivers want route planning, and I’d like a loyalty scheme.”',
    client: {
      name: 'Mr Hale, farmer',
      idea: 'Customers order their weekly veg box online instead of calling.',
    },
    statements: [
      [
        'f1',
        'evidence',
        'My phone log shows 64 order calls last week, 41 of them on Sunday evening.',
        'From the phone log, with counts and a day.',
      ],
      [
        'f2',
        'assumption',
        'Customers prefer ordering online to calling.',
        'Some may like calling; not asked.',
      ],
      ['f3', 'solution', 'The issue is the lack of an e-commerce site.', 'The site is a solution.'],
      [
        'f4',
        'evidence',
        'I wrote down 7 orders I got wrong last month from bad phone lines.',
        'His own record, counted.',
      ],
      [
        'f5',
        'measurable-success',
        'By week 4, at least 30 of the weekly orders arrive without a phone call.',
        'A number and a deadline.',
      ],
      ['f6', 'vague-success', 'The business runs more smoothly.', 'Nobody could check it.'],
      [
        'f7',
        'assumption',
        'Older customers will manage a website.',
        'A belief about a group; untested.',
      ],
      [
        'f8',
        'out-of-scope',
        'Customers choose each vegetable in their box.',
        'Boxes are fixed today; not needed to stop the calls.',
      ],
    ],
    cores: [
      'A full online shop with stock levels',
      'A delivery-tracking app for drivers',
      'A one-page form: name, address, box size, week; orders land in one list',
      'A customer account system with saved cards',
    ],
    core: 2,
    coreWhy:
      'Replaces the Sunday calls with the smallest thing, and tests whether customers use it.',
    twistStatements: [
      ['f9', 'out-of-scope', 'Route planning for the drivers.', 'A different user and problem.'],
      ['f10', 'out-of-scope', 'A loyalty scheme with points.', 'Does nothing for ordering; later.'],
    ],
  }),
  makeCase({
    id: 'shift-swap',
    tier: 3,
    title: 'Shift swaps',
    brief:
      'A café chain manager wants staff to swap shifts without her. The pitch mixes needs, wishes and wins.',
    twist: '“Head office says: add payroll and holiday booking while you are at it.”',
    client: {
      name: 'Mei, café manager',
      idea: 'Staff swap shifts with each other and the rota updates itself.',
    },
    statements: [
      [
        's1',
        'evidence',
        'I counted 26 swap requests in our group chat in March; 5 ended with no one covering.',
        'Counted in a named place, with outcomes.',
      ],
      ['s2', 'solution', 'We need an AI rota optimiser.', 'A solution, and a big one.'],
      [
        's3',
        'assumption',
        'Staff will only swap with someone trained for the same role.',
        'Probably right, but a rule to check.',
      ],
      ['s4', 'vague-success', 'Fewer headaches for managers.', 'Not observable.'],
      [
        's5',
        'measurable-success',
        'In April, every swap request gets covered or refused within 24 hours.',
        'Every request, a time limit, a month.',
      ],
      [
        's6',
        'assumption',
        'Staff check the app more than the group chat.',
        'The plan relies on it; untested.',
      ],
      [
        's7',
        'evidence',
        'Two shifts in March opened late because the swap was never agreed: see the opening log.',
        'Logged, with a source.',
      ],
      [
        's8',
        'out-of-scope',
        'Staff can trade shifts across all 6 cafés.',
        'One café first; cross-site adds rules.',
      ],
    ],
    cores: [
      'A rota system for all 6 cafés',
      'Post a shift you cannot work; a trained colleague taps “I’ll take it” and the manager is told',
      'An AI that writes next month’s rota',
      'A chat app for staff',
    ],
    core: 1,
    coreWhy: 'The swap itself, in one café, with the manager informed: the smallest useful action.',
    twistStatements: [
      ['s9', 'out-of-scope', 'Payroll in the app.', 'Money and law; a different system.'],
      ['s10', 'out-of-scope', 'Holiday booking.', 'Related, but not needed for swaps.'],
    ],
  }),
];

/** The learner's own-project fields: New case and practice never clear them, and they are scored only in Own project mode. */
export const IDEA_OWN_FIELDS: readonly string[] = [
  'idea',
  'problem',
  'problemBasis',
  'audience',
  'contact',
  'coreFeature',
  'scopeIn',
  'scopeOut',
  'constraints',
  'successChecks',
  'unknowns',
  'scope',
  'success',
  'pipelineSheet',
  'result',
];
