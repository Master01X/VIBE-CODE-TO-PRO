import { placeAnswer, type LabCase } from './lab-engine.js';
import type { AccessOutcome, AccessRequest, AccessSession } from './auth-own-checks.js';

/**
 * Auth Flow Simulator practice cases (Week 8 Day 2, "Authentication: sign-up, login, sessions
 * and password resets"). Each case is a fictional app with an AI-drafted account plan. The
 * learner judges which sign-up fields it needs, judges each drafted step of sign-up, login,
 * session and reset, predicts what the app does with each request in a log (allowed, sign in
 * first, or denied), names the authorisation check, then rules on a twist. Fictional people and
 * sample data only: nothing is signed up, signed in or sent.
 */

export type FieldVerdict = 'needed' | 'not-needed' | 'never-store';

export const FIELD_VERDICTS: readonly { id: FieldVerdict; label: string; meaning: string }[] = [
  {
    id: 'needed',
    label: 'Needed',
    meaning: 'The app cannot work without it, and the why is clear.',
  },
  {
    id: 'not-needed',
    label: 'Not needed',
    meaning: 'Extra personal data collected “just in case”: leave it out.',
  },
  {
    id: 'never-store',
    label: 'Never store it',
    meaning: 'Dangerous to hold at all: a provider handles it, or nobody does.',
  },
];

export type FlowVerdict =
  'safe' | 'reveals-account' | 'roll-own' | 'secret-in-client' | 'no-expiry';

export const FLOW_VERDICTS: readonly { id: FlowVerdict; label: string; meaning: string }[] = [
  {
    id: 'safe',
    label: 'Safe',
    meaning: 'Uses the provider, says little, and ends when it should.',
  },
  {
    id: 'reveals-account',
    label: 'Reveals too much',
    meaning:
      'Tells a stranger whether an account exists, or sends or shows a password or code in plain text.',
  },
  {
    id: 'roll-own',
    label: 'Rolls its own',
    meaning: 'Home-made password storage, hashing, tokens or reset instead of a proven provider.',
  },
  {
    id: 'secret-in-client',
    label: 'Secret in the browser',
    meaning: 'A provider secret or admin key in front-end code, where every visitor can read it.',
  },
  {
    id: 'no-expiry',
    label: 'Never ends',
    meaning: 'A session or reset link that never expires, or old sessions kept after a reset.',
  },
];

export const ACCESS_OUTCOMES: readonly { id: AccessOutcome; label: string; meaning: string }[] = [
  { id: 'allowed', label: 'Allowed', meaning: 'The rule lets this person open it.' },
  {
    id: 'sign-in',
    label: 'Sign in first',
    meaning: 'Authentication fails: nobody is signed in, or the session has expired.',
  },
  {
    id: 'denied',
    label: 'Denied',
    meaning: 'Authorisation fails: not the owner, the wrong role, or no rule covers it.',
  },
];

export type AuthFlowName = 'Sign-up' | 'Login' | 'Session' | 'Reset';

export interface FieldRow {
  readonly id: string;
  /** A proposed sign-up field. */
  readonly text: string;
  readonly verdict: FieldVerdict;
  readonly why: string;
}

export interface FlowRow {
  readonly id: string;
  readonly flow: AuthFlowName;
  /** A step the AI drafted. */
  readonly text: string;
  readonly verdict: FlowVerdict;
  readonly why: string;
}

export interface AccessRow {
  readonly id: string;
  /** Who is asking; '' when nobody is signed in. */
  readonly who: string;
  readonly session: AccessSession;
  /** Such as `GET /lists/9`. */
  readonly resource: string;
  /** Who owns the item; '' when no one person does. */
  readonly owner: string;
  /** What the app does: the learner predicts it. Always what `decideAccess` decides. */
  readonly verdict: AccessOutcome;
  readonly why: string;
}

