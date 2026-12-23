import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Test Bench cases (Week 5 Day 11, "Writing and running real automated tests"). Each case is one
 * small function on a fictional project and the rule it must follow. The learner picks tests from
 * the rule alone, runs them on an agent's code, reads the failure, fixes the right side, breaks
 * the code on purpose and judges tests the agent wrote.
 *
 * What a run prints is never made up: `fails` says which tests fail on a version of the code and
 * what they receive, and test-bench-cases.test.ts runs every version to prove it.
 */

/** How many tests go into a suite. */
export const SUITE_SIZE = 5;
/** The expected result of a test that wants the code to refuse. */
export const AN_ERROR = 'an error';

/** One possible test: a call, and the result the rule asks for. */
export interface Probe {
  readonly id: string;
  /** The test's name: a sentence that says the behaviour. */
  readonly name: string;
  readonly call: string;
  readonly expect: string;
  readonly options: readonly string[];
  readonly why: string;
}

/** Test id → what the code returned instead. Tests that are not listed pass. */
export type Fails = Readonly<Record<string, string>>;

/** One changed line, and what it does to the tests. */
export interface Edit {
  readonly was: string;
  readonly now: string;
  readonly fails: Fails;
}

export interface Break extends Edit {
  readonly id: string;
  /** What the break does, in words. */
  readonly what: string;
}

export interface Fix {
  readonly text: string;
  readonly why: string;
  /** A new line of code with its effect, or a change to the failing test. */
  readonly change: { readonly now: string; readonly fails: Fails } | 'flip' | 'skip';
}

export interface AgentTest {
  readonly id: string;
  readonly code: readonly string[];
  readonly keep: boolean;
  readonly why: string;
}

export interface BenchCase extends LabCase {
  readonly project: string;
  readonly file: string;
  readonly fn: string;
  readonly rule: string;
  /** The code as it should be. */
  readonly source: readonly string[];
  readonly bug: Edit;
  readonly probes: readonly Probe[];
  readonly read: { readonly options: readonly string[]; readonly right: number };
  readonly fixes: readonly Fix[];
  readonly bestFix: number;
  readonly breaks: readonly Break[];
  readonly agentTests: readonly AgentTest[];
  /** The behaviour the learner writes a test for. */
  readonly ask: string;
  readonly model: readonly string[];
}

const quote = (text: string) => (text.includes("'") ? `"${text}"` : `'${text}'`);

/** The assertion of a test, as it stands in the test file. */
export const assertion = (probe: Probe, expected = probe.expect): string =>
  expected === AN_ERROR
    ? `expect(() => ${probe.call}).toThrow();`
    : `expect(${probe.call}).${expected.startsWith('[') ? 'toEqual' : 'toBe'}(${expected});`;

export const testFile = (item: BenchCase) => item.file.replace('.js', '.test.js');

/** A test in the file: three lines, then an empty one. The first starts on line 5, so its check is on line 6. */
export const testLines = (probe: Probe, expected?: string): string[] => [
  `it(${quote(probe.name)}, () => {`,
  `  ${assertion(probe, expected)}`,
  '});',
];

export const caught = (suite: readonly Probe[], fails: Fails): Probe[] =>
  suite.filter(({ id }) => fails[id] !== undefined);

/** The learner's tests in file order, plus the teammate's test if the suite missed the bug. */
export const suiteOf = (item: BenchCase, picked: Readonly<Record<string, number>>) => {
  const own = item.probes.filter(({ id }) => picked[id] !== undefined);
  const missed = !caught(own, item.bug.fails).length;
  const extra = missed ? caught(item.probes, item.bug.fails)[0] : undefined;
  return { own, extra, all: extra ? [...own, extra] : own };
};

/** What the test runner prints for this suite on a version of the code. */
export const report = (
  item: BenchCase,
  suite: readonly Probe[],
  fails: Fails,
  skipped = 0,
): string[] => {
  const failing = caught(suite, fails);
  const file = testFile(item);
  const passed = suite.length - failing.length - skipped;
  const total = `${suite.length} tests`;
  return [
    failing.length
      ? `✗ ${file} (${total} | ${failing.length} failed)`
      : `✓ ${file} (${total}${skipped ? ` | ${skipped} skipped` : ''})`,
    ...failing.flatMap((probe) => {
      const got = fails[probe.id]!;
      const line = 6 + suite.indexOf(probe) * 4;
      const at = `    ❯ ${file}:${line}:${assertion(probe).lastIndexOf(').to') + 7}`;
      const head = `  ✗ ${item.fn} > ${probe.name}`;
      if (/^\w*Error: /.test(got)) return [head, `    ${got}`, at];
      if (probe.expect === AN_ERROR)
        return [
          head,
          '    AssertionError: expected function to throw an error',
          `    - Expected   an error`,
          `    + Received   ${got}`,
          at,
        ];
      return [
        head,
        `    AssertionError: expected ${got} to ${probe.expect.startsWith('[') ? 'deeply equal' : 'be'} ${probe.expect}`,
        `    - Expected   ${probe.expect}`,
        `    + Received   ${got}`,
        at,
      ];
    }),
    `Tests  ${[
      failing.length && `${failing.length} failed`,
      passed && `${passed} passed`,
      skipped && `${skipped} skipped`,
    ]
      .filter(Boolean)
      .join(' | ')} (${suite.length})`,
  ];
};

