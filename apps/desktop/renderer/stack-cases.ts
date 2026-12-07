import type { LabCase } from './lab-engine.js';

/** The layers of a stack, as the Stack Explorer's layer cards name them. */
export type StackLayer = 'frontend' | 'backend' | 'database' | 'auth' | 'hosting' | 'extras';

export const STACK_LAYERS: readonly { id: StackLayer; label: string; meaning: string }[] = [
  {
    id: 'frontend',
    label: 'Frontend',
    meaning: 'What runs in the browser: the screens, and sending what the user did to the server.',
  },
  {
    id: 'backend',
    label: 'Backend',
    meaning: 'Server code: the rules, the checks, and what each person is allowed to do.',
  },
  {
    id: 'database',
    label: 'Database',
    meaning: 'Keeps the app’s records after the browser closes.',
  },
  {
    id: 'auth',
    label: 'Auth',
    meaning: 'Sign-in: proves who someone is (password, code, sign-in token).',
  },
  {
    id: 'hosting',
    label: 'Hosting',
    meaning: 'Where the app runs and is served from, at a web address.',
  },
  {
    id: 'extras',
    label: 'Extras',
    meaning:
      'Outside services and background jobs: payments, email or text messages, file storage, queues.',
  },
];

export interface LayerJob {
  readonly id: string;
  readonly text: string;
  readonly layer: StackLayer;
  /** Why: shown once the row is right (or revealed) and given to the Scorer. */
  readonly why: string;
}

export interface FlowStep {
  readonly id: string;
  readonly text: string;
  readonly layer: StackLayer;
}

