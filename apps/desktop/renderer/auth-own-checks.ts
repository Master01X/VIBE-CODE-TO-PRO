import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The Auth Flow Simulator's shared logic and guided Own project flow (Week 8 Day 2,
 * "Authentication: sign-up, login, sessions and password resets").
 *
 * - An access simulator: rules such as `GET /lists/:listId: owner only` and a request (who, their
 *   session, the item's owner) give one outcome: allowed, sign in first, or denied. Authentication
 *   is checked before authorisation, and a request no rule covers is denied by default.
 * - `recoveryLeak` spots sign-in and reset messages that tell a stranger whether an account
 *   exists, or that send or show a password or code in plain text.
 * - The own flow follows the lesson's template: data, provider, sign-up, login, session, access,
 *   reset, confirm. Local and pure: nothing is signed up, signed in or sent, and it never blocks
 *   saving.
 *
 * Saved fields: `flow` and `checks` keep their names and values from the earlier tool (`flow` is
 * `Sign up`, `Login` or `Reset`; `checks` is a JSON list of `provider`, `session`, `resetExpiry`
 * and `isolation`). New: `app`, `collect`, `exclude`, `provider`, `signup`, `login`,
 * `sessionValid`, `sessionExpired`, `rules`, `accessRuns` (JSON log of tester runs) and `reset`.
 * `result` is always `authResult(session)`.
 */

// ---------------------------------------------------------------- Access simulator

export type AccessOutcome = 'allowed' | 'sign-in' | 'denied';
export type AccessSession = 'valid' | 'expired' | 'none';
export type AccessWho = 'anyone' | 'signed-in' | 'owner' | 'role';

export const ACCESS_SESSIONS: readonly AccessSession[] = ['valid', 'expired', 'none'];
const OUTCOME_IDS: readonly AccessOutcome[] = ['allowed', 'sign-in', 'denied'];

export interface AccessRule {
  /** Normalised, such as `GET /lists/:listId`; with no method it covers every method. */
  readonly resource: string;
  readonly who: AccessWho;
  /** For `role` rules: the role needed, in lower case. */
  readonly role?: string;
  /** The line as written, without its bullet. */
  readonly line: string;
}

export interface AccessRequest {
  /** Who is asking; null when nobody is signed in. */
  readonly user: string | null;
  readonly session: AccessSession;
  readonly roles: readonly string[];
  /** Such as `GET /lists/7`. */
  readonly resource: string;
  /** Who owns the requested item, if one person does. */
  readonly owner?: string;
}

export interface AccessDecision {
  readonly outcome: AccessOutcome;
  /** One plain sentence naming whether authentication or authorisation decided. */
  readonly reason: string;
}

/** One item per line, bullets and numbers removed. */
const cleanLine = (line: string): string => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim();

const lines = (text: string): string[] => text.split('\n').map(cleanLine).filter(Boolean);

const RESOURCE = /^(?:(GET|POST|PUT|PATCH|DELETE)\s+)?(\/[^\s?#]*)(?:[?#]\S*)?$/i;
const RULE_LINE =
  /^(.+?)\s*:\s*(anyone|signed[ -]?in(?: only)?|owner(?: only)?|role\s+([\w-]+))\s*\.?$/i;
const COMMENT = /^(#|\/\/)/;

interface ParsedResource {
  readonly method: string;
  readonly segments: readonly string[];
}

const parseResource = (text: string): ParsedResource | null => {
  const match = RESOURCE.exec(text.trim());
  if (!match) return null;
  return {
    method: match[1]?.toUpperCase() ?? '',
    segments: match[2]!.split('/').filter(Boolean),
  };
};

const showResource = ({ method, segments }: ParsedResource): string =>
  `${method ? `${method} ` : ''}/${segments.join('/')}`;

/** One rule line in the grammar `<resource>: anyone | signed in | owner only | role <name>`. */
export const parseAccessRule = (line: string): AccessRule | null => {
  const text = cleanLine(line);
  const match = RULE_LINE.exec(text);
  if (!match) return null;
  const parsed = parseResource(match[1]!);
  if (!parsed) return null;
  const resource = showResource(parsed);
  const who = match[2]!.toLowerCase();
  if (who === 'anyone') return { resource, who: 'anyone', line: text };
  if (who.startsWith('signed')) return { resource, who: 'signed-in', line: text };
  if (who.startsWith('owner')) return { resource, who: 'owner', line: text };
  return { resource, who: 'role', role: match[3]!.toLowerCase(), line: text };
};

const ruleLines = (text: string): string[] => lines(text).filter((line) => !COMMENT.test(line));

/** Every rule that reads correctly, in order. Lines that do not are skipped. */
export const parseAccessRules = (text: string): AccessRule[] =>
  ruleLines(text)
    .map(parseAccessRule)
    .filter((rule): rule is AccessRule => rule !== null);

/** The first rule line that does not read correctly, or null. Blank and `#` lines are skipped. */
export const firstBadRule = (text: string): string | null =>
  ruleLines(text).find((line) => !parseAccessRule(line)) ?? null;

const covers = (rule: AccessRule, request: ParsedResource): boolean => {
  const pattern = parseResource(rule.resource);
  if (!pattern) return false;
  if (pattern.method && pattern.method !== request.method) return false;
  if (pattern.segments.length !== request.segments.length) return false;
  return pattern.segments.every(
    (segment, index) => segment.startsWith(':') || segment === request.segments[index],
  );
};

/** The first rule that covers the request, like a router; null when none does. */
export const matchingRule = (rules: readonly AccessRule[], resource: string): AccessRule | null => {
  const request = parseResource(resource);
  if (!request) return null;
  return rules.find((rule) => covers(rule, request)) ?? null;
};

/**
 * What the app should do with a request. No rule: denied by default. `anyone`: allowed. Otherwise
 * authentication comes first (no valid session: sign in), then authorisation (owner or role).
 */
export const decideAccess = (rules: readonly AccessRule[], req: AccessRequest): AccessDecision => {
  const resource = req.resource.trim();
  const rule = matchingRule(rules, resource);
  if (!rule)
    return {
      outcome: 'denied',
      reason: `No rule covers ${resource}, so authorisation denies it by default.`,
    };
  if (rule.who === 'anyone')
    return {
      outcome: 'allowed',
      reason: `Anyone may open ${resource}: no authentication or authorisation is needed.`,
    };
  const user = req.user?.trim() || null;
  if (user && req.session === 'expired')
    return {
      outcome: 'sign-in',
      reason: `${user}’s session has expired, so authentication fails first: sign in again.`,
    };
  if (!user || req.session !== 'valid')
    return {
      outcome: 'sign-in',
      reason: 'Nobody is signed in, so authentication fails first: sign in to continue.',
    };
  if (rule.who === 'signed-in')
    return {
      outcome: 'allowed',
      reason: `${user} is signed in, and any signed-in user may open ${resource}: authentication decides.`,
    };
  if (rule.who === 'owner') {
    const owner = req.owner?.trim();
    if (owner === user)
      return {
        outcome: 'allowed',
        reason: `${user} is signed in and owns this item, so authorisation allows it.`,
      };
    return {
      outcome: 'denied',
      reason: owner
        ? `${user} is signed in, but the item belongs to ${owner}: authorisation denies it.`
        : `${user} is signed in, but this item has no owner to match: authorisation denies it.`,
    };
  }
  const role = rule.role ?? '';
  return req.roles.some((item) => item.trim().toLowerCase() === role)
    ? {
        outcome: 'allowed',
        reason: `${user} is signed in and has the ${role} role, so authorisation allows it.`,
      }
    : {
        outcome: 'denied',
        reason: `${user} is signed in, but does not have the ${role} role: authorisation denies it.`,
      };
};

// ---------------------------------------------------------------- Recovery and login messages

const NEGATION =
  /\b(no|not|never|don[’']t|do not|won[’']t|will not|instead of|rather than|avoid|without|nobody)\b/i;

/** Whether `pattern` matches in a clause with no “not”, “never” and the like before it. */
const affirmed = (text: string, pattern: RegExp): boolean =>
  text.split(/[\n.;!?]+/).some((clause) => {
    const match = pattern.exec(clause);
    return match !== null && !NEGATION.test(clause.slice(0, match.index));
  });

const ACCOUNT_LEAKS: readonly RegExp[] = [
  /\bno (?:account|user)s?\b[^.!?\n”"]{0,30}\b(?:found|exists?|registered|with (?:that|this|the)|for (?:that|this|the))\b/i,
  /\b(?:e-?mail|username|user ?name|account)(?: address)? (?:not found|not recogni[sz]ed|does not exist|doesn[’']t exist|not registered|unknown)\b/i,
  /\b(?:this|that|your) e-?mail (?:address )?is already (?:registered|in use|taken|signed up)\b/i,
  /\b(?:we found|found) your account\b|\byour account (?:was found|exists)\b/i,
];

const WRONG_PASSWORD =
  /\b(?:(?:wrong|incorrect) password|password (?:is |was )?(?:wrong|incorrect))\b/i;
const EITHER_FIELD = /(?:e-?mail|username|user ?name) or $/i;

const PLAIN_TEXT: readonly RegExp[] = [
  /\b(?:e-?mail|send|text|show|display|tell)(?:s|ed|ing)?\s+(?:\w+\s+)?(?:your|their|the|her|his|its) (?:current |old |existing |actual )?password\b(?! (?:field|box|form|input|screen|page|rules?|strength|hint))/i,
  /\bpasswords?\b[^.\n]{0,25}\bplain ?text\b|\bplain ?text\b[^.\n]{0,25}\bpasswords?\b/i,
  /\b(?:show|display|print)(?:s|ed|ing)?\b[^.\n]{0,15}\b(?:reset|recovery|verification|sign-in|login) (?:code|link)s?\b/i,
  /\b(?:your|the) (?:reset |recovery |verification |one-time )?code is\s*:?\s*\d/i,
];

/** Says the password (not “email or password”) was wrong, so the account must exist. */
const namesWrongPassword = (text: string): boolean => {
  const pattern = new RegExp(WRONG_PASSWORD.source, 'gi');
  for (let match = pattern.exec(text); match; match = pattern.exec(text))
    if (!EITHER_FIELD.test(text.slice(Math.max(0, match.index - 20), match.index))) return true;
  return false;
};

/**
 * Why a sign-in or reset message is unsafe, or null: it tells a stranger whether an account
 * exists, or it sends or shows a password or code in plain text. A neutral message such as
 * “If an account matches, we’ll send instructions” is fine.
 */
export const recoveryLeak = (text: string): string | null => {
  if (ACCOUNT_LEAKS.some((pattern) => pattern.test(text)) || namesWrongPassword(text))
    return 'tells a stranger whether an account exists';
  if (PLAIN_TEXT.some((pattern) => affirmed(text, pattern)))
    return 'sends or shows a password or code in plain text';
  return null;
};

// ---------------------------------------------------------------- Tester runs

export interface AccessRun {
  /** '' when nobody is signed in. */
  readonly user: string;
  readonly session: AccessSession;
  readonly resource: string;
  /** '' when no one person owns the item. */
  readonly owner: string;
  readonly outcome: AccessOutcome;
}

const MAX_RUNS = 20;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The saved tester runs, oldest first. Damaged data reads as none. */
export const testRuns = (raw: string | undefined): AccessRun[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item: unknown): AccessRun[] => {
    if (!isObject(item)) return [];
    const { user, session, resource, owner, outcome } = item;
    const knownSession = ACCESS_SESSIONS.find((value) => value === session);
    const knownOutcome = OUTCOME_IDS.find((value) => value === outcome);
    return typeof user === 'string' &&
      typeof resource === 'string' &&
      typeof owner === 'string' &&
      knownSession !== undefined &&
      knownOutcome !== undefined
      ? [{ user, session: knownSession, resource, owner, outcome: knownOutcome }]
      : [];
  });
};

/** `accessRuns` with this run added, keeping the latest 20. */
export const recordRun = (raw: string | undefined, run: AccessRun): string =>
  JSON.stringify([...testRuns(raw), run].slice(-MAX_RUNS));

// ---------------------------------------------------------------- The flow

export const AUTH_STAGES: readonly FlowStage[] = [
  {
    id: 'data',
    label: 'Data',
    question: 'Which app, and what is the least you need to collect?',
    help: 'Name the app and its purpose. List each field you collect with why, and at least two you will not collect.',
  },
  {
    id: 'provider',
    label: 'Provider',
    question: 'Who handles passwords and sessions?',
    help: 'A proven, maintained auth provider or your framework’s built-in auth, such as “Auth provider (placeholder)”. Never your own.',
  },
  {
    id: 'signup',
    label: 'Sign-up',
    question: 'How does a new user create an account?',
    help: 'Three steps or more, the provider’s part, and what success looks like.',
  },
  {
    id: 'login',
    label: 'Login',
    question: 'How does a returning user sign in?',
    help: 'Three steps or more, what success looks like, and a neutral message when sign-in fails: “Email or password is incorrect.”',
  },
  {
    id: 'session',
    label: 'Session',
    question: 'What happens while the session is valid, and once it expires?',
    help: 'Valid: the app recognises the user without asking again. Expired: they sign in again and see no private content.',
  },
  {
    id: 'access',
    label: 'Access',
    question: 'Who may open what? Write the rules, then test them.',
    help: 'One per line: “GET /lists/:listId: owner only”. Then test as different users until you see allowed, sign in and denied.',
  },
  {
    id: 'reset',
    label: 'Reset',
    question: 'How does someone who forgot their password get back in safely?',
    help: 'Four to six steps: a neutral response, provider-managed recovery, a link that expires, and old sessions signed out.',
  },
  {
    id: 'confirm',
    label: 'Confirm',
    question: 'Which safeguards does your plan really have?',
    help: 'Tick only what your plan shows. Then check that it holds no real keys, passwords or personal data.',
  },
];

/** The saved field each stage edits. Data also edits `collect` and `exclude`; Session edits
 * `sessionExpired`; Access edits `accessRuns`. */
export const AUTH_FIELDS: Readonly<Record<string, string>> = {
  data: 'app',
  provider: 'provider',
  signup: 'signup',
  login: 'login',
  session: 'sessionValid',
  access: 'rules',
  reset: 'reset',
  confirm: 'checks',
};

/** The earlier tool's checklist, in its saved order and wording. */
export const AUTH_CHECK_ITEMS = [
  ['provider', 'Provider handles passwords'],
  ['session', 'Session expires'],
  ['resetExpiry', 'Reset link expires'],
  ['isolation', 'User A cannot read User B’s data'],
] as const;

export type AuthCheckItem = (typeof AUTH_CHECK_ITEMS)[number][0];

/** The flows the earlier tool let the learner pick. */
export const AUTH_FLOW_NAMES = ['Sign up', 'Login', 'Reset'] as const;

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** The ticked checklist items, as the earlier tool read them. Bad data reads as none. */
export const tickedChecks = (session: Session): string[] => {
  try {
    const parsed: unknown = JSON.parse(session.checks ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

const NEW_FIELDS = [
  'app',
  'collect',
  'exclude',
  'provider',
  'signup',
  'login',
  'sessionValid',
  'sessionExpired',
  'rules',
  'reset',
] as const;

/** Whether the learner has written anything in the guided flow (not just the old checklist). */
const hasPlan = (session: Session): boolean =>
  NEW_FIELDS.some((name) => field(session, name)) || testRuns(session.accessRuns).length > 0;

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const PURPOSE =
  /[:—–]\s*\S|\s-\s\S|\b(where|for|to|that|which|lets?|helps?|saves?|keeps?|books?|tracks?|shares?|sends?|lists?|manages?)\b/i;
const WHY = /[:—–(]\s*\S|\s-\s\S|\b(because|for|to|so|needed|used|required)\b/i;
const EXCESSIVE =
  /\b(birthday|date of birth|dob|gender|sex|(?:home|postal|street) address|phone|mobile|passport|id number|national insurance|social security|government id|driving licen[cs]e)\b/i;
const REAL_WHY = /\b(because|needed|required|so (?:that|we|it|the)|to \w+)\b/i;
const WEAK_WHY =
  /\bjust in case\b|\bmight\b|\bmaybe\b|\blater\b|\bnice to have\b|\bmarketing\b|\bfor fun\b/i;
const PROVIDER =
  /\b(auth(?:entication)? (?:provider|service|library|platform)|identity (?:provider|platform|service)|provider|built-in (?:auth\w*|sign-in|login)|managed auth\w*|sign-in service|oauth|placeholder)\b/i;
const ROLL_OWN =
  /\bhash(?:ing)? (?:the |new |all )?passwords? (?:our|my)sel(?:f|ves)\b|\b(?:our|my) own (?:password|hash\w*|login|session|tokens?|jwts?|auth\w*|reset|sign-in)\b|\b(?:we|i)(?:[’']ll| will)? store (?:the |their |users[’'] )?passwords\b|\bstore passwords (?:in|ourselves|myself)\b|\bsign(?:ing)? (?:the |our )?(?:jwts?|tokens?) (?:by hand|ourselves|myself)\b|\broll (?:our|my) own\b|\bwrite (?:our|my) own\b|\bcustom (?:password|login|session|token|auth\w*|hash\w*)\b/i;
const SUCCESS =
  /\b(success\w*|signed in|account (?:is )?created|creates? (?:the|an|her|his|their) account|account exists|welcome|verified|session starts|starts? a session|lands? on|opens?|sees?)\b/i;
const FAILURE =
  /\b(fail\w*|wrong|incorrect|does(?:n[’']t| not) match|error|can[’']t sign in|cannot sign in|invalid|mistyped)\b/i;
const VALID =
  /\b(stays? signed in|still signed in|recogni[sz]\w*|remembers?|without (?:asking|signing|a password|the password|typing)|keeps? (?:her|him|them|the user|you) signed in|no (?:new )?sign-in)\b/i;
const SIGN_IN_AGAIN =
  /\bsign(?:s|ed)? in again\b|\blog(?:s|ged)? in again\b|\bback to (?:the )?(?:sign-in|login)\b|\bsign-in (?:page|screen)\b|\blogin (?:page|screen)\b|\bre-?authenticat\w*|\basked to sign in\b/i;
const NO_PRIVATE =
  /\b(no|not|nothing|never|hides?|hidden|without|none of)\b[^.\n]{0,40}\b(private|data|lists?|notes?|content|pages?|bookings?|tasks?|details)\b|\bprivate\b[^.\n]{0,30}\b(hidden|not shown|stays? hidden|disappears?)\b/i;
const NEUTRAL =
  /\bif (?:an|the|that|this|your|a matching) (?:account|e-?mail)\b|\bsame message\b|\bwhether or not\b|\bneutral\b|\bdoes(?:n[’']t| not) (?:say|confirm|reveal|tell)\b/i;
const EXPIRES =
  /\b(expir(?:es|e|y|ing|ed)|time-limited|time limited|short-lived|valid for|works once|single-use|one-time|within \d+ (?:minutes?|hours?)|after \d+ (?:minutes?|hours?))\b/i;
const NO_EXPIRY =
  /\bnever expires?\b|\bno expiry\b|\b(?:doesn[’']t|does not|won[’']t) expire\b|\bforever\b|\bstays? valid until\b/i;
const SIGN_OUT =
  /\bsign(?:s|ed|ing)? (?:\w+ ){0,3}(?:out|off)\b|\blog(?:s|ged|ging)? (?:\w+ ){0,3}out\b|\b(?:old|other|existing|all) sessions?\b|\binvalidat\w*|\brevok\w*|\bends? (?:\w+ )?sessions?\b/i;
const REAL_LINK =
  /https?:\/\/(?!(?:www\.)?example\.(?:com|org)\b)\S+|\?(?:token|code|reset|key)=\S+|\b(?:code|pin)\b[^.\n]{0,12}\b\d{4,}\b/i;

const firstAffirmed = (texts: readonly string[], pattern: RegExp): string | null => {
  for (const text of texts)
    for (const line of lines(text)) if (affirmed(line, pattern)) return line;
  return null;
};

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const authFlow = (session: Session): OwnFlow => {
  const app = field(session, 'app');
  const collect = field(session, 'collect');
  const exclude = field(session, 'exclude');
  const provider = field(session, 'provider');
  const signup = field(session, 'signup');
  const login = field(session, 'login');
  const sessionValid = field(session, 'sessionValid');
  const sessionExpired = field(session, 'sessionExpired');
  const rules = field(session, 'rules');
  const reset = field(session, 'reset');
  const collectLines = lines(collect);
  // The why comes after the field's first word: “Email: to sign in”, “Email address (for resets)”.
  const noWhy = collectLines.find((line) => !WHY.test(line.replace(/^[^\s:—–(]+/, '')));
  const excessive = collectLines.find(
    (line) => EXCESSIVE.test(line) && (!REAL_WHY.test(line) || WEAK_WHY.test(line)),
  );
  const excludeLines = lines(exclude);
  const rolledOwn = firstAffirmed([provider, signup, login, reset], ROLL_OWN);
  const providerOk = PROVIDER.test(provider) && !rolledOwn;
  const signupLines = lines(signup);
  const loginLines = lines(login);
  const loginLeak = login ? recoveryLeak(login) : null;
  const badRule = firstBadRule(rules);
  const parsedRules = parseAccessRules(rules);
  const ownerRule = parsedRules.some((rule) => rule.who === 'owner');
  const authorisationRule = parsedRules.some((rule) => rule.who === 'owner' || rule.who === 'role');
  const runs = testRuns(session.accessRuns);
  const outcomes = new Set(runs.map((run) => run.outcome));
  const missingOutcomes = OUTCOME_IDS.filter((outcome) => !outcomes.has(outcome));
  const otherUserDenied = runs.some(
    (run) => run.outcome === 'denied' && run.user && run.owner && run.owner !== run.user,
  );
  const resetLines = lines(reset);
  const resetLeak = reset ? recoveryLeak(reset) : null;
  const expires = affirmed(reset, EXPIRES) && !NO_EXPIRY.test(reset);
  const signsInAgain = SIGN_IN_AGAIN.test(sessionExpired);
  const ticked = tickedChecks(session);
  const plan = hasPlan(session);
  const all = [
    app,
    collect,
    exclude,
    provider,
    signup,
    login,
    sessionValid,
    sessionExpired,
    rules,
    reset,
    ...runs.map((run) => `${run.user} ${run.resource} ${run.owner}`),
  ];
  const unsafe = all.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ?? null;

  const backed: Record<AuthCheckItem, boolean> = {
    provider: providerOk,
    session: signsInAgain,
    resetExpiry: expires,
    isolation: ownerRule,
  };
  const backing: Record<AuthCheckItem, string> = {
    provider:
      'Your plan does not show a provider handling passwords yet. Name it in the Provider stage, with nothing built by hand.',
    session:
      'Your plan does not say what happens when a session expires. Say in the Session stage that the user signs in again.',
    resetExpiry:
      'Your reset flow does not say the link expires. Say how long it lasts, such as “a link that expires in 30 minutes”.',
    isolation:
      'No “owner only” rule backs this yet. Add one in the Access stage, such as “GET /lists/:listId: owner only”.',
  };
  const confirmChecks = AUTH_CHECK_ITEMS.map(([id, label]): FlowCheck => ({
    id: `confirm-${id}`,
    stage: 'confirm',
    label,
    state: !ticked.includes(id) ? 'todo' : backed[id] ? 'ok' : plan ? 'warn' : 'todo',
    hint: ticked.includes(id)
      ? backing[id]
      : backed[id]
        ? 'Your plan shows this. Tick it to confirm.'
        : `${backing[id]} Then tick it.`,
  }));

  const checks: FlowCheck[] = [
    {
      id: 'data-app',
      stage: 'data',
      label: 'App and purpose named',
      state: state(app, PURPOSE.test(app)),
      hint: 'Name the app and say what people use accounts for: “StoryShelf: save private reading lists.”',
    },
    {
      id: 'data-collect',
      stage: 'data',
      label: 'Each field says why',
      state: state(collect, collectLines.length > 0 && !noWhy),
      hint: `${quote(noWhy ?? '')}: say why you need it, such as “Email address: to sign in and to reset the password”.`,
    },
    {
      id: 'data-minimal',
      stage: 'data',
      label: 'Nothing collected “just in case”',
      state: state(collect, !excessive),
      hint: `${quote(excessive ?? '')} looks like more than sign-in needs. Leave it out, or say exactly what it is used for.`,
    },
    {
      id: 'data-exclude',
      stage: 'data',
      label: 'Two or more fields left out',
      state: state(exclude, excludeLines.length >= 2),
      hint: `${excludeLines.length} so far. Name at least two personal details you will not collect, such as phone number and birthday.`,
    },
    {
      id: 'provider-named',
      stage: 'provider',
      label: 'A proven provider',
      state: state(provider, PROVIDER.test(provider)),
      hint: 'Name a proven, maintained auth provider or your framework’s built-in auth. “Auth provider (placeholder)” is fine for now.',
    },
    {
      id: 'provider-not-own',
      stage: 'provider',
      label: 'Nothing built by hand',
      state: !provider ? 'todo' : rolledOwn ? 'warn' : 'ok',
      hint: `${quote(rolledOwn ?? '')}: that is rolling your own. Let the provider store and check passwords, sessions and resets.`,
    },
    {
      id: 'signup-steps',
      stage: 'signup',
      label: 'Three steps or more',
      state: state(signup, signupLines.length >= 3),
      hint: `${signupLines.length} so far. One step per line: what the user does, what the provider does, what happens next.`,
    },
    {
      id: 'signup-success',
      stage: 'signup',
      label: 'Says what success looks like',
      state: state(signup, SUCCESS.test(signup)),
      hint: 'End with the outcome: “Success: Maya is signed in and sees her empty shelf.”',
    },
    {
      id: 'signup-provider',
      stage: 'signup',
      label: 'The provider handles the password',
      state: state(signup, PROVIDER.test(signup)),
      hint: 'Say which step the provider handles, such as “she enters a password on the provider’s form”.',
    },
    {
      id: 'login-steps',
      stage: 'login',
      label: 'Three steps or more',
      state: state(login, loginLines.length >= 3),
      hint: `${loginLines.length} so far. One step per line, from opening the sign-in screen to the session starting.`,
    },
    {
      id: 'login-success',
      stage: 'login',
      label: 'Says what success looks like',
      state: state(login, SUCCESS.test(login)),
      hint: 'End with the outcome: “Success: a session starts and her shelf opens.”',
    },
    {
      id: 'login-neutral',
      stage: 'login',
      label: 'A neutral message when sign-in fails',
      state: !login ? 'todo' : !loginLeak && FAILURE.test(login) ? 'ok' : 'warn',
      hint: loginLeak
        ? `Your login ${loginLeak}. Use one message for every failure: “Email or password is incorrect.”`
        : 'Say what shows when sign-in fails, the same whatever was wrong: “Email or password is incorrect.”',
    },
    {
      id: 'session-valid',
      stage: 'session',
      label: 'Valid: recognised without asking again',
      state: state(sessionValid, VALID.test(sessionValid)),
      hint: 'Say what a valid session does: “She refreshes and stays signed in, without typing her password again.”',
    },
    {
      id: 'session-expired',
      stage: 'session',
      label: 'Expired: signs in again',
      state: state(sessionExpired, signsInAgain),
      hint: 'Say what happens once it expires: “She is sent to the sign-in page and signs in again.”',
    },
    {
      id: 'session-private',
      stage: 'session',
      label: 'Expired: no private content',
      state: state(sessionExpired, NO_PRIVATE.test(sessionExpired)),
      hint: 'Say that nothing private shows until she signs in again: “no lists or notes show”.',
    },
    {
      id: 'access-rules',
      stage: 'access',
      label: 'Rules read correctly',
      state: state(rules, !badRule && parsedRules.length > 0),
      hint: `${quote(badRule ?? '')}: write it as “GET /lists/:listId: owner only”. The end is anyone, signed in, owner only or role <name>.`,
    },
    {
      id: 'access-authorisation',
      stage: 'access',
      label: 'An authorisation rule',
      state: state(rules, authorisationRule),
      hint: 'Being signed in is not enough for private items. Add an “owner only” or “role admin” rule.',
    },
    {
      id: 'access-runs',
      stage: 'access',
      label: 'Tested: allowed, sign in and denied',
      state: !runs.length ? 'todo' : missingOutcomes.length ? 'warn' : 'ok',
      hint: runs.length
        ? `No ${missingOutcomes.map((outcome) => (outcome === 'sign-in' ? 'sign in' : outcome)).join(' or ')} result yet. Test as another user, or with an expired session.`
        : 'Not tested yet. Run requests as different users until you see allowed, sign in and denied.',
    },
    {
      id: 'access-other-user',
      stage: 'access',
      label: 'Another user’s item is denied',
      state: !runs.length ? 'todo' : otherUserDenied ? 'ok' : 'warn',
      hint: 'Test one user asking for an item another user owns, such as Maya opening Sam’s list. It must be denied.',
    },
    {
      id: 'reset-steps',
      stage: 'reset',
      label: 'Four to six steps',
      state: state(reset, resetLines.length >= 4 && resetLines.length <= 6),
      hint: `${resetLines.length} steps. Keep it to four to six, from “Forgot password?” to signing in again.`,
    },
    {
      id: 'reset-neutral',
      stage: 'reset',
      label: 'A neutral response',
      state: state(reset, !resetLeak && NEUTRAL.test(reset)),
      hint: resetLeak
        ? `Your reset flow ${resetLeak}. Show the same message every time: “If an account matches, we’ll send instructions.”`
        : 'Add the message the user sees, the same whether or not the account exists: “If an account matches, we’ll send instructions.”',
    },
    {
      id: 'reset-provider',
      stage: 'reset',
      label: 'Recovery is provider-managed',
      state: state(reset, PROVIDER.test(reset) && !firstAffirmed([reset], ROLL_OWN)),
      hint: 'Say the provider handles verification and the reset, not your own code.',
    },
    {
      id: 'reset-expiry',
      stage: 'reset',
      label: 'The link or code expires',
      state: state(reset, expires),
      hint: NO_EXPIRY.test(reset)
        ? 'A reset link that never expires works for anyone who finds it later. Say it expires, such as “a link valid for 30 minutes”.'
        : 'Say the link or code expires, such as “a time-limited link”.',
    },
    {
      id: 'reset-sessions',
      stage: 'reset',
      label: 'Old sessions signed out',
      state: state(reset, SIGN_OUT.test(reset)),
      hint: 'After a reset, old sessions should end, so a stolen one stops working: “the provider signs out her old sessions”.',
    },
    {
      id: 'reset-no-real',
      stage: 'reset',
      label: 'No real links or codes',
      state: state(reset, !REAL_LINK.test(reset)),
      hint: 'Describe the link or code; never paste a real one.',
    },
    ...confirmChecks,
    {
      id: 'confirm-safe',
      stage: 'confirm',
      label: 'No keys, passwords or personal data',
      state: plan ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your plan ${unsafe ?? 'holds something sensitive'}. Use fictional people and placeholders; secrets never go in front-end code.`,
    },
  ];
  return { stages: AUTH_STAGES, checks };
};

const section = (heading: string, text: string): string => (text ? `${heading}\n${text}` : '');

const outcomeLabel = (outcome: AccessOutcome): string =>
  outcome === 'sign-in' ? 'sign in first' : outcome;

/** The earlier tool's export, unchanged. */
const oldResult = (session: Session): string => {
  const ticked = tickedChecks(session);
  return [
    `Local auth flow simulation · ${session.flow ?? 'Choose a flow'}`,
    ...AUTH_CHECK_ITEMS.map(([id, label]) => `${ticked.includes(id) ? '[x]' : '[ ]'} ${label}`),
    'No credentials, sessions, or reset links are created.',
  ].join('\n');
};

/**
 * What the Auth Flow Simulator exports: the plan by section once any of it is written;
 * otherwise exactly what the earlier tool exported.
 */
export const authResult = (session: Session): string => {
  if (!hasPlan(session)) return oldResult(session);
  const ticked = tickedChecks(session);
  const runs = testRuns(session.accessRuns);
  const sessionText = [
    field(session, 'sessionValid') ? `When valid: ${field(session, 'sessionValid')}` : '',
    field(session, 'sessionExpired') ? `When expired: ${field(session, 'sessionExpired')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  return [
    `Auth flow plan · ${field(session, 'app').split('\n')[0] || 'app not named yet'}`,
    section('Collected', field(session, 'collect')),
    section('Not collected', field(session, 'exclude')),
    section('Auth provider', field(session, 'provider')),
    section('Sign-up', field(session, 'signup')),
    section('Login', field(session, 'login')),
    section('Session', sessionText),
    section('Access rules', field(session, 'rules')),
    section(
      'Access tests',
      runs
        .map(
          (run) =>
            `${run.user || 'Nobody'} (${run.session} session) · ${run.resource}${run.owner ? ` (owned by ${run.owner})` : ''} → ${outcomeLabel(run.outcome)}`,
        )
        .join('\n'),
    ),
    section('Password reset', field(session, 'reset')),
    `Confirmed\n${AUTH_CHECK_ITEMS.map(([id, label]) => `${ticked.includes(id) ? '[x]' : '[ ]'} ${label}`).join('\n')}`,
    'Simulation only: no credentials, sessions, or reset links are created.',
  ]
    .filter(Boolean)
    .join('\n\n');
};
