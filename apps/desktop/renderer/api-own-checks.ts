import type { FlowCheck, FlowStage, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the API Builder and Tester (Week 7 Day 3): plan one endpoint of
 * the learner's project the way the lesson's endpoint-planning template does. Name the method,
 * path and purpose, write a rule for every body field, trace the request from submit to
 * response, draft a success and an error body, try the endpoint in a local tester, list what
 * never goes in a response or a log, and write the settings as placeholders. Local and pure: no
 * AI calls, no network, nothing is stored, and it never blocks saving.
 *
 * Saved fields: `method`, `route`, `body`, `status` and `message` keep their names and values
 * from the earlier tool (`body` is the last request body; `status` and `message` the last
 * answer). New: `purpose`, `fields` (one rule per line), `trace`, `successBody`, `errorBody`,
 * `runs` (JSON log of test requests, see `recordRun`), `neverInclude`, `logging`, `envVars` and
 * `adapt`. `result` is always `apiResult(session)`.
 */

export type FieldType = 'string' | 'number' | 'integer' | 'boolean';

export interface FieldRule {
  name: string;
  type: FieldType;
  required: boolean;
  min?: number;
  max?: number;
  /** The line the rule was read from, without its bullet. */
  line: string;
}

export type SimStatus = 200 | 201 | 204 | 400 | 404 | 405;

export interface SimRequest {
  method: string;
  path: string;
  body: string;
}

export interface SimResponse {
  status: SimStatus;
  /** The response body as the caller would read it: pretty JSON, or '' for 204. */
  body: string;
  /** One plain sentence for the learner: why the endpoint answered this way. */
  reason: string;
}

export interface TestRun {
  method: string;
  path: string;
  body: string;
  status: SimStatus;
}

export const API_STAGES: readonly FlowStage[] = [
  {
    id: 'endpoint',
    label: 'Endpoint',
    question: 'Which one endpoint will you plan, and what is it for?',
    help: 'A method, a path and one sentence: “POST /api/check-ins: accept one daily check-in and return the saved record.” The method carries the verb, so the path names a thing.',
  },
  {
    id: 'fields',
    label: 'Fields',
    question: 'What may the request body hold?',
    help: 'One field per line: name, type, required or optional, and a limit, such as “minutes: integer, required, 1-1440”. Anything not listed is refused.',
  },
  {
    id: 'trace',
    label: 'Trace',
    question: 'What happens, step by step, from submit to response?',
    help: 'Six steps or more, in order. Validation runs at the boundary, before anything is saved, and the last steps say what goes back to the caller.',
  },
  {
    id: 'responses',
    label: 'Responses',
    question: 'What does the caller get back?',
    help: 'A success body, and a 400 error body with “code”, “message” and “details” naming each field. Demo values only.',
  },
  {
    id: 'test',
    label: 'Test',
    question: 'Does your endpoint answer the way you planned?',
    help: 'Send four requests to the local tester: a valid one, one with a missing or bad field, one with broken JSON, and one to a wrong path or method. Nothing leaves this app.',
  },
  {
    id: 'safety',
    label: 'Never include',
    question: 'What must never appear in a response or a log?',
    help: 'Three things or more, such as stack traces, secret values and internal paths. Then what you log: the request id, the field that failed and the status, never the user’s own words.',
  },
  {
    id: 'config',
    label: 'Settings',
    question: 'Which settings come from environment variables?',
    help: 'One per line, as in .env.example, placeholders only: “HABIT_BOARD_API_KEY=YOUR_HABIT_BOARD_API_KEY_HERE”. Say that .env stays out of git, and how the plan fits your project’s stack.',
  },
  {
    id: 'confirm',
    label: 'Check',
    question: 'Is the plan complete and safe to share?',
    help: 'Read it once more: the endpoint, every field rule, both responses and the settings, with no real keys or personal data anywhere.',
  },
];

/**
 * The main saved field each stage edits. The Endpoint stage also edits `method` and `route`,
 * Responses also `errorBody`, Test also `runs`, `status` and `message`, Never include also
 * `logging`, and Settings also `adapt`. The Check stage only reads.
 */
export const API_FIELDS: Readonly<Record<string, string>> = {
  endpoint: 'purpose',
  fields: 'fields',
  trace: 'trace',
  responses: 'successBody',
  test: 'body',
  safety: 'neverInclude',
  config: 'envVars',
};

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

const BULLET = /^\s*([-*•]|\d+[.)])\s*/;

/** One item per line, bullets and numbers removed, without blank lines. */
const lines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.replace(BULLET, '').trim())
    .filter(Boolean);

const state = (value: string, ok: boolean): FlowCheck['state'] =>
  !value ? 'todo' : ok ? 'ok' : 'warn';

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The parsed JSON, or undefined when the text is not JSON. */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

// ---------------------------------------------------------------- Field rules