type Trio<T> = readonly [T, T, T];

interface CaseDraft extends Omit<
  BenchCase,
  'answerKey' | 'twist' | 'read' | 'fixes' | 'bestFix' | 'breaks' | 'agentTests'
> {
  /** The right answer comes first in both. */
  readonly read: Trio<string>;
  readonly fixes: Trio<Fix>;
  readonly breaks: Trio<Break>;
  readonly agentTests: Trio<AgentTest>;
}

const YES_NO = ['true', 'false'];

const probe = (
  id: string,
  name: string,
  call: string,
  expect: string,
  why: string,
  options: readonly string[] = YES_NO,
): Probe => ({ id, name, call, expect, why, options });

const bench = (draft: CaseDraft): BenchCase => {
  const read = placeAnswer(draft.read, 0, draft.id, 'read');
  const fixes = placeAnswer(draft.fixes, 0, draft.id, 'fix');
  const nameOf = (id: string) => draft.probes.find((p) => p.id === id)!.name;
  const catchers = (edit: Edit) =>
    Object.keys(edit.fails)
      .map((id) => `“${nameOf(id)}”`)
      .join(' or ');
  return {
    ...draft,
    read: { options: read.options, right: read.answer },
    fixes: fixes.options,
    bestFix: fixes.answer,
    twist:
      'The agent added tests of its own: “More tests, more safety!” Keep only the ones that could catch a real bug.',
    answerKey: [
      `Rule for ${draft.fn}: ${draft.rule}`,
      'Expected results:',
      ...draft.probes.map((p) => `- ${p.name}: ${p.call} → ${p.expect}`),
      `The agent’s bug: \`${draft.bug.now.trim()}\` instead of \`${draft.bug.was.trim()}\`. A strong suite catches it with ${catchers(draft.bug)}.`,
      `Reading the failure: ${draft.read[0]}`,
      `Best fix: ${draft.fixes[0].text}. ${draft.fixes[0].why}`,
      'Breaking the code on purpose, and the tests that fail (if none of these is in the learner’s suite, “None of my tests” is right):',
      ...draft.breaks.map((b) => `- \`${b.now.trim()}\`: ${b.what} Caught by ${catchers(b)}.`),
      'The agent’s tests:',
      ...draft.agentTests.map((t) => `- ${t.code[0]} → ${t.keep ? 'KEEP' : 'REJECT'}. ${t.why}`),
      `The learner writes a test for: ${draft.ask} A good one has a name that says the behaviour, calls ${draft.fn} with the right values and has an assertion that fails if the behaviour breaks. For example:`,
      ...draft.model,
    ].join('\n'),
  };
};

const FLIP = (why: string): Fix => ({
  text: 'Change the test: expect what the code returned',
  why,
  change: 'flip',
});
const SKIP = (why: string): Fix => ({
  text: 'Mark the failing test with `it.skip` for now',
  why,
  change: 'skip',
});

const LISTS = ["['milk']", "['milk', 'eggs']", "['eggs']"];

