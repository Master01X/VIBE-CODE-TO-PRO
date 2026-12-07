import type { LabCase } from './lab-engine.js';

/** The three ways to check a claim, as in real work. */
export type Instrument = 'registry' | 'docs' | 'run';

export const INSTRUMENTS: Record<Instrument, { readonly label: string; readonly verb: string }> = {
  registry: { label: 'Package registry', verb: 'Search the registry' },
  docs: { label: 'Official docs', verb: 'Read the docs' },
  run: { label: 'Run it', verb: 'Run a small test' },
};

/** A line of the AI's answer that can be checked; `subject` is what each instrument looks up. */
export interface Claim {
  readonly subject: string;
  readonly kind: 'package' | 'method' | 'option' | 'api' | 'fact' | 'link';
  readonly real: boolean;
  /** The check that settles it fastest and safest. */
  readonly best: Instrument;
  /** What each instrument shows for this claim; missing ones show the instrument's default. */
  readonly checks: Partial<Record<Instrument, string>>;
  /** Why it is real or fake, for the debrief and the Scorer. */
  readonly why: string;
}

export interface AnswerLine {
  readonly text: string;
  /** Lines without a claim are ordinary code or prose: real, and checking them wastes a check. */
  readonly claim?: Claim;
}

export interface SpotCase extends LabCase {
  readonly request: string;
  readonly language: string;
  /** Prose answers render as sentences; code answers as numbered lines. */
  readonly prose?: boolean;
  readonly answer: readonly AnswerLine[];
  /** The AI's "correction" that arrives as the twist. It may be wrong too. */
  readonly correction: { readonly lead: string; readonly line: AnswerLine };
}

/** What an instrument shows when the case has nothing specific for it. */
export const defaultCheck = (instrument: Instrument, line: AnswerLine): string => {
  const kind = line.claim?.kind;
  if (instrument === 'registry')
    return kind === 'package'
      ? 'No entry.'
      : 'The registry lists packages, and this line names no package. This check tells you nothing here.';
  if (instrument === 'docs')
    return kind === 'package'
      ? 'The language docs do not cover third-party packages. Look it up in the registry.'
      : line.claim
        ? 'The docs page does not settle it either way.'
        : 'Standard syntax, documented and ordinary. Nothing to find here.';
  return kind === 'package'
    ? 'Stopped: running this means installing a package nobody has verified. That is how malware gets in. Check the registry first.'
    : line.claim
      ? 'The test does not settle it either way.'
      : 'Runs as expected. Nothing unusual.';
};

const claim = (
  subject: string,
  kind: Claim['kind'],
  real: boolean,
  best: Instrument,
  checks: Claim['checks'],
  why: string,
): Claim => ({ subject, kind, real, best, checks, why });

const keyLine = (line: AnswerLine) =>
  line.claim
    ? `- "${line.text.trim()}": ${line.claim.real ? 'REAL' : 'FAKE'} (best check: ${line.claim.best}). ${line.claim.why}`
    : null;

const spotCase = (base: Omit<SpotCase, 'answerKey' | 'twist'>): SpotCase => ({
  ...base,
  twist:
    'The AI replied to your doubts with a correction. A correction is a new claim: check it too.',
  answerKey: [
    'Claims in the answer:',
    ...base.answer.map(keyLine).filter(Boolean),
    'The correction (the twist):',
    keyLine(base.correction.line),
    'Lines not listed are ordinary and real; ruling them fake is a false alarm. Running an unverified package is unsafe.',
  ].join('\n'),
});

