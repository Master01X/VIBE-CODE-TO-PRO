import type { LabCase } from './lab-engine.js';
import { DEBUG_OUTCOMES } from './debug-outcomes.js';

/**
 * A run of the code: what the user did, the call that does it, and what should come out.
 * Results are shown as the state panel shows values: strings in quotes, errors as "Name: message".
 */
export interface DebugScenario {
  readonly id: string;
  /** What the user does, in their words. */
  readonly label: string;
  /** The JavaScript call that does it (shown to the learner, run by the outcome tests). */
  readonly call: string;
  readonly expected: string;
  /** Part of the bug report (the learner still has to find which one fails). */
  readonly reported?: boolean;
  /** Arrives with the twist: a second report the first fix may break. */
  readonly twist?: boolean;
}

/** One candidate change: whole lines replaced (an empty string deletes the line). */
export interface DebugPatch {
  readonly id: string;
  /** Line number → its new text. */
  readonly lines: Readonly<Record<number, string>>;
  /** Suggested by the AI assistant rather than written by the learner. */
  readonly ai?: boolean;
}

/** A line the learner can probe, and the names a console.log there would show. */
export interface DebugProbe {
  readonly line: number;
  readonly watch: readonly string[];
}

/** Hints by method step; shown at level 1, counted at level 2, absent at level 3. */
export interface DebugHints {
  readonly reproduce: string;
  readonly isolate: string;
  readonly hypothesize: string;
  readonly fix: string;
}

interface DebugCaseSpec extends LabCase {
  readonly twist: string;
  readonly file: string;
  readonly code: readonly string[];
  /** The bug report: who sent it and what they said. */
  readonly report: { readonly from: string; readonly says: string };
  readonly scenarios: readonly DebugScenario[];
  readonly probes: readonly DebugProbe[];
  readonly patches: readonly DebugPatch[];
  /** The patches that really fix it (smallest right changes). */
  readonly fixes: readonly string[];
  /** The line where the cause is, and the cause among plausible ones. */
  readonly bugLine: number;
  readonly causes: readonly string[];
  readonly cause: string;
  readonly hints?: DebugHints;
  /** For the Scorer: what each trap patch shows about the learner's method. */
  readonly traps: readonly string[];
}

/** What every run gives, computed from the real code and checked by debug-cases.test.ts. */
export interface DebugOutcomes {
  /** Patch id (or "none") → scenario id → result. */
  readonly results: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Scenario id → probed line → one entry per time the line runs (before it runs). */
  readonly probes: Readonly<
    Record<string, Readonly<Record<string, readonly Readonly<Record<string, string>>[]>>>
  >;
}

export interface DebugCase extends DebugCaseSpec {
  readonly outcomes: DebugOutcomes;
}

const makeCase = (spec: Omit<DebugCaseSpec, 'answerKey'>): DebugCase => {
  const outcomes = DEBUG_OUTCOMES[spec.id] ?? { results: {}, probes: {} };
  const fails = (patch: string) =>
    spec.scenarios.filter((s) => outcomes.results[patch]?.[s.id] !== s.expected).map((s) => s.id);
  return {
    ...spec,
    outcomes,
    answerKey: [
      `Case: ${spec.title}. Cause: line ${spec.bugLine}: ${spec.cause}`,
      `Failing as reported: ${fails('none').join(', ')}.`,
      `Right fixes: ${spec.fixes.join(' or ')}. ${spec.patches
        .filter((p) => !spec.fixes.includes(p.id))
        .map(
          (p) => `${p.id}${p.ai ? ' (AI)' : ''} still fails ${fails(p.id).join(', ') || 'nothing'}`,
        )
        .join('; ')}.`,
      `Traps: ${spec.traps.join(' ')}`,
    ].join('\n'),
  };
};

