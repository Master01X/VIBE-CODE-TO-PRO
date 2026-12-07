import type { LabCase } from './lab-engine.js';

/** The Stack Chooser's six decision categories, in the tool's own order. */
export type ChooserCategory = 'frontend' | 'backend' | 'database' | 'auth' | 'hosting' | 'payments';

export const CHOOSER_CATEGORIES: readonly { id: ChooserCategory; label: string }[] = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'database', label: 'Database' },
  { id: 'auth', label: 'Auth' },
  { id: 'hosting', label: 'Hosting' },
  { id: 'payments', label: 'Payments' },
];

/** How sure a note is, in the lesson's labels. */
export type NoteLabel = 'fact' | 'assumption' | 'provisional' | 'open';

export const NOTE_LABELS: readonly { id: NoteLabel; label: string; meaning: string }[] = [
  { id: 'fact', label: 'Fact', meaning: 'Known from the need or a stated limit.' },
  { id: 'assumption', label: 'Assumption', meaning: 'Believed true, not yet confirmed.' },
  {
    id: 'provisional',
    label: 'Provisional choice',
    meaning: 'A proposed decision that may change.',
  },
  { id: 'open', label: 'Not decided', meaning: 'Left open on purpose, for now.' },
];

/** The verdict on one line of a drafted stack. */
export type ChoiceVerdict = 'fits' | 'overbuilt' | 'misses' | 'unsafe' | 'no-reason';

export const CHOICE_VERDICTS: readonly { id: ChoiceVerdict; label: string; meaning: string }[] = [
  {
    id: 'fits',
    label: 'Fits',
    meaning: 'Meets the stated needs and limits, for a reason tied to them.',
  },
  {
    id: 'overbuilt',
    label: 'Overbuilt',
    meaning: 'Adds parts, cost or upkeep the constraints do not need.',
  },
  {
    id: 'misses',
    label: 'Misses a need',
    meaning: 'Breaks a stated fact or limit: data rules, budget, platform or shared data.',
  },
  {
    id: 'unsafe',
    label: 'Unsafe',
    meaning:
      'Handles passwords, card details or secrets itself, or trusts the browser for something the server must check.',
  },
  {
    id: 'no-reason',
    label: 'No real reason',
    meaning: 'Picked for hype, habit or a feeling, not the project’s constraints.',
  },
];

export interface ClientNote {
  readonly id: string;
  readonly text: string;
  readonly label: NoteLabel;
  /** Shown once the row is right (or revealed) and given to the Scorer. */
  readonly why: string;
}

export interface DraftChoice {
  readonly category: ChooserCategory;
  /** The drafted choice and its stated reason, as the one-pager would say it. */
  readonly choice: string;
  readonly reason: string;
  readonly verdict: ChoiceVerdict;
  readonly why: string;
}