export const BENCH_CASES: readonly BenchCase[] = [
  bench({
    id: 'club-age',
    tier: 1,
    title: 'Youth club: who can join',
    brief:
      'An agent is writing the age check for a youth club’s sign-up page. You write the tests first, from the rule.',
    project: 'youth-club',
    file: 'src/join.js',
    fn: 'canJoin',
    rule: 'Members are 12 to 17 years old. An age is a whole number; anything else is turned away.',
    source: [
      'export function canJoin(age) {',
      '  if (!Number.isInteger(age)) return false;',
      '  return age >= 12 && age <= 17;',
      '}',
    ],
    bug: {
      was: '  return age >= 12 && age <= 17;',
      now: '  return age >= 12 && age <= 18;',
      fails: { above: 'true' },
    },
    probes: [
      probe('middle', 'lets in a 14-year-old', 'canJoin(14)', 'true', '14 is inside 12 to 17.'),
      probe(
        'low',
        'lets in the youngest age, 12',
        'canJoin(12)',
        'true',
        '12 is the lowest age that is allowed.',
      ),
      probe('middle2', 'lets in a 15-year-old', 'canJoin(15)', 'true', '15 is inside 12 to 17.'),
      probe(
        'above',
        'turns away an 18-year-old',
        'canJoin(18)',
        'false',
        'The last age allowed is 17, so 18 is just over the edge.',
      ),
      probe(
        'half',
        'turns away an age of 13.5',
        'canJoin(13.5)',
        'false',
        'The rule says whole numbers only.',
      ),
      probe(
        'below',
        'turns away an 11-year-old',
        'canJoin(11)',
        'false',
        '11 is just under the lowest age.',
      ),
      probe(
        'high',
        'lets in the oldest age, 17',
        'canJoin(17)',
        'true',
        '17 is the highest age that is allowed.',
      ),
      probe(
        'text',
        'turns away an age typed as a word',
        "canJoin('fourteen')",
        'false',
        'A word is not a whole number.',
      ),
    ],
    read: [
      'The code lets in an 18-year-old, but the rule stops at 17.',
      'The code turns away an 18-year-old who may join.',
      'The test is wrong: 18 belongs to 12 to 17.',
    ],
    fixes: [
      {
        text: 'Change the code: the highest age is 17',
        why: 'The rule is clear, the test follows it, so the code changes.',
        change: { now: '  return age >= 12 && age <= 17;', fails: {} },
      },
      {
        text: 'Change the code: use `>` and `<` at both ends',
        why: '18 is out now, but so is 12: the lower edge broke.',
        change: { now: '  return age > 12 && age < 18;', fails: { low: 'false' } },
      },
      FLIP('The run turns green while 18-year-olds still get in. The test now protects the bug.'),
    ],
    breaks: [
      {
        id: 'low',
        what: 'The youngest members, aged 12, are turned away.',
        was: '  return age >= 12 && age <= 17;',
        now: '  return age > 12 && age <= 17;',
        fails: { low: 'false' },
      },
      {
        id: 'high',
        what: 'The oldest members, aged 17, are turned away.',
        was: '  return age >= 12 && age <= 17;',
        now: '  return age >= 12 && age < 17;',
        fails: { high: 'false' },
      },
      {
        id: 'whole',
        what: 'Ages that are not whole numbers get through.',
        was: '  if (!Number.isInteger(age)) return false;',
        now: "  if (typeof age !== 'number') return false;",
        fails: { half: 'true' },
      },
    ],
    agentTests: [
      {
        id: 'none',
        code: ["it('checks an 18-year-old', () => {", '  canJoin(18);', '});'],
        keep: false,
        why: 'It calls the code but has no `expect`, so it passes whatever comes back.',
      },
      {
        id: 'zero',
        code: ["it('turns away an age of 0', () => {", '  expect(canJoin(0)).toBe(false);', '});'],
        keep: true,
        why: 'It checks a real result that follows from the rule, and it can fail.',
      },
      {
        id: 'true',
        code: ["it('works', () => {", '  expect(true).toBe(true);', '});'],
        keep: false,
        why: 'It never calls `canJoin`, and `true` is always `true`.',
      },
    ],
    ask: 'When the age is missing (`undefined`), the person is turned away.',
    model: [
      "it('turns away a missing age', () => {",
      '  expect(canJoin(undefined)).toBe(false);',
      '});',
    ],
  }),
  bench({
    id: 'shopping-list',
    tier: 1,
    title: 'Shopping list: add an item',
    brief:
      'An agent is writing the function that adds an item to a shared shopping list. You write the tests first, from the rule.',
    project: 'shopping-list',
    file: 'src/add-item.js',
    fn: 'addItem',
    rule: 'Add the item to the end of the list, without spaces around it. An empty name, or one with only spaces, adds nothing. An item that is already there is not added again, even if it is typed in capitals.',
    source: [
      'export function addItem(list, name) {',
      '  const item = name.trim();',
      "  if (item === '') return list;",
      '  const known = list.some((x) => x.toLowerCase() === item.toLowerCase());',
      '  return known ? list : [...list, item];',
      '}',
    ],
    bug: {
      was: "  if (item === '') return list;",
      now: "  if (name === '') return list;",
      fails: { spaces: "['milk', '']" },
    },
    probes: [
      probe(
        'add',
        'adds a new item at the end',
        "addItem(['milk'], 'eggs')",
        "['milk', 'eggs']",
        'The old item stays and the new one comes last.',
        LISTS,
      ),
      probe(
        'spaces',
        'adds nothing for a name of only spaces',
        "addItem(['milk'], '   ')",
        "['milk']",
        'Only spaces counts as an empty name.',
        ["['milk', '   ']", "['milk']", "['milk', '']"],
      ),
      probe(
        'add2',
        'adds bread to the list',
        "addItem(['milk'], 'bread')",
        "['milk', 'bread']",
        'The same behaviour as adding eggs.',
        ["['milk']", "['milk', 'bread']", "['bread']"],
      ),
      probe(
        'first',
        'adds the first item to an empty list',
        "addItem([], 'milk')",
        "['milk']",
        'An empty list is a normal place to start.',
        ['[]', "['milk']"],
      ),
      probe(
        'empty',
        'adds nothing for an empty name',
        "addItem(['milk'], '')",
        "['milk']",
        'An empty name adds nothing.',
        ["['milk']", "['milk', '']"],
      ),
      probe(
        'trim',
        'removes the spaces around a name',
        "addItem(['milk'], ' eggs ')",
        "['milk', 'eggs']",
        'The item is stored without the spaces around it.',
        ["['milk', ' eggs ']", "['milk', 'eggs']", "['milk']"],
      ),
      probe(
        'same',
        'does not add milk twice',
        "addItem(['milk'], 'milk')",
        "['milk']",
        'It is already on the list.',
        ["['milk', 'milk']", "['milk']"],
      ),
      probe(
        'caps',
        'does not add Milk when milk is there',
        "addItem(['milk'], 'Milk')",
        "['milk']",
        'Capitals do not make it a different item.',
        ["['milk']", "['milk', 'Milk']", "['Milk']"],
      ),
    ],
    read: [
      'The code added an empty item when the name was only spaces.',
      'The code removed milk from the list.',
      'The test is wrong: a name of only spaces should be added.',
    ],
    fixes: [
      {
        text: 'Change the code: check the name after the spaces are removed',
        why: '`item` is the name without spaces around it, so “only spaces” becomes empty.',
        change: { now: "  if (item === '') return list;", fails: {} },
      },
      {
        text: 'Change the code: refuse names shorter than 2 characters',
        why: 'Three spaces are three characters, so the empty item still gets in.',
        change: {
          now: '  if (name.length < 2) return list;',
          fails: { spaces: "['milk', '']" },
        },
      },
      FLIP('The run turns green, and empty items stay on everyone’s list.'),
    ],
    breaks: [
      {
        id: 'trim',
        what: 'Spaces around a name are stored, and a name of only spaces is added.',
        was: '  const item = name.trim();',
        now: '  const item = name;',
        fails: { spaces: "['milk', '   ']", trim: "['milk', ' eggs ']" },
      },
      {
        id: 'caps',
        what: 'The same item in capitals is added again.',
        was: '  const known = list.some((x) => x.toLowerCase() === item.toLowerCase());',
        now: '  const known = list.includes(item);',
        fails: { caps: "['milk', 'Milk']" },
      },
      {
        id: 'replace',
        what: 'A new item replaces the whole list.',
        was: '  return known ? list : [...list, item];',
        now: '  return known ? list : [item];',
        fails: { add: "['eggs']", add2: "['bread']", trim: "['eggs']" },
      },
    ],
    agentTests: [
      {
        id: 'two',
        code: [
          "it('keeps every item that was there', () => {",
          "  expect(addItem(['milk', 'tea'], 'eggs')).toEqual(['milk', 'tea', 'eggs']);",
          '});',
        ],
        keep: true,
        why: 'The expected list comes from the rule, and a lost item makes it fail.',
      },
      {
        id: 'skip',
        code: [
          "it.skip('ignores a name of only spaces', () => {",
          "  expect(addItem(['milk'], '   ')).toEqual(['milk']);",
          '});',
        ],
        keep: false,
        why: 'The check is fine, but `.skip` means it never runs.',
      },
      {
        id: 'self',
        code: [
          "it('adds eggs', () => {",
          "  const result = addItem(['milk'], 'eggs');",
          '  expect(result).toEqual(result);',
          '});',
        ],
        keep: false,
        why: 'It compares the result with itself, so it passes even when the result is wrong.',
      },
    ],
    ask: 'When tea is on the list and someone types “TEA”, it is not added again.',
    model: [
      "it('does not add TEA when tea is on the list', () => {",
      "  expect(addItem(['tea'], 'TEA')).toEqual(['tea']);",
      '});',
    ],
  }),
  bench({
    id: 'parking-price',
    tier: 2,
    title: 'Car park: the price of a stay',
    brief:
      'An agent is writing the price for a small car park. Money rules have many edges, so the tests come first.',
    project: 'car-park',
    file: 'src/price.js',
    fn: 'parkingPrice',
    rule: 'Up to 30 minutes is free. A longer stay costs €2 for every hour that has started, counted from arrival. The price is never more than €12.',
    source: [
      'export function parkingPrice(minutes) {',
      '  if (minutes <= 30) return 0;',
      '  const hours = Math.ceil(minutes / 60);',
      '  return Math.min(hours * 2, 12);',
      '}',
    ],
    bug: {
      was: '  const hours = Math.ceil(minutes / 60);',
      now: '  const hours = Math.round(minutes / 60);',
      fails: { next: '2' },
    },
    probes: [
      probe('short', 'is free for 15 minutes', 'parkingPrice(15)', '0', '15 is well under 30.', [
        '0',
        '2',
      ]),
      probe(
        'half',
        'charges two hours for 90 minutes',
        'parkingPrice(90)',
        '4',
        'The second hour has started, so two hours are charged.',
        ['2', '3', '4'],
      ),
      probe(
        'limit',
        'is still free at exactly 30 minutes',
        'parkingPrice(30)',
        '0',
        'Up to 30 includes 30.',
        ['0', '1', '2'],
      ),
      probe(
        'next',
        'charges a second hour from minute 61',
        'parkingPrice(61)',
        '4',
        'One minute into the second hour, that hour has started.',
        ['2', '4', '6'],
      ),
      probe(
        'over',
        'charges one hour from minute 31',
        'parkingPrice(31)',
        '2',
        'The free time is over and the first hour has started.',
        ['0', '1', '2'],
      ),
      probe(
        'long',
        'stops at the maximum for 10 hours',
        'parkingPrice(600)',
        '12',
        '10 hours would be €20, and the most anyone pays is €12.',
        ['12', '20', '24'],
      ),
      probe(
        'two',
        'charges two hours for 120 minutes',
        'parkingPrice(120)',
        '4',
        'The third hour has not started yet.',
        ['4', '6'],
      ),
      probe(
        'hour',
        'charges one hour for exactly 60 minutes',
        'parkingPrice(60)',
        '2',
        'The second hour has not started yet.',
        ['2', '4'],
      ),
    ],
    read: [
      'One minute into the second hour, the code still charges for one hour.',
      'The code charges for an hour that has not started.',
      'The test is wrong: 61 minutes is closer to one hour, so €2 is right.',
    ],
    fixes: [
      {
        text: 'Change the code: always round the hours up',
        why: '“Every hour that has started” means rounding up, never to the nearest hour.',
        change: { now: '  const hours = Math.ceil(minutes / 60);', fails: {} },
      },
      {
        text: 'Change the code: add half an hour, then round up',
        why: '61 minutes is right now, but 31, 60 and 120 minutes cost too much.',
        change: {
          now: '  const hours = Math.ceil(minutes / 60 + 0.5);',
          fails: { over: '4', hour: '4', two: '6' },
        },
      },
      SKIP('The run says passed, and the car park loses money on every short second hour.'),
    ],
    breaks: [
      {
        id: 'free',
        what: 'A stay of exactly 30 minutes is no longer free.',
        was: '  if (minutes <= 30) return 0;',
        now: '  if (minutes < 30) return 0;',
        fails: { limit: '2' },
      },
      {
        id: 'floor',
        what: 'A full hour is charged as if the next one had started.',
        was: '  const hours = Math.ceil(minutes / 60);',
        now: '  const hours = Math.floor(minutes / 60) + 1;',
        fails: { hour: '4', two: '6' },
      },
      {
        id: 'max',
        what: 'The €12 maximum is gone.',
        was: '  return Math.min(hours * 2, 12);',
        now: '  return hours * 2;',
        fails: { long: '20' },
      },
    ],
    agentTests: [
      {
        id: 'fake',
        code: [
          "it('charges €2 for 45 minutes', () => {",
          '  const parkingPrice = () => 2;',
          '  expect(parkingPrice(45)).toBe(2);',
          '});',
        ],
        keep: false,
        why: 'It tests a fake it made itself. The real `parkingPrice` never runs.',
      },
      {
        id: 'only',
        code: [
          "it.only('is free for 10 minutes', () => {",
          '  expect(parkingPrice(10)).toBe(0);',
          '});',
        ],
        keep: false,
        why: '`.only` switches off every other test in the file.',
      },
      {
        id: 'third',
        code: [
          "it('charges a third hour from minute 121', () => {",
          '  expect(parkingPrice(121)).toBe(6);',
          '});',
        ],
        keep: true,
        why: 'It checks the start of the third hour, with a price that follows from the rule.',
      },
    ],
    ask: 'A stay of 7 hours (420 minutes) costs the maximum of €12.',
    model: [
      "it('stops at the maximum of 12 for 7 hours', () => {",
      '  expect(parkingPrice(420)).toBe(12);',
      '});',
    ],
  }),
  bench({
    id: 'room-overlap',
    tier: 2,
    title: 'Music rooms: double bookings',
    brief:
      'An agent is writing the check that stops two bands from booking the same room. The hours are simple; the order is not.',
    project: 'music-rooms',
    file: 'src/overlap.js',
    fn: 'overlaps',
    rule: 'A booking is [start hour, end hour]. Two bookings overlap when they share any time, whichever is given first. One may start at the hour the other ends: that is not an overlap.',
    source: [
      'export function overlaps([startA, endA], [startB, endB]) {',
      '  return startA < endB && startB < endA;',
      '}',
    ],
    bug: {
      was: '  return startA < endB && startB < endA;',
      now: '  return startA <= endB && startB < endA;',
      fails: { touchB: 'true' },
    },
    probes: [
      probe(
        'partA',
        'sees 9 to 11 and 10 to 12 as an overlap',
        'overlaps([9, 11], [10, 12])',
        'true',
        'Both want the room from 10 to 11.',
      ),
      probe(
        'apartA',
        'allows a morning, then an afternoon booking',
        'overlaps([9, 10], [14, 15])',
        'false',
        'They are hours apart.',
      ),
      probe(
        'touchA',
        'allows a booking that starts when the first ends',
        'overlaps([9, 10], [10, 11])',
        'false',
        'One ends at 10 and the other starts at 10: no shared time.',
      ),
      probe(
        'same',
        'sees the same hour twice as an overlap',
        'overlaps([9, 10], [9, 10])',
        'true',
        'They want exactly the same hour.',
      ),
      probe(
        'partB',
        'sees an overlap when the later one is given first',
        'overlaps([10, 12], [9, 11])',
        'true',
        'The order they are given in does not matter.',
      ),
      probe(
        'inside',
        'sees a short booking inside a long one',
        'overlaps([9, 12], [10, 11])',
        'true',
        'The short one lies fully inside the long one.',
      ),
      probe(
        'touchB',
        'allows a booking that ends when the first starts',
        'overlaps([10, 11], [9, 10])',
        'false',
        'Back to back again, now with the later one first.',
      ),
      probe(
        'apartB',
        'allows an afternoon, then a morning booking',
        'overlaps([14, 15], [9, 10])',
        'false',
        'They are hours apart.',
      ),
    ],
    read: [
      'The code calls two bookings that only touch an overlap, when the later one is given first.',
      'The code misses an overlap when the later booking is given first.',
      'The test is wrong: bookings that touch at 10 share that hour.',
    ],
    fixes: [
      {
        text: 'Change the code: the start must be before the end, not equal to it',
        why: 'Both sides now use `<`, so bookings that only touch are fine in either order.',
        change: { now: '  return startA < endB && startB < endA;', fails: {} },
      },
      {
        text: 'Change the code: keep an hour free after the first booking',
        why: 'Touching bookings pass, but real overlaps are now missed.',
        change: {
          now: '  return startA < endB && startB < endA - 1;',
          fails: { partA: 'false', same: 'false' },
        },
      },
      FLIP('The run turns green, and bands can no longer book the hour before another one.'),
    ],
    breaks: [
      {
        id: 'touch',
        what: 'A booking may no longer start when the first one ends.',
        was: '  return startA < endB && startB < endA;',
        now: '  return startA < endB && startB <= endA;',
        fails: { touchA: 'true' },
      },
      {
        id: 'order',
        what: 'An overlap is missed when the later booking is given first.',
        was: '  return startA < endB && startB < endA;',
        now: '  return startA <= startB && startB < endA;',
        fails: { partB: 'false' },
      },
      {
        id: 'half',
        what: 'Half of the check is gone, so any later booking counts as an overlap.',
        was: '  return startA < endB && startB < endA;',
        now: '  return startA < endB;',
        fails: { touchA: 'true', apartA: 'true' },
      },
    ],
    agentTests: [
      {
        id: 'defined',
        code: [
          "it('gives an answer', () => {",
          '  expect(overlaps([9, 10], [9, 10])).toBeDefined();',
          '});',
        ],
        keep: false,
        why: 'Both `true` and `false` are defined, so a wrong answer passes too.',
      },
      {
        id: 'evening',
        code: [
          "it('sees an overlap of one hour in the evening', () => {",
          '  expect(overlaps([18, 21], [20, 22])).toBe(true);',
          '});',
        ],
        keep: true,
        why: 'It checks a real overlap, from 20 to 21, and it can fail.',
      },
      {
        id: 'wrong',
        code: [
          "it('handles bookings back to back', () => {",
          '  expect(overlaps([13, 14], [12, 13])).toBe(true);',
          '});',
        ],
        keep: false,
        why: 'It expects the opposite of the rule: bookings that only touch do not overlap.',
      },
    ],
    ask: 'A booking from 9 to 12 and one from 10 to 11 overlap, also when the short one is given first.',
    model: [
      "it('sees a long booking around a short one given first', () => {",
      '  expect(overlaps([10, 11], [9, 12])).toBe(true);',
      '});',
    ],
  }),
  bench({
    id: 'reading-streak',
    tier: 3,
    title: 'Reading app: days in a row',
    brief:
      'An agent is writing the streak counter of a reading app. It looks right at a glance, and people get upset when a streak is lost.',
    project: 'reading-app',
    file: 'src/streak.js',
    fn: 'streak',
    rule: 'Count the days in a row on which someone read, up to today. Today is not over: if it is not in the list yet, count back from yesterday. The days are numbers, in any order.',
    source: [
      'export function streak(days, today) {',
      '  let day = days.includes(today) ? today : today - 1;',
      '  let count = 0;',
      '  while (days.includes(day)) {',
      '    count += 1;',
      '    day -= 1;',
      '  }',
      '  return count;',
      '}',
    ],
    bug: {
      was: '  let day = days.includes(today) ? today : today - 1;',
      now: '  let day = today;',
      fails: { notYet: '0' },
    },
    probes: [
      probe(
        'three',
        'counts three days up to today',
        'streak([3, 4, 5], 5)',
        '3',
        'Days 3, 4 and 5 are in a row, and today is 5.',
        ['2', '3', '5'],
      ),
      probe(
        'none',
        'is 0 when nobody has read yet',
        'streak([], 5)',
        '0',
        'There are no days to count.',
        ['0', '1'],
      ),
      probe(
        'order',
        'counts days that are not in order',
        'streak([5, 3, 4], 5)',
        '3',
        'The rule says the days can come in any order.',
        ['0', '1', '3'],
      ),
      probe(
        'long',
        'counts five days up to today',
        'streak([1, 2, 3, 4, 5], 5)',
        '5',
        'All five days are in a row.',
        ['4', '5'],
      ),
      probe(
        'notYet',
        'keeps the streak while today is not over',
        'streak([3, 4], 5)',
        '2',
        'Today is still open, so the count starts at yesterday, day 4.',
        ['0', '2', '3'],
      ),
      probe(
        'gap',
        'starts again after a missed day',
        'streak([1, 2, 4, 5], 5)',
        '2',
        'Day 3 was missed, so only days 4 and 5 count.',
        ['2', '4', '5'],
      ),
      probe(
        'one',
        'is 1 after reading only today',
        'streak([5], 5)',
        '1',
        'One day is a streak of one.',
        ['0', '1'],
      ),
      probe(
        'old',
        'is 0 when the last day was too long ago',
        'streak([1, 2], 5)',
        '0',
        'Days 3 and 4 were missed, so the old streak is over.',
        ['0', '1', '2'],
      ),
    ],
    read: [
      'The streak drops to 0 while today is still going on.',
      'The streak keeps counting after a day was missed.',
      'The test is wrong: without reading today, the streak is 0.',
    ],
    fixes: [
      {
        text: 'Change the code: start at yesterday only if today is not in the list',
        why: 'It handles both situations in the rule: today done, and today still open.',
        change: { now: '  let day = days.includes(today) ? today : today - 1;', fails: {} },
      },
      {
        text: 'Change the code: always start counting at yesterday',
        why: 'The open day is right now, but a day read today no longer counts.',
        change: {
          now: '  let day = today - 1;',
          fails: { three: '2', order: '2', long: '4', gap: '1', one: '0' },
        },
      },
      FLIP('The run turns green, and every morning all streaks show 0.'),
    ],
    breaks: [
      {
        id: 'last',
        what: 'An old streak never ends: counting starts at the last day read, whenever it was.',
        was: '  let day = days.includes(today) ? today : today - 1;',
        now: '  let day = Math.max(0, ...days);',
        fails: { old: '2' },
      },
      {
        id: 'sorted',
        what: 'It only works when the days are in order.',
        was: '  while (days.includes(day)) {',
        now: '  while (days[days.length - 1 - count] === day) {',
        fails: { order: '0' },
      },
      {
        id: 'all',
        what: 'It counts every day ever read, also before a missed day.',
        was: '  return count;',
        now: '  return days.length;',
        fails: { gap: '4', old: '2' },
      },
    ],
    agentTests: [
      {
        id: 'restart',
        code: [
          "it('is 1 on the day after a break', () => {",
          '  expect(streak([1, 2, 3, 5], 5)).toBe(1);',
          '});',
        ],
        keep: true,
        why: 'Day 4 was missed, so 1 follows from the rule. Other results make it fail.',
      },
      {
        id: 'weak',
        code: [
          "it('counts back from yesterday', () => {",
          '  expect(streak([3, 4], 5)).toBeGreaterThanOrEqual(0);',
          '});',
        ],
        keep: false,
        why: 'Every count is 0 or more, also the wrong 0 this bug gave.',
      },
      {
        id: 'swallow',
        code: [
          "it('survives an empty list', () => {",
          '  try {',
          '    expect(streak([], 5)).toBe(0);',
          '  } catch {}',
          '});',
        ],
        keep: false,
        why: 'The empty `catch` swallows the failure, so the test can never turn red.',
      },
    ],
    ask: 'Days 9, 8 and 7 are done, listed newest first, and today is 10. The streak is 3.',
    model: [
      "it('counts back from yesterday when the newest day comes first', () => {",
      '  const days = [9, 8, 7];',
      '  const result = streak(days, 10);',
      '  expect(result).toBe(3);',
      '});',
    ],
  }),
  bench({
    id: 'club-wallet',
    tier: 3,
    title: 'Team wallet: taking money out',
    brief:
      'An agent is writing the function that takes money out of a sports team’s wallet. Here a missing test costs real money.',
    project: 'team-wallet',
    file: 'src/wallet.js',
    fn: 'withdraw',
    rule: 'Amounts are whole cents. Taking money out returns the new balance. An amount of zero or less, a part of a cent, or more than the balance is refused with an error. Taking out everything is allowed.',
    source: [
      'export function withdraw(balance, amount) {',
      "  if (!Number.isInteger(amount)) throw new Error('Use whole cents');",
      "  if (amount <= 0) throw new Error('Amount must be above zero');",
      "  if (amount > balance) throw new Error('Not enough money');",
      '  return balance - amount;',
      '}',
    ],
    bug: {
      was: "  if (amount <= 0) throw new Error('Amount must be above zero');",
      now: "  if (amount === 0) throw new Error('Amount must be above zero');",
      fails: { minus: '1500' },
    },
    probes: [
      probe(
        'some',
        'takes 300 out of 1000',
        'withdraw(1000, 300)',
        '700',
        '1000 minus 300 leaves 700.',
        ['700', '1000', AN_ERROR],
      ),
      probe(
        'over',
        'refuses one cent more than the balance',
        'withdraw(1000, 1001)',
        AN_ERROR,
        'There is not enough money, by one cent.',
        ['-1', '0', AN_ERROR],
      ),
      probe(
        'other',
        'takes 250 out of 1000',
        'withdraw(1000, 250)',
        '750',
        '1000 minus 250 leaves 750.',
        ['750', '1250', AN_ERROR],
      ),
      probe(
        'part',
        'refuses a part of a cent',
        'withdraw(1000, 10.5)',
        AN_ERROR,
        'Amounts are whole cents.',
        ['989.5', AN_ERROR, '990'],
      ),
      probe('zero', 'refuses an amount of 0', 'withdraw(1000, 0)', AN_ERROR, 'Zero is refused.', [
        '1000',
        AN_ERROR,
      ]),
      probe(
        'minus',
        'refuses a negative amount',
        'withdraw(1000, -500)',
        AN_ERROR,
        'Less than zero is refused too.',
        [AN_ERROR, '500', '1500'],
      ),
      probe(
        'empty',
        'refuses any amount from an empty wallet',
        'withdraw(0, 100)',
        AN_ERROR,
        'There is nothing to take out.',
        ['-100', AN_ERROR],
      ),
      probe(
        'all',
        'allows taking out everything',
        'withdraw(1000, 1000)',
        '0',
        'The rule allows it, and it leaves 0.',
        ['0', AN_ERROR],
      ),
    ],
    read: [
      'A negative amount is accepted, so “taking out” money adds it.',
      'The code refuses an amount that should be allowed.',
      'The test is wrong: nobody would ever type a negative amount.',
    ],
    fixes: [
      {
        text: 'Change the code: refuse every amount of zero or less',
        why: 'One line covers zero and everything below it, as the rule says.',
        change: {
          now: "  if (amount <= 0) throw new Error('Amount must be above zero');",
          fails: {},
        },
      },
      {
        text: 'Change the code: leave the balance as it is for zero or less',
        why: 'No money is added now, but the rule asks for an error, and zero lost its error too.',
        change: {
          now: '  if (amount <= 0) return balance;',
          fails: { zero: '1000', minus: '1000' },
        },
      },
      SKIP('The run says passed, and anyone can still add money to their own wallet.'),
    ],
    breaks: [
      {
        id: 'cents',
        what: 'Parts of a cent are accepted.',
        was: "  if (!Number.isInteger(amount)) throw new Error('Use whole cents');",
        now: "  if (Number.isNaN(amount)) throw new Error('Use whole cents');",
        fails: { part: '989.5' },
      },
      {
        id: 'everything',
        what: 'Taking out everything is refused.',
        was: "  if (amount > balance) throw new Error('Not enough money');",
        now: "  if (amount >= balance) throw new Error('Not enough money');",
        fails: { all: 'Error: Not enough money' },
      },
      {
        id: 'below',
        what: 'A wallet with money in it can go below zero.',
        was: "  if (amount > balance) throw new Error('Not enough money');",
        now: "  if (balance <= 0) throw new Error('Not enough money');",
        fails: { over: '-1' },
      },
    ],
    agentTests: [
      {
        id: 'matcher',
        code: [
          "it('refuses more than the balance', () => {",
          '  expect(() => withdraw(1000, 2000));',
          '});',
        ],
        keep: false,
        why: 'The `expect` has no check behind it, such as `.toThrow()`, so nothing is tested.',
      },
      {
        id: 'mock',
        code: [
          "vi.mock('./wallet.js', () => ({ withdraw: () => 700 }));",
          "it('takes 300 out of 1000', () => {",
          '  expect(withdraw(1000, 300)).toBe(700);',
          '});',
        ],
        keep: false,
        why: 'The wallet itself is replaced by a fake that always answers 700.',
      },
      {
        id: 'message',
        code: [
          "it('says why more than the balance is refused', () => {",
          "  expect(() => withdraw(1000, 2000)).toThrow('Not enough money');",
          '});',
        ],
        keep: true,
        why: 'It checks that the code refuses, and that it refuses for the right reason.',
      },
    ],
    ask: "An amount typed as text, `'100'`, is refused with an error.",
    model: [
      "it('refuses an amount typed as text', () => {",
      "  expect(() => withdraw(1000, '100')).toThrow();",
      '});',
    ],
  }),
];
