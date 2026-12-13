import { describe, expect, it } from 'vitest';
import { stagesReady } from './own-flows.js';
import {
  AUTH_FIELDS,
  AUTH_STAGES,
  authFlow,
  authResult,
  decideAccess,
  firstBadRule,
  parseAccessRules,
  recordRun,
  recoveryLeak,
  testRuns,
  type AccessRequest,
  type AccessRun,
} from './auth-own-checks.js';

const RUNS: AccessRun[] = [
  { user: 'Maya', session: 'valid', resource: 'GET /lists/7', owner: 'Maya', outcome: 'allowed' },
  { user: 'Maya', session: 'expired', resource: 'GET /lists/7', owner: 'Maya', outcome: 'sign-in' },
  { user: 'Maya', session: 'valid', resource: 'GET /lists/9', owner: 'Sam', outcome: 'denied' },
];

const GOOD = {
  app: 'StoryShelf: save private reading lists and book notes.',
  collect:
    'Email address: to sign in and to receive reset instructions\nDisplay name: shown at the top of your shelf',
  exclude: 'Phone number\nHome address\nBirthday',
  provider:
    'Auth provider (placeholder): a proven, maintained provider handles passwords, sessions and resets. StoryShelf never stores passwords.',
  signup:
    '1. Maya opens the sign-up screen\n2. She enters her email and a password on the provider’s form\n3. The provider creates the account and signs her in\n4. Success: Maya sees her empty shelf',
  login:
    '1. Maya opens the sign-in screen\n2. She signs in through the provider\n3. The provider checks her password and starts a session\n4. Success: her shelf opens\nIf sign-in fails: “Email or password is incorrect.”',
  sessionValid:
    'Maya refreshes the page and stays signed in; the app recognises her without asking for her password.',
  sessionExpired:
    'She is sent to the sign-in page and signs in again; no private lists or notes show until she does.',
  rules: 'GET /books: anyone\nGET /lists/:listId: owner only\nPOST /lists: signed in',
  accessRuns: JSON.stringify(RUNS),
  reset:
    '1. Maya chooses “Forgot password?”\n2. She enters her email\n3. The app shows “If an account matches, we’ll send instructions.”\n4. The provider sends a time-limited link and manages the reset\n5. Maya sets a new password; the provider signs out her old sessions and she signs in again',
  checks: JSON.stringify(['provider', 'session', 'resetExpiry', 'isolation']),
  flow: 'Login',
};

const warns = (session: Record<string, string>) =>
  authFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

const OLD_EXPORT = [
  'Local auth flow simulation · Reset',
  '[x] Provider handles passwords',
  '[ ] Session expires',
  '[ ] Reset link expires',
  '[x] User A cannot read User B’s data',
  'No credentials, sessions, or reset links are created.',
].join('\n');

