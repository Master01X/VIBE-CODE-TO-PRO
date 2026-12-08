import type { LabCase } from './lab-engine.js';

/* ---------------------------------------------------------------------------------------------
 * Week 5 Day 2 practice. Each case holds a small fictional Spec Pack. Part C checks an AI
 * summary of the pack against the pack; Part D reviews the pack for cross-artifact conflicts
 * and judges an AI critic's findings. Checked locally: these cases never call the AI.
 * ------------------------------------------------------------------------------------------- */

export type SpecArtifact = 'prd' | 'flow' | 'data' | 'architecture' | 'wireframes' | 'features';

export const SPEC_ARTIFACTS: readonly { id: SpecArtifact; label: string }[] = [
  { id: 'prd', label: 'One-page PRD' },
  { id: 'flow', label: 'Stories and flow' },
  { id: 'data', label: 'Data model' },
  { id: 'architecture', label: 'Architecture one-pager' },
  { id: 'wireframes', label: 'Wireframes' },
  { id: 'features', label: 'Feature list (MVP)' },
];

export interface PackSection {
  readonly artifact: SpecArtifact;
  /** How a finding cites it, e.g. "PRD (Non-goals)". */
  readonly ref: string;
  readonly text: string;
}

export interface MiniPack {
  readonly project: string;
  readonly pitch: string;
  readonly sections: readonly PackSection[];
}

/* Part C: the AI's final summary, checked against the pack. */

export type SummaryCheck = 'confirmed' | 'open' | 'contradicts' | 'unsupported';

export const SUMMARY_CHECKS: readonly { id: SummaryCheck; label: string; meaning: string }[] = [
  { id: 'confirmed', label: 'Confirmed', meaning: 'The pack says this: keep it, and cite where.' },
  {
    id: 'open',
    label: 'Open question',
    meaning: 'The pack leaves this undecided, and the line says so: keep it as a question.',
  },
  {
    id: 'contradicts',
    label: 'Contradicts the pack',
    meaning: 'The pack says otherwise: fix it, and cite where.',
  },
  {
    id: 'unsupported',
    label: 'Unsupported',
    meaning: 'Nothing in the pack says this: take it out.',
  },
];

export interface AiSummaryLine {
  readonly id: string;
  readonly text: string;
  readonly check: SummaryCheck;
  /** For confirmed and contradicting lines: the artifacts that settle it (any one is right). */
  readonly sources: readonly SpecArtifact[];
  readonly why: string;
}