export interface StackCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly product: string };
  /** The app's actual stack, one line per layer ("Not used" where a layer has nothing). */
  readonly stack: Readonly<Record<StackLayer, string>>;
  /** Jobs the app does; the learner names the layer responsible for each. */
  readonly jobs: readonly LayerJob[];
  /** The user action the learner traces. */
  readonly action: string;
  /** Its steps in the right order. */
  readonly flow: readonly FlowStep[];
  /** The order the steps are first shown in (a fixed shuffle of the flow's ids). */
  readonly flowShown: readonly string[];
  readonly flowWhy: string;
  /** Where the twist's fault lies; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by job id (and "flow"): level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<StackCase, 'answerKey' | 'jobs' | 'flow'> & {
  readonly jobs: readonly (readonly [string, StackLayer, string, string])[];
  readonly flow: readonly (readonly [string, StackLayer, string])[];
};

const LAYER_LABEL = Object.fromEntries(STACK_LAYERS.map(({ id, label }) => [id, label])) as Record<
  StackLayer,
  string
>;

const makeCase = (spec: Spec): StackCase => {
  const jobs = spec.jobs.map(([id, layer, text, why]) => ({ id, layer, text, why }));
  const flow = spec.flow.map(([id, layer, text]) => ({ id, layer, text }));
  return {
    ...spec,
    jobs,
    flow,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}, ${spec.client.product}`,
      ...STACK_LAYERS.map(({ id, label }) => `Stack ${label}: ${spec.stack[id]}`),
      ...jobs.map((job) => `"${job.text}" is ${LAYER_LABEL[job.layer]}: ${job.why}`),
      `Flow of "${spec.action}": ${flow.map((step, index) => `${index + 1}. ${step.text} (${LAYER_LABEL[step.layer]})`).join(' ')}`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const STACK_CASES: readonly StackCase[] = [
  makeCase({
    id: 'recipe-box',
    tier: 1,
    title: 'Recipe box',
    brief:
      'A small recipe site where people keep their own recipes. Name the layer behind each job, trace one save from tap to storage, then find where a fault lies.',
    client: { name: 'Lee, home cook and builder', product: 'a private recipe box online' },
    stack: {
      frontend: 'React',
      backend: 'Node.js',
      database: 'SQLite (a single database file)',
      auth: 'Managed sign-in provider',
      hosting: 'App platform',
      extras: 'Not used',
    },
    jobs: [
      [
        'j1',
        'database',
        'Keeps every saved recipe after the browser closes',
        'Lasting records are the database’s job; the screen forgets everything when closed.',
      ],
      [
        'j2',
        'frontend',
        'Shows the recipe list on screen',
        'Drawing screens in the browser is the frontend.',
      ],
      [
        'j3',
        'backend',
        'Lets only a recipe’s owner delete it',
        'A rule about who may do what must run on the server, where users cannot change it.',
      ],
      [
        'j4',
        'auth',
        'Checks the email and password at sign-in',
        'Proving who someone is belongs to the sign-in provider.',
      ],
      [
        'j5',
        'hosting',
        'Serves the app to the browser at a web address',
        'Running and serving the app is what the app platform does.',
      ],
    ],
    action: 'Lee saves a new recipe',
    flow: [
      ['s1', 'frontend', 'Lee fills in the recipe form and taps Save'],
      ['s2', 'frontend', 'The browser sends the recipe to the server with Lee’s sign-in token'],
      ['s3', 'backend', 'The server checks the token is Lee’s and the title is not empty'],
      ['s4', 'database', 'The database stores the recipe with Lee’s user ID'],
      ['s5', 'frontend', 'The server replies “saved” and the list on screen shows the recipe'],
    ],
    flowShown: ['s3', 's1', 's5', 's2', 's4'],
    flowWhy:
      'A save always runs screen → server checks → storage → back to the screen. Nothing is stored until the server has checked who is asking.',
    twist: 'Lee: "Recipes I saved yesterday are gone since the app was redeployed this morning."',
    twistOptions: [
      'Frontend: the list forgot them and needs a refresh',
      'Auth: Lee was signed in as someone else',
      'Database: the SQLite file lived on the app platform’s temporary disk, which is wiped on each deploy',
      'Backend: the save code changed in the new version',
    ],
    twistAnswer: 2,
    twistWhy:
      'Lost data after a deploy points at storage. A database file on a temporary disk disappears with each new version; it needs a persistent disk or a hosted database.',
    hints: {
      j3: 'Could someone change this rule from their own browser? Then where must it run?',
      flow: 'Start with what Lee does, and end with what Lee sees.',
    },
  }),
  makeCase({
    id: 'club-newsletter',
    tier: 1,
    title: 'Sports club newsletter',
    brief:
      'A club site with an events page and a newsletter sign-up. Name the layer behind each job, trace one sign-up, then find where a fault lies.',
    client: { name: 'Kim, club secretary', product: 'an events page and a newsletter sign-up' },
    stack: {
      frontend: 'Plain HTML, CSS, JS',
      backend: 'Hosted backend',
      database: 'Postgres (inside the hosted backend)',
      auth: 'Not used',
      hosting: 'Static hosting',
      extras: 'Email sending service',
    },
    jobs: [
      [
        'j1',
        'hosting',
        'Serves the pages at the club’s web address',
        'Static hosting serves the club’s files to every visitor.',
      ],
      [
        'j2',
        'extras',
        'Sends the monthly newsletter email',
        'Email goes out through an outside sending service, not the club’s own code.',
      ],
      ['j3', 'frontend', 'Shows the upcoming events page', 'The page people see is the frontend.'],
      [
        'j4',
        'backend',
        'Rejects a badly formed email address before storing it',
        'The check must run on the server; a browser check alone can be skipped.',
      ],
      [
        'j5',
        'database',
        'Keeps the list of newsletter sign-ups',
        'The sign-up list must last, so it lives in the database.',
      ],
    ],
    action: 'A member signs up for the newsletter',
    flow: [
      ['s1', 'frontend', 'The member types their email and presses Sign up'],
      ['s2', 'frontend', 'The page sends the email address to the hosted backend'],
      ['s3', 'backend', 'The backend checks the address is well formed and not already listed'],
      ['s4', 'database', 'The database stores the sign-up with today’s date'],
      ['s5', 'extras', 'The email service sends a “please confirm” message'],
    ],
    flowShown: ['s4', 's1', 's5', 's3', 's2'],
    flowWhy:
      'The address is checked before it is stored, and the confirmation goes out only once the sign-up is safely saved.',
    twist:
      'Kim: "People say they never got the confirmation email, but their sign-ups are in the database."',
    twistOptions: [
      'Database: the sign-ups were not saved',
      'Extras: the email service is rejecting or spam-filtering the messages; check its delivery log',
      'Frontend: the sign-up form is broken',
      'Hosting: the site was down',
    ],
    twistAnswer: 1,
    twistWhy:
      'The rows are stored, so everything up to the database worked. The last step, sending, is the email service’s job, and its delivery log shows what happened.',
    hints: {
      j4: 'Can a visitor switch off checks that run in their own browser?',
      flow: 'Nothing should be emailed before it is safely stored.',
    },
  }),
  makeCase({
    id: 'study-rooms',
    tier: 2,
    title: 'Library study rooms',
    brief:
      'A university library lets students book study rooms. Name the layer behind each job, trace one booking, then find where a fault lies.',
    client: { name: 'Ola, library systems officer', product: 'online study room booking' },
    stack: {
      frontend: 'Vue',
      backend: 'Python API',
      database: 'Postgres',
      auth: 'The university’s sign-in provider',
      hosting: 'App platform',
      extras: 'Queue for reminder messages',
    },
    jobs: [
      [
        'j1',
        'backend',
        'Refuses a booking that overlaps another one',
        'A rule every booking must pass belongs on the server.',
      ],
      [
        'j2',
        'auth',
        'Confirms the student belongs to the university',
        'Proving identity is the university sign-in provider’s job.',
      ],
      [
        'j3',
        'extras',
        'Sends a reminder 15 minutes before a booking',
        'Work that happens later, outside any request, runs from a queue.',
      ],
      ['j4', 'frontend', 'Shows free rooms as a grid', 'The grid is drawn in the browser.'],
      [
        'j5',
        'database',
        'Keeps bookings so every student sees the same timetable',
        'Shared, lasting records live in the database.',
      ],
      [
        'j6',
        'hosting',
        'Runs the API and serves the site',
        'The app platform runs the server code and serves the pages.',
      ],
    ],
    action: 'A student books Room 3 for 2pm',
    flow: [
      ['s1', 'frontend', 'The student picks Room 3 at 2pm and taps Book'],
      ['s2', 'frontend', 'The app sends the booking and the student’s sign-in token to the API'],
      ['s3', 'auth', 'The API asks the sign-in provider whether the token is valid'],
      ['s4', 'backend', 'The API checks no other booking overlaps 2pm in Room 3'],
      ['s5', 'database', 'The database stores the booking'],
      ['s6', 'extras', 'A reminder job is queued for 1:45pm'],
    ],
    flowShown: ['s2', 's5', 's1', 's6', 's4', 's3'],
    flowWhy:
      'Identity first, then the rules, then storage; the reminder is queued only for a booking that really exists.',
    twist: 'Ola: "Two students both got Room 3 at 2pm."',
    twistOptions: [
      'Backend: the overlap check and the save are separate, so two bookings at the same moment both pass the check',
      'Frontend: the grid showed the room as free',
      'Auth: the sign-in provider mixed up the two students',
      'Extras: the reminder queue sent the wrong room',
    ],
    twistAnswer: 0,
    twistWhy:
      'The grid can be out of date, but the server must refuse the second booking. If the check and the save are not done as one step (or guarded by a database rule), two requests at once both slip through.',
    hints: {
      j3: 'Does anything happen at 1:45pm when nobody is using the app?',
      flow: 'Who you are is checked before what you are allowed to book.',
    },
  }),
  makeCase({
    id: 'print-shop',
    tier: 2,
    title: 'Online print shop',
    brief:
      'An illustrator sells prints online. Name the layer behind each job, trace one purchase, then find where a fault lies.',
    client: { name: 'Ben, illustrator', product: 'a small online shop for art prints' },
    stack: {
      frontend: 'Next.js pages',
      backend: 'Next.js server code',
      database: 'Postgres',
      auth: 'Managed sign-in provider (the owner only)',
      hosting: 'App platform',
      extras: 'Payment provider with hosted checkout',
    },
    jobs: [
      [
        'j1',
        'extras',
        'Takes card details and charges the card',
        'Card details never touch the shop: the payment provider’s hosted checkout handles them.',
      ],
      ['j2', 'frontend', 'Shows the print catalogue', 'The catalogue pages are the frontend.'],
      [
        'j3',
        'auth',
        'Lets only Ben into the order dashboard',
        'Signing Ben in is the sign-in provider’s job.',
      ],
      [
        'j4',
        'backend',
        'Marks an order paid when the payment provider confirms it',
        'The server listens for the provider’s confirmation and updates the order.',
      ],
      [
        'j5',
        'database',
        'Keeps orders and how many of each print are left',
        'Orders and stock must last and be shared, so they live in the database.',
      ],
      [
        'j6',
        'hosting',
        'Serves the shop at its own domain',
        'The app platform runs and serves the shop.',
      ],
    ],
    action: 'A customer buys a print',
    flow: [
      ['s1', 'frontend', 'The customer taps Buy on a print'],
      [
        's2',
        'backend',
        'The server prepares the order and asks the payment provider for a checkout page',
      ],
      ['s3', 'extras', 'The customer pays on the payment provider’s checkout page'],
      ['s4', 'extras', 'The payment provider tells the server the payment succeeded'],
      ['s5', 'backend', 'The server marks the order paid and reduces the stock'],
      ['s6', 'database', 'The database saves the paid order and the new stock count'],
    ],
    flowShown: ['s5', 's1', 's3', 's6', 's2', 's4'],
    flowWhy:
      'Payment happens at the provider, and only the provider’s confirmation (not the customer coming back) marks an order paid.',
    twist: 'Ben: "An order shows as paid, but the customer’s bank shows no charge."',
    twistOptions: [
      'Frontend: the shop showed the wrong price',
      'Database: the order row was copied by mistake',
      'Hosting: the shop restarted during checkout',
      'Backend: the server marks orders paid when the customer returns to the shop, not when the payment provider confirms',
    ],
    twistAnswer: 3,
    twistWhy:
      'Anyone can land on the “thank you” page without paying. Only the payment provider’s own confirmation, checked by the server, proves a payment.',
    hints: {
      j1: 'Should a small shop ever see a customer’s card number?',
      j4: 'Who finds out first that a payment worked, and who must be told?',
    },
  }),
  makeCase({
    id: 'clinic-queue',
    tier: 3,
    title: 'Walk-in clinic queue',
    brief:
      'A walk-in clinic replaces its waiting room with an online queue. Name the layer behind more jobs, trace a longer action, then find where a fault lies.',
    client: {
      name: 'Dr Adeyemi, clinic manager',
      product: 'an online queue with text alerts for walk-in patients',
    },
    stack: {
      frontend: 'React',
      backend: 'Node.js',
      database: 'Postgres',
      auth: 'Managed sign-in for staff only (patients get a private ticket link)',
      hosting: 'App platform',
      extras: 'Text message service',
    },
    jobs: [
      [
        'j1',
        'backend',
        'Gives each patient a private ticket link instead of an account',
        'Making and checking the secret link is server code; no sign-in provider is involved for patients.',
      ],
      [
        'j2',
        'frontend',
        'Shows a patient their place in the queue',
        'The ticket page is drawn in the patient’s browser.',
      ],
      [
        'j3',
        'auth',
        'Checks a staff member’s password and two-step code',
        'Proving who the staff member is: the sign-in provider.',
      ],
      [
        'j4',
        'extras',
        'Sends a text when a patient is three places away',
        'Texts go out through an outside message service.',
      ],
      [
        'j5',
        'backend',
        'Lets only staff call the next patient',
        'Auth says who you are; the server decides what you may do.',
      ],
      [
        'j6',
        'database',
        'Keeps the queue and who has been seen',
        'The queue must survive restarts and be shared by every screen.',
      ],
      [
        'j7',
        'hosting',
        'Serves the site and runs the server code',
        'The app platform runs everything at the clinic’s address.',
      ],
      [
        'j8',
        'backend',
        'Works out everyone’s new place when a patient is called',
        'A rule applied to the shared queue runs on the server.',
      ],
    ],
    action: 'A nurse calls the next patient',
    flow: [
      ['s1', 'frontend', 'The nurse taps Call next on the staff screen'],
      ['s2', 'frontend', 'The screen sends the request with the nurse’s sign-in token'],
      ['s3', 'auth', 'The sign-in provider confirms the token belongs to a signed-in nurse'],
      ['s4', 'backend', 'The server checks the nurse is staff and picks the first waiting patient'],
      ['s5', 'database', 'The database marks that patient as called'],
      ['s6', 'backend', 'The server finds the patient now three places away'],
      ['s7', 'extras', 'The text service sends that patient a message'],
    ],
    flowShown: ['s4', 's7', 's1', 's5', 's3', 's6', 's2'],
    flowWhy:
      'Identity, then permission, then the change is stored; texts go out only for a queue that has really moved.',
    twist:
      'Patients say: "My ticket page still shows my old place for minutes after someone is called."',
    twistOptions: [
      'Database: the call was not saved',
      'Extras: the text service is slow',
      'Frontend: the ticket page only fetches its place when opened and never again; it needs to check every few seconds',
      'Auth: the patients were signed out',
    ],
    twistAnswer: 2,
    twistWhy:
      'The staff screen shows the call, so it was saved. The ticket page simply never asks again; a screen only shows what it last fetched.',
  }),
  makeCase({
    id: 'wedding-photos',
    tier: 3,
    title: 'Wedding photo wall',
    brief:
      'Guests share photos from a wedding on one gallery. Name the layer behind more jobs, trace a longer upload, then find where a fault lies.',
    client: {
      name: 'Asha and Rob, the couple',
      product: 'a shared photo gallery guests upload to with an event code',
    },
    stack: {
      frontend: 'Next.js pages',
      backend: 'Next.js server code',
      database: 'Postgres',
      auth: 'Managed sign-in for the couple only (guests use an event code)',
      hosting: 'App platform',
      extras: 'File storage service and a queue for preview images',
    },
    jobs: [
      [
        'j1',
        'extras',
        'Keeps the photo files themselves',
        'Large files go to a file storage service; the database only notes where each one is.',
      ],
      [
        'j2',
        'backend',
        'Checks a guest’s event code before they can upload',
        'The server must check the code; anything in the page can be skipped.',
      ],
      [
        'j3',
        'frontend',
        'Shows the gallery of everyone’s photos',
        'The gallery is drawn in the browser.',
      ],
      [
        'j4',
        'database',
        'Keeps who uploaded which photo, and when',
        'Small facts about each photo are records in the database.',
      ],
      [
        'j5',
        'auth',
        'Lets the couple sign in to remove a photo',
        'Proving it is the couple is the sign-in provider’s job.',
      ],
      [
        'j6',
        'extras',
        'Makes small preview copies of each photo after upload',
        'Slow work after the upload runs as a queued background job.',
      ],
      [
        'j7',
        'backend',
        'Refuses files that are not images or are over 20 MB',
        'Limits on what may be stored are server rules.',
      ],
      [
        'j8',
        'hosting',
        'Serves the gallery at the couple’s link',
        'The app platform serves the site.',
      ],
    ],
    action: 'A guest uploads a photo',
    flow: [
      ['s1', 'frontend', 'The guest picks a photo and taps Upload'],
      ['s2', 'frontend', 'The page sends the photo with the event code to the server'],
      [
        's3',
        'backend',
        'The server checks the event code and that the file is an image under 20 MB',
      ],
      ['s4', 'extras', 'The file storage service saves the photo file'],
      ['s5', 'database', 'The database records where the file is, who uploaded it and when'],
      ['s6', 'extras', 'A queued job makes a small preview copy'],
      ['s7', 'frontend', 'The gallery shows the new preview'],
    ],
    flowShown: ['s6', 's2', 's7', 's4', 's1', 's5', 's3'],
    flowWhy:
      'Checks before anything is stored; the file is saved before its record points at it; previews are made after, in the background.',
    twist:
      'Asha: "Photos uploaded in the last hour show as broken images, but the database has their rows."',
    twistOptions: [
      'Database: the rows were lost',
      'Auth: guests were signed out',
      'Extras: the preview queue is stuck, so no previews were made; check the queue',
      'Frontend: the gallery layout is broken',
    ],
    twistAnswer: 2,
    twistWhy:
      'The rows exist, so the upload worked up to the database. The gallery shows previews, which come from the queued job: if the queue stops, new photos have nothing to show.',
  }),
];

/** The learner's own work in the explorer: New case and practice never clear it. */
export const STACK_OWN_FIELDS: readonly string[] = ['layer', 'quizAnswer', 'result'];