const FIELD_TYPES: readonly FieldType[] = ['string', 'number', 'integer', 'boolean'];
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const PRESENCE = /^(required|optional)$/i;
const NUMBER = '-?\\d+(?:\\.\\d+)?';
const RANGE = new RegExp(`^(${NUMBER})\\s*(?:-|–|—|to)\\s*(${NUMBER})$`);
const AT_LEAST = new RegExp(`^(?:min(?:imum)?|at least)\\s*(${NUMBER})$`);
const AT_MOST = new RegExp(`^(?:max(?:imum)?|at most|up to)\\s*(${NUMBER})$`);
const FORMAT_HINT = 'write it as “minutes: integer, required, 1-1440”';
const NO_PRESENCE = 'does not say required or optional';

interface ParsedLine {
  /** The rule, when the line has a name, a known type and a readable limit. */
  readonly rule: FieldRule | null;
  /** Why the line is not a complete rule, or null. */
  readonly problem: string | null;
}

/** The low and high end of a limit such as `1-60 chars`, `min 1` or `max 280`, or null. */
const parseLimit = (text: string): { min?: number; max?: number } | null => {
  const limit = text
    .toLowerCase()
    .replace(/\s*(?:chars?|characters?)\.?$/, '')
    .trim();
  const range = limit.match(RANGE);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const low = limit.match(AT_LEAST);
  if (low) return { min: Number(low[1]) };
  const high = limit.match(AT_MOST);
  if (high) return { max: Number(high[1]) };
  return null;
};