export interface AuthCase extends LabCase {
  readonly twist: string;
  readonly app: string;
  /** Who is who: “Maya: a reader”. */
  readonly cast: readonly string[];
  /** The app's access rules, one per line, in the simulator's grammar. */
  readonly rules: readonly string[];
  /** The roles each person holds, by name. */
  readonly roles: Readonly<Record<string, readonly string[]>>;
  readonly fields: readonly FieldRow[];
  readonly flow: readonly FlowRow[];
  readonly access: readonly AccessRow[];
  readonly kindQuestion: string;
  readonly kindOptions: readonly string[];
  readonly kindAnswer: number;
  readonly kindWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "fields", "flow", "access", "kind", "twist", or a row id. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** The request an access row stands for, ready for `decideAccess`. */
export const accessRequest = (item: AuthCase, row: AccessRow): AccessRequest => ({
  user: row.who || null,
  session: row.session,
  roles: [...(item.roles[row.who] ?? [])],
  resource: row.resource,
  ...(row.owner ? { owner: row.owner } : {}),
});

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

/** How an access row reads in the grading key. */
export const accessLine = (row: AccessRow): string =>
  `${row.who || 'Nobody'} (${row.session} session) asks for ${row.resource}${row.owner ? ` (owned by ${row.owner})` : ''}`;

type Spec = Omit<AuthCase, 'answerKey' | 'fields' | 'flow' | 'access'> & {
  readonly fields: readonly (readonly [string, FieldVerdict, string, string])[];
  readonly flow: readonly (readonly [string, FlowVerdict, AuthFlowName, string, string])[];
  readonly access: readonly (readonly [
    string,
    AccessOutcome,
    string,
    AccessSession,
    string,
    string,
    string,
  ])[];
};

const makeCase = (written: Spec): AuthCase => {
  const kind = placeAnswer(written.kindOptions, written.kindAnswer, written.id, 'auth-kind');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'auth-twist');
  const spec: Spec = {
    ...written,
    kindOptions: kind.options,
    kindAnswer: kind.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const fields = spec.fields.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const flow = spec.flow.map(([id, verdict, name, text, why]) => ({
    id,
    verdict,
    flow: name,
    text,
    why,
  }));
  const access = spec.access.map(([id, verdict, who, session, resource, owner, why]) => ({
    id,
    verdict,
    who,
    session,
    resource,
    owner,
    why,
  }));
  return {
    ...spec,
    fields,
    flow,
    access,
    answerKey: [
      `Case: ${spec.title}. App: ${spec.app}`,
      `People: ${spec.cast.join('; ')}`,
      `Access rules: ${spec.rules.join('; ')}`,
      ...fields.map(
        (f) => `Sign-up field "${f.text}" is ${labelOf(FIELD_VERDICTS, f.verdict)}: ${f.why}`,
      ),
      ...flow.map(
        (f) => `${f.flow} step "${f.text}" is ${labelOf(FLOW_VERDICTS, f.verdict)}: ${f.why}`,
      ),
      ...access.map((a) => `${accessLine(a)}: ${labelOf(ACCESS_OUTCOMES, a.verdict)}. ${a.why}`),
      `${spec.kindQuestion} ${spec.kindOptions[spec.kindAnswer]} (${spec.kindWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'An AI drafted the account plan for this app. Judge which sign-up fields it needs, judge each drafted step, predict what the app does with each request, name the authorisation check, then rule on what comes up.';

export const AUTH_CASES: readonly AuthCase[] = [
  makeCase({
    id: 'storyshelf-reading-lists',
    tier: 1,
    title: 'StoryShelf: private reading lists',
    brief: BRIEF,
    app: 'StoryShelf, where readers save private reading lists and book notes',
    cast: ['Maya: a reader', 'Sam: another reader', 'Priya: runs StoryShelf (admin role)'],
    rules: [
      'GET /books: anyone',
      'GET /lists/:listId: owner only',
      'POST /lists: signed in',
      'GET /admin/settings: role admin',
    ],
    roles: { Priya: ['admin'] },
    fields: [
      [
        'f1',
        'needed',
        'Email address',
        'Sign-in and password reset need a way to reach the account owner.',
      ],
      [
        'f2',
        'never-store',
        'Password, saved in StoryShelf’s own table',
        'The provider stores and checks passwords; StoryShelf never holds them at all.',
      ],
      ['f3', 'not-needed', 'Birthday', 'A reading list works the same at any age.'],
      ['f4', 'not-needed', 'Home address', 'StoryShelf never posts anything.'],
      [
        'f5',
        'not-needed',
        'Phone number “for security”',
        'Resets go by email; a phone number nobody uses is only more data to protect.',
      ],
    ],
    flow: [
      [
        'w1',
        'safe',
        'Sign-up',
        'Maya enters her email and a password on the provider’s sign-up form; the provider creates the account.',
        'The provider does the sensitive work; StoryShelf never sees the stored password.',
      ],
      [
        'w2',
        'reveals-account',
        'Reset',
        'After “Forgot password?”, show “No account with that email.” when the email is unknown.',
        'A stranger can type emails until one is not rejected, and learn who uses StoryShelf.',
      ],
      [
        'w3',
        'roll-own',
        'Login',
        'Check the password ourselves by hashing it with our own function and comparing it to the copy in our table.',
        'Home-made password checks miss protections a provider has: let the provider check it.',
      ],
      [
        'w4',
        'no-expiry',
        'Session',
        'Once Maya signs in, her session never expires, even on a shared library computer.',
        'The next person at that computer is Maya for ever. Sessions must expire.',
      ],
      [
        'w5',
        'safe',
        'Reset',
        'Show “If an account matches, we’ll send instructions.” whatever was typed; the provider sends a time-limited link.',
        'A neutral message, provider-managed recovery and a link that expires.',
      ],
      [
        'w6',
        'secret-in-client',
        'Login',
        'Put the provider’s secret key in the React app so the login page can talk to the provider directly.',
        'Anything in front-end code reaches every visitor. The secret stays with the server or the provider.',
      ],
    ],
    access: [
      [
        'a1',
        'allowed',
        '',
        'none',
        'GET /books',
        '',
        'The book catalogue is open to anyone, signed in or not.',
      ],
      [
        'a2',
        'allowed',
        'Maya',
        'valid',
        'GET /lists/7',
        'Maya',
        'Maya is signed in and owns list 7.',
      ],
      [
        'a3',
        'denied',
        'Maya',
        'valid',
        'GET /lists/9',
        'Sam',
        'Maya is signed in, but list 9 is Sam’s: being signed in is not permission. Authorisation denies it.',
      ],
      [
        'a4',
        'sign-in',
        'Maya',
        'expired',
        'GET /lists/7',
        'Maya',
        'It is her own list, but her session expired: authentication comes first, so she signs in again.',
      ],
      [
        'a5',
        'allowed',
        'Priya',
        'valid',
        'GET /admin/settings',
        '',
        'Priya is signed in and has the admin role.',
      ],
      [
        'a6',
        'denied',
        'Sam',
        'valid',
        'DELETE /lists/9',
        'Sam',
        'No rule covers deleting a list yet, so it is denied by default, even for its owner.',
      ],
    ],
    kindQuestion: 'Maya is signed in. Which of these is an authorisation check?',
    kindOptions: [
      'May Maya open Sam’s reading list?',
      'Is the person typing really Maya?',
      'Is Maya’s session still valid?',
      'Did Maya type the password the provider expects?',
    ],
    kindAnswer: 0,
    kindWhy:
      'Authorisation decides what an identified person may open. The other three are about who she is: authentication.',
    twist: 'The AI says: “I’ll write our own password hashing. It’s only a few lines.”',
    twistOptions: [
      'Say no: use the provider’s sign-up and login, so StoryShelf never stores or checks passwords itself.',
      'Accept it if it uses a strong hash.',
      'Accept it for now and switch to a provider later.',
      'Ask the AI to add more lines so it is safer.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A few lines that look fine in a demo miss salting, slow hashing, lockouts and updates. Never roll your own.',
    hints: {
      fields:
        'For each field ask: what would break without it? A password is special: who should hold it?',
      access:
        'Check in order: does a rule cover it? Is it open to anyone? Is the session valid? Then owner or role.',
      a6: 'Look for a rule that covers DELETE. What happens when there is none?',
    },
  }),
  makeCase({
    id: 'tutortime-bookings',
    tier: 1,
    title: 'TutorTime: booking lessons',
    brief: BRIEF,
    app: 'TutorTime, where students book lessons with tutors',
    cast: ['Leo: a student', 'Ben: another student', 'Ana: a tutor (tutor role)'],
    rules: [
      'GET /tutors: anyone',
      'GET /bookings/:bookingId: owner only',
      'POST /bookings: signed in',
      'GET /tutor/calendar: role tutor',
    ],
    roles: { Ana: ['tutor'] },
    fields: [
      [
        'f1',
        'needed',
        'Email address',
        'Sign-in, booking confirmations and password reset all need it.',
      ],
      ['f2', 'needed', 'First name', 'The tutor needs to know who has booked the lesson.'],
      ['f3', 'not-needed', 'Gender', 'Booking a lesson does not depend on it.'],
      ['f4', 'not-needed', 'Date of birth', 'Nothing in TutorTime uses it.'],
      [
        'f5',
        'never-store',
        'Answer to “What was your first pet’s name?”',
        'Security questions are easy to guess and are a home-made recovery method. The provider handles resets.',
      ],
    ],
    flow: [
      [
        'w1',
        'safe',
        'Login',
        'If sign-in fails, show “Email or password is incorrect.” whichever one was wrong.',
        'One message for both mistakes tells a stranger nothing.',
      ],
      [
        'w2',
        'reveals-account',
        'Login',
        'If the email is right but the password is not, show “Wrong password for this account.”',
        'Now a stranger knows the account exists and can keep guessing.',
      ],
      [
        'w3',
        'no-expiry',
        'Reset',
        'The reset link works forever, so students can use it whenever they get round to it.',
        'An old email found later still opens the account. Reset links must expire.',
      ],
      [
        'w4',
        'safe',
        'Sign-up',
        'Leo signs up on the provider’s form; TutorTime receives only his account ID and email.',
        'TutorTime gets what it needs; the provider keeps the password.',
      ],
      [
        'w5',
        'secret-in-client',
        'Session',
        'Keep the provider’s admin token in the browser’s local storage so the app can look up any booking.',
        'Anyone can read local storage in their own browser and then read every booking.',
      ],
      [
        'w6',
        'roll-own',
        'Session',
        'Make our own session tokens from the user ID and the date, and check them ourselves.',
        'Anyone who knows the pattern can make a token for any user. The provider manages sessions.',
      ],
    ],
    access: [
      ['a1', 'allowed', '', 'none', 'GET /tutors', '', 'Anyone may browse the tutors.'],
      [
        'a2',
        'sign-in',
        '',
        'none',
        'POST /bookings',
        '',
        'Booking needs a signed-in student, and nobody is signed in: authentication first.',
      ],
      ['a3', 'allowed', 'Leo', 'valid', 'POST /bookings', '', 'Any signed-in student may book.'],
      [
        'a4',
        'denied',
        'Ben',
        'valid',
        'GET /bookings/12',
        'Leo',
        'Ben is signed in, but booking 12 is Leo’s: authorisation denies it.',
      ],
      [
        'a5',
        'allowed',
        'Ana',
        'valid',
        'GET /tutor/calendar',
        '',
        'Ana is signed in and has the tutor role.',
      ],
      [
        'a6',
        'sign-in',
        'Leo',
        'expired',
        'GET /bookings/12',
        'Leo',
        'His own booking, but the session expired: he signs in again first.',
      ],
    ],
    kindQuestion: 'Which of these is an authentication check?',
    kindOptions: [
      'Is the person signing in really Leo?',
      'May Ben open Leo’s booking?',
      'May Ana see the tutor calendar?',
      'May Leo cancel only his own bookings?',
    ],
    kindAnswer: 0,
    kindWhy:
      'Authentication proves who someone is. The other three decide what an identified person may do: authorisation.',
    twist:
      'The AI suggests: “On the reset page, show ‘No account found’ so students know they typed their email wrong.”',
    twistOptions: [
      'Keep one neutral message, “If an account matches, we’ll send instructions.”, and let students try again.',
      'Show it: being helpful matters more.',
      'Show it only after three wrong tries.',
      'Show it, but in small grey text.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Helpful to a student is also helpful to a stranger testing emails. A neutral message protects everyone.',
    hints: {
      flow: 'For each step ask: does it tell a stranger anything, does it end, and who builds it?',
      a2: 'Nobody is signed in. What does the app need before it can check anything else?',
    },
  }),
  makeCase({
    id: 'riverside-rowing-members',
    tier: 2,
    title: 'Riverside Rowing Club: the members’ site',
    brief: BRIEF,
    app: 'Riverside Rowing Club’s site, with public events and a members’ area',
    cast: ['Jo: a member', 'Kai: a member', 'Rosa: on the committee (committee role)'],
    rules: [
      'GET /events: anyone',
      'GET /members: signed in',
      'GET /members/:memberId/profile: owner only',
      'PATCH /members/:memberId/fees: role committee',
    ],
    roles: { Rosa: ['committee'] },
    fields: [
      ['f1', 'needed', 'Email address', 'Sign-in, password reset and club news.'],
      [
        'f2',
        'needed',
        'Name',
        'Members see who is in the club, and the committee checks fees by name.',
      ],
      [
        'f3',
        'not-needed',
        'Home address',
        'Fees are paid online and the club never posts anything.',
      ],
      ['f4', 'not-needed', 'Phone number', 'Club news goes by email; nobody ever calls.'],
      [
        'f5',
        'never-store',
        'Bank card number, to “remember it for next year”',
        'Card details belong with a payment provider; the club site must never hold them.',
      ],
      [
        'f6',
        'not-needed',
        'Passport number, to prove identity',
        'Government ID is far more than a rowing club needs, and dangerous to hold.',
      ],
    ],
    flow: [
      [
        'w1',
        'reveals-account',
        'Sign-up',
        'When someone signs up with an email that already has an account, show “This email is already registered.”',
        'Anyone can test whether a person is a member. Let the provider send a neutral “check your email” instead.',
      ],
      [
        'w2',
        'safe',
        'Reset',
        'After a reset, the provider signs Jo out on every device and she signs in again with the new password.',
        'Old sessions end, so a stolen one stops working.',
      ],
      [
        'w3',
        'no-expiry',
        'Reset',
        'After a password reset, keep Jo’s old sessions so she stays signed in on her phone.',
        'If someone else had her session, they keep it after the reset. End old sessions.',
      ],
      [
        'w4',
        'secret-in-client',
        'Login',
        'Write the provider’s secret key into the members’ page script so sign-in skips a server call.',
        'Every visitor downloads that script, and the key with it.',
      ],
      [
        'w5',
        'roll-own',
        'Sign-up',
        'Save each new password in the members table, scrambled with a function the AI writes.',
        'Home-made scrambling is not proven password storage. The provider stores passwords.',
      ],
      [
        'w6',
        'safe',
        'Session',
        'Sessions last 7 days; after that, Jo signs in again and sees no members’ pages until she does.',
        'A clear expiry, and nothing private shows without a valid session.',
      ],
    ],
    access: [
      [
        'a1',
        'allowed',
        'Jo',
        'valid',
        'GET /members',
        '',
        'Any signed-in member may see the members list.',
      ],
      [
        'a2',
        'denied',
        'Jo',
        'valid',
        'GET /members/31/profile',
        'Kai',
        'Jo is signed in, but profile 31 is Kai’s: authorisation denies it.',
      ],
      [
        'a3',
        'denied',
        'Jo',
        'valid',
        'PATCH /members/12/fees',
        'Jo',
        'It is her own record, but changing fees needs the committee role. Owning is not enough here.',
      ],
      [
        'a4',
        'allowed',
        'Rosa',
        'valid',
        'PATCH /members/31/fees',
        'Kai',
        'Rosa is signed in and on the committee.',
      ],
      [
        'a5',
        'sign-in',
        'Rosa',
        'expired',
        'PATCH /members/31/fees',
        'Kai',
        'She has the role, but her session expired: authentication fails before roles are checked.',
      ],
      [
        'a6',
        'denied',
        'Kai',
        'valid',
        'DELETE /members/31',
        'Kai',
        'No rule covers deleting a member, so it is denied by default.',
      ],
      ['a7', 'allowed', '', 'none', 'GET /events', '', 'Events are public.'],
    ],
    kindQuestion:
      'Rosa is on the committee. Which check decides whether she may change Kai’s fees?',
    kindOptions: [
      'Authorisation: does Rosa hold the committee role?',
      'Authentication: did Rosa type her password correctly?',
      'The session: is Rosa’s session longer than Kai’s?',
      'Ownership: does Rosa own Kai’s record?',
    ],
    kindAnswer: 0,
    kindWhy:
      'Once Rosa is signed in, the fees rule asks for a role. Her password proves who she is, not what she may change.',
    twist:
      'The AI says: “Normal members never see the Change fees button, so hiding it is enough protection.”',
    twistOptions: [
      'Hiding is not protection: the server must check the committee role on every PATCH /members/:memberId/fees request.',
      'Agree: nobody can press a button they cannot see.',
      'Hide it and also make it grey.',
      'Move the button to a page with a secret address.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Anyone can send the request without the button. Authorisation belongs on the server, for every request.',
    hints: {
      a3: 'Jo owns the record. Which rule covers this request, and what does it ask for?',
      a5: 'Which check comes first: the session or the role?',
      kind: 'Is the question about who she is, or what she may do?',
    },
  }),
  makeCase({
    id: 'spoonful-recipes',
    tier: 2,
    title: 'Spoonful: sharing recipes',
    brief: BRIEF,
    app: 'Spoonful, where cooks share public recipes and keep private drafts',
    cast: ['Nia: a cook', 'Omar: another cook', 'Tess: a moderator (admin role)'],
    rules: [
      'GET /recipes: anyone',
      'GET /recipes/:recipeId: anyone',
      'POST /recipes: signed in',
      'PUT /recipes/:recipeId: owner only',
      'DELETE /recipes/:recipeId: owner only',
      'GET /drafts/:draftId: owner only',
      'POST /admin/recipes/:recipeId/hide: role admin',
    ],
    roles: { Tess: ['admin'] },
    fields: [
      ['f1', 'needed', 'Email address', 'Sign-in and password reset.'],
      [
        'f2',
        'needed',
        'Display name shown on your recipes',
        'Recipes are public and credited to their cook; a nickname is fine.',
      ],
      [
        'f3',
        'not-needed',
        'Birthday “to send a treat”',
        'A nice idea, but not needed to share recipes.',
      ],
      [
        'f4',
        'never-store',
        'A readable copy of each password “in case people forget it”',
        'Nobody, not even admins, should be able to read a password. Resets are the provider’s job.',
      ],
      ['f5', 'not-needed', 'Gender', 'Recipes do not depend on it.'],
    ],
    flow: [
      [
        'w1',
        'safe',
        'Login',
        'Nia signs in through the provider; the provider checks the password and starts a session.',
        'The provider does the checking and the session.',
      ],
      [
        'w2',
        'roll-own',
        'Login',
        'Sign our own login tokens with a phrase the AI chose, and check them in each route.',
        'Home-made tokens with a made-up signing phrase are easy to get wrong. The provider issues tokens.',
      ],
      [
        'w3',
        'reveals-account',
        'Reset',
        'Email Nia her password so she does not need to reset it.',
        'Sending a password means it is stored readably, and it sits in an inbox for ever.',
      ],
      [
        'w4',
        'secret-in-client',
        'Sign-up',
        'Bundle the provider’s admin key with the app so new cooks are approved instantly.',
        'An admin key in the app is an admin key for every visitor.',
      ],
      [
        'w5',
        'no-expiry',
        'Session',
        'Admin sessions never expire, so Tess never has to sign in again.',
        'The most powerful sessions should end soonest, not never.',
      ],
      [
        'w6',
        'safe',
        'Reset',
        'Show the same message for every reset request, and let the provider send a link that expires in 30 minutes.',
        'Neutral, provider-managed and time-limited.',
      ],
    ],
    access: [
      ['a1', 'allowed', '', 'none', 'GET /recipes/88', '', 'Published recipes are open to anyone.'],
      [
        'a2',
        'denied',
        'Omar',
        'valid',
        'PUT /recipes/88',
        'Nia',
        'Omar is signed in, but recipe 88 is Nia’s: only she may edit it.',
      ],
      [
        'a3',
        'sign-in',
        '',
        'none',
        'POST /recipes',
        '',
        'Posting needs a signed-in cook, and nobody is signed in.',
      ],
      [
        'a4',
        'allowed',
        'Tess',
        'valid',
        'POST /admin/recipes/88/hide',
        'Nia',
        'Tess is signed in and has the admin role, so she may hide a recipe.',
      ],
      [
        'a5',
        'denied',
        'Tess',
        'valid',
        'DELETE /recipes/88',
        'Nia',
        'Deleting is owner only. Being an admin does not change that rule: she may hide it, not delete it.',
      ],
      [
        'a6',
        'sign-in',
        'Nia',
        'expired',
        'PUT /recipes/88',
        'Nia',
        'Her own recipe, but her session expired: she signs in again first.',
      ],
      [
        'a7',
        'denied',
        'Nia',
        'valid',
        'GET /admin/users',
        '',
        'No rule covers it, so it is denied by default.',
      ],
    ],
    kindQuestion: 'Which of these is an authorisation check?',
    kindOptions: [
      'May Tess hide Nia’s recipe? (Is Tess an admin?)',
      'Is this really Tess signing in?',
      'Has Tess’s session expired?',
      'Did the provider accept Tess’s password?',
    ],
    kindAnswer: 0,
    kindWhy:
      'Whether Tess may hide a recipe depends on her role: authorisation. The rest establish who she is.',
    twist:
      'The AI suggests: “Put the reset code in the link’s address and keep it working forever, so the link never breaks.”',
    twistOptions: [
      'No: let the provider send a link that expires soon and works once; nothing should stay valid for ever.',
      'Agree: links that break annoy people.',
      'Keep it, but make the code longer.',
      'Keep it, but only for admins.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Addresses end up in history and logs. A reset link that never expires is a key anyone can find later.',
    hints: {
      a5: 'Read the DELETE rule. Does it mention a role?',
      w3: 'What must be true of how a password is stored for anyone to email it?',
    },
  }),
  makeCase({
    id: 'brookside-clinic-reminders',
    tier: 3,
    title: 'Brookside Clinic: appointment reminders',
    brief: BRIEF,
    app: 'Brookside Clinic’s reminders site, where patients see and cancel their appointments',
    cast: ['Ella: a patient', 'Max: another patient', 'Ivy: at reception (reception role)'],
    rules: [
      'GET /clinic/hours: anyone',
      'GET /me/reminders: signed in',
      'GET /appointments/:appointmentId: owner only',
      'POST /appointments/:appointmentId/cancel: owner only',
      'GET /reception/today: role reception',
    ],
    roles: { Ivy: ['reception'] },
    fields: [
      ['f1', 'needed', 'Email address, for sign-in and reminders', 'Sign-in, reset and reminders.'],
      [
        'f2',
        'needed',
        'Phone number, for text reminders the patient turns on',
        'Needed only when a patient chooses text reminders; then it has a clear job.',
      ],
      [
        'f3',
        'not-needed',
        'Medical history “so reminders feel personal”',
        'A reminder needs a time and place, not health details, which are the most sensitive data of all.',
      ],
      [
        'f4',
        'not-needed',
        'National insurance number',
        'A reminders site has no use for government ID, and it is dangerous to hold.',
      ],
      [
        'f5',
        'never-store',
        'Each patient’s password, written in the reception notes to help them sign in',
        'Nobody at the clinic should ever know a patient’s password. They reset it through the provider.',
      ],
      ['f6', 'not-needed', 'Home address', 'Reminders go by email or text, never by post.'],
    ],
    flow: [
      [
        'w1',
        'reveals-account',
        'Reset',
        'Show the reset code on screen as well as emailing it, in case the email is slow.',
        'Whoever stands at the screen gets the code, and the account, without the email.',
      ],
      [
        'w2',
        'safe',
        'Login',
        'Failed sign-in shows “Email or password is incorrect.” and the provider slows down repeated tries.',
        'Neutral, and the provider protects against guessing.',
      ],
      [
        'w3',
        'no-expiry',
        'Session',
        'Keep patients signed in forever on the reception tablet so they can check in quickly.',
        'The next patient at the tablet sees the last one’s appointments.',
      ],
      [
        'w4',
        'secret-in-client',
        'Session',
        'The reminders page holds the provider’s service key in its code so it can read every patient’s appointments.',
        'Front-end code is public. That key would show every patient’s appointments to anyone.',
      ],
      [
        'w5',
        'roll-own',
        'Reset',
        'Write our own reset step: email a six-digit code we make up and keep in a spreadsheet.',
        'A home-made code in a spreadsheet has no expiry, no rate limit and no protection.',
      ],
      [
        'w6',
        'safe',
        'Reset',
        'After a reset, the provider signs the patient out everywhere and asks them to sign in again.',
        'Old sessions end with the old password.',
      ],
    ],
    access: [
      [
        'a1',
        'allowed',
        'Ella',
        'valid',
        'GET /me/reminders',
        '',
        'Ella is signed in; this shows only her own reminders.',
      ],
      [
        'a2',
        'denied',
        'Max',
        'valid',
        'GET /appointments/204',
        'Ella',
        'Max is signed in, but appointment 204 is Ella’s: authorisation denies it.',
      ],
      [
        'a3',
        'sign-in',
        'Ella',
        'expired',
        'POST /appointments/204/cancel',
        'Ella',
        'Her own appointment, but her session expired: she signs in again before cancelling.',
      ],
      [
        'a4',
        'allowed',
        'Ivy',
        'valid',
        'GET /reception/today',
        '',
        'Ivy is signed in and has the reception role.',
      ],
      [
        'a5',
        'denied',
        'Ivy',
        'valid',
        'GET /appointments/204',
        'Ella',
        'Reception sees today’s list, not each patient’s details: the rule is owner only.',
      ],
      [
        'a6',
        'denied',
        'Ella',
        'valid',
        'GET /patients/204/notes',
        'Ella',
        'No rule covers patient notes, so they are denied by default.',
      ],
      ['a7', 'allowed', '', 'none', 'GET /clinic/hours', '', 'Opening hours are public.'],
    ],
    kindQuestion: 'Ivy works on reception and is signed in. Which question is about authorisation?',
    kindOptions: [
      'May Ivy see the details of Ella’s appointment, or only today’s list?',
      'Is the person at the tablet really Ivy?',
      'Is Ivy’s session still valid after lunch?',
      'Did Ivy sign in through the provider?',
    ],
    kindAnswer: 0,
    kindWhy:
      'Which records Ivy may see is authorisation. The others are about proving who she is and keeping her signed in.',
    twist: 'The AI says: “Put the provider secret in the React app so login is faster.”',
    twistOptions: [
      'No: the secret stays on the server or with the provider; the React app uses only the public settings the provider says are safe to show.',
      'Agree: speed matters for patients.',
      'Agree, but hide it in an environment variable the build reads.',
      'Agree, but split it into two halves.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Hidden, split or injected at build time, a front-end secret still ships to every browser.',
    hints: {
      fields: 'A phone number can be needed when it has a job. What would each field be used for?',
      a5: 'Ivy has a role. Does the appointment rule ask for that role?',
      twist: 'Where does a front-end build’s environment variable end up?',
    },
  }),
  makeCase({
    id: 'taskpad-team-board',
    tier: 3,
    title: 'TaskPad: a team task board',
    brief: BRIEF,
    app: 'TaskPad, a team task board where members edit their tasks and managers tidy up',
    cast: [
      'Dev: a team member',
      'Lin: a team member',
      'Raj: a manager (manager role)',
      'Zoe: sets up the team (admin role)',
    ],
    rules: [
      'GET /status: anyone',
      'GET /boards/:boardId: signed in',
      'GET /tasks/:taskId: signed in',
      'PATCH /tasks/:taskId: owner only',
      'DELETE /tasks/:taskId: role manager',
      'GET /team/settings: role admin',
    ],
    roles: { Raj: ['manager'], Zoe: ['admin'] },
    fields: [
      ['f1', 'needed', 'Work email address', 'Sign-in, reset and task notifications.'],
      ['f2', 'needed', 'Name shown on assigned tasks', 'The team needs to see who owns each task.'],
      ['f3', 'not-needed', 'Personal phone number', 'TaskPad never calls or texts anyone.'],
      ['f4', 'not-needed', 'Date of birth', 'Nothing on a task board needs it.'],
      [
        'f5',
        'never-store',
        'Each person’s password, so managers can sign in as them',
        'Nobody should sign in as someone else. Managers get a manager role instead.',
      ],
    ],
    flow: [
      [
        'w1',
        'safe',
        'Session',
        'Sessions end after 12 hours of no use; the board then shows the sign-in page and no tasks.',
        'A clear expiry, and nothing shows without a valid session.',
      ],
      [
        'w2',
        'reveals-account',
        'Login',
        'If the email is unknown, show “Email not found. Check the address.”',
        'It tells a stranger which emails have accounts. Use “Email or password is incorrect.”',
      ],
      [
        'w3',
        'roll-own',
        'Sign-up',
        'Hash new passwords ourselves with a quick SHA-256 call before saving them.',
        'A fast hash is the wrong tool for passwords, and storing them is the provider’s job.',
      ],
      [
        'w4',
        'secret-in-client',
        'Login',
        'Ship the provider’s secret key inside the front-end so sign-in works offline.',
        'Everyone who opens TaskPad would download the key.',
      ],
      [
        'w5',
        'no-expiry',
        'Reset',
        'Reset links stay valid until they are used, however long that takes.',
        'A link in an old email should not still open the account months later.',
      ],
      [
        'w6',
        'safe',
        'Login',
        'Dev signs in through the provider; a wrong attempt shows “Email or password is incorrect.”',
        'The provider checks, and the message does not say which part was wrong.',
      ],
    ],
    access: [
      [
        'a1',
        'allowed',
        'Lin',
        'valid',
        'GET /tasks/51',
        'Dev',
        'Any signed-in member may read tasks on the board, even other people’s.',
      ],
      [
        'a2',
        'denied',
        'Lin',
        'valid',
        'PATCH /tasks/51',
        'Dev',
        'Reading is open to the team, but editing is owner only and task 51 is Dev’s.',
      ],
      [
        'a3',
        'allowed',
        'Raj',
        'valid',
        'DELETE /tasks/51',
        'Dev',
        'Raj is signed in and has the manager role.',
      ],
      [
        'a4',
        'denied',
        'Raj',
        'valid',
        'GET /team/settings',
        '',
        'Raj is a manager, not an admin: the settings rule asks for the admin role.',
      ],
      [
        'a5',
        'sign-in',
        'Dev',
        'expired',
        'PATCH /tasks/51',
        'Dev',
        'His own task, but his session expired: he signs in again first.',
      ],
      [
        'a6',
        'denied',
        'Dev',
        'valid',
        'POST /tasks/51/assign',
        'Dev',
        'No rule covers assigning, so it is denied by default until someone writes one.',
      ],
      [
        'a7',
        'sign-in',
        '',
        'none',
        'GET /boards/3',
        '',
        'The board needs a signed-in member, and nobody is signed in.',
      ],
    ],
    kindQuestion: 'Raj is a manager. Which line describes authentication, not authorisation?',
    kindOptions: [
      'The provider confirms that the person signing in is Raj.',
      'Raj may delete any task on the team board.',
      'Lin may edit only the tasks she owns.',
      'Only an admin may open the team settings.',
    ],
    kindAnswer: 0,
    kindWhy:
      'Confirming identity is authentication. The other three are rules about what each identity may do.',
    twist:
      'The AI suggests: “I’ll give every signed-in user the manager role for now, and we can tighten it later.”',
    twistOptions: [
      'No: deny by default and give the manager role only to managers; a role given “for now” tends to stay.',
      'Agree: it saves setting up roles today.',
      'Agree, but only for the first month.',
      'Agree, and hide the Delete button from non-managers.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Least privilege: each person gets only what their job needs. Later rarely comes, and every member could delete every task.',
    hints: {
      access: 'Read the method too: GET and PATCH on the same task can have different rules.',
      a4: 'Which role does the settings rule ask for? Which role does Raj have?',
      w3: 'Who should store passwords, and is a fast hash the right tool?',
    },
  }),
];

/** Own-project fields of the Auth Flow Simulator, kept when starting a new case. */
export const AUTH_OWN_FIELDS = [
  'app',
  'collect',
  'exclude',
  'provider',
  'signup',
  'login',
  'sessionValid',
  'sessionExpired',
  'rules',
  'accessRuns',
  'reset',
  'checks',
  'flow',
  'result',
];