describe('Auth Flow Simulator own flow', () => {
  it('has eight stages, each with a saved field', () => {
    expect(AUTH_STAGES.map((stage) => stage.id)).toEqual([
      'data',
      'provider',
      'signup',
      'login',
      'session',
      'access',
      'reset',
      'confirm',
    ]);
    for (const stage of AUTH_STAGES) expect(AUTH_FIELDS[stage.id]).toBeTruthy();
  });

  it('starts with every check to do', () => {
    const flow = authFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies every stage for a full, careful plan', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(authFlow(GOOD))).toBe(8);
  });

  it('opens an old save (flow and checks only) without warnings, and exports it unchanged', () => {
    const old = {
      flow: 'Reset',
      checks: JSON.stringify(['provider', 'isolation']),
      result: OLD_EXPORT,
    };
    expect(warns(old)).toEqual([]);
    expect(authResult(old)).toBe(OLD_EXPORT);
    expect(authResult({})).toBe(
      [
        'Local auth flow simulation · Choose a flow',
        '[ ] Provider handles passwords',
        '[ ] Session expires',
        '[ ] Reset link expires',
        '[ ] User A cannot read User B’s data',
        'No credentials, sessions, or reset links are created.',
      ].join('\n'),
    );
    expect(authResult({ flow: 'Login', checks: '{bad' })).toContain(
      'Local auth flow simulation · Login\n[ ] Provider handles passwords',
    );
  });

  it('never warns about the flow being viewed', () => {
    for (const flow of ['Sign up', 'Login', 'Reset', 'anything'])
      expect(warns({ ...GOOD, flow })).toEqual([]);
  });

  it('wants the app and purpose, a why for each field, nothing excessive, two left out', () => {
    expect(warns({ ...GOOD, app: 'StoryShelf' })).toContain('data-app');
    expect(warns({ ...GOOD, collect: 'Email address\nDisplay name' })).toContain('data-collect');
    expect(
      warns({ ...GOOD, collect: 'Email address: to sign in\nBirthday: just in case' }),
    ).toContain('data-minimal');
    expect(warns({ ...GOOD, collect: 'Email address: to sign in\nPhone' })).toContain(
      'data-minimal',
    );
    expect(
      warns({
        ...GOOD,
        collect: 'Email: to sign in\nPhone number: to text reminders they turn on',
      }),
    ).not.toContain('data-minimal');
    expect(warns({ ...GOOD, exclude: 'Phone number' })).toContain('data-exclude');
  });

  it('wants a proven provider and nothing rolled by hand', () => {
    expect(warns({ ...GOOD, provider: 'We will sort it out later.' })).toContain('provider-named');
    expect(
      warns({ ...GOOD, provider: 'A provider for sign-up, but we hash passwords ourselves.' }),
    ).toContain('provider-not-own');
    expect(
      warns({ ...GOOD, login: `${GOOD.login}\nWe sign our own JWTs by hand for speed.` }),
    ).toContain('provider-not-own');
    expect(
      warns({ ...GOOD, provider: `${GOOD.provider} We never roll our own login.` }),
    ).not.toContain('provider-not-own');
  });

  it('wants three sign-up steps, a success outcome and the provider’s part', () => {
    expect(
      warns({ ...GOOD, signup: 'Maya signs up with the provider. Success: she is signed in.' }),
    ).toContain('signup-steps');
    expect(
      warns({
        ...GOOD,
        signup: '1. Maya fills in the form\n2. The provider checks it\n3. Done',
      }),
    ).toContain('signup-success');
    expect(
      warns({
        ...GOOD,
        signup: '1. Maya opens the form\n2. She types her details\n3. Success: she is signed in',
      }),
    ).toContain('signup-provider');
  });

  it('wants three login steps, a success outcome and a neutral failure message', () => {
    expect(warns({ ...GOOD, login: 'Maya signs in. Success: her shelf opens.' })).toContain(
      'login-steps',
    );
    expect(
      warns({ ...GOOD, login: '1. Maya types her email\n2. Then her password\n3. The provider' }),
    ).toContain('login-success');
    expect(
      warns({
        ...GOOD,
        login: GOOD.login.replace(
          '“Email or password is incorrect.”',
          '“Wrong password for this account.”',
        ),
      }),
    ).toContain('login-neutral');
    expect(warns({ ...GOOD, login: GOOD.login.replace(/\nIf sign-in fails: .*/, '') })).toContain(
      'login-neutral',
    );
  });

  it('wants a valid session recognised, and an expired one to sign in again with nothing private', () => {
    expect(warns({ ...GOOD, sessionValid: 'It works.' })).toContain('session-valid');
    expect(warns({ ...GOOD, sessionExpired: 'Her lists still show.' })).toEqual(
      expect.arrayContaining(['session-expired', 'session-private']),
    );
  });

  it('wants rules that read, an authorisation rule, all three outcomes and another user denied', () => {
    expect(warns({ ...GOOD, rules: `${GOOD.rules}\nGET /books: everyone` })).toContain(
      'access-rules',
    );
    expect(
      authFlow({ ...GOOD, rules: 'GET /books: everyone' }).checks.find(
        (check) => check.id === 'access-rules',
      )?.hint,
    ).toContain('“GET /books: everyone”');
    expect(warns({ ...GOOD, rules: 'GET /books: anyone\nPOST /lists: signed in' })).toContain(
      'access-authorisation',
    );
    expect(warns({ ...GOOD, accessRuns: JSON.stringify([RUNS[0]]) })).toContain('access-runs');
    const ownOnly: AccessRun[] = [
      RUNS[0]!,
      RUNS[1]!,
      {
        user: 'Maya',
        session: 'valid',
        resource: 'DELETE /lists/7',
        owner: 'Maya',
        outcome: 'denied',
      },
    ];
    expect(warns({ ...GOOD, accessRuns: JSON.stringify(ownOnly) })).toEqual(['access-other-user']);
    expect(
      authFlow({ ...GOOD, accessRuns: '[]' }).checks.find((check) => check.id === 'access-runs')
        ?.state,
    ).toBe('todo');
  });

  it('wants four to six reset steps: neutral, provider-managed, expiring, sessions ended, no real links', () => {
    expect(
      warns({ ...GOOD, reset: '1. Forgot password?\n2. Neutral message\n3. Provider resets it' }),
    ).toContain('reset-steps');
    expect(
      warns({
        ...GOOD,
        reset: GOOD.reset.replace(
          '“If an account matches, we’ll send instructions.”',
          '“No account found for that email.”',
        ),
      }),
    ).toContain('reset-neutral');
    expect(warns({ ...GOOD, reset: GOOD.reset.replace(/the provider/gi, 'our server') })).toContain(
      'reset-provider',
    );
    expect(
      warns({
        ...GOOD,
        reset: GOOD.reset.replace('a time-limited link', 'a link that never expires'),
      }),
    ).toContain('reset-expiry');
    expect(
      warns({
        ...GOOD,
        reset: GOOD.reset.replace('the provider signs out her old sessions and she', 'she'),
      }),
    ).toContain('reset-sessions');
    expect(
      warns({ ...GOOD, reset: `${GOOD.reset}\n6. Link: https://storyshelf.app/reset?id=7` }),
    ).toContain('reset-no-real');
  });

  it('warns when a ticked safeguard is not backed by the plan', () => {
    expect(warns({ ...GOOD, rules: 'GET /books: anyone\nGET /admin: role admin' })).toContain(
      'confirm-isolation',
    );
    expect(warns({ ...GOOD, provider: 'We store passwords ourselves.' })).toContain(
      'confirm-provider',
    );
    expect(warns({ ...GOOD, sessionExpired: 'Nothing private shows.' })).toContain(
      'confirm-session',
    );
    expect(
      warns({ ...GOOD, reset: GOOD.reset.replace('a time-limited link', 'a link') }),
    ).toContain('confirm-resetExpiry');
    // Not ticked is not ready yet, but not a warning either.
    const unticked = authFlow({ ...GOOD, checks: '[]' });
    expect(unticked.checks.filter((check) => check.state === 'warn')).toEqual([]);
    expect(stagesReady(unticked)).toBe(7);
  });

  it('flags a key or personal data anywhere, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, provider: `${GOOD.provider} Our key is ${key}.` })).toContain(
      'confirm-safe',
    );
  });

  it('exports the plan by section once any of it is written', () => {
    const result = authResult(GOOD);
    expect(result).toMatch(/^Auth flow plan · StoryShelf: save private reading lists/);
    for (const heading of [
      'Collected',
      'Not collected',
      'Auth provider',
      'Sign-up',
      'Login',
      'Session',
      'Access rules',
      'Access tests',
      'Password reset',
      'Confirmed',
    ])
      expect(result).toContain(`\n\n${heading}\n`);
    expect(result).toContain('Maya (valid session) · GET /lists/9 (owned by Sam) → denied');
    expect(result).toContain('[x] User A cannot read User B’s data');
    expect(result).toContain(
      'Simulation only: no credentials, sessions, or reset links are created.',
    );
    expect(authResult({ rules: 'GET /books: anyone' })).toMatch(
      /^Auth flow plan · app not named yet/,
    );
  });
});

