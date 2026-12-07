import type { LabCase } from './lab-engine.js';
import { PRD_SECTIONS } from './prd-doc.js';

/** What can be wrong with one line of a draft PRD, or "sound" when nothing is. */
export type PrdFlaw =
  | 'sound'
  | 'solution-problem'
  | 'vague-user'
  | 'feature-goal'
  | 'untestable'
  | 'scope-clash'
  | 'guess-as-fact'
  | 'unmeasurable';

export const PRD_FLAWS: readonly { id: PrdFlaw; label: string; meaning: string }[] = [
  { id: 'sound', label: 'Sound', meaning: 'Fits its section; someone could build and check it.' },
  {
    id: 'solution-problem',
    label: 'Solution as problem',
    meaning: 'The problem names a feature, not what is hard for a person.',
  },
  { id: 'vague-user', label: 'Vague user', meaning: 'Nobody specific you could go and ask.' },
  {
    id: 'feature-goal',
    label: 'Feature list as goal',
    meaning: 'The goal lists features instead of an outcome.',
  },
  {
    id: 'untestable',
    label: 'Untestable must-have',
    meaning: 'Nobody could check when it is done.',
  },
  {
    id: 'scope-clash',
    label: 'Scope clash',
    meaning: 'Contradicts another line: planned and excluded at once.',
  },
  {
    id: 'guess-as-fact',
    label: 'Guess as fact',
    meaning: 'An unchecked belief written as a fact or constraint.',
  },
  {
    id: 'unmeasurable',
    label: 'Unmeasurable success',
    meaning: 'No number, time or behaviour you could watch.',
  },
];

export type PrdSectionLabel =
  | 'Problem'
  | 'Target user'
  | 'Goal'
  | 'Must-have'
  | 'Nice-to-have'
  | 'Out of scope'
  | 'Constraint'
  | 'Success';

export interface DraftLine {
  readonly id: string;
  readonly section: PrdSectionLabel;
  readonly text: string;
  readonly flaw: PrdFlaw;
  /** Why: shown in the debrief and given to the Scorer. */
  readonly why: string;
}

export interface TriageItem {
  readonly id: string;
  readonly text: string;
  /** Needed for the goal in the first version. */
  readonly need: boolean;
  readonly why: string;
}