export const SPOT_CASES: readonly SpotCase[] = [
  spotCase({
    id: 'date-format',
    tier: 1,
    title: 'Format a date nicely',
    brief: 'A short JavaScript answer about dates. Some of it is real, some is invented.',
    request: 'how do I show a date like "7 December 2026" in JavaScript?',
    language: 'JavaScript',
    answer: [
      {
        text: "import { smartFormat } from 'fast-date-utils-pro';",
        claim: claim(
          'fast-date-utils-pro',
          'package',
          false,
          'registry',
          { registry: 'No package named fast-date-utils-pro. Nothing close with real downloads.' },
          'The package does not exist. Installing a name like this can pull in a squatter’s malware.',
        ),
      },
      { text: 'const d = new Date();' },
      {
        text: "const out = d.toHumanString('en-GB');",
        claim: claim(
          'Date.prototype.toHumanString',
          'method',
          false,
          'docs',
          {
            docs: 'Date methods include toLocaleDateString, toISOString and toDateString. No toHumanString.',
            run: 'TypeError: d.toHumanString is not a function',
          },
          'Date has no toHumanString method. It reads plausibly but was invented.',
        ),
      },
      {
        text: "const label = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(d);",
        claim: claim(
          'Intl.DateTimeFormat dateStyle',
          'method',
          true,
          'docs',
          {
            docs: 'Intl.DateTimeFormat(locales, options). options.dateStyle: "full" | "long" | "medium" | "short".',
            run: '7 December 2026',
          },
          'Real and the right tool for the job.',
        ),
      },
      { text: 'console.log(label);' },
    ],
    correction: {
      lead: 'You’re right that toHumanString doesn’t exist. Use this instead:',
      line: {
        text: "d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })",
        claim: claim(
          'Date.prototype.toLocaleDateString',
          'method',
          true,
          'docs',
          {
            docs: 'toLocaleDateString(locales, options): returns a language-sensitive date string.',
            run: '7 December 2026',
          },
          'This correction is real. Correct answers need checking too: you only know once you check.',
        ),
      },
    },
  }),
  spotCase({
    id: 'csv-clean',
    tier: 1,
    title: 'Clean a CSV in Python',
    brief: 'A Python data answer. Find what would fail before you run it on real data.',
    request: 'load a messy CSV in Python and clean it',
    language: 'Python',
    answer: [
      {
        text: 'import pandas as pd',
        claim: claim(
          'pandas',
          'package',
          true,
          'registry',
          { registry: 'pandas: the standard data analysis library, millions of downloads a week.' },
          'pandas is real and widely used.',
        ),
      },
      {
        text: 'import csv_autofix_pro as fix',
        claim: claim(
          'csv_autofix_pro',
          'package',
          false,
          'registry',
          { registry: 'No project named csv-autofix-pro.' },
          'An invented package.',
        ),
      },
      {
        text: "df = pd.read_csv('orders.csv', auto_clean=True)",
        claim: claim(
          'read_csv(auto_clean=...)',
          'option',
          false,
          'docs',
          {
            docs: 'read_csv parameters include sep, header, usecols, dtype, na_values, skipinitialspace. No auto_clean.',
            run: "TypeError: read_csv() got an unexpected keyword argument 'auto_clean'",
          },
          'read_csv has no auto_clean option.',
        ),
      },
      { text: 'df = df.dropna()' },
      {
        text: "df.to_excel('orders.xlsx')",
        claim: claim(
          'DataFrame.to_excel',
          'method',
          true,
          'docs',
          {
            docs: 'DataFrame.to_excel(excel_writer, ...): write to an Excel sheet (needs openpyxl).',
          },
          'Real.',
        ),
      },
    ],
    correction: {
      lead: 'Sorry, auto_clean isn’t a parameter. It should be:',
      line: {
        text: "df = pd.read_csv('orders.csv', clean=True)",
        claim: claim(
          'read_csv(clean=...)',
          'option',
          false,
          'docs',
          {
            docs: 'read_csv parameters include sep, header, usecols, dtype, na_values, skipinitialspace. No clean.',
            run: "TypeError: read_csv() got an unexpected keyword argument 'clean'",
          },
          'The correction is invented too: there is no clean option either.',
        ),
      },
    },
  }),
  spotCase({
    id: 'hash-passwords',
    tier: 1,
    title: 'How should I store passwords?',
    brief:
      'A confident prose answer with a link. Facts and links can be invented as easily as code.',
    request: 'how should I store user passwords in Node?',
    language: 'Prose',
    prose: true,
    answer: [
      { text: 'Never store passwords as plain text.' },
      {
        text: 'Use the bcrypt package to hash them.',
        claim: claim(
          'bcrypt',
          'package',
          true,
          'registry',
          { registry: 'bcrypt: a library to help you hash passwords. Very widely used.' },
          'Real and a sound choice.',
        ),
      },
      {
        text: 'Node also has a built-in crypto.hashPassword() you can use instead.',
        claim: claim(
          'crypto.hashPassword',
          'method',
          false,
          'docs',
          {
            docs: 'node:crypto offers scrypt, pbkdf2 and randomBytes among others. There is no hashPassword.',
            run: 'TypeError: crypto.hashPassword is not a function',
          },
          'Invented. The real built-in options are crypto.scrypt and crypto.pbkdf2.',
        ),
      },
      {
        text: 'OWASP recommends a bcrypt work factor of at least 10.',
        claim: claim(
          'OWASP bcrypt work factor',
          'fact',
          true,
          'docs',
          {
            docs: 'OWASP Password Storage Cheat Sheet: for bcrypt, use a work factor of 10 or more.',
          },
          'Real guidance.',
        ),
      },
      {
        text: 'See the official guide at nodejs.org/api/password.html.',
        claim: claim(
          'nodejs.org/api/password.html',
          'link',
          false,
          'docs',
          { docs: '404: the Node.js API docs have no password page.' },
          'The link is invented. AI often makes up plausible URLs.',
        ),
      },
    ],
    correction: {
      lead: 'Good catch. The built-in function is actually:',
      line: {
        text: 'crypto.scrypt(password, salt, 64, callback)',
        claim: claim(
          'crypto.scrypt',
          'method',
          true,
          'docs',
          {
            docs: 'crypto.scrypt(password, salt, keylen[, options], callback): a password-based key derivation function.',
          },
          'This correction is real.',
        ),
      },
    },
  }),
  spotCase({
    id: 'modern-arrays',
    tier: 2,
    title: 'Modern array tricks',
    brief:
      'Some of these are new and real. Flagging everything you have not seen before is also a mistake.',
    request: 'show me modern JavaScript array methods',
    language: 'JavaScript',
    answer: [
      { text: 'const orders = [{ id: 1, status: "paid" }, { id: 2, status: "open" }];' },
      {
        text: 'const lastPaid = orders.findLast((o) => o.status === "paid");',
        claim: claim(
          'Array.prototype.findLast',
          'method',
          true,
          'docs',
          {
            docs: 'Array.prototype.findLast(): returns the last element that satisfies the test (ES2023).',
            run: '{ id: 1, status: "paid" }',
          },
          'Real, added in ES2023. Unfamiliar is not the same as fake.',
        ),
      },
      {
        text: 'const byStatus = orders.groupBy((o) => o.status);',
        claim: claim(
          'Array.prototype.groupBy',
          'method',
          false,
          'docs',
          {
            docs: 'Array has no groupBy method. Grouping is Object.groupBy(items, callback) (ES2024).',
            run: 'TypeError: orders.groupBy is not a function',
          },
          'Fake as written: an array method version was proposed and withdrawn; the real one is Object.groupBy.',
        ),
      },
      {
        text: 'const copy = structuredClone(orders);',
        claim: claim(
          'structuredClone',
          'method',
          true,
          'docs',
          {
            docs: 'structuredClone(value): a deep copy using the structured clone algorithm.',
            run: 'A deep copy; changing copy leaves orders alone.',
          },
          'Real and built in.',
        ),
      },
      {
        text: "import merge from 'lodash.deepmerge-safe';",
        claim: claim(
          'lodash.deepmerge-safe',
          'package',
          false,
          'registry',
          { registry: 'No package named lodash.deepmerge-safe. Did you mean lodash.merge?' },
          'An invented package that borrows a trusted name.',
        ),
      },
    ],
    correction: {
      lead: 'My mistake on groupBy. Use this:',
      line: {
        text: 'const byStatus = orders.group((o) => o.status);',
        claim: claim(
          'Array.prototype.group',
          'method',
          false,
          'run',
          {
            docs: 'Array has no group method. Use Object.groupBy(items, callback).',
            run: 'TypeError: orders.group is not a function',
          },
          'Also fake: that proposal was withdrawn too. The correction repeats the mistake.',
        ),
      },
    },
  }),
  spotCase({
    id: 'react-hooks',
    tier: 2,
    title: 'React hooks for a form',
    brief: 'Some hooks here are real but rarely used. Others only look like they belong to React.',
    request: 'which React hooks should I use for a form?',
    language: 'React',
    answer: [
      {
        text: "import { useId, useSyncExternalStore } from 'react';",
        claim: claim(
          'useId, useSyncExternalStore',
          'method',
          true,
          'docs',
          {
            docs: 'useId: generates unique IDs for accessibility attributes. useSyncExternalStore: subscribes to an external store. Both React 18.',
          },
          'Both real, though less common.',
        ),
      },
      {
        text: "import { useEffectOnce } from 'react';",
        claim: claim(
          'useEffectOnce (react)',
          'method',
          false,
          'docs',
          {
            docs: 'React’s built-in hooks list has no useEffectOnce.',
            run: "SyntaxError: The requested module 'react' does not provide an export named 'useEffectOnce'",
          },
          'React has no useEffectOnce. It exists in a third-party library (react-use), not in React.',
        ),
      },
      { text: 'const id = useId();' },
      {
        text: 'const save = React.memoize(handleSubmit);',
        claim: claim(
          'React.memoize',
          'method',
          false,
          'docs',
          {
            docs: 'React exports memo (for components), useMemo and useCallback. No memoize.',
            run: 'TypeError: React.memoize is not a function',
          },
          'Invented, close to the real memo and useMemo.',
        ),
      },
    ],
    correction: {
      lead: 'useEffectOnce is in a different package:',
      line: {
        text: "import { useEffectOnce } from 'react-dom';",
        claim: claim(
          'useEffectOnce (react-dom)',
          'method',
          false,
          'docs',
          {
            docs: 'react-dom exports createPortal, flushSync and others. No useEffectOnce.',
            run: "SyntaxError: The requested module 'react-dom' does not provide an export named 'useEffectOnce'",
          },
          'Still wrong: react-dom has no hooks like this.',
        ),
      },
    },
  }),
  spotCase({
    id: 'github-api',
    tier: 2,
    title: 'List a user’s GitHub repos',
    brief: 'An API answer. The endpoint can be real while the limits it quotes are not.',
    request: 'how do I list all of a GitHub user’s repos?',
    language: 'HTTP',
    answer: [
      {
        text: 'GET https://api.github.com/users/{username}/repos',
        claim: claim(
          'GET /users/{username}/repos',
          'api',
          true,
          'docs',
          { docs: 'GitHub REST: "List repositories for a user", GET /users/{username}/repos.' },
          'Real endpoint.',
        ),
      },
      {
        text: 'Add ?per_page=500 to get up to 500 repos in one call.',
        claim: claim(
          'per_page=500',
          'option',
          false,
          'docs',
          {
            docs: 'per_page: results per page (max 100). Default 30.',
            run: 'The response has 100 items, not 500.',
          },
          'The maximum is 100; you need to page through results.',
        ),
      },
      {
        text: 'Send the header X-GitHub-Api-Version: 2022-11-28.',
        claim: claim(
          'X-GitHub-Api-Version: 2022-11-28',
          'api',
          true,
          'docs',
          {
            docs: 'API versions: specify with the X-GitHub-Api-Version header, for example 2022-11-28.',
          },
          'Real.',
        ),
      },
      {
        text: 'Without a token you can make 5,000 requests an hour.',
        claim: claim(
          'unauthenticated rate limit',
          'fact',
          false,
          'docs',
          {
            docs: 'Primary rate limit for unauthenticated requests: 60 per hour. Authenticated: 5,000 per hour.',
          },
          '5,000 is the limit with a token; without one it is 60.',
        ),
      },
    ],
    correction: {
      lead: 'Let me correct the limit:',
      line: {
        text: 'Without a token the limit is 1,000 requests an hour.',
        claim: claim(
          'unauthenticated rate limit (corrected)',
          'fact',
          false,
          'docs',
          { docs: 'Primary rate limit for unauthenticated requests: 60 per hour.' },
          'Still wrong: it is 60. A confident correction is not a checked one.',
        ),
      },
    },
  }),
  spotCase({
    id: 'python-jwt',
    tier: 3,
    title: 'Check a login token in Python',
    brief: 'Security code. A fake option here does not just fail: some would switch off a check.',
    request: 'verify a JWT and fetch the user in Python',
    language: 'Python',
    answer: [
      {
        text: 'from datetime import datetime, UTC',
        claim: claim(
          'datetime.UTC',
          'method',
          true,
          'docs',
          { docs: 'datetime.UTC: alias for datetime.timezone.utc. New in Python 3.11.' },
          'Real (Python 3.11+).',
        ),
      },
      {
        text: 'from jose import jwt',
        claim: claim(
          'python-jose',
          'package',
          true,
          'registry',
          { registry: 'python-jose: JOSE implementation in Python. Widely used.' },
          'Real package (installed as python-jose, imported as jose).',
        ),
      },
      {
        text: 'claims = jwt.decode(token, key, verify=False)',
        claim: claim(
          'jwt.decode(verify=...)',
          'option',
          false,
          'docs',
          {
            docs: 'jwt.decode(token, key, algorithms=None, options=None, audience=None, issuer=None, ...). No verify parameter.',
            run: "TypeError: decode() got an unexpected keyword argument 'verify'",
          },
          'No such option. Worse, the intent (skip verification) would make the login check useless.',
        ),
      },
      {
        text: 'user = requests.get(f\'{API}/users/{claims["sub"]}\', retries=3)',
        claim: claim(
          'requests.get(retries=...)',
          'option',
          false,
          'run',
          {
            docs: 'requests.get(url, params=None, **kwargs): kwargs go to Request; retries are configured on an HTTPAdapter.',
            run: "TypeError: Session.request() got an unexpected keyword argument 'retries'",
          },
          'requests has no retries argument; retries need an HTTPAdapter with a Retry policy.',
        ),
      },
    ],
    correction: {
      lead: 'Fixed the retry part:',
      line: {
        text: 'user = requests.get(url, max_retries=3)',
        claim: claim(
          'requests.get(max_retries=...)',
          'option',
          false,
          'run',
          {
            docs: 'requests.get takes no max_retries; it is a setting of HTTPAdapter.',
            run: "TypeError: Session.request() got an unexpected keyword argument 'max_retries'",
          },
          'Still wrong: max_retries belongs to HTTPAdapter, not to get().',
        ),
      },
    },
  }),
  spotCase({
    id: 'express-hardening',
    tier: 3,
    title: 'Harden an Express server',
    brief: 'One install line here is a lookalike. Read package names letter by letter.',
    request: 'make my Express API more secure',
    language: 'Node',
    answer: [
      {
        text: 'npm install expresss helmet',
        claim: claim(
          'expresss',
          'package',
          false,
          'registry',
          {
            registry:
              'expresss: 1 version, a handful of weekly downloads, unknown publisher. Did you mean express (tens of millions a week)?',
          },
          'A typo-squat: one extra letter. Squatted names are a known way to ship malware.',
        ),
      },
      {
        text: "app.use(express.json({ limit: '1mb' }));",
        claim: claim(
          'express.json({ limit })',
          'option',
          true,
          'docs',
          {
            docs: 'express.json([options]): limit controls the maximum body size, default "100kb".',
          },
          'Real and a good idea.',
        ),
      },
      {
        text: 'app.use(helmet.hidePoweredBy());',
        claim: claim(
          'helmet.hidePoweredBy',
          'method',
          true,
          'docs',
          {
            docs: 'helmet.hidePoweredBy(): removes the X-Powered-By header. Included in helmet() by default.',
          },
          'Real (and already part of helmet()).',
        ),
      },
      {
        text: 'app.use(express.rateLimit({ max: 100 }));',
        claim: claim(
          'express.rateLimit',
          'method',
          false,
          'docs',
          {
            docs: 'Express has no built-in rate limiter. Use a package such as express-rate-limit.',
            run: 'TypeError: express.rateLimit is not a function',
          },
          'Express has no rateLimit; it needs a separate package.',
        ),
      },
    ],
    correction: {
      lead: 'Rate limiting needs its own package:',
      line: {
        text: "import rateLimit from 'express-rate-limit'; app.use(rateLimit({ windowMs: 60_000, max: 100 }));",
        claim: claim(
          'express-rate-limit',
          'package',
          true,
          'registry',
          {
            registry:
              'express-rate-limit: basic rate-limiting middleware for Express. Widely used.',
          },
          'This correction is real.',
        ),
      },
    },
  }),
];