describe('Auth Flow Simulator access rules', () => {
  const rules = parseAccessRules(
    [
      '- GET /books: anyone',
      'GET /lists/:listId: owner only',
      'POST /lists: signed in',
      'GET /admin/settings: role admin',
      '# a comment',
      '/help: anyone',
    ].join('\n'),
  );
  const ask = (request: Partial<AccessRequest> & { resource: string }) =>
    decideAccess(rules, { user: 'Maya', session: 'valid', roles: [], ...request });

  it('reads each rule line, and quotes the first one that does not read', () => {
    expect(rules.map((rule) => [rule.resource, rule.who])).toEqual([
      ['GET /books', 'anyone'],
      ['GET /lists/:listId', 'owner'],
      ['POST /lists', 'signed-in'],
      ['GET /admin/settings', 'role'],
      ['/help', 'anyone'],
    ]);
    expect(rules[3]!.role).toBe('admin');
    expect(firstBadRule('GET /books: anyone\nGET /lists everyone\nnope')).toBe(
      'GET /lists everyone',
    );
    expect(firstBadRule('GET /books: anyone\n\n# note')).toBeNull();
    expect(parseAccessRules('GET /books: everyone')).toEqual([]);
  });

  it('allows anyone, even with nobody signed in', () => {
    expect(ask({ user: null, session: 'none', resource: 'GET /books' }).outcome).toBe('allowed');
    expect(ask({ user: null, session: 'none', resource: 'POST /help' }).outcome).toBe('allowed');
  });

  it('asks for sign-in first when nobody is signed in or the session expired', () => {
    const nobody = ask({ user: null, session: 'none', resource: 'POST /lists' });
    expect(nobody.outcome).toBe('sign-in');
    expect(nobody.reason).toMatch(/authentication/);
    // Authentication comes before ownership: her own list, but an expired session.
    const expired = ask({ session: 'expired', resource: 'GET /lists/7', owner: 'Maya' });
    expect(expired.outcome).toBe('sign-in');
    expect(expired.reason).toMatch(/expired.*authentication/);
    // A name with no session is not a sign-in: her own list still needs one.
    expect(ask({ session: 'none', resource: 'GET /lists/7', owner: 'Maya' }).outcome).toBe(
      'sign-in',
    );
  });

  it('lets any signed-in user through a signed-in rule', () => {
    expect(ask({ resource: 'POST /lists' }).outcome).toBe('allowed');
  });

  it('matches :param segments and checks the owner', () => {
    expect(ask({ resource: 'GET /lists/7', owner: 'Maya' }).outcome).toBe('allowed');
    const other = ask({ resource: 'GET /lists/9', owner: 'Sam' });
    expect(other.outcome).toBe('denied');
    expect(other.reason).toMatch(/Sam.*authorisation/);
    expect(ask({ resource: 'GET /lists/9' }).outcome).toBe('denied');
    expect(ask({ resource: 'GET /lists/9/notes', owner: 'Maya' }).outcome).toBe('denied');
  });

  it('checks roles', () => {
    expect(ask({ resource: 'GET /admin/settings', roles: ['admin'] }).outcome).toBe('allowed');
    const noRole = ask({ resource: 'GET /admin/settings' });
    expect(noRole.outcome).toBe('denied');
    expect(noRole.reason).toMatch(/admin role.*authorisation/);
  });

  it('denies by default when no rule covers the request', () => {
    const unmatched = ask({ resource: 'DELETE /lists/7', owner: 'Maya' });
    expect(unmatched.outcome).toBe('denied');
    expect(unmatched.reason).toMatch(/No rule covers DELETE \/lists\/7.*default/);
    expect(
      decideAccess([], { user: 'Maya', session: 'valid', roles: [], resource: 'GET /books' })
        .outcome,
    ).toBe('denied');
  });
});