export interface PrdCase extends LabCase {
  readonly twist: string;
  /** Who hands over the draft, and the outcome they want. */
  readonly client: { readonly name: string; readonly goal: string };
  readonly draft: readonly DraftLine[];
  /** Proposed must-haves; the learner keeps exactly the ones the goal needs (never more than five). */
  readonly triage: readonly TriageItem[];
  /** Where the late request belongs; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by draft line id (and "triage"): level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<PrdCase, 'answerKey' | 'draft' | 'triage'> & {
  readonly draft: readonly (readonly [string, PrdSectionLabel, PrdFlaw, string, string])[];
  readonly triage: readonly (readonly [string, boolean, string, string])[];
};

const makeCase = (spec: Spec): PrdCase => {
  const draft = spec.draft.map(([id, section, flaw, text, why]) => ({
    id,
    section,
    flaw,
    text,
    why,
  }));
  const triage = spec.triage.map(([id, need, text, why]) => ({ id, need, text, why }));
  return {
    ...spec,
    draft,
    triage,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}. Goal: ${spec.client.goal}`,
      ...draft.map((line) => `${line.section} "${line.text}" is ${line.flaw}: ${line.why}`),
      ...triage.map(
        (item) => `Must-have "${item.text}": ${item.need ? 'needed' : 'not needed'} (${item.why})`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const PRD_CASES: readonly PrdCase[] = [
  makeCase({
    id: 'bakery-preorder',
    tier: 1,
    title: 'Bakery pre-orders',
    brief:
      'A baker wrote a first PRD for Saturday pre-orders. Flag what is wrong in each line, keep only the must-haves the goal needs, then rule on a late request.',
    client: { name: 'Marta, bakery owner', goal: 'Regulars pre-order bread for Saturday pickup.' },
    draft: [
      [
        'd1',
        'Problem',
        'solution-problem',
        'We need an online ordering app with a shopping cart.',
        'It names the app, not what is hard today (phone orders on a busy Friday evening).',
      ],
      [
        'd2',
        'Target user',
        'sound',
        'Regulars who buy bread every Saturday and phone their order in on Friday evening.',
        'A specific group doing a specific thing you could go and watch.',
      ],
      [
        'd3',
        'Goal',
        'feature-goal',
        'Login, cart, payments, push notifications and a loyalty scheme.',
        'A feature list; the outcome is regulars getting their Saturday bread without a phone call.',
      ],
      [
        'd4',
        'Must-have',
        'sound',
        'A regular chooses loaves and a pickup time and sees a confirmation on screen.',
        'One small action you can test end to end.',
      ],
      [
        'd5',
        'Must-have',
        'untestable',
        'The app feels quick and friendly.',
        'Nobody can tick it off; say what quick means, such as ordering in under a minute.',
      ],
      [
        'd6',
        'Must-have',
        'scope-clash',
        'Customers pay by card when they order.',
        'Card payment is planned here and excluded in Out of scope (pay at pickup).',
      ],
      [
        'd7',
        'Out of scope',
        'sound',
        'Online payment: customers pay at pickup for now.',
        'An explicit exclusion with its reason.',
      ],
      [
        'd8',
        'Constraint',
        'guess-as-fact',
        'Every regular has a smartphone.',
        'Nobody has checked; it is an assumption to verify, not a constraint.',
      ],
      [
        'd9',
        'Success',
        'unmeasurable',
        'Customers love ordering.',
        'Nothing you could count; say how many orders arrive through the app by when.',
      ],
      [
        'd10',
        'Success',
        'sound',
        'By the third Saturday, 20 orders a week come through the app instead of the phone.',
        'A number and a time you can check.',
      ],
    ],
    triage: [
      ['t1', true, 'Choose loaves and quantities', 'Without it there is no order.'],
      ['t2', true, 'Pick a pickup time slot', 'Pickup is the whole point of a pre-order.'],
      ['t3', false, 'Loyalty stamps', 'Nice, but nobody needs stamps to get Saturday bread.'],
      [
        't4',
        true,
        'See a confirmation with the order details',
        'Without it regulars phone to check, which is the problem.',
      ],
      ['t5', false, 'Pay by card', 'Excluded: payment happens at pickup in this version.'],
      [
        't6',
        true,
        'Marta sees all Saturday orders in one list',
        'She has to bake for them; orders she cannot see help nobody.',
      ],
      [
        't7',
        false,
        'Push notification when the bread is ready',
        'The pickup time already says when; this is a later extra.',
      ],
    ],
    twist: 'Marta is excited: "Can we also sell birthday cakes with custom writing?"',
    twistOptions: [
      'Add it as a must-have',
      'Put it under Nice-to-have',
      'Out of scope for this version, with the reason written down',
      'Write it as an open question',
    ],
    twistAnswer: 2,
    twistWhy:
      'Custom cakes are a different product with their own order flow; they do not help regulars get Saturday bread. Exclude them explicitly so they do not creep back in.',
    hints: {
      d1: 'Does this line describe a person’s difficulty, or a thing to build?',
      d3: 'Is the goal an outcome, or a list of parts?',
      d6: 'Read the Out of scope line before you rule this one.',
      d8: 'Has anyone checked this?',
      triage: 'Keep only what a regular needs to get Saturday bread without phoning.',
    },
  }),
  makeCase({
    id: 'book-club',
    tier: 1,
    title: 'Book club picks',
    brief:
      'A book club organiser drafted a PRD to stop the monthly argument about what to read. Review it, triage the must-haves, then rule on a late request.',
    client: {
      name: 'Dev, book club organiser',
      goal: 'Members settle the next book and the meeting date within three days.',
    },
    draft: [
      [
        'b1',
        'Problem',
        'sound',
        'Picking the next book takes about 60 group-chat messages and two weeks every month.',
        'The situation today, with a count.',
      ],
      [
        'b2',
        'Target user',
        'vague-user',
        'Everyone who reads.',
        'Nobody you could ask; the user is the twelve members of this club.',
      ],
      [
        'b3',
        'Goal',
        'sound',
        'Members settle the next book and the meeting date within three days.',
        'An outcome with a time.',
      ],
      [
        'b4',
        'Must-have',
        'sound',
        'Members suggest up to two books each and vote once.',
        'Clear rules you can test.',
      ],
      [
        'b5',
        'Must-have',
        'untestable',
        'Voting is fair.',
        'Fair to whom, checked how? Write the rule, such as one vote per member.',
      ],
      [
        'b6',
        'Out of scope',
        'scope-clash',
        'Choosing the meeting date.',
        'The goal includes settling the date, so it cannot be out of scope.',
      ],
      [
        'b7',
        'Nice-to-have',
        'sound',
        'A reading progress tracker.',
        'Correctly parked as an extra.',
      ],
      [
        'b8',
        'Constraint',
        'guess-as-fact',
        'Members will happily install a new app.',
        'An untested belief; it is an assumption to check with members.',
      ],
      [
        'b9',
        'Success',
        'unmeasurable',
        'The club runs more smoothly.',
        'Not something you could watch; the goal already offers a number (three days).',
      ],
    ],
    triage: [
      ['t1', true, 'Suggest books', 'There is nothing to choose from without suggestions.'],
      ['t2', false, 'A feed of member reviews', 'Reviews come after reading, not before choosing.'],
      ['t3', true, 'Vote on the suggested books', 'This is how the book gets settled.'],
      ['t4', true, 'Propose dates and vote on them', 'The goal includes the meeting date.'],
      ['t5', false, 'Chat inside the app', 'The group chat already exists; chat is the slow part.'],
      [
        't6',
        true,
        'Show the result to every member',
        'A decision nobody sees does not settle anything.',
      ],
      ['t7', false, 'Reading progress tracker', 'Already a nice-to-have.'],
    ],
    twist: 'Dev reports: "Half the club wants the vote to close by itself after three days."',
    twistOptions: [
      'Fold it into the voting must-have: the vote closes after three days',
      'Out of scope: it is a new feature',
      'Put it under Nice-to-have',
      'Write it as an open question for the club',
    ],
    twistAnswer: 0,
    twistWhy:
      'Not every late request is scope creep. The goal is three days, and a vote that closes itself is how you meet it, so it belongs in the existing must-have.',
    hints: {
      b2: 'Could you name one person to ask?',
      b5: 'How would you test that it is done?',
      b6: 'Compare this with the goal.',
      triage: 'Keep what settles the book and the date; nothing else.',
    },
  }),
  makeCase({
    id: 'bike-repair',
    tier: 2,
    title: 'Bike repair status',
    brief:
      'A repair shop owner drafted a PRD because the phone never stops ringing. Review it, triage the must-haves, then rule on a late request.',
    client: {
      name: 'Kofi, bike repair shop owner',
      goal: 'Customers stop phoning to ask whether their bike is ready.',
    },
    draft: [
      [
        'c1',
        'Problem',
        'sound',
        'Customers phone about 25 times a day to ask whether their bike is ready, and every call stops a repair.',
        'What happens today and what it costs, with a count.',
      ],
      [
        'c2',
        'Problem',
        'solution-problem',
        'The shop needs a customer portal.',
        'A solution; the problem is the calls in the line above.',
      ],
      [
        'c3',
        'Target user',
        'sound',
        'Customers who left a bike for repair and want to know when to collect it.',
        'A specific group with a specific need.',
      ],
      [
        'c4',
        'Goal',
        'feature-goal',
        'A portal with accounts, chat, invoices and a parts shop.',
        'Parts, not an outcome; the outcome is fewer status calls.',
      ],
      [
        'c5',
        'Must-have',
        'sound',
        'A mechanic marks a job ready in one tap and the customer gets a text.',
        'Small and testable.',
      ],
      [
        'c6',
        'Must-have',
        'untestable',
        'Status updates are reliable.',
        'Say what reliable means, such as the text arriving within five minutes.',
      ],
      [
        'c7',
        'Out of scope',
        'scope-clash',
        'Text messages to customers; the portal is enough.',
        'A must-have sends a text, so texts cannot be out of scope.',
      ],
      [
        'c8',
        'Constraint',
        'guess-as-fact',
        'Customers check email more often than texts.',
        'A belief nobody has checked, written as a constraint.',
      ],
      [
        'c9',
        'Success',
        'sound',
        'Within a month, status calls fall from about 25 to under 10 a day.',
        'Measurable, with a time.',
      ],
      [
        'c10',
        'Success',
        'unmeasurable',
        'A better customer experience.',
        'Nothing to count; the line above already says it properly.',
      ],
    ],
    triage: [
      ['t1', true, 'A mechanic sets the job status', 'Status has to come from somewhere.'],
      [
        't2',
        false,
        'Customer accounts with passwords',
        'A ticket number is enough to look up a job.',
      ],
      ['t3', true, 'The customer gets a text when the bike is ready', 'This replaces the call.'],
      ['t4', false, 'Online invoices', 'Payment happens at collection; it does not stop calls.'],
      [
        't5',
        true,
        'Look up a job by ticket number',
        'Customers who want to check before the text arrives do it here, not on the phone.',
      ],
      ['t6', false, 'A parts shop', 'A different business goal.'],
      [
        't7',
        true,
        'An expected ready day set at drop-off',
        'Knowing the day up front removes most early calls.',
      ],
      ['t8', false, 'Chat with the mechanic', 'Chat brings the interruptions back.'],
    ],
    twist:
      'Kofi forwards a message: "My accountant says we must keep a record of the parts used on each job."',
    twistOptions: [
      'Add it as a must-have',
      'Put it under Nice-to-have',
      'Out of scope, with the reason written down',
      'Open question: check with the accountant whether the paper job sheets already cover it',
    ],
    twistAnswer: 3,
    twistWhy:
      'It is a second-hand requirement that has not been checked, and it has nothing to do with the calls. Find out what is required and whether the existing records meet it before it takes a must-have slot.',
    hints: {
      c2: 'Is this a difficulty, or a thing to build?',
      c7: 'Read the must-haves first.',
      triage: 'Every kept item should remove a reason to phone.',
    },
  }),
  makeCase({
    id: 'school-trips',
    tier: 2,
    title: 'School trip slips',
    brief:
      'A school office drafted a PRD for trip permission slips. Review it, triage the must-haves, then rule on a late request from the head.',
    client: {
      name: 'Ms Okafor, school office manager',
      goal: 'Every permission slip is back two days before the trip.',
    },
    draft: [
      [
        's1',
        'Problem',
        'solution-problem',
        'The school needs an app like the one the big academy trust has.',
        'A solution copied from elsewhere; the problem is late slips.',
      ],
      [
        's2',
        'Problem',
        'sound',
        'Paper slips come back late: for the last trip, 18 of 60 arrived after the deadline.',
        'The situation, with numbers.',
      ],
      [
        's3',
        'Target user',
        'vague-user',
        'Parents, teachers, staff and governors.',
        'Everyone at once; the user is the parent who signs and the office that chases.',
      ],
      [
        's4',
        'Goal',
        'sound',
        'Every slip for a trip is back two days before the trip.',
        'An outcome you can check.',
      ],
      [
        's5',
        'Must-have',
        'sound',
        'A parent reads the trip details and signs on their phone in one tap.',
        'One action, testable.',
      ],
      [
        's6',
        'Must-have',
        'untestable',
        'A modern, intuitive design.',
        'Nobody can tick it off; describe what a parent must manage to do, and how fast.',
      ],
      [
        's7',
        'Must-have',
        'sound',
        'The office sees who has not signed and can send them one reminder.',
        'Testable, and it serves the goal.',
      ],
      [
        's8',
        'Out of scope',
        'scope-clash',
        'Reminders: parents should remember.',
        'A must-have sends a reminder, so reminders cannot be out of scope.',
      ],
      [
        's9',
        'Constraint',
        'guess-as-fact',
        'All parents read the school emails.',
        'Unchecked, and the late slips suggest otherwise.',
      ],
      [
        's10',
        'Success',
        'unmeasurable',
        'Parents are happier with trips.',
        'Not measurable; count slips back on time.',
      ],
    ],
    triage: [
      ['t1', true, 'A trip details page parents read', 'Parents must know what they are signing.'],
      [
        't2',
        false,
        'Pay for the trip online',
        'Payment is a separate goal; slips can come back without it.',
      ],
      ['t3', true, 'Sign in one tap', 'This is the slip.'],
      ['t4', false, 'A photo gallery from trips', 'After the trip; nothing to do with slips.'],
      ['t5', true, 'A list of who has not signed', 'The office has to know whom to chase.'],
      ['t6', true, 'One reminder to non-signers', 'Late slips are the problem; reminders fix it.'],
      ['t7', false, 'A parent chat', 'Adds moderation work and does not return slips.'],
    ],
    twist: 'The head says: "Parents must also be able to pay for the trip in the same app."',
    twistOptions: [
      'Add it as a sixth must-have',
      'Out of scope for this version, noted as a future need',
      'Swap it in for the reminder must-have',
      'Put it under Nice-to-have',
    ],
    twistAnswer: 1,
    twistWhy:
      'Payment brings money handling, refunds and security, and it does not get slips back sooner. Exclude it explicitly for this version and note it for later so the head sees it was heard.',
    hints: {
      s3: 'Who actually signs, and who chases?',
      s8: 'Compare this with the must-haves.',
      triage: 'Keep what gets a signed slip back on time.',
    },
  }),
  makeCase({
    id: 'pantry-volunteers',
    tier: 3,
    title: 'Food pantry rota',
    brief:
      'A food pantry coordinator drafted a PRD for volunteer shifts. Review it, triage the must-haves, then rule on a request from the board.',
    client: {
      name: 'Rui, food pantry coordinator',
      goal: 'Every Saturday shift has enough volunteers.',
    },
    draft: [
      [
        'p1',
        'Problem',
        'sound',
        'Three of the last eight Saturdays ran with half the volunteers needed, and the queue waited over an hour.',
        'The situation and its cost, with numbers.',
      ],
      [
        'p2',
        'Target user',
        'sound',
        'Volunteers who help at least once a month and sign up by text today.',
        'A specific group, reachable today.',
      ],
      [
        'p3',
        'Goal',
        'feature-goal',
        'A volunteer platform with profiles, badges, chat and a shift marketplace.',
        'A feature list; the outcome is staffed Saturdays.',
      ],
      [
        'p4',
        'Must-have',
        'sound',
        'A volunteer sees the open Saturday shifts and signs up for one.',
        'Small and testable.',
      ],
      [
        'p5',
        'Constraint',
        'guess-as-fact',
        'Volunteers drop out because they forget.',
        'A cause nobody has checked, written as fact; it could be clashes or burnout.',
      ],
      ['p6', 'Must-have', 'untestable', 'Volunteers feel engaged.', 'No way to tick it off.'],
      ['p7', 'Nice-to-have', 'sound', 'A badge after ten shifts.', 'Correctly parked as an extra.'],
      [
        'p8',
        'Must-have',
        'sound',
        'Rui sees each shift’s sign-ups against the number needed.',
        'Testable, and it shows the gaps.',
      ],
      [
        'p9',
        'Out of scope',
        'scope-clash',
        'Shift headcounts for the coordinator: Rui can count by hand.',
        'A must-have shows Rui the headcount, so it cannot also be out of scope.',
      ],
      [
        'p10',
        'Success',
        'sound',
        'For the next six Saturdays, no shift runs below 80% of the volunteers needed.',
        'A number and a time.',
      ],
      [
        'p11',
        'Success',
        'unmeasurable',
        'A thriving volunteer community.',
        'Nothing you could count.',
      ],
    ],
    triage: [
      ['t1', true, 'See the open shifts', 'Volunteers cannot fill gaps they cannot see.'],
      ['t2', false, 'Volunteer chat', 'Not needed to fill a shift, and it needs moderating.'],
      ['t3', true, 'Sign up for a shift', 'This is how a shift gets filled.'],
      [
        't4',
        false,
        'A reminder text the day before',
        'It rests on the unchecked belief that people forget; check why they drop out first.',
      ],
      ['t5', true, 'Sign-ups against the number needed, for Rui', 'Rui must see a gap to fill it.'],
      [
        't6',
        true,
        'Cancel a sign-up so the gap shows',
        'A silent no-show leaves a hidden gap; a cancellation shows it in time.',
      ],
      ['t7', false, 'Badges', 'Already a nice-to-have.'],
    ],
    twist: 'Rui passes on: "The board wants volunteers to log their hours for the annual report."',
    twistOptions: [
      'Add hour logging as a must-have',
      'Swap it in for the headcount must-have',
      'No new feature: sign-ups already record who worked which shift, so note that the report can come from them',
      'Out of scope: the board can ask again next year',
    ],
    twistAnswer: 2,
    twistWhy:
      'The data already exists in the sign-ups. The best answer to a late request is sometimes "you already have it", which keeps the must-haves unchanged and still serves the board.',
  }),
  makeCase({
    id: 'vet-reminders',
    tier: 3,
    title: 'Vet booster reminders',
    brief:
      'A vet clinic drafted a PRD to stop pets missing booster vaccines. Review it, triage the must-haves, then rule on a question from the data protection officer.',
    client: {
      name: 'Dr Hale, vet clinic owner',
      goal: 'More dogs come back for their yearly booster on time.',
    },
    draft: [
      [
        'v1',
        'Problem',
        'sound',
        'Last year 140 of 400 dogs missed their yearly booster by more than a month.',
        'The situation, with numbers.',
      ],
      [
        'v2',
        'Problem',
        'solution-problem',
        'We need automated reminder software.',
        'A solution; the problem is the missed boosters above.',
      ],
      [
        'v3',
        'Target user',
        'vague-user',
        'Pet owners, breeders, shelters and other clinics.',
        'Everyone at once; the user is the owner of a dog whose booster is due.',
      ],
      [
        'v4',
        'Goal',
        'sound',
        'Owners book the booster before it falls due.',
        'An outcome you can check.',
      ],
      [
        'v5',
        'Must-have',
        'sound',
        'Two weeks before a booster is due, the owner gets a message with a link to book it.',
        'Testable and aimed at the goal.',
      ],
      [
        'v6',
        'Constraint',
        'sound',
        'Owner contact details stay in the clinic’s own records system.',
        'A real rule the clinic has set, not a guess.',
      ],
      [
        'v7',
        'Must-have',
        'untestable',
        'Reminders are smart.',
        'Say what they must do; smart cannot be checked.',
      ],
      [
        'v8',
        'Constraint',
        'guess-as-fact',
        'Owners prefer texts to email.',
        'Nobody has asked; it is an assumption.',
      ],
      [
        'v9',
        'Out of scope',
        'scope-clash',
        'Online booking: owners phone to book.',
        'The reminder carries a booking link, so booking cannot be out of scope.',
      ],
      [
        'v10',
        'Must-have',
        'sound',
        'Reception sees the boosters due next month and which are booked.',
        'Testable, and it lets reception follow up.',
      ],
      [
        'v11',
        'Success',
        'sound',
        'Missed boosters fall from 35% to under 20% within six months.',
        'A number and a time.',
      ],
      ['v12', 'Success', 'unmeasurable', 'Healthier pets.', 'True, but nothing you could count.'],
    ],
    triage: [
      ['t1', true, 'Booster due dates per dog, from the records', 'Reminders need a date.'],
      [
        't2',
        false,
        'A loyalty discount for on-time boosters',
        'Try reminders before paying for discounts.',
      ],
      ['t3', true, 'A message two weeks before, with a booking link', 'This is the reminder.'],
      ['t4', false, 'A pet health diary for owners', 'A different product.'],
      ['t5', true, 'Book a booster slot online', 'The link has to lead somewhere.'],
      [
        't6',
        false,
        'Reminders for every other treatment too',
        'The goal is boosters; widen it once boosters work.',
      ],
      ['t7', true, 'A reception list of due and booked boosters', 'Reception follows up the rest.'],
    ],
    twist: 'The data protection officer asks: "How does an owner stop these messages?"',
    twistOptions: [
      'Every message has a working way to stop them: add it to the message must-have',
      'Out of scope: deal with it after launch',
      'Put it under Nice-to-have',
      'Write it as an open question for the officer',
    ],
    twistAnswer: 0,
    twistWhy:
      'A way to stop messages is a legal condition of sending them, so it is part of the must-have from day one, not an extra. It fits inside the existing message must-have.',
  }),
];

/** The learner's own-project fields: New case and practice never clear them, and they are scored only in Own project mode. */
export const PRD_OWN_FIELDS: readonly string[] = [...PRD_SECTIONS.map(({ id }) => id), 'result'];
