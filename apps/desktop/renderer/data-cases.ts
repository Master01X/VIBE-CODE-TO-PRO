import type { LabCase } from './lab-engine.js';

/** Any JSON value an API can send. */
export type Json =
  null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

/**
 * A task on the payload. `check` is JavaScript over the payload `d`, run ONLY by
 * data-cases.test.ts to prove each answer from the data; the app never runs it.
 * - path: the learner writes a path (`data[1].name`); it passes when it gives `answer`.
 * - value: the learner types a value; it passes when it equals `answer` (shown form).
 * - choice: one right option; `answer` is the fact (from `check`) that proves it.
 */
export type DataTask = {
  readonly id: string;
  readonly prompt: string;
  readonly answer: string;
  readonly check: string;
  /** Asked against the twist payload, after the API changes. */
  readonly twist?: boolean;
} & (
  | { readonly kind: 'path'; readonly path: string }
  | { readonly kind: 'value' }
  | { readonly kind: 'choice'; readonly options: readonly string[]; readonly correct: number }
);

export interface DataCase extends LabCase {
  readonly twist: string;
  /** The request that returned the payload, as the learner sees it. */
  readonly request: string;
  readonly status: number;
  readonly payload: Json;
  /** What the API sends after the twist (a new version, an error, a changed field). */
  readonly twistRequest: string;
  readonly twistStatus: number;
  readonly twistPayload: Json;
  readonly tasks: readonly DataTask[];
  /** Hints by task id: shown at level 1, behind a counted button at level 2, none at 3. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** How the lab shows a value: strings in quotes, missing values as undefined. */
export const showValue = (value: unknown): string =>
  value === undefined ? 'undefined' : JSON.stringify(value);

/**
 * Reads a path such as `data[1].name` or `habits.items[0]` from a payload, without running code.
 * Returns undefined for a missing step and null if the path is not valid syntax. `crash` is set
 * when real JavaScript would throw (reading a field of undefined or null), with its message.
 */
export const readPath = (
  payload: Json,
  path: string,
): { value: unknown; crash?: string } | null => {
  const trimmed = path.trim();
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*|\[\d+\])*$/.test(trimmed)) return null;
  let value: unknown = payload;
  for (const [, key, index] of trimmed.matchAll(/([A-Za-z_$][\w$]*)|\[(\d+)\]/g)) {
    if (value === null || value === undefined)
      return {
        value: undefined,
        crash: `TypeError: Cannot read properties of ${String(value)} (reading '${String(key ?? index)}')`,
      };
    const step = key ?? Number(index);
    value =
      typeof value === 'object' && Object.hasOwn(value, step)
        ? (value as Record<string | number, unknown>)[step]
        : undefined;
  }
  return { value };
};

const makeCase = (spec: Omit<DataCase, 'answerKey'>): DataCase => ({
  ...spec,
  answerKey: [
    `Case: ${spec.title}.`,
    ...spec.tasks.map(
      (t) =>
        `${t.twist ? '[after twist] ' : ''}${t.prompt} Answer: ${
          t.kind === 'path'
            ? `${t.path} (gives ${t.answer})`
            : t.kind === 'choice'
              ? `${t.options[t.correct]} (proof: ${t.answer})`
              : t.answer
        }`,
    ),
  ].join('\n'),
});