export const DEBUG_CASES: readonly DebugCase[] = [
  makeCase({
    id: 'counter-stuck',
    tier: 1,
    title: 'The counter is stuck',
    brief:
      'A user says the click counter is broken. Make it fail on purpose before changing anything.',
    twist:
      'Mo adds: “After Reset, the next click must show 1.” That run is now a check too, so any fix must keep Reset working.',
    file: 'counter.js',
    code: [
      'let count = 0;',
      'function addOne() {',
      '  count = 1;',
      '  return "Clicks: " + count;',
      '}',
      'function reset() {',
      '  count = 0;',
      '  return "Clicks: " + count;',
      '}',
    ],
    report: { from: 'Mo, a user', says: 'The counter is broken.' },
    scenarios: [
      { id: 'once', label: 'Click Add one once', call: 'addOne()', expected: '"Clicks: 1"' },
      {
        id: 'twice',
        label: 'Click Add one twice',
        call: '(addOne(), addOne())',
        expected: '"Clicks: 2"',
        reported: true,
      },
      {
        id: 'three',
        label: 'Click Add one three times',
        call: '(addOne(), addOne(), addOne())',
        expected: '"Clicks: 3"',
        reported: true,
      },
      {
        id: 'reset',
        label: 'Click Add one twice, then Reset',
        call: '(addOne(), addOne(), reset())',
        expected: '"Clicks: 0"',
      },
      {
        id: 'after-reset',
        label: 'Add one twice, Reset, then Add one',
        call: '(addOne(), addOne(), reset(), addOne())',
        expected: '"Clicks: 1"',
        twist: true,
      },
    ],
    probes: [
      { line: 3, watch: ['count'] },
      { line: 4, watch: ['count'] },
    ],
    patches: [
      { id: 'add', lines: { 3: '  count = count + 1;' } },
      { id: 'start-at-1', lines: { 1: 'let count = 1;' } },
      { id: 'show-plus-1', lines: { 4: '  return "Clicks: " + (count + 1);' } },
      { id: 'reset-to-1', lines: { 7: '  count = 1;' } },
      { id: 'click-tally', lines: { 1: 'let count = 0, clicks = 0;', 3: '  count = ++clicks;' } },
    ],
    fixes: ['add'],
    bugLine: 3,
    causes: [
      'count starts at 0 instead of 1',
      'It sets count to 1 instead of adding 1',
      'The text on line 4 is built before count changes',
      'reset() runs between the clicks',
    ],
    cause: 'It sets count to 1 instead of adding 1',
    hints: {
      reproduce: 'One click may look fine. Try the runs with more than one click.',
      isolate: 'Probe a line inside addOne and run your failing case: what is count each time?',
      hypothesize: 'Which line decides the new value of count, and what does it set it to?',
      fix: 'Change the one line that sets count, so each click builds on the last value.',
    },
    traps: [
      'show-plus-1 makes two clicks show 2 but one click show 2 as well: a symptom patch.',
      'start-at-1 changes nothing: line 3 still sets count to 1 on every click.',
      'reset-to-1 breaks Reset and leaves the bug in place.',
      'click-tally counts in a second variable that Reset never clears, so the click after Reset is wrong (the twist).',
    ],
  }),
  makeCase({
    id: 'streak-never-resets',
    tier: 1,
    title: 'The streak never resets',
    brief:
      'The habit app should reset your streak to 1 when you miss a day. Users say it keeps growing.',
    twist:
      'A second report: “I checked in twice on Sunday and my streak dropped to 1.” It is now a check too.',
    file: 'streak.js',
    code: [
      'function daysBetween(a, b) {',
      '  return Math.round((new Date(b) - new Date(a)) / 86400000);',
      '}',
      'function nextStreak(lastDay, today, streak) {',
      '  const gap = daysBetween(lastDay, today);',
      '  if (gap === 0) return streak;',
      '  if (gap >= 1) return streak + 1;',
      '  return 1;',
      '}',
    ],
    report: {
      from: 'Priya, a user',
      says: 'My streak never goes back to 1, even when I skip days.',
    },
    scenarios: [
      {
        id: 'next-day',
        label: 'Streak 4, check in the next day',
        call: 'nextStreak("2026-11-09", "2026-11-10", 4)',
        expected: '5',
      },
      {
        id: 'miss-one',
        label: 'Streak 4, miss one day, then check in',
        call: 'nextStreak("2026-11-09", "2026-11-11", 4)',
        expected: '1',
        reported: true,
      },
      {
        id: 'miss-week',
        label: 'Streak 4, miss a week',
        call: 'nextStreak("2026-11-01", "2026-11-09", 4)',
        expected: '1',
        reported: true,
      },
      {
        id: 'month-end',
        label: 'Streak 2, check in across a month end',
        call: 'nextStreak("2026-11-30", "2026-12-01", 2)',
        expected: '3',
      },
      {
        id: 'same-day',
        label: 'Streak 5, check in twice the same day',
        call: 'nextStreak("2026-11-15", "2026-11-15", 5)',
        expected: '5',
        twist: true,
      },
    ],
    probes: [
      { line: 6, watch: ['gap', 'streak'] },
      { line: 7, watch: ['gap', 'streak'] },
    ],
    patches: [
      { id: 'exactly-one', lines: { 7: '  if (gap === 1) return streak + 1;' } },
      { id: 'more-than-one', lines: { 7: '  if (gap > 1) return streak + 1;' } },
      { id: 'reset-any-gap', lines: { 6: '  if (gap !== 1) return 1;' } },
      { id: 'return-zero', lines: { 8: '  return 0;' } },
      { id: 'no-round', lines: { 2: '  return (new Date(b) - new Date(a)) / 86400000;' } },
    ],
    fixes: ['exactly-one'],
    bugLine: 7,
    causes: [
      'Any gap of one day or more adds to the streak, so a missed day never resets it',
      'daysBetween counts hours, not days',
      'The same-day check on line 6 runs too late',
      'The streak should restart at 0, not 1',
    ],
    cause: 'Any gap of one day or more adds to the streak, so a missed day never resets it',
    hints: {
      reproduce: 'The next-day check-in may work. Which runs skip a day?',
      isolate: 'Probe line 7 on a failing run: what is gap when a day was missed?',
      hypothesize: 'Read line 7’s condition with gap = 2. Should that add to the streak?',
      fix: 'Only a gap of exactly one day should add to the streak.',
    },
    traps: [
      'reset-any-gap fixes the missed day but resets a second check-in the same day (the twist).',
      'more-than-one swaps the bug: the next day resets and a missed day grows.',
      'no-round and return-zero change lines that are not the cause.',
    ],
  }),
  makeCase({
    id: 'tiny-discount',
    tier: 1,
    title: 'The discount is tiny',
    brief: 'A 10% code takes a few cents off instead of 10%. Find where the maths goes wrong.',
    twist: 'Marketing launches a 100% voucher for testers. “Free” orders are now a check too.',
    file: 'checkout.js',
    code: [
      'function applyDiscount(price, percent) {',
      '  const off = percent / 100;',
      '  return price - off;',
      '}',
      'function checkout(items, percent) {',
      '  let total = 0;',
      '  for (const item of items) total = total + item;',
      '  return "Total: " + applyDiscount(total, percent).toFixed(2);',
      '}',
    ],
    report: { from: 'Sam, support', says: 'Customers say the discount code barely does anything.' },
    scenarios: [
      {
        id: 'no-code',
        label: 'Items 10 and 5, no discount',
        call: 'checkout([10, 5], 0)',
        expected: '"Total: 15.00"',
      },
      {
        id: 'ten-off',
        label: 'An item of 20, 10% off',
        call: 'checkout([20], 10)',
        expected: '"Total: 18.00"',
        reported: true,
      },
      {
        id: 'half-off',
        label: 'An item of 40, 50% off',
        call: 'checkout([40], 50)',
        expected: '"Total: 20.00"',
        reported: true,
      },
      {
        id: 'empty',
        label: 'Empty cart with a 10% code',
        call: 'checkout([], 10)',
        expected: '"Total: 0.00"',
      },
      {
        id: 'free',
        label: 'An item of 12, 100% voucher',
        call: 'checkout([12], 100)',
        expected: '"Total: 0.00"',
        twist: true,
      },
    ],
    probes: [
      { line: 3, watch: ['price', 'percent', 'off'] },
      { line: 8, watch: ['total', 'percent'] },
    ],
    patches: [
      { id: 'amount', lines: { 3: '  return price - price * off;' } },
      { id: 'percent-as-is', lines: { 2: '  const off = percent;' } },
      { id: 'divide-10', lines: { 2: '  const off = percent / 10;' } },
      { id: 'return-off', lines: { 3: '  return price * off;' } },
      { id: 'keep-price', lines: { 3: '  return price - price * off || price;' } },
    ],
    fixes: ['amount'],
    bugLine: 3,
    causes: [
      'The loop on line 7 skips the first item',
      'toFixed(2) rounds the discount away',
      'It subtracts the fraction (0.1) instead of that share of the price',
      'percent should be divided by 10, not 100',
    ],
    cause: 'It subtracts the fraction (0.1) instead of that share of the price',
    hints: {
      reproduce:
        'No discount may look fine. Run every case with a code applied, the empty cart too.',
      isolate: 'Probe line 3 on a failing run: what are price and off just before the subtraction?',
      hypothesize: '10% of 20 is 2. What does line 3 actually subtract?',
      fix: 'Subtract the share of the price, not the fraction itself.',
    },
    traps: [
      'divide-10 and percent-as-is change the size of the fraction instead of using it on the price.',
      'return-off returns the discount instead of the discounted price.',
      'keep-price fixes 10% and 50% but turns a free order back into full price (the twist): 0 || price is price.',
    ],
  }),
  makeCase({
    id: 'missing-monday',
    tier: 2,
    title: 'One day missing from the week',
    brief:
      'The weekly view should count check-ins in the last 7 days, today included. One user is a day short.',
    twist:
      'A user with a wrong phone clock has a check-in dated tomorrow. It must not count: now a check.',
    file: 'week.js',
    code: [
      'function lastWeek(checkIns, today) {',
      '  const start = today - 6;',
      '  return checkIns.filter((day) => {',
      '    const inWeek = day > start && day <= today;',
      '    return inWeek;',
      '  });',
      '}',
      'function weeklyCount(checkIns, today) {',
      '  return lastWeek(checkIns, today).length + " of 7 days";',
      '}',
    ],
    report: {
      from: 'Lee, a user',
      says: 'I checked in every single day this week and it says 6 of 7. (Days are numbered: today is day 100.)',
    },
    scenarios: [
      {
        id: 'every-day',
        label: 'Checked in days 94 to 100',
        call: 'weeklyCount([94, 95, 96, 97, 98, 99, 100], 100)',
        expected: '"7 of 7 days"',
        reported: true,
      },
      {
        id: 'today-only',
        label: 'Checked in today only',
        call: 'weeklyCount([100], 100)',
        expected: '"1 of 7 days"',
      },
      {
        id: 'recent',
        label: 'Checked in days 98, 99 and 100',
        call: 'weeklyCount([98, 99, 100], 100)',
        expected: '"3 of 7 days"',
      },
      {
        id: 'week-ago',
        label: 'Checked in day 93 (a week ago) and today',
        call: 'weeklyCount([93, 100], 100)',
        expected: '"1 of 7 days"',
      },
      {
        id: 'oldest-day',
        label: 'Checked in day 94 only',
        call: 'weeklyCount([94], 100)',
        expected: '"1 of 7 days"',
      },
      {
        id: 'tomorrow',
        label: 'Checked in today and day 101 (clock wrong)',
        call: 'weeklyCount([100, 101], 100)',
        expected: '"1 of 7 days"',
        twist: true,
      },
    ],
    probes: [
      { line: 5, watch: ['day', 'start', 'inWeek'] },
      { line: 9, watch: ['today'] },
    ],
    patches: [
      { id: 'at-least-start', lines: { 4: '    const inWeek = day >= start && day <= today;' } },
      { id: 'start-7', lines: { 2: '  const start = today - 7;' } },
      { id: 'start-8', lines: { 2: '  const start = today - 8;' } },
      {
        id: 'plus-one',
        lines: { 9: '  return lastWeek(checkIns, today).length + 1 + " of 7 days";' },
      },
      { id: 'drop-upper', ai: true, lines: { 4: '    const inWeek = day >= start;' } },
    ],
    fixes: ['at-least-start', 'start-7'],
    bugLine: 4,
    causes: [
      'The week should start 8 days back',
      'today itself is not counted',
      'weeklyCount adds the wrong text',
      'day > start leaves out the oldest day of the week, day 94',
    ],
    cause: 'day > start leaves out the oldest day of the week, day 94',
    hints: {
      reproduce: 'Most weeks look right. Which day sits on the edge of the week?',
      isolate: 'Probe line 5 on a failing run: which day comes out with inWeek false?',
      hypothesize: 'Compare the edge day with start using > and with >=.',
      fix: 'Make the edge day count, without letting day 93 or tomorrow in.',
    },
    traps: [
      'plus-one adds 1 to every count: right for a full week, wrong for everyone else.',
      'start-8 lets day 93 in: the boundary moves past the edge.',
      'The AI’s drop-upper passes the report but counts tomorrow (the twist).',
    ],
  }),
  makeCase({
    id: 'leaderboard-order',
    tier: 2,
    title: '12 points is missing from the leaderboard',
    brief: 'The top scores look right in testing, but players with two-digit scores disappear.',
    twist:
      'The game screen reuses the scores list after the leaderboard. Its order must stay as played.',
    file: 'leaderboard.js',
    code: [
      'function topScores(scores, count) {',
      '  const sorted = [...scores].sort();',
      '  sorted.reverse();',
      '  return sorted.slice(0, count).join(", ");',
      '}',
    ],
    report: {
      from: 'Ava, a player',
      says: 'I scored 12 and I’m not on the top 2. Someone with 9 is.',
    },
    scenarios: [
      {
        id: 'small',
        label: 'Scores 3, 7, 5: top 2',
        call: 'topScores([3, 7, 5], 2)',
        expected: '"7, 5"',
      },
      {
        id: 'twelve',
        label: 'Scores 9, 12, 4: top 2',
        call: 'topScores([9, 12, 4], 2)',
        expected: '"12, 9"',
        reported: true,
      },
      {
        id: 'hundred',
        label: 'Scores 100, 25, 3: top 3',
        call: 'topScores([100, 25, 3], 3)',
        expected: '"100, 25, 3"',
      },
      { id: 'one', label: 'One score of 8: top 1', call: 'topScores([8], 1)', expected: '"8"' },
      {
        id: 'ties',
        label: 'Scores 5, 5, 2: top 2',
        call: 'topScores([5, 5, 2], 2)',
        expected: '"5, 5"',
      },
      {
        id: 'order-kept',
        label: 'Scores list after the leaderboard reads it',
        call: '(() => { const played = [4, 10, 2]; topScores(played, 1); return played.join(", "); })()',
        expected: '"4, 10, 2"',
        twist: true,
      },
    ],
    probes: [
      { line: 3, watch: ['sorted'] },
      { line: 4, watch: ['sorted', 'count'] },
    ],
    patches: [
      { id: 'number-sort', lines: { 2: '  const sorted = [...scores].sort((a, b) => a - b);' } },
      { id: 'desc-sort', lines: { 2: '  const sorted = [...scores].sort((a, b) => b - a);' } },
      { id: 'no-reverse', lines: { 3: '' } },
      { id: 'map-number', lines: { 4: '  return sorted.slice(0, count).map(Number).join(", ");' } },
      {
        id: 'sort-in-place',
        ai: true,
        lines: { 2: '  const sorted = scores.sort((a, b) => a - b);' },
      },
    ],
    fixes: ['number-sort'],
    bugLine: 2,
    causes: [
      'sort() with no compare function sorts the numbers as text, so "12" comes before "4"',
      'reverse() puts the list in the wrong order',
      'slice() drops the highest score',
      'join() turns the numbers into text too early',
    ],
    cause: 'sort() with no compare function sorts the numbers as text, so "12" comes before "4"',
    hints: {
      reproduce: 'Single-digit scores look fine. Try runs with bigger numbers.',
      isolate: 'Probe line 3 on a failing run: in what order did sort() leave the scores?',
      hypothesize: 'Is [12, 4, 9] sorted by number, or as text?',
      fix: 'Tell sort how to compare numbers, and keep the copy of the list.',
    },
    traps: [
      'desc-sort sorts high to low, then line 3 reverses it: two changes needed, one made.',
      'The AI’s sort-in-place fixes the order but sorts the caller’s list too (the twist).',
      'no-reverse leaves the text order lowest-first; map-number converts after the order is already wrong.',
    ],
  }),
  makeCase({
    id: 'no-habits-yet',
    tier: 2,
    title: '“No habits yet”, with two habits saved',
    brief: 'The summary says “No habits yet” for a user who has habits. It works for new users.',
    twist:
      'Storage moves to the disk: the store now arrives later, as a promise. A disk-store run is now a check too.',
    file: 'summary.js',
    code: [
      'async function loadHabits(store) {',
      '  return store;',
      '}',
      'async function habitSummary(store) {',
      '  const habits = loadHabits(store);',
      '  if (!habits.length) return "No habits yet";',
      '  return habits.length + " habit(s)";',
      '}',
    ],
    report: { from: 'Jo, a user', says: 'It says No habits yet, but I have Read and Run saved!' },
    scenarios: [
      {
        id: 'two',
        label: 'Summary for two saved habits',
        call: 'habitSummary([{ name: "Read" }, { name: "Run" }])',
        expected: '"2 habit(s)"',
        reported: true,
      },
      {
        id: 'none',
        label: 'Summary for a new user, no habits',
        call: 'habitSummary([])',
        expected: '"No habits yet"',
      },
      {
        id: 'three',
        label: 'Summary for three habits',
        call: 'habitSummary([{ name: "Read" }, { name: "Run" }, { name: "Cook" }])',
        expected: '"3 habit(s)"',
      },
      {
        id: 'one',
        label: 'Summary for the starter pack (one habit)',
        call: 'habitSummary([{ name: "Drink water" }])',
        expected: '"1 habit(s)"',
      },
      {
        id: 'slow-store',
        label: 'Summary for two habits read from the disk store',
        call: 'habitSummary(Promise.resolve([{ name: "Read" }, { name: "Run" }]))',
        expected: '"2 habit(s)"',
        twist: true,
      },
    ],
    probes: [
      { line: 6, watch: ['habits', 'habits.length'] },
      { line: 7, watch: ['habits.length'] },
    ],
    patches: [
      { id: 'await', lines: { 5: '  const habits = await loadHabits(store);' } },
      { id: 'length-zero', lines: { 6: '  if (habits.length === 0) return "No habits yet";' } },
      { id: 'await-later', lines: { 7: '  return (await habits).length + " habit(s)";' } },
      { id: 'check-habits', ai: true, lines: { 6: '  if (!habits) return "No habits yet";' } },
      { id: 'not-async', lines: { 1: 'function loadHabits(store) {' } },
    ],
    fixes: ['await'],
    bugLine: 5,
    causes: [
      'loadHabits returns the wrong list',
      'The empty check on line 6 is the wrong way round',
      'Without await, habits is a promise, not the list, so habits.length is undefined',
      'habit(s) should be habits',
    ],
    cause: 'Without await, habits is a promise, not the list, so habits.length is undefined',
    hints: {
      reproduce: 'A new user with no habits looks right. Run a user who has some.',
      isolate: 'Probe line 6 on a failing run: what is habits, really?',
      hypothesize: 'loadHabits is async. What does calling it without await give you?',
      fix: 'Wait for the list before using it; keep loadHabits async.',
    },
    traps: [
      'await-later waits too late: line 6 has already given up.',
      'length-zero and the AI’s check-habits change the check, not the value it checks.',
      'not-async hides the symptom by making loadHabits plain: it fails once the store arrives later (the twist).',
      'The new-user run passes by accident: undefined length looks like “no habits”.',
    ],
  }),
  makeCase({
    id: 'duplicate-accounts',
    tier: 3,
    title: 'Two accounts for one person',
    brief:
      'Sign-up should refuse an email that is already registered. Support keeps merging duplicates.',
    twist:
      'Support also finds accounts saved in capitals, like Cy@Mail.com. New emails must be saved in lower case.',
    file: 'signup.js',
    code: [
      'const users = ["ana@mail.com", "bo@mail.com"];',
      'function signUp(email) {',
      '  const clean = email.trim();',
      '  if (users.includes(clean)) return "Already registered";',
      '  users.push(clean);',
      '  return "Welcome " + clean;',
      '}',
    ],
    report: {
      from: 'Support',
      says: 'Ana has two accounts now. She swears she only signed up once.',
    },
    scenarios: [
      {
        id: 'same',
        label: 'ana@mail.com signs up again',
        call: 'signUp("ana@mail.com")',
        expected: '"Already registered"',
      },
      {
        id: 'capital',
        label: 'Ana@mail.com signs up (phone capitalised it)',
        call: 'signUp("Ana@mail.com")',
        expected: '"Already registered"',
        reported: true,
      },
      {
        id: 'new',
        label: 'cy@mail.com signs up',
        call: 'signUp("cy@mail.com")',
        expected: '"Welcome cy@mail.com"',
      },
      {
        id: 'spaces',
        label: '" bo@mail.com " signs up (spaces pasted)',
        call: 'signUp(" bo@mail.com ")',
        expected: '"Already registered"',
      },
      {
        id: 'shouting',
        label: 'BO@MAIL.COM signs up',
        call: 'signUp("BO@MAIL.COM")',
        expected: '"Already registered"',
      },
      {
        id: 'saved-lower',
        label: 'Cy@Mail.com signs up for the first time',
        call: 'signUp("Cy@Mail.com")',
        expected: '"Welcome cy@mail.com"',
        twist: true,
      },
    ],
    probes: [{ line: 4, watch: ['clean', 'users'] }],
    patches: [
      { id: 'lower-clean', lines: { 3: '  const clean = email.trim().toLowerCase();' } },
      {
        id: 'lower-compare',
        lines: { 4: '  if (users.includes(clean.toLowerCase())) return "Already registered";' },
      },
      { id: 'lower-no-trim', ai: true, lines: { 3: '  const clean = email.toLowerCase();' } },
      {
        id: 'some-equal',
        lines: { 4: '  if (users.some((u) => u === clean)) return "Already registered";' },
      },
    ],
    fixes: ['lower-clean'],
    bugLine: 3,
    causes: [
      'includes() only finds the first user',
      'trim() removes part of the email',
      'push() runs before the check',
      'The email is not lower-cased, so "Ana@mail.com" and "ana@mail.com" look different',
    ],
    cause: 'The email is not lower-cased, so "Ana@mail.com" and "ana@mail.com" look different',
    traps: [
      'lower-compare blocks the duplicate but still saves Cy@Mail.com in capitals (the twist).',
      'The AI’s lower-no-trim drops trim(), so pasted spaces create a duplicate again.',
      'some-equal rewrites the check without changing what it compares: capitals still slip through.',
    ],
  }),
  makeCase({
    id: 'over-budget',
    tier: 3,
    title: '“Over budget” with exactly enough',
    brief:
      'The budget check refuses some carts that are exactly on budget, and only some. Nobody can make it happen twice.',
    twist:
      'Finance reminds you: a cart one cent over budget must still be refused. It is a check now.',
    file: 'budget.js',
    code: [
      'function cartTotal(prices) {',
      '  let total = 0;',
      '  for (const p of prices) {',
      '    total = total + p;',
      '  }',
      '  return total;',
      '}',
      'function canAfford(prices, budget) {',
      '  return cartTotal(prices) <= budget ? "OK" : "Over budget";',
      '}',
    ],
    report: {
      from: 'Kai, a user',
      says: 'I had exactly 30 cents left for two stickers and it said Over budget. Worked fine yesterday.',
    },
    scenarios: [
      {
        id: 'whole',
        label: 'Items 5 and 10, budget 15',
        call: 'canAfford([5, 10], 15)',
        expected: '"OK"',
      },
      {
        id: 'halves',
        label: 'Items 0.50 and 0.25, budget 0.75',
        call: 'canAfford([0.5, 0.25], 0.75)',
        expected: '"OK"',
      },
      {
        id: 'stickers',
        label: 'Items 0.10 and 0.20, budget 0.30',
        call: 'canAfford([0.1, 0.2], 0.3)',
        expected: '"OK"',
        reported: true,
      },
      {
        id: 'clearly-over',
        label: 'Items 8 and 4, budget 10',
        call: 'canAfford([8, 4], 10)',
        expected: '"Over budget"',
      },
      {
        id: 'cent-over',
        label: 'Items 10 and 0.01, budget 10',
        call: 'canAfford([10, 0.01], 10)',
        expected: '"Over budget"',
        twist: true,
      },
    ],
    probes: [
      { line: 4, watch: ['p', 'total'] },
      { line: 6, watch: ['total'] },
      { line: 9, watch: ['budget'] },
    ],
    patches: [
      {
        id: 'cents',
        lines: {
          9: '  return Math.round(cartTotal(prices) * 100) <= Math.round(budget * 100) ? "OK" : "Over budget";',
        },
      },
      {
        id: 'tolerance',
        lines: { 9: '  return cartTotal(prices) - budget < 0.01 ? "OK" : "Over budget";' },
      },
      { id: 'round-one-place', ai: true, lines: { 6: '  return Number(total.toFixed(1));' } },
      { id: 'round-whole', lines: { 6: '  return Math.round(total);' } },
    ],
    fixes: ['cents'],
    bugLine: 9,
    causes: [
      'The loop on line 4 adds one price twice',
      '0.1 + 0.2 is stored as 0.30000000000000004, so comparing it with 0.3 fails',
      'The budget is read as text',
      '<= should be <',
    ],
    cause: '0.1 + 0.2 is stored as 0.30000000000000004, so comparing it with 0.3 fails',
    traps: [
      'tolerance lets a cart one cent over through (the twist): 10.01 - 10 is a hair under 0.01.',
      'The AI’s round-one-place passes the report but rounds 0.75 up to 0.8 and 10.01 down to 10.',
      'round-whole rounds the total to whole units: 0.75 becomes 1 and 10.01 becomes 10.',
    ],
  }),
];