const parseLine = (raw: string): ParsedLine => {
  const line = raw.replace(BULLET, '').replace(/`/g, '').trim();
  const match = line.match(/^([^:]+?)\s*:\s*(.*)$/);
  if (!match)
    return { rule: null, problem: `needs the field name, a colon, then its type: ${FORMAT_HINT}` };
  const name = match[1]!.trim();
  if (!IDENTIFIER.test(name))
    return {
      rule: null,
      problem: 'the field name must be one word of letters, digits or _, such as habitName',
    };
  const parts = match[2]!.split(',').map((part) => part.trim());
  const typeText = parts[0] ?? '';
  const type = FIELD_TYPES.find((item) => item === typeText.toLowerCase());
  if (!type)
    return {
      rule: null,
      problem: typeText
        ? `“${typeText}” is not a type here: use string, number, integer or boolean`
        : 'needs a type after the colon: string, number, integer or boolean',
    };
  const rest = parts.slice(1).filter(Boolean);
  const presenceAt = rest.findIndex((part) => PRESENCE.test(part));
  const required = presenceAt >= 0 && rest[presenceAt]!.toLowerCase() === 'required';
  if (presenceAt >= 0) rest.splice(presenceAt, 1);
  if (rest.length > 1) return { rule: null, problem: `has too many parts: ${FORMAT_HINT}` };
  let limit: { min?: number; max?: number } = {};
  if (rest[0] !== undefined) {
    if (type === 'boolean') return { rule: null, problem: 'a boolean takes no limit' };
    const parsed = parseLimit(rest[0]);
    if (!parsed)
      return { rule: null, problem: 'the limit should read like 1-60, min 1 or max 280' };
    if (parsed.min !== undefined && parsed.max !== undefined && parsed.min > parsed.max)
      return { rule: null, problem: 'the low end of the limit is above the high end' };
    limit = parsed;
  }
  const rule: FieldRule = {
    name,
    type,
    required,
    line,
    ...(limit.min !== undefined ? { min: limit.min } : {}),
    ...(limit.max !== undefined ? { max: limit.max } : {}),
  };
  return { rule, problem: presenceAt >= 0 ? null : NO_PRESENCE };
};

/** The rules in the Fields stage, one per line, in order. Lines that do not parse are skipped. */
export const parseFieldRules = (text: string): FieldRule[] =>
  lines(text)
    .map((line) => parseLine(line).rule)
    .filter((rule): rule is FieldRule => rule !== null);

/** Null when the line is a complete rule (with required or optional); else a short reason. */
export const fieldRuleProblem = (line: string): string | null => parseLine(line).problem;

// ---------------------------------------------------------------- Local tester

const DEMO_ID = 'demo_001';
const BOUNDARY = 'so the boundary rejected it before any work ran.';
const VALIDATION_MESSAGE = 'The request could not be processed because some fields are invalid.';

interface Issue {
  readonly field: string;
  readonly issue: string;
  /** The start of the learner's sentence: what was wrong with the value. */
  readonly why: string;
}

/** The path's segments, without the query string, the hash or empty parts. */
const segments = (path: string): string[] =>
  (path.trim().split(/[?#]/)[0] ?? '').split('/').filter(Boolean);

const routeMatches = (route: string, path: string): boolean => {
  const want = segments(route);
  const got = segments(path);
  return (
    want.length === got.length &&
    want.every((part, at) => part.startsWith(':') || /^\{.+\}$/.test(part) || part === got[at])
  );
};

const show = (value: unknown): string => {
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 30 ? `${text.slice(0, 30)}…` : text;
};

const kindOf = (value: unknown): string => {
  if (Array.isArray(value)) return 'a list';
  if (value === null) return 'null';
  if (typeof value === 'string') return 'text';
  if (typeof value === 'number') return Number.isInteger(value) ? 'a whole number' : 'a number';
  if (typeof value === 'object') return 'an object';
  return `a ${typeof value}`;
};

const withArticle = (type: FieldType): string => (type === 'integer' ? 'an integer' : `a ${type}`);

const outside = (value: number, rule: FieldRule): boolean =>
  (rule.min !== undefined && value < rule.min) || (rule.max !== undefined && value > rule.max);

const boundText = (rule: FieldRule): string =>
  rule.min !== undefined && rule.max !== undefined
    ? `outside ${rule.min}–${rule.max}`
    : rule.min !== undefined
      ? `below the minimum of ${rule.min}`
      : `above the maximum of ${rule.max ?? ''}`;

const lengthIssue = (rule: FieldRule): string =>
  rule.min !== undefined && rule.max !== undefined
    ? `must be ${rule.min}–${rule.max} characters`
    : rule.max !== undefined
      ? `must be at most ${rule.max} characters`
      : `must be at least ${rule.min ?? 0} characters`;

const rangeIssue = (rule: FieldRule): string =>
  rule.min !== undefined && rule.max !== undefined
    ? `must be a number between ${rule.min} and ${rule.max}`
    : rule.max !== undefined
      ? `must be at most ${rule.max}`
      : `must be at least ${rule.min ?? 0}`;

/** What is wrong with one field's value under its rule, or null. */
const checkValue = (rule: FieldRule, value: unknown, partial: boolean): Issue | null => {
  const name = rule.name;
  const blank =
    value === undefined || value === null || (typeof value === 'string' && !value.trim());
  if (blank) {
    if (!rule.required || partial) return null;
    return {
      field: name,
      issue: 'is required',
      why: typeof value === 'string' ? `${name} was only spaces` : `${name} was missing`,
    };
  }
  const wrongType: Issue = {
    field: name,
    issue: `must be ${withArticle(rule.type)}`,
    why: `${name} was ${show(value)}, ${kindOf(value)} rather than ${withArticle(rule.type)}`,
  };
  if (rule.type === 'boolean') return typeof value === 'boolean' ? null : wrongType;
  if (rule.type === 'string') {
    if (typeof value !== 'string') return wrongType;
    const length = value.trim().length;
    return outside(length, rule)
      ? {
          field: name,
          issue: lengthIssue(rule),
          why: `${name} was ${length} characters, ${boundText(rule)}`,
        }
      : null;
  }
  if (
    typeof value !== 'number' ||
    !(rule.type === 'integer' ? Number.isInteger(value) : Number.isFinite(value))
  )
    return wrongType;
  return outside(value, rule)
    ? { field: name, issue: rangeIssue(rule), why: `${name} was ${value}, ${boundText(rule)}` }
    : null;
};

const validationError = (issues: readonly Issue[], reason: string): SimResponse => ({
  status: 400,
  body: pretty({
    error: {
      code: 'VALIDATION_ERROR',
      message: VALIDATION_MESSAGE,
      details: issues.map((item) => ({ field: item.field, issue: item.issue })),
    },
  }),
  reason,
});

const BODY_ISSUE: Issue = { field: 'body', issue: 'must be a JSON object', why: '' };

/**
 * What the planned endpoint would answer, decided locally from the method, the route and the
 * field rules. Nothing is sent and nothing is stored.
 */
export const simulateRequest = (
  endpoint: { method: string; route: string },
  rulesText: string,
  request: SimRequest,
): SimResponse => {
  const want = endpoint.method.trim().toUpperCase() || 'POST';
  const method = request.method.trim().toUpperCase();
  const route = endpoint.route.trim();
  if (!routeMatches(route, request.path))
    return {
      status: 404,
      body: pretty({ error: { code: 'NOT_FOUND', message: 'No endpoint matches this path.' } }),
      reason: `No route matches ${request.path.trim() || '/'}: the endpoint is ${want} ${route || '/'}, so the server answered 404 before any handler ran.`,
    };
  if (method !== want)
    return {
      status: 405,
      body: pretty({
        error: { code: 'METHOD_NOT_ALLOWED', message: 'This path does not accept that method.' },
      }),
      reason: `The path matched, but it only accepts ${want}, so a ${method || 'blank'} request gets 405 and no handler runs.`,
    };
  if (method === 'DELETE')
    return {
      status: 204,
      body: '',
      reason:
        'The route matched, so DELETE answers 204 with an empty body. Nothing was deleted: this is a local simulation.',
    };
  if (method !== 'POST' && method !== 'PUT' && method !== 'PATCH')
    return {
      status: 200,
      body: pretty(
        segments(route).some((part) => part.startsWith(':') || part.startsWith('{'))
          ? { id: DEMO_ID }
          : { items: [] },
      ),
      reason: `The route matched and ${method} only reads, so it answered 200 and ignored any body. Nothing was read: this is a local simulation.`,
    };

  const parsed = parseJson(request.body);
  if (!isObject(parsed))
    return validationError(
      [BODY_ISSUE],
      parsed === undefined
        ? `The body is not valid JSON, ${BOUNDARY}`
        : `The body is ${kindOf(parsed)}, not a JSON object, ${BOUNDARY}`,
    );

  const rules = parseFieldRules(rulesText);
  const partial = method === 'PATCH';
  const known = new Set(rules.map((rule) => rule.name));
  const issues: Issue[] = [];
  for (const rule of rules) {
    const issue = checkValue(rule, parsed[rule.name], partial);
    if (issue) issues.push(issue);
  }
  if (rules.length)
    for (const key of Object.keys(parsed))
      if (!known.has(key))
        issues.push({
          field: key,
          issue: 'is not an accepted field',
          why: `${key} is not in your field rules`,
        });
  const first = issues[0];
  if (first) {
    const more =
      issues.length > 1
        ? ` (and ${issues.length - 1} more problem${issues.length > 2 ? 's' : ''})`
        : '';
    return validationError(issues, `${first.why}${more}, ${BOUNDARY}`);
  }

  const record: Record<string, unknown> = { id: DEMO_ID };
  for (const key of rules.length ? [...known] : Object.keys(parsed)) {
    const value = parsed[key];
    if (key === 'id' || value === undefined || value === null) continue;
    if (typeof value === 'string') {
      if (value.trim()) record[key] = value.trim();
    } else record[key] = value;
  }
  if (method === 'POST')
    return {
      status: 201,
      body: pretty({ ...record, status: 'created' }),
      reason:
        'Every field passed its rule, so the handler would run and answer 201 Created with the new record. Nothing was stored: this is a local simulation.',
    };
  return {
    status: 200,
    body: pretty(record),
    reason: `Every field sent passed its rule, so the ${method} would answer 200 with the record. Nothing was stored: this is a local simulation.`,
  };
};

// ---------------------------------------------------------------- Leaks in a response

const LEAKS: readonly (readonly [RegExp, string])[] = [
  [/\bat\s+[\w$.<>[\] ]+\s+\([^()\n]*:\d+:\d+\)/, 'shows a stack trace'],
  [/^\s*at\s+[^\s()]+:\d+:\d+\s*$/m, 'shows a stack trace'],
  [/\bError:[^\n]*?(?:\n|\\n)\s*at\s/, 'shows a stack trace'],
  [/\bTraceback\b|\bFile "[^"]+", line \d+/, 'shows a stack trace'],
  [
    /\b[\w-]+\.(?:js|mjs|cjs|ts|tsx|jsx|py|rb|go|java|php|cs):\d+(?::\d+)?\b/,
    'shows a stack trace',
  ],
  [
    /\b(?:TypeError|ReferenceError|SyntaxError|RangeError)\b|\bCannot read propert(?:y|ies) of (?:undefined|null)\b/,
    'shows raw exception text',
  ],
  [
    /\bSELECT\b[\s\S]{0,200}?\bFROM\b|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b|\bUPDATE\s+\w+\s+SET\b/,
    'shows database query text',
  ],
  [/\bselect\s+\*\s+from\b/i, 'shows database query text'],
  [
    /\brelation\s+\\?"[^"\\]+\\?"\s+does not exist|\bno such (?:table|column)\b|\bSQLITE_[A-Z]+|\bER_[A-Z_]{3,}|duplicate key value violates|violates (?:foreign key|unique|not-null) constraint|\bECONNREFUSED\b/i,
    'shows database details',
  ],
  [/\b[A-Za-z]:\\+\w/, 'shows an internal file path'],
  [
    /(?:^|[\s"'(=:])\/(?:home|var|usr|etc|opt|srv|tmp|Users|root|mnt)\/[\w.-]/,
    'shows an internal file path',
  ],
  [/\bnode_modules\b/, 'shows an internal file path'],
  [
    /\blocalhost:\d+|\b127\.0\.0\.1\b|\b10\.\d{1,3}\.\d{1,3}\.\d{1,3}\b|\b192\.168\.\d{1,3}\.\d{1,3}\b|\b172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}\b|\b[\w-]+(?:\.[\w-]+)*\.internal\b/i,
    'shows an internal host',
  ],
  [
    /\bprocess\.env\b|\bos\.environ\b|\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+=\S|\b[A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*\s*=/,
    'shows environment settings',
  ],
];

/** Why a response body is unsafe to send to a caller, or null. */
export const errorLeakReason = (text: string): string | null => {
  for (const [pattern, reason] of LEAKS) if (pattern.test(text)) return reason;
  return sensitiveReason(text);
};

// ---------------------------------------------------------------- Test runs

const STATUSES: readonly SimStatus[] = [200, 201, 204, 400, 404, 405];
const MAX_RUNS = 20;

/** The saved test requests, oldest first. Damaged data reads as none. */
export const testRuns = (raw: string | undefined): TestRun[] => {
  const parsed = parseJson(raw ?? '[]');
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item: unknown): TestRun[] => {
    if (!isObject(item)) return [];
    const { method, path, body, status } = item;
    const known = STATUSES.find((code) => code === status);
    return typeof method === 'string' &&
      typeof path === 'string' &&
      typeof body === 'string' &&
      known !== undefined
      ? [{ method, path, body, status: known }]
      : [];
  });
};

/** `runs` with this request added, keeping the latest 20. */
export const recordRun = (raw: string | undefined, run: TestRun): string =>
  JSON.stringify([...testRuns(raw), run].slice(-MAX_RUNS));

// ---------------------------------------------------------------- The flow

const VERB_PATH =
  /(?:^|\/)(?:create|add|get|update|delete|remove|edit|fetch|save|make|Create|Add|Get|Update|Delete|Remove|Edit|Fetch|Save|Make)(?=[A-Z_-]|\/|$)/;
const CREATE =
  /\b(?:creat(?:e|es|ing)|adds?|adding|submit(?:s|ting)?|sav(?:e|es|ing)|register(?:s|ing)?|accept(?:s|ing)?|record(?:s|ing)? (?:a|an|one|each|new))\b/i;
const IDENTITY = /^(owner|user|member|author|account|creator|customer|person)_?(id)?$/i;
const VALIDATE =
  /\bvalidat\w*|\bboundary\b|\bchecks? (?:the |each |every |all )?(?:body|input|fields?|data|request|values?|presence|types?)\b/i;
const SAVE =
  /\b(sav(?:e|es|ed|ing)|stor(?:e|es|ed|ing)|database|db|insert\w*|persist\w*|writes? (?:it|the|to))\b/i;
const RESPONSE = /\b(respon\w*|returns?|replies|answers?|status)\b|\b[2-5]\d\d\b/i;
const LOG_SAFE =
  /\brequest[ _-]?id\b|\brequest identifier\b|\bstatus\b|\bfields?\b|\berror code\b|\btimings?\b|\bduration\b/i;
const LOG_UNSAFE =
  /\b(bod(?:y|ies)|note text|the note|passwords?|full request|whole request|tokens?|api keys?|secrets?|submissions?|everything|personal data|emails?)\b/i;
const NEGATION = /\b(not|never|no|don[’']t|without|avoid|except|nor)\b/i;
const ENV_LINE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*=\S/;
const SECRET_NAME = /KEY|SECRET|TOKEN|PASSWORD|PASS(?:_|$)/;
const PLACEHOLDER_VALUE =
  /\byour[_ -]|_here\b|\bexample\b|placeholder|change[_-]?me|<[^>]+>|\[[^\]]+\]|x{3,}|\bdemo\b|\bfake\b/i;
const SOURCE_CONTROL =
  /\.gitignore|\bgit ?ignore\b|\.env\.example|\buntracked\b|\b(?:not|never) (?:be )?committed\b|\bnever commit\b|\bout of (?:git|source control)\b/i;

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/** The `NAME=value` lines of the Settings stage, without comment lines. */
const envLines = (text: string): string[] => lines(text).filter((line) => !line.startsWith('#'));

/** The value of a `NAME=value` line, or ''. */
const envValue = (line: string): string => line.slice(line.indexOf('=') + 1).trim();

/** Why a setting's value is not a placeholder, or null. */
const envValueProblem = (line: string): string | null => {
  const at = line.indexOf('=');
  if (at < 0) return null;
  const name = line.slice(0, at).trim();
  const value = envValue(line);
  const placeholder = PLACEHOLDER_VALUE.test(value);
  const unsafe = sensitiveReason(value);
  if (unsafe && !placeholder) return unsafe;
  const random = value
    .split(/[^A-Za-z0-9_-]+/)
    .some((token) => token.length >= 20 && /\d/.test(token) && /[A-Za-z]/.test(token));
  if (random && !placeholder) return 'holds a long code that may be a real key';
  if (SECRET_NAME.test(name) && value && !placeholder) return 'is not a placeholder';
  return null;
};

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const apiFlow = (session: Session): OwnFlow => {
  const method = field(session, 'method').toUpperCase();
  const route = field(session, 'route');
  const purpose = field(session, 'purpose');
  const fieldsText = field(session, 'fields');
  const trace = field(session, 'trace');
  const successBody = field(session, 'successBody');
  const errorBody = field(session, 'errorBody');
  const neverInclude = field(session, 'neverInclude');
  const logging = field(session, 'logging');
  const envVars = field(session, 'envVars');
  const adapt = field(session, 'adapt');
  const runs = testRuns(session.runs);

  const endpointWritten = Boolean(method && route);
  const routeProblem = !route.startsWith('/')
    ? 'Start the path with a slash, such as /api/check-ins.'
    : /\s/.test(route)
      ? 'Take the spaces out of the path; use a hyphen, as in /api/check-ins.'
      : VERB_PATH.test(route)
        ? 'The path holds a verb. The method already says what happens, so name the thing: POST /api/check-ins, not /api/createCheckIn.'
        : null;
  const sentences = purpose.split(/(?<=[.!?])\s+/).filter(Boolean).length;

  const fieldLines = lines(fieldsText);
  const parsedLines = fieldLines.map((line) => ({ line, ...parseLine(line) }));
  const rules = parsedLines
    .map((item) => item.rule)
    .filter((rule): rule is FieldRule => rule !== null);
  const badLine = parsedLines.find((item) => item.problem);
  const noPresence = parsedLines.find((item) => item.rule && item.problem === NO_PRESENCE);
  const unlimited = rules.find(
    (rule) => rule.type !== 'boolean' && rule.min === undefined && rule.max === undefined,
  );
  const fieldNames = fieldLines.map((line) => line.replace(/`/g, '').match(/^(\w+)/)?.[1] ?? '');
  const identity = fieldNames.find((name) => IDENTITY.test(name));

  const traceLines = lines(trace);
  const validateAt = traceLines.findIndex((line) => VALIDATE.test(line));
  const saveAt = traceLines.findIndex((line) => SAVE.test(line));

  const success = parseJson(successBody);
  const error = parseJson(errorBody);
  const errorShape = isObject(error) && isObject(error.error) ? error.error : null;
  const errorOk =
    errorShape !== null &&
    typeof errorShape.code === 'string' &&
    typeof errorShape.message === 'string' &&
    Array.isArray(errorShape.details);
  const ruleNames = new Set(rules.map((rule) => rule.name));
  const details: unknown = errorShape?.details;
  const detailFields = Array.isArray(details)
    ? (details as unknown[])
        .map((detail) => (isObject(detail) ? detail.field : undefined))
        .filter((name): name is string => typeof name === 'string')
    : [];
  const unknownFields = ruleNames.size
    ? detailFields.filter((name) => name !== 'body' && !ruleNames.has(name))
    : [];
  const bodies = [successBody, errorBody].filter(Boolean);
  const leak = bodies.map((text) => errorLeakReason(text)).find(Boolean) ?? null;
  const notDemo = bodies.map((text) => sensitiveReason(text)).find(Boolean) ?? null;

  const expected: SimStatus = method === 'POST' ? 201 : method === 'DELETE' ? 204 : 200;
  const isJson = (text: string): boolean => parseJson(text) !== undefined;
  const runState = (ok: boolean): FlowCheck['state'] =>
    !runs.length ? 'todo' : ok ? 'ok' : 'warn';

  const neverCount = Math.max(
    lines(neverInclude).length,
    neverInclude
      .split(/[\n,;]+/)
      .map((item) => item.replace(BULLET, '').trim())
      .filter(Boolean).length,
  );
  const unsafeLog = logging
    .split(/[.;\n]+/)
    .map((sentence) => sentence.trim())
    .find((sentence) => LOG_UNSAFE.test(sentence) && !NEGATION.test(sentence));

  const settings = envLines(envVars);
  const badEnv = settings.find((line) => !ENV_LINE.test(line));
  const envProblem =
    settings
      .map((line) => ({ line, problem: envValueProblem(line) }))
      .find((item) => item.problem) ?? null;

  const shared = [
    route,
    purpose,
    fieldsText,
    trace,
    successBody,
    errorBody,
    neverInclude,
    logging,
    adapt,
    field(session, 'body'),
  ];
  const unsafe =
    shared.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ??
    settings.map((line) => sensitiveReason(envValue(line))).find(Boolean) ??
    null;
  const missingParts = [
    endpointWritten ? '' : 'the method and path',
    fieldsText ? '' : 'the field rules',
    successBody ? '' : 'the success response',
    errorBody ? '' : 'the error response',
    envVars ? '' : 'the settings',
  ].filter(Boolean);

  const checks: FlowCheck[] = [
    {
      id: 'endpoint-written',
      stage: 'endpoint',
      label: 'Method and path',
      state: endpointWritten ? 'ok' : 'todo',
      hint: 'Not written yet. Pick the method and write the path, such as POST /api/check-ins.',
    },
    {
      id: 'endpoint-path',
      stage: 'endpoint',
      label: 'A clean path that names a thing',
      state: state(route, !routeProblem),
      hint: routeProblem ?? '',
    },
    {
      id: 'endpoint-method',
      stage: 'endpoint',
      label: 'The method fits the purpose',
      state:
        !purpose || !method
          ? 'todo'
          : CREATE.test(purpose) && (method === 'GET' || method === 'DELETE')
            ? 'warn'
            : 'ok',
      hint: `The purpose creates something, but ${method || 'the method'} does not. Creating a record is a POST.`,
    },
    {
      id: 'endpoint-purpose',
      stage: 'endpoint',
      label: 'Purpose in one sentence',
      state: state(purpose, words(purpose) >= 4 && sentences <= 1),
      hint:
        sentences > 1
          ? 'Keep the purpose to one sentence: what the endpoint accepts and what it returns.'
          : 'Say what it accepts and what it returns: “Accept one daily check-in and return the saved record.”',
    },
    {
      id: 'fields-written',
      stage: 'fields',
      label: 'Written',
      state: fieldsText ? 'ok' : 'todo',
      hint: 'Not written yet. Write one rule per field the body may hold.',
    },
    {
      id: 'fields-parse',
      stage: 'fields',
      label: 'Every line is a rule',
      state: state(fieldsText, !badLine),
      hint: badLine ? `${quote(badLine.line)}: ${badLine.problem ?? ''}.` : '',
    },
    {
      id: 'fields-required',
      stage: 'fields',
      label: 'Required and optional marked',
      state: state(fieldsText, rules.some((rule) => rule.required) && !noPresence),
      hint: noPresence
        ? `${quote(noPresence.line)}: say whether it is required or optional.`
        : 'Nothing is required. Which fields must every request carry?',
    },
    {
      id: 'fields-limits',
      stage: 'fields',
      label: 'A limit on every text and number',
      state: state(fieldsText, rules.length > 0 && !unlimited),
      hint: unlimited
        ? `${unlimited.name} has no limit. Add one, such as ${unlimited.type === 'string' ? '“1-60 chars”' : '“1-1440”'}: without it, any size gets through.`
        : 'Write at least one complete rule first.',
    },
    {
      id: 'fields-identity',
      stage: 'fields',
      label: 'No identity in the body',
      state: state(fieldsText, !identity),
      hint: `${identity ?? 'That field'} says who the user is. Take it from the signed-in session, never from the body: anyone can type someone else’s id.`,
    },
    {
      id: 'trace-written',
      stage: 'trace',
      label: 'Written',
      state: trace ? 'ok' : 'todo',
      hint: 'Not written yet. Follow one request from submit to response.',
    },
    {
      id: 'trace-steps',
      stage: 'trace',
      label: 'Six steps or more',
      state: state(trace, traceLines.length >= 6),
      hint: `${traceLines.length} steps so far. Put each on its own line: submit, route match, read the body, validate, handle, respond.`,
    },
    {
      id: 'trace-boundary',
      stage: 'trace',
      label: 'Validated before anything is saved',
      state: state(trace, validateAt >= 0 && (saveAt < 0 || validateAt <= saveAt)),
      hint:
        validateAt < 0
          ? 'Add the boundary step: validation runs as soon as the body is read, before any work.'
          : 'Something is saved before it is validated. Move validation up, so bad data never reaches storage.',
    },
    {
      id: 'trace-response',
      stage: 'trace',
      label: 'Ends with the response',
      state: state(trace, RESPONSE.test(trace)),
      hint: 'Say what goes back: “returns 201 with the saved record” or “returns 400 naming the field”.',
    },
    {
      id: 'responses-success',
      stage: 'responses',
      label: 'Success body is a JSON object',
      state: state(successBody, isObject(success)),
      hint: 'Write the success body as a JSON object, such as { "id": "checkin_demo_001", "status": "created" }.',
    },
    {
      id: 'responses-error',
      stage: 'responses',
      label: 'Error has code, message and details',
      state: state(errorBody, errorOk),
      hint: 'Shape it like the lesson: { "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [ { "field": "…", "issue": "…" } ] } }.',
    },
    {
      id: 'responses-fields',
      stage: 'responses',
      label: 'Details name your fields',
      state: state(errorBody, !unknownFields.length),
      hint: `${unknownFields.join(', ')} ${unknownFields.length > 1 ? 'are' : 'is'} not in your field rules. Name the field the caller sent.`,
    },
    {
      id: 'responses-safe',
      stage: 'responses',
      label: 'Nothing internal leaks',
      state: !bodies.length ? 'todo' : leak ? 'warn' : 'ok',
      hint: `A response ${leak ?? 'shows internal details'}. Say what to fix in plain words; keep the rest in your own logs.`,
    },
    {
      id: 'responses-demo',
      stage: 'responses',
      label: 'Demo data only',
      state: !bodies.length ? 'todo' : notDemo ? 'warn' : 'ok',
      hint: `A response ${notDemo ?? 'holds real data'}. Use demo values, such as “checkin_demo_001”.`,
    },
    {
      id: 'test-valid',
      stage: 'test',
      label: `A valid request answered ${expected}`,
      state: runState(runs.some((run) => run.status === expected)),
      hint: `Send a request that follows every rule, and see it answer ${expected}.`,
    },
    {
      id: 'test-missing',
      stage: 'test',
      label: 'A missing or bad field answered 400',
      state: runState(runs.some((run) => run.status === 400 && isJson(run.body))),
      hint: 'Leave out a required field, or send one out of range, and see which field the 400 names.',
    },
    {
      id: 'test-broken',
      stage: 'test',
      label: 'Broken JSON answered 400',
      state: runState(runs.some((run) => run.status === 400 && !isJson(run.body))),
      hint: 'Delete a closing brace and send it: the boundary should refuse it calmly.',
    },
    {
      id: 'test-route',
      stage: 'test',
      label: 'A wrong path or method was refused',
      state: runState(runs.some((run) => run.status === 404 || run.status === 405)),
      hint: 'Send it to a path with a typo (404) or with another method (405).',
    },
    {
      id: 'never-written',
      stage: 'safety',
      label: 'Never-include list',
      state: neverInclude ? 'ok' : 'todo',
      hint: 'Not written yet. What must never appear in a response?',
    },
    {
      id: 'never-three',
      stage: 'safety',
      label: 'Three things or more',
      state: state(neverInclude, neverCount >= 3),
      hint: `${neverCount} so far. Think of stack traces, secret values, internal paths and table names, and other users’ data.`,
    },
    {
      id: 'logging-written',
      stage: 'safety',
      label: 'Logging rule',
      state: logging ? 'ok' : 'todo',
      hint: 'Not written yet. What will the server log when a request fails?',
    },
    {
      id: 'logging-safe',
      stage: 'safety',
      label: 'Logs facts, not the user’s words',
      state: state(logging, LOG_SAFE.test(logging) && !unsafeLog),
      hint: unsafeLog
        ? `${quote(unsafeLog)}: logs can leak. Log the request id, the field that failed and the status, not what the user typed.`
        : 'Say what you log: the request id, the field that failed and the status code.',
    },
    {
      id: 'env-format',
      stage: 'config',
      label: 'One NAME=value per line',
      state: state(envVars, settings.length > 0 && !badEnv),
      hint: badEnv
        ? `${quote(badEnv)}: write it as NAME=value, the name in capitals with underscores, such as APP_PORT=3000.`
        : 'Add at least one setting, such as APP_PORT=3000.',
    },
    {
      id: 'env-placeholder',
      stage: 'config',
      label: 'Placeholders only',
      state: state(envVars, !envProblem),
      hint: envProblem
        ? `${envProblem.line.split('=')[0] ?? ''}: its value ${envProblem.problem ?? ''}. Use a placeholder such as YOUR_API_KEY_HERE; the real value lives only in your own .env.`
        : '',
    },
    {
      id: 'env-gitignore',
      stage: 'config',
      label: '.env stays out of git',
      state: state(`${envVars}${adapt}`, SOURCE_CONTROL.test(`${envVars}\n${adapt}`)),
      hint: 'Say where the real values live: .env listed in .gitignore, and only .env.example committed.',
    },
    {
      id: 'adapt-written',
      stage: 'config',
      label: 'Fitted to your stack',
      state: state(adapt, words(adapt) >= 4),
      hint: 'In a sentence: which of your project’s route, validation and error helpers this will use, and what is still “to confirm”.',
    },
    {
      id: 'confirm-ready',
      stage: 'confirm',
      label: 'Every part of the plan written',
      state: missingParts.length ? 'todo' : 'ok',
      hint: `Still to write: ${missingParts.join(', ')}.`,
    },
    {
      id: 'confirm-safe',
      stage: 'confirm',
      label: 'No keys or personal data',
      state: [...shared, envVars].some(Boolean) ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your plan ${unsafe ?? 'holds something sensitive'}. Use demo data and placeholders; real values stay in your own .env.`,
    },
  ];
  return { stages: API_STAGES, checks };
};

// ---------------------------------------------------------------- Export

const NEW_FIELDS = [
  'purpose',
  'fields',
  'trace',
  'successBody',
  'errorBody',
  'runs',
  'neverInclude',
  'logging',
  'envVars',
  'adapt',
] as const;
const OLD_FIELDS = ['method', 'route', 'body', 'status', 'message', 'result'] as const;

const section = (heading: string, text: string): string => (text ? `${heading}\n${text}` : '');

/** What the API Builder and Tester exports into the Spec Pack. */
export const apiResult = (session: Session): string => {
  const runs = testRuns(session.runs);
  const isNew = NEW_FIELDS.some((name) =>
    name === 'runs' ? runs.length > 0 : Boolean(field(session, name)),
  );
  if (!isNew) {
    // An earlier save: the text the earlier tool wrote, with its defaults.
    if (!OLD_FIELDS.some((name) => field(session, name))) return '';
    const method = session.method ?? 'POST';
    const route = session.route ?? '/habits';
    return session.status
      ? `${method} ${route}\nStatus ${session.status}\n${session.message ?? ''}\n\nResponse body input:\n${session.body ?? '{}'}`
      : `${method} ${route}\nLocal simulation has not been run for these inputs.`;
  }
  const endpoint = [field(session, 'method').toUpperCase(), field(session, 'route')]
    .filter(Boolean)
    .join(' ');
  const purpose = field(session, 'purpose');
  return [
    endpoint || purpose
      ? `Endpoint: ${endpoint || 'not named yet'}${purpose ? `\n${purpose}` : ''}`
      : '',
    section('Fields:', field(session, 'fields')),
    section('Trace:', field(session, 'trace')),
    section('Success response:', field(session, 'successBody')),
    section('Error response:', field(session, 'errorBody')),
    section(
      'Tests run:',
      runs.map((run) => `${run.method} ${run.path} → ${run.status}`).join('\n'),
    ),
    section('Never include:', field(session, 'neverInclude')),
    section('Logging:', field(session, 'logging')),
    section('Settings:', field(session, 'envVars')),
    section('Stack notes:', field(session, 'adapt')),
  ]
    .filter(Boolean)
    .join('\n\n');
};