describe('Auth Flow Simulator recovery messages', () => {
  it('passes neutral messages', () => {
    for (const text of [
      'If an account matches, we’ll send instructions.',
      'Email or password is incorrect.',
      'We never send passwords in plain text.',
      'Show the password field and the email field.',
      'The provider sends a time-limited link.',
    ])
      expect(recoveryLeak(text), text).toBeNull();
  });

  it('flags messages that say whether an account exists', () => {
    for (const text of [
      'No account found for that email.',
      'No account with that email.',
      'Email not found. Check the address.',
      'Wrong password for this account.',
      'The password is incorrect.',
      'This email is already registered.',
      'We found your account and sent a link.',
    ])
      expect(recoveryLeak(text), text).toMatch(/account exists/);
  });

  it('flags passwords and codes sent or shown in plain text', () => {
    for (const text of [
      'We’ll email you your password.',
      'Email Nia her password.',
      'Passwords are kept in plain text so support can read them.',
      'Show the reset code on screen.',
      'Your reset code is 4821.',
    ])
      expect(recoveryLeak(text), text).toMatch(/plain text/);
  });
});

describe('Auth Flow Simulator tester runs', () => {
  it('keeps the latest twenty, and reads damaged data as none', () => {
    let raw = '';
    for (let index = 0; index < 25; index += 1)
      raw = recordRun(raw, { ...RUNS[0]!, resource: `GET /lists/${index}` });
    const runs = testRuns(raw);
    expect(runs).toHaveLength(20);
    expect(runs[0]!.resource).toBe('GET /lists/5');
    expect(testRuns('{bad')).toEqual([]);
    expect(testRuns('{"user":"Maya"}')).toEqual([]);
    expect(testRuns(JSON.stringify([RUNS[0], { ...RUNS[0], outcome: 'maybe' }, 3, null]))).toEqual([
      RUNS[0],
    ]);
    expect(testRuns(undefined)).toEqual([]);
  });
});