export const DATA_CASES: readonly DataCase[] = [
  makeCase({
    id: 'habits-list',
    tier: 1,
    title: 'The habit list',
    brief:
      'The app lists habits from the API. Read the response and wire the screen to the right fields.',
    twist:
      'The API moved to v2 overnight. Your saved paths are run again against the new response.',
    request: 'GET /v1/habits',
    status: 200,
    payload: {
      data: [
        { id: 1, name: 'Read', streak: 6, archived: false },
        { id: 2, name: 'Run', streak: 2, archived: false },
        { id: 3, name: 'Cook', streak: 0, archived: true },
      ],
      meta: { count: 3 },
    },
    twistRequest: 'GET /v2/habits',
    twistStatus: 200,
    twistPayload: {
      habits: {
        items: [
          { id: 1, name: 'Read', streak: 6, archived: false },
          { id: 2, name: 'Run', streak: 2, archived: false },
          { id: 3, name: 'Cook', streak: 0, archived: true },
        ],
        total: 3,
      },
    },
    tasks: [
      {
        id: 'second-name',
        kind: 'path',
        prompt: 'Write the path to the name of the second habit.',
        path: 'data[1].name',
        answer: '"Run"',
        check: 'd => d.data[1].name',
      },
      {
        id: 'active',
        kind: 'value',
        prompt: 'How many habits are not archived?',
        answer: '2',
        check: 'd => d.data.filter((h) => !h.archived).length',
      },
      {
        id: 'undefined-streak',
        kind: 'choice',
        prompt: 'The screen shows "Streak: undefined". It reads habit.streakCount. Why?',
        options: [
          'The API sends streak as text',
          'The field is called streak, not streakCount',
          'The streak is null for every habit',
          'The API sent no habits',
        ],
        correct: 1,
        answer: 'undefined',
        check: 'd => d.data[0].streakCount',
      },
      {
        id: 'v2-second-name',
        kind: 'path',
        twist: true,
        prompt: 'v2: write the path to the name of the second habit again.',
        path: 'habits.items[1].name',
        answer: '"Run"',
        check: 'd => d.habits.items[1].name',
      },
    ],
    hints: {
      'second-name': 'Lists count from 0. The habits are in data.',
      active: 'Count the habits whose archived is false.',
      'undefined-streak': 'Look at the field names inside one habit.',
      'v2-second-name': 'Open habits, then items.',
    },
  }),
  makeCase({
    id: 'one-habit',
    tier: 1,
    title: 'One habit, many layers',
    brief: 'The habit detail screen needs the owner, the days and the reminder time. Find them.',
    twist: 'v2 sends the days as one string instead of a list. Your “days” count is run again.',
    request: 'GET /v1/habits/7',
    status: 200,
    payload: {
      id: 7,
      name: 'Read',
      owner: { id: 'u_1', display_name: 'Sam' },
      schedule: { days: ['mon', 'wed', 'fri'], time: null },
      tags: [],
    },
    twistRequest: 'GET /v2/habits/7',
    twistStatus: 200,
    twistPayload: {
      id: 7,
      name: 'Read',
      owner: { id: 'u_1', display_name: 'Sam' },
      schedule: { days: 'mon,wed,fri', time: null },
      tags: [],
    },
    tasks: [
      {
        id: 'owner',
        kind: 'path',
        prompt: 'Write the path to the owner’s display name.',
        path: 'owner.display_name',
        answer: '"Sam"',
        check: 'd => d.owner.display_name',
      },
      {
        id: 'days',
        kind: 'value',
        prompt: 'What does schedule.days.length give?',
        answer: '3',
        check: 'd => d.schedule.days.length',
      },
      {
        id: 'null-time',
        kind: 'choice',
        prompt: 'The reminder says “at null”. Why?',
        options: [
          'The field is misspelt',
          'schedule is missing',
          'No reminder time is set: time is null',
          'The days list is empty',
        ],
        correct: 2,
        answer: 'null',
        check: 'd => d.schedule.time',
      },
      {
        id: 'v2-days',
        kind: 'value',
        twist: true,
        prompt: 'v2: what does schedule.days.length give now?',
        answer: '11',
        check: 'd => d.schedule.days.length',
      },
      {
        id: 'v2-fix',
        kind: 'choice',
        twist: true,
        prompt: 'v2: how do you get the 3 days back?',
        options: [
          'schedule.days.length - 8',
          'schedule.days.split(",")',
          'Ask users to re-enter their days',
          'schedule.days[0]',
        ],
        correct: 1,
        answer: '3',
        check: 'd => d.schedule.days.split(",").length',
      },
    ],
    hints: {
      owner: 'owner is an object: use a dot to go inside it.',
      days: 'Count the items in the list.',
      'null-time': 'Find time inside schedule. What is its value?',
      'v2-days': 'A string’s length counts its characters, commas too.',
      'v2-fix': 'Turn the text back into a list.',
    },
  }),
  makeCase({
    id: 'check-in-links',
    tier: 2,
    title: 'Check-ins point at habits',
    brief: 'The history screen shows each check-in with its habit name. Follow the IDs.',
    twist: 'v2 sends habit_id as text ("2") while habit ids stay numbers. Your join is run again.',
    request: 'GET /v1/history',
    status: 200,
    payload: {
      habits: [
        { id: 1, name: 'Read' },
        { id: 2, name: 'Run' },
      ],
      check_ins: [
        { id: 31, habit_id: 2, day: '2026-11-09' },
        { id: 32, habit_id: 1, day: '2026-11-09' },
        { id: 33, habit_id: 2, day: '2026-11-10' },
      ],
    },
    twistRequest: 'GET /v2/history',
    twistStatus: 200,
    twistPayload: {
      habits: [
        { id: 1, name: 'Read' },
        { id: 2, name: 'Run' },
      ],
      check_ins: [
        { id: 31, habit_id: '2', day: '2026-11-09' },
        { id: 32, habit_id: '1', day: '2026-11-09' },
        { id: 33, habit_id: '2', day: '2026-11-10' },
      ],
    },
    tasks: [
      {
        id: 'which-habit',
        kind: 'value',
        prompt: 'Which habit name does check-in 33 belong to?',
        answer: '"Run"',
        check:
          'd => d.habits.find((h) => h.id === d.check_ins.find((c) => c.id === 33).habit_id).name',
      },
      {
        id: 'run-count',
        kind: 'value',
        prompt: 'How many check-ins does Run have?',
        answer: '2',
        check: 'd => d.check_ins.filter((c) => c.habit_id === 2).length',
      },
      {
        id: 'link-path',
        kind: 'path',
        prompt: 'Write the path to the field that links the first check-in to its habit.',
        path: 'check_ins[0].habit_id',
        answer: '2',
        check: 'd => d.check_ins[0].habit_id',
      },
      {
        id: 'table-column',
        kind: 'choice',
        prompt: 'In a check_ins table, where should the habit’s name live?',
        options: [
          'Copied onto every check-in row',
          'In a users table',
          'Only in the habits table; check-ins keep habit_id',
          'In the day column',
        ],
        correct: 2,
        answer: 'false',
        check: 'd => d.check_ins.some((c) => "name" in c)',
      },
      {
        id: 'v2-join',
        kind: 'choice',
        twist: true,
        prompt: 'v2: the history now shows no habit names. Why?',
        options: [
          'The habits list is empty',
          'The check-ins have no habit_id',
          'The days are in the wrong format',
          '"2" (text) === 2 (number) is false, so no habit matches',
        ],
        correct: 3,
        answer: 'undefined',
        check: 'd => d.habits.find((h) => h.id === d.check_ins[2].habit_id)',
      },
    ],
    hints: {
      'which-habit': 'Find check-in 33, read its habit_id, then find that id in habits.',
      'run-count': 'Run has id 2. Count the check-ins with habit_id 2.',
      'link-path': 'The first check-in is check_ins[0].',
      'table-column': 'Store a fact once; point to it with an id.',
      'v2-join': 'Compare the type of habit_id with the type of id.',
    },
  }),
  makeCase({
    id: 'paged-list',
    tier: 2,
    title: '“You have 2 habits”',
    brief: 'A user with 5 habits sees “You have 2 habits”. The API sends results a page at a time.',
    twist: 'Fetching the next page returns 429: you hit the rate limit.',
    request: 'GET /v1/habits?page=1&per_page=2',
    status: 200,
    payload: {
      items: [
        { id: 1, name: 'Read' },
        { id: 2, name: 'Run' },
      ],
      page: 1,
      per_page: 2,
      total: 5,
      next: '/v1/habits?page=2&per_page=2',
    },
    twistRequest: 'GET /v1/habits?page=2&per_page=2',
    twistStatus: 429,
    twistPayload: {
      error: { code: 'rate_limited', message: 'Too many requests', retry_after: 30 },
    },
    tasks: [
      {
        id: 'count-bug',
        kind: 'choice',
        prompt: 'Why does the screen say “You have 2 habits”?',
        options: [
          'It counts items on this page, not total',
          'The API lost 3 habits',
          'per_page should be 5',
          'The user archived 3 habits',
        ],
        correct: 0,
        answer: '5',
        check: 'd => d.total',
      },
      {
        id: 'pages',
        kind: 'value',
        prompt: 'How many pages hold all the habits?',
        answer: '3',
        check: 'd => Math.ceil(d.total / d.per_page)',
      },
      {
        id: 'next-path',
        kind: 'path',
        prompt: 'Write the path to the link for the next page.',
        path: 'next',
        answer: '"/v1/habits?page=2&per_page=2"',
        check: 'd => d.next',
      },
      {
        id: 'v2-wait',
        kind: 'path',
        twist: true,
        prompt: '429: write the path to how many seconds to wait.',
        path: 'error.retry_after',
        answer: '30',
        check: 'd => d.error.retry_after',
      },
      {
        id: 'v2-action',
        kind: 'choice',
        twist: true,
        prompt: '429: what should the app do?',
        options: [
          'Retry at once, in a loop, until it works',
          'Show “You have 2 habits”',
          'Wait 30 seconds, then retry once and show a clear message meanwhile',
          'Ask the user for a new API key',
        ],
        correct: 2,
        answer: '"rate_limited"',
        check: 'd => d.error.code',
      },
    ],
    hints: {
      'count-bug': 'Compare items.length with total.',
      pages: '5 habits, 2 per page: the last page is not full.',
      'next-path': 'It is a top-level field.',
      'v2-wait': 'Look inside error.',
      'v2-action': 'Hammering a rate-limited API keeps you blocked longer.',
    },
  }),
  makeCase({
    id: 'missing-and-null',
    tier: 3,
    title: 'The crash on user 2',
    brief: 'The account list crashes for some users. Their data is not all there.',
    twist:
      'Support asks you to paste the full v2 response into a public chat. v2 now includes a token field.',
    request: 'GET /v1/users',
    status: 200,
    payload: {
      users: [
        { id: 'u_1', name: 'Sam', email: 'sam@example.com', plan: { tier: 'pro' } },
        { id: 'u_2', name: 'Ana', email: null, plan: null },
        { id: 'u_3', name: 'Bo' },
      ],
    },
    twistRequest: 'GET /v2/users',
    twistStatus: 200,
    twistPayload: {
      users: [
        {
          id: 'u_1',
          name: 'Sam',
          email: 'sam@example.com',
          plan: { tier: 'pro' },
          api_token: '<example-token>',
        },
      ],
    },
    tasks: [
      {
        id: 'with-email',
        kind: 'value',
        prompt: 'How many users have an email?',
        answer: '1',
        check: 'd => d.users.filter((u) => u.email).length',
      },
      {
        id: 'null-vs-missing',
        kind: 'value',
        prompt: 'What does users[2].email give? (users[1].email gives null.)',
        answer: 'undefined',
        check: 'd => d.users[2].email',
      },
      {
        id: 'tier-path',
        kind: 'path',
        prompt: 'Write the path to Sam’s plan tier.',
        path: 'users[0].plan.tier',
        answer: '"pro"',
        check: 'd => d.users[0].plan.tier',
      },
      {
        id: 'crash',
        kind: 'choice',
        prompt: 'user.plan.tier crashes for Ana. What does the screen need?',
        options: [
          'Delete users without a plan',
          'Read plan.tier only when plan exists, and show “Free” otherwise',
          'Retry the request',
          'Give every user the pro tier',
        ],
        correct: 1,
        answer: 'null',
        check: 'd => d.users[1].plan',
      },
      {
        id: 'v2-share',
        kind: 'choice',
        twist: true,
        prompt: 'v2: what do you share in the public chat?',
        options: [
          'The full response, it is only test data',
          'A screenshot of the response',
          'The response with only the token deleted',
          'The field names and shape, with placeholder values',
        ],
        correct: 3,
        answer: '"id,name,email,plan,api_token"',
        check: 'd => Object.keys(d.users[0]).join(",")',
      },
    ],
  }),
  makeCase({
    id: 'money-and-time',
    tier: 3,
    title: 'Totals that look wrong',
    brief:
      'The orders screen shows a strange total, and one order is on the wrong day for a user in New York.',
    twist:
      'v2 sends totals as whole cents (1990) instead of text ("19.90"). Your total is run again.',
    request: 'GET /v1/orders',
    status: 200,
    payload: {
      orders: [
        { id: 'o1', total: '19.90', currency: 'EUR', created: '2026-11-30T23:30:00Z' },
        { id: 'o2', total: '5.10', currency: 'EUR', created: '2026-12-01T00:15:00Z' },
      ],
    },
    twistRequest: 'GET /v2/orders',
    twistStatus: 200,
    twistPayload: {
      orders: [
        { id: 'o1', total: 1990, currency: 'EUR', created: '2026-11-30T23:30:00Z' },
        { id: 'o2', total: 510, currency: 'EUR', created: '2026-12-01T00:15:00Z' },
      ],
    },
    tasks: [
      {
        id: 'plus',
        kind: 'value',
        prompt: 'What does orders[0].total + orders[1].total give?',
        answer: '"19.905.10"',
        check: 'd => d.orders[0].total + d.orders[1].total',
      },
      {
        id: 'cents',
        kind: 'value',
        prompt: 'What is the real total in cents, as a number?',
        answer: '2500',
        check: 'd => d.orders.reduce((sum, o) => sum + Math.round(Number(o.total) * 100), 0)',
      },
      {
        id: 'timezone',
        kind: 'choice',
        prompt: 'Order o2 shows as 30 November for a user in New York. Why?',
        options: [
          'The API sent the wrong date',
          'The time is in UTC (the Z); New York is hours behind',
          'The order was refunded',
          'Dates cannot be stored as text',
        ],
        correct: 1,
        answer: 'true',
        check: 'd => d.orders[1].created.endsWith("Z")',
      },
      {
        id: 'v2-total-path',
        kind: 'path',
        twist: true,
        prompt: 'v2: write the path to the first order’s total.',
        path: 'orders[0].total',
        answer: '1990',
        check: 'd => d.orders[0].total',
      },
      {
        id: 'v2-display',
        kind: 'choice',
        twist: true,
        prompt: 'v2: the screen now shows €1990.00. What is the fix?',
        options: [
          'Divide by 100 before showing it',
          'Ask the API to go back to v1',
          'Multiply by 100',
          'Show the total without decimals',
        ],
        correct: 0,
        answer: '19.9',
        check: 'd => d.orders[0].total / 100',
      },
    ],
  }),
];