export interface SummaryCase extends LabCase {
  readonly twist: string;
  readonly pack: MiniPack;
  readonly lines: readonly AiSummaryLine[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "lines", "sources" or line id: level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

/* Part D: the cross-artifact review. */

export type ReviewCheckId = 'users' | 'flow' | 'data' | 'architecture' | 'wireframes' | 'scope';

/** The lesson's consistency checks, in its order. */
export const REVIEW_CHECKS: readonly { id: ReviewCheckId; label: string; question: string }[] = [
  {
    id: 'users',
    label: 'Same users and problem',
    question: 'Do all artifacts describe the same users and problem?',
  },
  {
    id: 'flow',
    label: 'Flow fits the MVP',
    question: 'Can every flow step be done with MVP features?',
  },
  {
    id: 'data',
    label: 'Data covers it',
    question: 'Does the data model hold everything the flow and screens need?',
  },
  {
    id: 'architecture',
    label: 'Architecture fits',
    question: 'Do the architecture’s parts match the plan, with nothing extra?',
  },
  {
    id: 'wireframes',
    label: 'Screens show the flow',
    question: 'Do the wireframes show the flow’s key actions?',
  },
  {
    id: 'scope',
    label: 'Exclusions hold',
    question: 'Do the PRD non-goals and “Out” items stay out of every artifact?',
  },
];

export type CheckResult = 'consistent' | 'conflict';

export const CHECK_RESULTS: readonly { id: CheckResult; label: string; meaning: string }[] = [
  { id: 'consistent', label: 'Consistent', meaning: 'Every artifact agrees on this.' },
  {
    id: 'conflict',
    label: 'Conflict',
    meaning: 'Two artifacts disagree, or one is missing what another needs.',
  },
];

export type FindingVerdict = 'valid' | 'misquotes' | 'invented' | 'rewrites';

export const FINDING_VERDICTS: readonly { id: FindingVerdict; label: string; meaning: string }[] = [
  {
    id: 'valid',
    label: 'Valid',
    meaning: 'A real problem, and the cited sections say what the finding claims.',
  },
  { id: 'misquotes', label: 'Misquotes', meaning: 'Cites a section that does not say that.' },
  {
    id: 'invented',
    label: 'Invents facts',
    meaning: 'Claims research, numbers or needs that no artifact contains.',
  },
  {
    id: 'rewrites',
    label: 'Rewrites your work',
    meaning: 'Changes the pack instead of reporting the problem and suggesting options.',
  },
];

export interface PackCheck {
  readonly id: ReviewCheckId;
  readonly result: CheckResult;
  readonly why: string;
}

export interface CriticFinding {
  readonly id: string;
  readonly text: string;
  readonly verdict: FindingVerdict;
  readonly why: string;
}

export interface ReviewCase extends LabCase {
  readonly twist: string;
  readonly pack: MiniPack;
  /** One per check, in `REVIEW_CHECKS` order. */
  readonly checks: readonly PackCheck[];
  readonly findings: readonly CriticFinding[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "checks", "findings", check id or finding id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Section = readonly [SpecArtifact, string, string];
const pack = (project: string, pitch: string, sections: readonly Section[]): MiniPack => ({
  project,
  pitch,
  sections: sections.map(([artifact, ref, text]) => ({ artifact, ref, text })),
});

type Twist = Pick<SummaryCase, 'twist' | 'twistOptions' | 'twistAnswer' | 'twistWhy'>;
type Common = Pick<LabCase, 'id' | 'tier' | 'title'>;

const makeSummaryCase = (
  common: Common,
  miniPack: MiniPack,
  lines: readonly (readonly [string, SummaryCheck, readonly SpecArtifact[], string, string])[],
  twist: Twist,
  hints?: Readonly<Record<string, string>>,
): SummaryCase => {
  const items = lines.map(([id, check, sources, text, why]) => ({ id, check, sources, text, why }));
  return {
    ...common,
    ...twist,
    ...(hints && { hints }),
    brief: `An AI drafted the final summary of the ${miniPack.project} Spec Pack. Check every line against the pack, cite where the pack settles it, then rule on what comes up.`,
    pack: miniPack,
    lines: items,
    answerKey: [
      `Case: ${common.title}. Pack: ${miniPack.project}`,
      ...items.map(
        (line) =>
          `Summary line "${line.text}" is ${labelOf(SUMMARY_CHECKS, line.check)}${
            line.sources.length
              ? ` (${line.sources.map((s) => labelOf(SPEC_ARTIFACTS, s)).join(' or ')})`
              : ''
          }: ${line.why}`,
      ),
      `Twist ruling: ${twist.twistOptions[twist.twistAnswer]} (${twist.twistWhy})`,
    ].join('\n'),
  };
};

const makeReviewCase = (
  common: Common,
  miniPack: MiniPack,
  checks: Readonly<Record<ReviewCheckId, readonly [CheckResult, string]>>,
  findings: readonly (readonly [string, FindingVerdict, string, string])[],
  twist: Twist,
  hints?: Readonly<Record<string, string>>,
): ReviewCase => {
  const rows = REVIEW_CHECKS.map(({ id }) => ({ id, result: checks[id][0], why: checks[id][1] }));
  const items = findings.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  return {
    ...common,
    ...twist,
    ...(hints && { hints }),
    brief: `Review the ${miniPack.project} Spec Pack yourself, check by check, then judge what an AI critic reported, and rule on what comes up.`,
    pack: miniPack,
    checks: rows,
    findings: items,
    answerKey: [
      `Case: ${common.title}. Pack: ${miniPack.project}`,
      ...rows.map(
        (row) =>
          `Check "${labelOf(REVIEW_CHECKS, row.id)}" is ${labelOf(CHECK_RESULTS, row.result)}: ${row.why}`,
      ),
      ...items.map(
        (item) =>
          `Finding "${item.text}" is ${labelOf(FINDING_VERDICTS, item.verdict)}: ${item.why}`,
      ),
      `Twist ruling: ${twist.twistOptions[twist.twistAnswer]} (${twist.twistWhy})`,
    ].join('\n'),
  };
};

/* ---------------------------------- The six packs ---------------------------------- */

const SHELF_SWAP = pack('Shelf Swap', 'a book swap board for students at one school', [
  [
    'prd',
    'PRD (Goal)',
    'Help students at one school list books they have finished and swap them with classmates.',
  ],
  ['prd', 'PRD (Non-goals)', 'No payments, no delivery and no chat in the MVP.'],
  ['prd', 'PRD (Open questions)', 'Should teachers approve listings? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) A student lists a book → 2) Another student requests it → 3) They agree a swap time at school → 4) The owner marks it swapped.',
  ],
  [
    'data',
    'Data (Entities)',
    'Book (id, title, owner, condition, status: listed or requested). Request (id, book_id, requester, created_at).',
  ],
  ['architecture', 'Architecture (Parts)', 'Browser pages → hosted backend → one database.'],
  [
    'wireframes',
    'Wireframes (Pages)',
    'List page: title and condition. Book page: title, condition, a Request button, a Message owner box, and Mark swapped for the owner.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: list a book, request a book, mark swapped. Later: ratings. Out: payments, delivery, chat.',
  ],
]);

const PARK_WALKS = pack('Park Walks', 'group dog walks for owners at one park', [
  ['prd', 'PRD (Goal)', 'Help dog owners at Riverside Park arrange group walks with other owners.'],
  ['prd', 'PRD (Non-goals)', 'No GPS tracking, no payments and no vet records in the MVP.'],
  ['prd', 'PRD (Open questions)', 'Can owners of puppies under six months join? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) An owner creates a walk with a time and meeting point → 2) Others join it → 3) The creator confirms or cancels it the day before.',
  ],
  [
    'data',
    'Data (Entities)',
    'Walk (id, creator, time, meeting_point, status: planned, confirmed or cancelled). Joiner (walk_id, owner_name).',
  ],
  [
    'architecture',
    'Architecture (Parts)',
    'Browser pages → hosted backend → one database → a GPS tracking service.',
  ],
  [
    'wireframes',
    'Wireframes (Pages)',
    'Create page: time and meeting point. Walk page: the joiners, a Join button, and Confirm or Cancel for the creator.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: create a walk, join a walk, confirm or cancel. Later: a walk size limit. Out: GPS, payments.',
  ],
]);

const HOMEWORK_HELP = pack('Homework Help', 'volunteer homework tutors at a library', [
  [
    'prd',
    'PRD (Goal)',
    'Match secondary students with volunteer tutors for one-hour homework sessions at the library.',
  ],
  ['prd', 'PRD (Users)', 'Students aged 11 to 16, volunteer tutors, and one library coordinator.'],
  ['prd', 'PRD (Non-goals)', 'No video calls and no payments in the MVP.'],
  ['prd', 'PRD (Open questions)', 'Should parents get a copy of each booking? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) A student picks a subject and a free slot → 2) The coordinator approves the booking → 3) Tutor and student meet at the library → 4) The tutor marks the session done.',
  ],
  [
    'data',
    'Data (Entities)',
    'Session (id, subject, slot, student, tutor, status: requested, approved or done). Tutor (id, name, subjects).',
  ],
  ['architecture', 'Architecture (Parts)', 'Browser pages → hosted backend → one database.'],
  [
    'wireframes',
    'Wireframes (Pages)',
    'Booking page: subjects, free slots, the tutor’s photo and a Request button. Coordinator page: pending requests with Approve. Session page: time, place, Mark done for the tutor, and a Start video call button.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: request a session, mark it done. Later: coordinator approval, tutor ratings. Out: video calls, payments.',
  ],
]);

const LUNCH_ORDERS = pack('Lunch Orders', 'lunch pre-orders at an office canteen', [
  [
    'prd',
    'PRD (Goal)',
    'Let staff at one office pre-order lunch from the canteen by 11am, so less food is wasted.',
  ],
  [
    'prd',
    'PRD (Non-goals)',
    'No card payments in the app (staff pay at the till) and no delivery.',
  ],
  ['prd', 'PRD (Open questions)', 'Should the menu show allergens? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) A staff member or a visitor picks a dish before 11am → 2) The kitchen sees the day’s order list at 11am → 3) They collect and pay at the till.',
  ],
  [
    'data',
    'Data (Entities)',
    'Order (id, staff_name, dish, day, delivery_desk, collected). Dish (id, name, price).',
  ],
  ['architecture', 'Architecture (Parts)', 'Browser pages → hosted backend → one database.'],
  [
    'wireframes',
    'Wireframes (Pages)',
    'Order page: today’s dishes with prices and an Order button. Confirmation page: your dish and “Pay at the till”.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: order a dish, the kitchen order list. Later: guest orders. Out: delivery, card payments.',
  ],
]);

const BIKE_KITCHEN = pack('Bike Kitchen', 'repair job tracking at a community bike workshop', [
  [
    'prd',
    'PRD (Goal)',
    'Let the Bike Kitchen’s volunteers track each repair from drop-off to pick-up, so no bike is forgotten.',
  ],
  [
    'prd',
    'PRD (Users)',
    'Volunteer mechanics and the front-desk volunteer. Bike owners do not use the app.',
  ],
  [
    'prd',
    'PRD (Non-goals)',
    'No online booking, no payments and no text messages to owners in the MVP.',
  ],
  ['prd', 'PRD (Open questions)', 'Should jobs record the parts used? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) The front desk logs a bike at drop-off → 2) A mechanic claims the job → 3) The mechanic marks it ready → 4) The front desk phones the owner → 5) The front desk marks it collected.',
  ],
  [
    'data',
    'Data (Entities)',
    'Job (id, bike_description, owner_phone, status: logged, claimed, ready or collected, dropped_at).',
  ],
  [
    'architecture',
    'Architecture (Parts)',
    'Browser pages → hosted backend → one database → an image-recognition service that identifies bike models.',
  ],
  [
    'wireframes',
    'Wireframes (Pages)',
    'Desk page: a Log a bike form and jobs by status, with Mark collected. Mechanic page: unclaimed jobs with Claim, and my jobs with Mark ready. Owner page: owners log in to see their repair’s status.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: log a bike, claim a job, mark ready, mark collected. Later: a volunteer rota. Out: booking, payments, texts.',
  ],
]);

const SEED_LIBRARY = pack('Seed Library', 'seed lending at a public library', [
  [
    'prd',
    'PRD (Goal)',
    'Let library members borrow seed packets and record the seeds they return after harvest.',
  ],
  ['prd', 'PRD (Users)', 'Library members and two seed librarians.'],
  ['prd', 'PRD (Non-goals)', 'No home delivery, no selling seeds and no growing tips in the MVP.'],
  ['prd', 'PRD (Open questions)', 'Should members see who else borrowed a variety? Not decided.'],
  [
    'flow',
    'Flow (Main)',
    '1) A member searches varieties → 2) Reserves a packet online → 3) Collects it at the desk, where a librarian records the loan → 4) After harvest, returns seeds, and the librarian records the amount.',
  ],
  [
    'data',
    'Data (Entities)',
    'Variety (id, name, stock). Loan (id, member, variety_id, borrowed_at, returned_amount).',
  ],
  ['architecture', 'Architecture (Parts)', 'Browser pages → hosted backend → one database.'],
  [
    'wireframes',
    'Wireframes (Pages)',
    'Search page: varieties with stock and a Reserve button. Desk page: record a loan; record a return with the amount and the seed quality. Variety page: name, stock and a Growing tips panel.',
  ],
  [
    'features',
    'Features (MVP)',
    'MVP: search, record a loan, record a return. Later: reminders before planting season. Out: delivery, sales, growing tips.',
  ],
]);

/* ---------------------------------- Part C cases ---------------------------------- */

export const SUMMARY_CASES: readonly SummaryCase[] = [
  makeSummaryCase(
    { id: 'shelf-swap-summary', tier: 1, title: 'Shelf Swap summary' },
    SHELF_SWAP,
    [
      [
        'l1',
        'confirmed',
        ['prd'],
        'Students at one school list books they have finished and swap them with classmates.',
        'PRD (Goal) says exactly this.',
      ],
      [
        'l2',
        'contradicts',
        ['prd', 'features'],
        'Students pay a small fee for each swap.',
        'PRD (Non-goals) and the feature list both rule out payments.',
      ],
      [
        'l3',
        'unsupported',
        [],
        'Each student can list at most three books a term.',
        'No artifact sets a limit; the AI added it.',
      ],
      [
        'l4',
        'open',
        [],
        'Whether teachers approve listings is still to be decided.',
        'PRD (Open questions) leaves it undecided, and the line says so.',
      ],
    ],
    {
      twist: 'The head teacher decides that a teacher must approve every listing.',
      twistOptions: [
        'Record the decision in the PRD and the feature list first, then change the summary line from open to confirmed.',
        'Change the summary only; the pack can catch up later.',
        'Keep the line as an open question.',
        'Add teacher accounts, a dashboard and email alerts to the summary.',
      ],
      twistAnswer: 0,
      twistWhy:
        'The summary reports the pack, so the pack changes first. Keeping it open ignores the decision; the extras were never decided.',
    },
    {
      lines:
        'Look for each line in the pack. Found and agrees: confirmed. Found and disagrees: contradicts. Found as undecided: open. Not found: unsupported.',
      l3: 'Search the pack for any limit on listings.',
      sources: 'Name the artifact that says it, or that says the opposite.',
    },
  ),
  makeSummaryCase(
    { id: 'park-walks-summary', tier: 1, title: 'Park Walks summary' },
    PARK_WALKS,
    [
      [
        'l1',
        'contradicts',
        ['prd', 'features'],
        'Walkers can follow the group live on a map.',
        'Live tracking is GPS, which PRD (Non-goals) and the feature list exclude.',
      ],
      [
        'l2',
        'confirmed',
        ['flow', 'data'],
        'The creator confirms or cancels each walk the day before.',
        'Flow (Main) step 3, and the Walk status holds both.',
      ],
      [
        'l3',
        'open',
        [],
        'Whether puppies under six months can join is still to be decided.',
        'PRD (Open questions) leaves it undecided.',
      ],
      [
        'l4',
        'unsupported',
        [],
        'Walks happen every Saturday at 9am.',
        'Walk times are set by each creator; no artifact fixes a time.',
      ],
    ],
    {
      twist: 'The park’s rules say dogs in groups of more than six must be on leads.',
      twistOptions: [
        'Add it to the summary as a confirmed rule.',
        'Add the rule to the PRD constraints first, then to the summary as confirmed, citing the PRD.',
        'Leave it out; it is not a software matter.',
        'Add a lead-checking feature to the MVP.',
      ],
      twistAnswer: 1,
      twistWhy:
        'A confirmed line needs a source in the pack. A rule that limits group walks matters to the plan, but it does not need a feature.',
    },
    {
      lines: 'One line describes something the pack excludes under another name.',
      l1: 'What would a live map need?',
      sources: 'A line can be settled by more than one artifact; any of them is right.',
    },
  ),
  makeSummaryCase(
    { id: 'homework-help-summary', tier: 2, title: 'Homework Help summary' },
    HOMEWORK_HELP,
    [
      [
        'l1',
        'confirmed',
        ['prd'],
        'Students aged 11 to 16 book one-hour homework sessions with volunteer tutors at the library.',
        'The PRD (Goal) and PRD (Users) say so.',
      ],
      [
        'l2',
        'unsupported',
        [],
        'Tutors are paid travel expenses each month.',
        'No artifact mentions expenses; the AI added it.',
      ],
      [
        'l3',
        'contradicts',
        ['prd', 'features'],
        'Sessions can also happen by video call.',
        'PRD (Non-goals) and the feature list exclude video calls.',
      ],
      [
        'l4',
        'open',
        [],
        'Whether parents get a copy of each booking is still to be decided.',
        'PRD (Open questions) leaves it undecided.',
      ],
      [
        'l5',
        'confirmed',
        ['flow', 'features'],
        'The tutor marks each session done afterwards.',
        'Flow (Main) step 4, and “mark it done” is an MVP feature.',
      ],
    ],
    {
      twist: 'The library manager asks for the summary to say the service is “safe for children”.',
      twistOptions: [
        'Add the phrase; it sounds reassuring.',
        'Add it as an open question: what does “safe” require, such as who can see bookings? Nothing in the pack covers it yet.',
        'Write that every tutor is background-checked.',
        'Refuse to change the summary.',
      ],
      twistAnswer: 1,
      twistWhy:
        'A promise with nothing behind it misleads. Turning it into a question puts it on the plan without inventing checks.',
    },
    {
      lines: 'Two lines are confirmed. One adds money nobody planned.',
      sources: 'For the video line, look at what the PRD and the feature list leave out.',
    },
  ),
  makeSummaryCase(
    { id: 'lunch-orders-summary', tier: 2, title: 'Lunch Orders summary' },
    LUNCH_ORDERS,
    [
      [
        'l1',
        'unsupported',
        [],
        'Orders close at 10am on Fridays.',
        'Every artifact says 11am; no Friday rule exists.',
      ],
      [
        'l2',
        'confirmed',
        ['prd', 'flow'],
        'Staff pick a dish before 11am, and the kitchen sees the day’s list at 11am.',
        'PRD (Goal) and Flow (Main) steps 1 and 2.',
      ],
      [
        'l3',
        'contradicts',
        ['prd', 'features'],
        'Staff pay by card when they order.',
        'PRD (Non-goals): no card payments, staff pay at the till.',
      ],
      [
        'l4',
        'open',
        [],
        'Whether the menu shows allergens is still to be decided.',
        'PRD (Open questions) leaves it undecided.',
      ],
      ['l5', 'confirmed', ['prd'], 'The aim is less wasted food.', 'PRD (Goal) says so.'],
    ],
    {
      twist: 'The canteen manager wants the summary to promise “zero food waste”.',
      twistOptions: [
        'Promise it; it matches the goal.',
        'Remove the goal so nothing can be promised.',
        'Add a smart scale that weighs the waste.',
        'Keep the goal as the PRD states it, “less wasted food”, and add how waste will be measured as an open question.',
      ],
      twistAnswer: 3,
      twistWhy:
        'The summary must not promise more than the PRD. How success is measured is a fair open question.',
    },
    {
      lines: 'Watch the times and the days.',
      l1: 'What time does the PRD give, and does it name a day?',
    },
  ),
  makeSummaryCase(
    { id: 'bike-kitchen-summary', tier: 3, title: 'Bike Kitchen summary' },
    BIKE_KITCHEN,
    [
      [
        'l1',
        'confirmed',
        ['prd'],
        'Volunteers track each repair from drop-off to pick-up, so no bike is forgotten.',
        'PRD (Goal).',
      ],
      [
        'l2',
        'contradicts',
        ['prd'],
        'Bike owners log in to check on their repair.',
        'PRD (Users) says owners do not use the app (the Owner page wireframe is the stray part).',
      ],
      [
        'l3',
        'unsupported',
        [],
        'Repairs take no more than a week.',
        'No artifact promises a turnaround.',
      ],
      [
        'l4',
        'open',
        [],
        'Whether jobs record the parts used is still to be decided.',
        'PRD (Open questions) leaves it undecided.',
      ],
      [
        'l5',
        'confirmed',
        ['flow', 'features'],
        'A mechanic claims a job, then marks it ready.',
        'Flow (Main) steps 2 and 3; both are MVP features.',
      ],
      [
        'l6',
        'contradicts',
        ['prd', 'features'],
        'Owners get a text when their bike is ready.',
        'Texts are excluded; Flow (Main) has the front desk phone the owner.',
      ],
    ],
    {
      twist: 'A volunteer asks for the summary to say “owners will be texted in a later version”.',
      twistOptions: [
        'Add it as confirmed.',
        'Leave texts out entirely, even though someone asked.',
        'Add it as an open question: the pack excludes texts from the MVP and says nothing about later.',
        'Add texts to the MVP.',
      ],
      twistAnswer: 2,
      twistWhy:
        'The pack only rules texts out of the MVP; “later” is undecided, so it is a question, not a promise.',
    },
  ),
  makeSummaryCase(
    { id: 'seed-library-summary', tier: 3, title: 'Seed Library summary' },
    SEED_LIBRARY,
    [
      [
        'l1',
        'confirmed',
        ['prd', 'flow'],
        'Members borrow seed packets and return seeds after harvest.',
        'PRD (Goal) and Flow (Main).',
      ],
      [
        'l2',
        'unsupported',
        [],
        'Each member may borrow five packets a season.',
        'No artifact sets a limit.',
      ],
      [
        'l3',
        'open',
        [],
        'Whether members can see who else borrowed a variety is still to be decided.',
        'PRD (Open questions) leaves it undecided.',
      ],
      [
        'l4',
        'contradicts',
        ['prd', 'features'],
        'Members can order packets for home delivery.',
        'PRD (Non-goals) and the feature list exclude delivery.',
      ],
      [
        'l5',
        'confirmed',
        ['flow', 'data'],
        'Librarians record how much seed each member returns.',
        'Flow (Main) step 4 and Loan.returned_amount.',
      ],
      [
        'l6',
        'contradicts',
        ['features'],
        'Members get reminders before planting season from day one.',
        'The feature list puts reminders under Later, not the MVP.',
      ],
    ],
    {
      twist:
        'A reviewer says the open question should come first, because it decides how private loans are.',
      twistOptions: [
        'Move it to the top, keep it labelled as open, and say why it matters: privacy.',
        'Decide it yourself in the summary: members can see each other’s loans.',
        'Delete it; open questions make the summary look unfinished.',
        'Mark it confirmed.',
      ],
      twistAnswer: 0,
      twistWhy:
        'Order can show importance, but the summary must not decide or hide what the pack leaves open.',
    },
  ),
];

/* ---------------------------------- Part D cases ---------------------------------- */

export const REVIEW_CASES: readonly ReviewCase[] = [
  makeReviewCase(
    { id: 'shelf-swap-review', tier: 1, title: 'Shelf Swap review' },
    SHELF_SWAP,
    {
      users: ['consistent', 'Every artifact is about students at one school swapping books.'],
      flow: ['consistent', 'Listing, requesting and marking swapped are all MVP features.'],
      data: [
        'conflict',
        'Flow step 4 marks a book swapped, but Book.status holds only listed or requested.',
      ],
      architecture: ['consistent', 'Pages, one backend and one database cover the plan.'],
      wireframes: ['consistent', 'The pages show listing, Request and Mark swapped.'],
      scope: [
        'conflict',
        'The Book page has a Message owner box, but PRD (Non-goals) and the feature list exclude chat.',
      ],
    },
    [
      [
        'f1',
        'valid',
        'Scope: Wireframes (Pages) shows a Message owner box, but PRD (Non-goals) says no chat in the MVP.',
        'Both sections say exactly that.',
      ],
      [
        'f2',
        'misquotes',
        'Architecture (Parts) lists a payment service, which PRD (Non-goals) rules out.',
        'Architecture (Parts) lists no payment service.',
      ],
      [
        'f3',
        'rewrites',
        'I have changed Features (MVP) to include chat, so the wireframe now matches.',
        'A critic reports and suggests; the owner decides and edits.',
      ],
    ],
    {
      twist:
        'The critic rates the message box finding “high”. You own the pack. What do you record?',
      twistOptions: [
        'Reject it: the critic should have fixed it.',
        'Revise: take the message box out of the MVP wireframe (or mark it Later), and note why: PRD (Non-goals) rules out chat.',
        'Move chat into the MVP so nothing else has to change.',
        'Ignore it until after launch.',
      ],
      twistAnswer: 1,
      twistWhy:
        'The finding is real and the PRD sets the boundary, so the stray wireframe changes, with a recorded reason.',
    },
    {
      checks:
        'Trace each check across the artifacts. A missing value is as much a conflict as two that disagree.',
      data: 'Compare the flow’s last step with the Book statuses.',
      findings: 'Open the section each finding cites and see if it says what the finding claims.',
      f2: 'What does Architecture (Parts) actually list?',
    },
  ),
  makeReviewCase(
    { id: 'park-walks-review', tier: 1, title: 'Park Walks review' },
    PARK_WALKS,
    {
      users: ['consistent', 'Every artifact is about dog owners at one park.'],
      flow: ['consistent', 'Creating, joining and confirming or cancelling are all MVP features.'],
      data: ['consistent', 'Walk and Joiner hold the time, place, joiners and every status.'],
      architecture: ['conflict', 'A GPS tracking service is a part nothing in the plan uses.'],
      wireframes: ['consistent', 'Create, Join, Confirm and Cancel all appear.'],
      scope: [
        'conflict',
        'The same GPS service breaks PRD (Non-goals): one stray part can fail two checks.',
      ],
    },
    [
      [
        'f1',
        'invented',
        'Research shows most owners want evening walks, so the flow needs an evening filter.',
        'No artifact contains any research.',
      ],
      [
        'f2',
        'valid',
        'Architecture (Parts) includes a GPS tracking service, but PRD (Non-goals) and Features (MVP) exclude GPS.',
        'All three sections say what the finding claims.',
      ],
      [
        'f3',
        'misquotes',
        'Data (Entities) has no status for cancelled walks, yet Flow (Main) lets the creator cancel.',
        'Walk.status includes cancelled.',
      ],
    ],
    {
      twist: 'You might add GPS in a later version. The critic still rates the GPS finding “high”.',
      twistOptions: [
        'Keep GPS in the architecture now, so it is ready.',
        'Reject the finding; it is only the architecture.',
        'Revise: take GPS out of the MVP architecture and note it under Later, so every artifact agrees on scope.',
        'Move GPS into the MVP to match the architecture.',
      ],
      twistAnswer: 2,
      twistWhy: 'Planning for later belongs under Later, not in the MVP’s parts.',
    },
    {
      checks: 'Read the architecture against the PRD non-goals.',
      findings: 'One finding quotes research. Is there any research in the pack?',
    },
  ),
  makeReviewCase(
    { id: 'homework-help-review', tier: 2, title: 'Homework Help review' },
    HOMEWORK_HELP,
    {
      users: ['consistent', 'Students, tutors and a coordinator throughout.'],
      flow: [
        'conflict',
        'Flow step 2 needs coordinator approval, but the feature list puts approval under Later.',
      ],
      data: ['conflict', 'The Booking page shows the tutor’s photo, but Tutor has no photo field.'],
      architecture: ['consistent', 'Pages, one backend and one database cover the plan.'],
      wireframes: ['consistent', 'Request, Approve and Mark done all appear.'],
      scope: [
        'conflict',
        'The Session page has a Start video call button, but video calls are excluded.',
      ],
    },
    [
      [
        'f1',
        'valid',
        'Flow (Main) step 2 needs coordinator approval, but Features (MVP) lists approval as Later.',
        'Both sections say so.',
      ],
      [
        'f2',
        'rewrites',
        'I moved the tutor’s photo into Data (Entities) for you.',
        'Changing the pack is the owner’s call.',
      ],
      [
        'f3',
        'invented',
        'Tutors need background checks stored in the app.',
        'No artifact mentions checks; a critic can ask about it, not state it as a need.',
      ],
      [
        'f4',
        'misquotes',
        'PRD (Users) lists parents, but no flow serves them.',
        'PRD (Users) does not list parents.',
      ],
    ],
    {
      twist: 'The coordinator says approving every booking is essential from day one.',
      twistOptions: [
        'Revise: move coordinator approval into Features (MVP), and check the data model holds the approved status (it does).',
        'Revise: drop step 2 from the flow.',
        'Reject the finding; the coordinator will approve by email.',
        'Ask the critic to rewrite the feature list.',
      ],
      twistAnswer: 0,
      twistWhy:
        'With approval essential, the feature list moves to match the flow, and the data already supports it.',
    },
    {
      checks: 'Three checks fail. Compare what each page shows with what the data holds.',
      findings: 'Check each cited section word for word.',
      f3: 'Is there anything about checks in the pack?',
    },
  ),
  makeReviewCase(
    { id: 'lunch-orders-review', tier: 2, title: 'Lunch Orders review' },
    LUNCH_ORDERS,
    {
      users: [
        'conflict',
        'Flow step 1 lets a visitor order, but PRD (Goal) is for staff, and guest orders are Later.',
      ],
      flow: ['consistent', 'Ordering and the kitchen order list are MVP features.'],
      data: ['consistent', 'Order and Dish hold everything the flow and pages show.'],
      architecture: ['consistent', 'Pages, one backend and one database cover the plan.'],
      wireframes: [
        'conflict',
        'Flow step 2 has the kitchen see the order list, but no page shows it.',
      ],
      scope: ['conflict', 'Order has a delivery_desk field, but delivery is excluded.'],
    },
    [
      [
        'f1',
        'misquotes',
        'Features (MVP) lists guest orders, but PRD (Goal) is staff only.',
        'The feature list puts guest orders under Later, not the MVP.',
      ],
      [
        'f2',
        'valid',
        'Wireframes (Pages) show no kitchen screen, but Flow (Main) step 2 needs the kitchen to see the order list.',
        'Both sections say so.',
      ],
      [
        'f3',
        'valid',
        'Data (Entities) has a delivery_desk field, but PRD (Non-goals) excludes delivery.',
        'Both sections say so.',
      ],
      [
        'f4',
        'invented',
        'Staff surveys say most people want vegetarian options, so Dish needs a diet field.',
        'No survey appears anywhere in the pack.',
      ],
    ],
    {
      twist:
        'The kitchen manager says they print the list each morning, so a kitchen screen is not needed.',
      twistOptions: [
        'Accept the finding and add a kitchen screen anyway.',
        'Revise: change Flow (Main) step 2 to “the list is printed at 11am” and add printing to the feature list, so the pack agrees.',
        'Reject the finding and change nothing; the manager knows.',
        'Delete the kitchen step from the flow.',
      ],
      twistAnswer: 1,
      twistWhy:
        'The finding stands: no artifact shows how the kitchen gets the list. The fix records the real way it works.',
    },
    {
      checks: 'Who is allowed to order, according to the PRD?',
      findings: 'Two findings are valid.',
    },
  ),
  makeReviewCase(
    { id: 'bike-kitchen-review', tier: 3, title: 'Bike Kitchen review' },
    BIKE_KITCHEN,
    {
      users: [
        'conflict',
        'The Owner page has owners log in, but PRD (Users) says owners do not use the app.',
      ],
      flow: [
        'consistent',
        'Every app step is an MVP feature; phoning the owner happens outside the app.',
      ],
      data: ['conflict', 'A mechanic claims a job, but Job has no field for who claimed it.'],
      architecture: [
        'conflict',
        'An image-recognition service is a part nothing in the plan uses.',
      ],
      wireframes: ['consistent', 'Log, Claim, Mark ready and Mark collected all appear.'],
      scope: ['consistent', 'No excluded item (booking, payments, texts) appears anywhere.'],
    },
    [
      [
        'f1',
        'valid',
        'Wireframes (Pages) has an Owner page with a login, but PRD (Users) says owners do not use the app.',
        'Both sections say so.',
      ],
      [
        'f2',
        'misquotes',
        'Flow (Main) step 4 sends owners a text, which PRD (Non-goals) excludes.',
        'Step 4 has the front desk phone the owner.',
      ],
      [
        'f3',
        'valid',
        'Flow (Main) step 2 has a mechanic claim a job, but Data (Entities) has no field for who claimed it.',
        'Both sections say so.',
      ],
      [
        'f4',
        'rewrites',
        'I have deleted the image-recognition service from Architecture (Parts), since nothing needs it.',
        'Right problem, wrong role: the critic changed the pack itself.',
      ],
      [
        'f5',
        'invented',
        'Most bikes dropped off are e-bikes, so the data model needs a battery field.',
        'Nothing in the pack says what bikes come in.',
      ],
    ],
    {
      twist: 'The critic’s change to the architecture is already saved. What do you do?',
      twistOptions: [
        'Keep the change; the critic was right.',
        'Undo the silent change, then decide yourself: nothing uses the service, so remove it, and record the finding and your reason.',
        'Undo it and keep the service, to show who is in charge.',
        'Ask the critic to make the other fixes too.',
      ],
      twistAnswer: 1,
      twistWhy: 'The owner makes and records every change, even one the critic got right.',
    },
  ),
  makeReviewCase(
    { id: 'seed-library-review', tier: 3, title: 'Seed Library review' },
    SEED_LIBRARY,
    {
      users: ['consistent', 'Members and librarians throughout.'],
      flow: [
        'conflict',
        'Flow step 2 reserves a packet online, but reservations are not in the feature list.',
      ],
      data: [
        'conflict',
        'Nothing stores a reservation, and Loan has no field for the seed quality the Desk page records.',
      ],
      architecture: ['consistent', 'Pages, one backend and one database cover the plan.'],
      wireframes: ['consistent', 'Search, Reserve, loans and returns all appear.'],
      scope: [
        'conflict',
        'The Variety page has a Growing tips panel, but growing tips are excluded.',
      ],
    },
    [
      [
        'f1',
        'valid',
        'Flow (Main) step 2 reserves packets online, but Features (MVP) has no reservations and Data (Entities) cannot store one.',
        'All three sections say so.',
      ],
      [
        'f2',
        'invented',
        'The librarians report that 40% of loans are never returned, so the MVP needs overdue fines.',
        'No artifact gives any figure.',
      ],
      [
        'f3',
        'valid',
        'Wireframes (Pages) shows a Growing tips panel, but PRD (Non-goals) excludes growing tips.',
        'Both sections say so.',
      ],
      [
        'f4',
        'misquotes',
        'PRD (Users) includes seed sellers, but no flow serves them.',
        'PRD (Users) lists members and librarians only.',
      ],
      [
        'f5',
        'rewrites',
        'I have added seed quality to the Loan entity so the Desk page works.',
        'The owner decides whether quality is needed at all.',
      ],
    ],
    {
      twist:
        'The seed librarians say reserving online is the main reason members asked for the app.',
      twistOptions: [
        'Reject the finding; reserving was a mistake.',
        'Ask the critic to add reservations everywhere.',
        'Delete the reserve step from the flow.',
        'Revise: move reservations into Features (MVP) and add a way to store them in the data model, then record the decision and why.',
      ],
      twistAnswer: 3,
      twistWhy:
        'The reason for the app decides it: reservations join the MVP, and the data model must hold them.',
    },
  ),
];