export interface ChooserCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly product: string };
  readonly notes: readonly ClientNote[];
  /** One line per category, in `CHOOSER_CATEGORIES` order. */
  readonly draft: readonly DraftChoice[];
  /** Which decision to revisit, and how; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by note id, "notes" or category: level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<ChooserCase, 'answerKey' | 'notes' | 'draft'> & {
  readonly notes: readonly (readonly [string, NoteLabel, string, string])[];
  readonly draft: readonly (readonly [ChooserCategory, string, string, ChoiceVerdict, string])[];
};

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

const makeCase = (spec: Spec): ChooserCase => {
  const notes = spec.notes.map(([id, label, text, why]) => ({ id, label, text, why }));
  const draft = spec.draft.map(([category, choice, reason, verdict, why]) => ({
    category,
    choice,
    reason,
    verdict,
    why,
  }));
  return {
    ...spec,
    notes,
    draft,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}, ${spec.client.product}`,
      ...notes.map(
        (note) => `Note "${note.text}" is ${labelOf(NOTE_LABELS, note.label)}: ${note.why}`,
      ),
      ...draft.map(
        (line) =>
          `${labelOf(CHOOSER_CATEGORIES, line.category)} "${line.choice}" is ${labelOf(CHOICE_VERDICTS, line.verdict)}: ${line.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const CHOOSER_CASES: readonly ChooserCase[] = [
  makeCase({
    id: 'bake-sale',
    tier: 1,
    title: 'Bake sale pre-orders',
    brief:
      'A school parents’ group wants pre-orders for its termly bake sale. Sort the notes by how sure they are, review the drafted stack line by line, then revisit a decision when a choice is made.',
    client: { name: 'Priya, parents’ group chair', product: 'pre-orders for the termly bake sale' },
    notes: [
      [
        'n1',
        'fact',
        'Orders open for one week before each bake sale.',
        'A stated part of how the sale works.',
      ],
      [
        'n2',
        'assumption',
        'Most parents will probably order from their phones.',
        'Likely, but nobody has checked: design for phones, and confirm.',
      ],
      [
        'n3',
        'open',
        'Parents may pay online or in cash on the day; the committee will choose later.',
        'Left open on purpose: no payment decision should be built yet.',
      ],
      [
        'n4',
        'fact',
        'The builder is a parent who knows basic HTML and CSS.',
        'A known limit on team skill that shapes every choice.',
      ],
    ],
    draft: [
      [
        'frontend',
        'Plain HTML, CSS and JavaScript',
        'The builder already knows it, and there are only a few simple pages.',
        'fits',
        'Matches the builder’s skill and the size of the job.',
      ],
      [
        'backend',
        'Hosted backend',
        'Stores orders without anyone running a server.',
        'fits',
        'Little to maintain for a beginner.',
      ],
      [
        'database',
        'Postgres inside the hosted backend',
        'Orders are simple rows everyone must see the same way.',
        'fits',
        'Shared, lasting records with nothing extra to run.',
      ],
      [
        'auth',
        'Our own sign-in, with passwords kept in our own table',
        'So we control it.',
        'unsafe',
        'Storing passwords is risky work for a beginner; a managed sign-in provider does it safely.',
      ],
      [
        'hosting',
        'Servers that scale automatically to millions of users',
        'Just in case it goes viral.',
        'overbuilt',
        'One school’s parents for one week: static or basic hosting is plenty.',
      ],
      [
        'payments',
        'Not needed yet',
        'Revisit once the committee decides between online and cash.',
        'fits',
        'Matches the note left open: nothing is built for an undecided need.',
      ],
    ],
    twist: 'Priya: "The committee has decided: parents pay online when they order."',
    twistOptions: [
      'Payments: add a payment provider’s hosted checkout; the server marks an order paid only when the provider confirms it',
      'Payments: take card numbers in the order form and keep them to charge later',
      'Database: switch to a document store to hold payments',
      'Frontend: rebuild in a bigger framework to handle money',
    ],
    twistAnswer: 0,
    twistWhy:
      'The open note is now decided, so the Payments line is revisited. A hosted checkout keeps card details away from the school, and only the provider’s confirmation proves a payment.',
    hints: {
      notes: 'Ask of each note: do we know this, believe it, plan it, or are we waiting?',
      auth: 'Who should be trusted to store parents’ passwords safely?',
    },
  }),
  makeCase({
    id: 'tool-library',
    tier: 1,
    title: 'Allotment tool library',
    brief:
      'An allotment society lends shared tools to members. Sort the notes, review the drafted stack, then revisit a decision for a new need.',
    client: { name: 'Tom, allotment society secretary', product: 'borrowing shared garden tools' },
    notes: [
      [
        'n1',
        'provisional',
        'We will start with a hosted backend so nobody has to run a server.',
        'A plan that could change: it is a choice, not a known fact.',
      ],
      ['n2', 'fact', 'The society has about 40 members.', 'A known number that sets the scale.'],
      ['n3', 'fact', 'The builder has made two small projects with React.', 'Known team skill.'],
      [
        'n4',
        'assumption',
        'Members will return tools on time without reminders.',
        'Hoped for, not shown: worth checking once lending starts.',
      ],
    ],
    draft: [
      ['frontend', 'React', 'The builder already knows it.', 'fits', 'Uses skill the team has.'],
      [
        'backend',
        'Hosted backend',
        'No server to run, as the provisional note says.',
        'fits',
        'Follows the plan and keeps upkeep low.',
      ],
      [
        'database',
        'A new graph database',
        'We read that it is the future.',
        'no-reason',
        'Loans and tools are simple rows; the reason is hype, not a need.',
      ],
      [
        'auth',
        'Managed sign-in with email links',
        'No passwords for us to store.',
        'fits',
        'Safe, and simple for members.',
      ],
      [
        'hosting',
        'Static hosting for the React pages',
        'Cheap, and the hosted backend does the rest.',
        'fits',
        'Enough for 40 members.',
      ],
      [
        'payments',
        'Monthly member subscriptions through a payment provider',
        'Every app needs income.',
        'overbuilt',
        'The library is free; nothing in the notes asks for money.',
      ],
    ],
    twist:
      'Tom: "Tools keep coming back late. Members should get an email the day before a tool is due."',
    twistOptions: [
      'Auth: switch to our own passwords so we can email members',
      'Database: move to a document store to hold due dates',
      'Backend: add a scheduled job in the hosted backend that emails a reminder through an email service',
      'Frontend: show a reminder pop-up when a member opens the app',
    ],
    twistAnswer: 2,
    twistWhy:
      'The assumption turned out false. A reminder must go out on a day nobody opens the app, so it is a scheduled job on the server, sent through an email service.',
    hints: {
      notes: 'A plan is not a fact, even if it sounds certain.',
      database: 'Is the reason about this project, or about the tool?',
    },
  }),
  makeCase({
    id: 'physio-tracker',
    tier: 2,
    title: 'Physio exercise tracker',
    brief:
      'A physiotherapy clinic wants patients to tick off home exercises. Sort more notes, review a draft with more problems, then revisit a decision for a new request.',
    client: {
      name: 'Grace, clinic lead physiotherapist',
      product: 'home exercise plans patients tick off, with progress for their physio',
    },
    notes: [
      [
        'n1',
        'fact',
        'Patients’ exercise records are health information.',
        'Known, and it raises the privacy bar for every choice.',
      ],
      [
        'n2',
        'fact',
        'The clinic’s rules say patient data must be stored in the UK.',
        'A stated rule the stack must meet.',
      ],
      [
        'n3',
        'assumption',
        'Patients will tick their exercises at least three times a week.',
        'Expected, not measured.',
      ],
      [
        'n4',
        'fact',
        'The builder is a junior developer who works two days a week.',
        'Known time and skill limits.',
      ],
      [
        'n5',
        'open',
        'Physios might want video demos of each exercise; nobody has decided.',
        'Left open: do not build for it yet.',
      ],
    ],
    draft: [
      [
        'frontend',
        'A framework released last month that nobody on the team has used',
        'Everyone is talking about it.',
        'no-reason',
        'Hype, with thin documentation and a part-time junior builder to learn it.',
      ],
      [
        'backend',
        'Node.js',
        'The builder knows JavaScript.',
        'fits',
        'Fits the skill the team has.',
      ],
      [
        'database',
        'Hosted Postgres in a UK region',
        'Well known, and the region meets the clinic’s rule.',
        'fits',
        'Meets the data rule with a well-documented tool.',
      ],
      [
        'auth',
        'Our own texted codes: a 4-digit number with no limit on tries',
        'Patients find passwords hard.',
        'unsafe',
        'Unlimited guesses at a 4-digit code open health records; a managed provider limits tries and handles codes.',
      ],
      [
        'hosting',
        'The cheapest app platform, in its US region',
        'It costs the least.',
        'misses',
        'Breaks the stated rule that patient data stays in the UK.',
      ],
      [
        'payments',
        'Not needed',
        'The clinic does not charge through the app.',
        'fits',
        'No need in the notes, so nothing is built.',
      ],
    ],
    twist: 'Grace: "We have decided: each exercise gets a short video demo."',
    twistOptions: [
      'Database: store the video files inside Postgres rows',
      'Hosting: add a file storage service in the UK region for the videos, and keep only each file’s address in the database',
      'Auth: make patients sign in again before each video',
      'Frontend: link to the videos on a public video site',
    ],
    twistAnswer: 1,
    twistWhy:
      'The open note is now decided. Large files belong in file storage, not database rows, and keeping it in the UK region respects the clinic’s rule.',
    hints: {
      hosting: 'Read the clinic’s rules again.',
      auth: 'How long would it take to guess a 4-digit code with no limit?',
    },
  }),
  makeCase({
    id: 'pottery-classes',
    tier: 2,
    title: 'Pottery class bookings',
    brief:
      'A pottery studio sells places on its classes. Sort more notes, review a draft with more problems, then revisit a decision for a new rule.',
    client: { name: 'Mo, pottery studio owner', product: 'booking and paying for class places' },
    notes: [
      [
        'n1',
        'fact',
        'Each class has six wheels, so six places.',
        'A known limit every booking must respect.',
      ],
      ['n2', 'fact', 'The owner wants payment taken when someone books.', 'A stated need.'],
      ['n3', 'fact', 'The builder knows Python well and a little JavaScript.', 'Known team skill.'],
      [
        'n4',
        'assumption',
        'Most classes will sell out a week ahead.',
        'Expected from past classes, not confirmed online.',
      ],
      [
        'n5',
        'provisional',
        'We plan to use a hosted checkout so card details never reach our server.',
        'A proposed decision, open to change.',
      ],
    ],
    draft: [
      [
        'frontend',
        'Plain HTML, CSS and JavaScript',
        'A few simple pages.',
        'fits',
        'Small and within the builder’s reach.',
      ],
      [
        'backend',
        'A Python API',
        'Python is the builder’s strongest language.',
        'fits',
        'Plays to the team’s skill.',
      ],
      [
        'database',
        'No database: bookings kept in each visitor’s browser storage',
        'Nothing to set up.',
        'misses',
        'Everyone must see the same six places; a browser only knows its own bookings.',
      ],
      [
        'auth',
        'Managed sign-in for the owner’s admin page',
        'Only Mo needs to sign in.',
        'fits',
        'Safe and just enough.',
      ],
      [
        'hosting',
        'Three servers, a load balancer and a queue cluster',
        'To be ready for anything.',
        'overbuilt',
        'Six places a class: one app platform is plenty.',
      ],
      [
        'payments',
        'Our own card form that sends card numbers to the provider from our server',
        'It looks more like our brand.',
        'unsafe',
        'Card numbers would pass through the studio’s server, against the provisional plan; use the hosted checkout.',
      ],
    ],
    twist: 'Mo: "New rule: people can cancel up to 48 hours before and get their money back."',
    twistOptions: [
      'Frontend: hide the class from the person who cancelled',
      'Database: delete the booking and keep the payment',
      'Auth: make every student create a password before cancelling',
      'Payments: the server checks the 48-hour rule, asks the payment provider for the refund, and frees the place',
    ],
    twistAnswer: 3,
    twistWhy:
      'Refunds are money, so the Payments decision grows: the server applies the rule, the provider moves the money, and the place goes back on sale.',
    hints: {
      notes: 'Does the note say what is, what we think, what we plan, or what is open?',
      database: 'Can two different visitors see the same booking?',
    },
  }),
  makeCase({
    id: 'furniture-pickups',
    tier: 3,
    title: 'Charity furniture pickups',
    brief:
      'A charity shop schedules pickups of donated furniture. Sort six notes, review a draft with four problems, then revisit a decision. No hints at this level.',
    client: {
      name: 'Hannah, charity shop manager',
      product: 'booking furniture pickups and the drivers’ daily list',
    },
    notes: [
      [
        'n1',
        'fact',
        'Donors give their home address and phone number for a pickup.',
        'Known, and it is personal data to protect.',
      ],
      [
        'n2',
        'fact',
        'Two volunteer drivers use the app on their own phones in the van.',
        'Known platform: phones, in a van.',
      ],
      ['n3', 'fact', 'The charity has no budget for paid software this year.', 'A stated limit.'],
      [
        'n4',
        'assumption',
        'Signal on the rural routes is patchy, so drivers may lose connection.',
        'Believed from experience, not tested with the app.',
      ],
      [
        'n5',
        'provisional',
        'We will use the free tier of a hosted backend.',
        'A plan that could change if the free tier falls short.',
      ],
      [
        'n6',
        'open',
        'Donors might get a text the day before; the board has not decided.',
        'Left open on purpose.',
      ],
    ],
    draft: [
      [
        'frontend',
        'A web app that loads every page fresh from the internet',
        'Simplest to build.',
        'misses',
        'With patchy signal the drivers’ list would vanish mid-route; it must keep the day’s list on the phone.',
      ],
      [
        'backend',
        'The hosted backend’s free tier',
        'Follows the provisional plan and costs nothing.',
        'fits',
        'Meets the budget and the plan.',
      ],
      [
        'database',
        'The hosted backend’s Postgres; drivers see only their own day’s pickups',
        'Addresses are personal data.',
        'fits',
        'Shared records, with access limited to who needs them.',
      ],
      [
        'auth',
        'One shared driver password, written into the app’s code',
        'Only two drivers.',
        'unsafe',
        'Anyone who reads the code gets every donor’s address; each driver needs their own managed sign-in.',
      ],
      [
        'hosting',
        'A paid app platform plan',
        'The builder used it at their old job.',
        'no-reason',
        'Habit, not need, and it breaks the no-budget limit when free static hosting would do.',
      ],
      [
        'payments',
        'A paid payment platform plan to take donations online',
        'It might be useful.',
        'overbuilt',
        'Nothing asks for online payments, and it costs money the charity does not have.',
      ],
    ],
    twist: 'Hannah: "The board has decided: donors get a text the day before their pickup."',
    twistOptions: [
      'Auth: make every donor create an account first',
      'Frontend: show a reminder banner on the website',
      'Backend: a scheduled job sends each text through a text message service, using the phone numbers already stored',
      'Database: copy donors’ numbers into a spreadsheet for volunteers to text by hand',
    ],
    twistAnswer: 2,
    twistWhy:
      'The open note is decided. A text the day before must go out without anyone opening the app: a scheduled job on the server, through a message service. Copying numbers into spreadsheets spreads personal data.',
  }),
  makeCase({
    id: 'society-tickets',
    tier: 3,
    title: 'Student society tickets',
    brief:
      'A student society sells tickets to its events. Sort six notes, review a draft with four problems, then revisit a decision. No hints at this level.',
    client: {
      name: 'Kwame and Lin, society committee',
      product: 'free and paid event tickets for society members',
    },
    notes: [
      [
        'n1',
        'fact',
        'Up to 300 students try to buy in the first hour of sales.',
        'Known from last year’s paper sales.',
      ],
      ['n2', 'fact', 'Paid tickets cost between £5 and £15.', 'Stated prices.'],
      [
        'n3',
        'fact',
        'Two committee members build it; both know JavaScript and graduate next summer.',
        'Known skill and a known end date for the builders.',
      ],
      [
        'n4',
        'assumption',
        'Next year’s committee will be able to keep it running.',
        'Hoped for, not arranged.',
      ],
      [
        'n5',
        'provisional',
        'We plan to use the payment provider’s hosted checkout.',
        'A proposed decision.',
      ],
      [
        'n6',
        'open',
        'Tickets could be scanned at the door or names ticked off a list; not chosen yet.',
        'Left open.',
      ],
    ],
    draft: [
      ['frontend', 'Next.js', 'Both builders know React.', 'fits', 'Uses the team’s skill.'],
      [
        'backend',
        'Next.js server code',
        'Keeps the rules next to the pages.',
        'fits',
        'One codebase for a two-person team.',
      ],
      [
        'database',
        'A document store',
        'A video said SQL is outdated.',
        'no-reason',
        'Tickets, events and buyers are related rows; the reason is a video, not a need.',
      ],
      [
        'auth',
        'Our own sign-in, storing passwords as plain text',
        'Easier to help people who forget.',
        'unsafe',
        'Plain-text passwords leak on any breach; use managed sign-in with university email.',
      ],
      [
        'hosting',
        'A server in the society office cupboard that one builder looks after',
        'It is free.',
        'misses',
        'Nobody runs it after graduation, and 300 buyers at once need reliable hosting.',
      ],
      [
        'payments',
        'Hosted checkout; a ticket is marked paid when the buyer reaches the thank-you page',
        'Simple.',
        'unsafe',
        'Anyone can open the thank-you page; only the provider’s confirmation proves payment.',
      ],
    ],
    twist: 'Kwame: "We have decided: door staff will scan tickets on their phones."',
    twistOptions: [
      'Backend: give each ticket a random code stored with it; a signed-in door page marks it used so it cannot be scanned twice',
      'Frontend: show the buyer’s name in large letters on the ticket',
      'Database: store a screenshot of every ticket',
      'Payments: refund every ticket scanned at the door',
    ],
    twistAnswer: 0,
    twistWhy:
      'The open note is decided. A scan must prove the ticket is real and unused, which only the server can check against its records.',
  }),
];

/** The learner's own stack decisions: New case and practice never clear them. */
export const CHOOSER_OWN_FIELDS: readonly string[] = [
  ...CHOOSER_CATEGORIES.flatMap(({ id }) => [`choice-${id}`, `why-${id}`]),
  'dataFlow',
  'result',
];
