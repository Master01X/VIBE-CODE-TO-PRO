/**
 * What each Debug Lab run gives, from running the real code (debug-runner.testkit.ts).
 * The renderer may not run code from strings, so the results are stored here, and
 * debug-cases.test.ts reruns every case and fails if any value here is out of date.
 */
import type { DebugOutcomes } from './debug-cases.js';

export const DEBUG_OUTCOMES: Readonly<Record<string, DebugOutcomes>> = {
  'counter-stuck': {
    results: {
      none: {
        once: '"Clicks: 1"',
        twice: '"Clicks: 1"',
        three: '"Clicks: 1"',
        reset: '"Clicks: 0"',
        'after-reset': '"Clicks: 1"',
      },
      add: {
        once: '"Clicks: 1"',
        twice: '"Clicks: 2"',
        three: '"Clicks: 3"',
        reset: '"Clicks: 0"',
        'after-reset': '"Clicks: 1"',
      },
      'start-at-1': {
        once: '"Clicks: 1"',
        twice: '"Clicks: 1"',
        three: '"Clicks: 1"',
        reset: '"Clicks: 0"',
        'after-reset': '"Clicks: 1"',
      },
      'show-plus-1': {
        once: '"Clicks: 2"',
        twice: '"Clicks: 2"',
        three: '"Clicks: 2"',
        reset: '"Clicks: 0"',
        'after-reset': '"Clicks: 2"',
      },
      'reset-to-1': {
        once: '"Clicks: 1"',
        twice: '"Clicks: 1"',
        three: '"Clicks: 1"',
        reset: '"Clicks: 1"',
        'after-reset': '"Clicks: 1"',
      },
      'click-tally': {
        once: '"Clicks: 1"',
        twice: '"Clicks: 2"',
        three: '"Clicks: 3"',
        reset: '"Clicks: 0"',
        'after-reset': '"Clicks: 3"',
      },
    },
    probes: {
      once: {
        '3': [
          {
            count: '0',
          },
        ],
        '4': [
          {
            count: '1',
          },
        ],
      },
      twice: {
        '3': [
          {
            count: '0',
          },
          {
            count: '1',
          },
        ],
        '4': [
          {
            count: '1',
          },
          {
            count: '1',
          },
        ],
      },
      three: {
        '3': [
          {
            count: '0',
          },
          {
            count: '1',
          },
          {
            count: '1',
          },
        ],
        '4': [
          {
            count: '1',
          },
          {
            count: '1',
          },
          {
            count: '1',
          },
        ],
      },
      reset: {
        '3': [
          {
            count: '0',
          },
          {
            count: '1',
          },
        ],
        '4': [
          {
            count: '1',
          },
          {
            count: '1',
          },
        ],
      },
      'after-reset': {
        '3': [
          {
            count: '0',
          },
          {
            count: '1',
          },
          {
            count: '0',
          },
        ],
        '4': [
          {
            count: '1',
          },
          {
            count: '1',
          },
          {
            count: '1',
          },
        ],
      },
    },
  },
  'streak-never-resets': {
    results: {
      none: {
        'next-day': '5',
        'miss-one': '5',
        'miss-week': '5',
        'month-end': '3',
        'same-day': '5',
      },
      'exactly-one': {
        'next-day': '5',
        'miss-one': '1',
        'miss-week': '1',
        'month-end': '3',
        'same-day': '5',
      },
      'more-than-one': {
        'next-day': '1',
        'miss-one': '5',
        'miss-week': '5',
        'month-end': '1',
        'same-day': '5',
      },
      'reset-any-gap': {
        'next-day': '5',
        'miss-one': '1',
        'miss-week': '1',
        'month-end': '3',
        'same-day': '1',
      },
      'return-zero': {
        'next-day': '5',
        'miss-one': '5',
        'miss-week': '5',
        'month-end': '3',
        'same-day': '5',
      },
      'no-round': {
        'next-day': '5',
        'miss-one': '5',
        'miss-week': '5',
        'month-end': '3',
        'same-day': '5',
      },
    },
    probes: {
      'next-day': {
        '6': [
          {
            gap: '1',
            streak: '4',
          },
        ],
        '7': [
          {
            gap: '1',
            streak: '4',
          },
        ],
      },
      'miss-one': {
        '6': [
          {
            gap: '2',
            streak: '4',
          },
        ],
        '7': [
          {
            gap: '2',
            streak: '4',
          },
        ],
      },
      'miss-week': {
        '6': [
          {
            gap: '8',
            streak: '4',
          },
        ],
        '7': [
          {
            gap: '8',
            streak: '4',
          },
        ],
      },
      'month-end': {
        '6': [
          {
            gap: '1',
            streak: '2',
          },
        ],
        '7': [
          {
            gap: '1',
            streak: '2',
          },
        ],
      },
      'same-day': {
        '6': [
          {
            gap: '0',
            streak: '5',
          },
        ],
      },
    },
  },
  'tiny-discount': {
    results: {
      none: {
        'no-code': '"Total: 15.00"',
        'ten-off': '"Total: 19.90"',
        'half-off': '"Total: 39.50"',
        empty: '"Total: -0.10"',
        free: '"Total: 11.00"',
      },
      amount: {
        'no-code': '"Total: 15.00"',
        'ten-off': '"Total: 18.00"',
        'half-off': '"Total: 20.00"',
        empty: '"Total: 0.00"',
        free: '"Total: 0.00"',
      },
      'percent-as-is': {
        'no-code': '"Total: 15.00"',
        'ten-off': '"Total: 10.00"',
        'half-off': '"Total: -10.00"',
        empty: '"Total: -10.00"',
        free: '"Total: -88.00"',
      },
      'divide-10': {
        'no-code': '"Total: 15.00"',
        'ten-off': '"Total: 19.00"',
        'half-off': '"Total: 35.00"',
        empty: '"Total: -1.00"',
        free: '"Total: 2.00"',
      },
      'return-off': {
        'no-code': '"Total: 0.00"',
        'ten-off': '"Total: 2.00"',
        'half-off': '"Total: 20.00"',
        empty: '"Total: 0.00"',
        free: '"Total: 12.00"',
      },
      'keep-price': {
        'no-code': '"Total: 15.00"',
        'ten-off': '"Total: 18.00"',
        'half-off': '"Total: 20.00"',
        empty: '"Total: 0.00"',
        free: '"Total: 12.00"',
      },
    },
    probes: {
      'no-code': {
        '3': [
          {
            price: '15',
            percent: '0',
            off: '0',
          },
        ],
        '8': [
          {
            total: '15',
            percent: '0',
          },
        ],
      },
      'ten-off': {
        '3': [
          {
            price: '20',
            percent: '10',
            off: '0.1',
          },
        ],
        '8': [
          {
            total: '20',
            percent: '10',
          },
        ],
      },
      'half-off': {
        '3': [
          {
            price: '40',
            percent: '50',
            off: '0.5',
          },
        ],
        '8': [
          {
            total: '40',
            percent: '50',
          },
        ],
      },
      empty: {
        '3': [
          {
            price: '0',
            percent: '10',
            off: '0.1',
          },
        ],
        '8': [
          {
            total: '0',
            percent: '10',
          },
        ],
      },
      free: {
        '3': [
          {
            price: '12',
            percent: '100',
            off: '1',
          },
        ],
        '8': [
          {
            total: '12',
            percent: '100',
          },
        ],
      },
    },
  },
  'missing-monday': {
    results: {
      none: {
        'every-day': '"6 of 7 days"',
        'today-only': '"1 of 7 days"',
        recent: '"3 of 7 days"',
        'week-ago': '"1 of 7 days"',
        'oldest-day': '"0 of 7 days"',
        tomorrow: '"1 of 7 days"',
      },
      'at-least-start': {
        'every-day': '"7 of 7 days"',
        'today-only': '"1 of 7 days"',
        recent: '"3 of 7 days"',
        'week-ago': '"1 of 7 days"',
        'oldest-day': '"1 of 7 days"',
        tomorrow: '"1 of 7 days"',
      },
      'start-7': {
        'every-day': '"7 of 7 days"',
        'today-only': '"1 of 7 days"',
        recent: '"3 of 7 days"',
        'week-ago': '"1 of 7 days"',
        'oldest-day': '"1 of 7 days"',
        tomorrow: '"1 of 7 days"',
      },
      'start-8': {
        'every-day': '"7 of 7 days"',
        'today-only': '"1 of 7 days"',
        recent: '"3 of 7 days"',
        'week-ago': '"2 of 7 days"',
        'oldest-day': '"1 of 7 days"',
        tomorrow: '"1 of 7 days"',
      },
      'plus-one': {
        'every-day': '"7 of 7 days"',
        'today-only': '"2 of 7 days"',
        recent: '"4 of 7 days"',
        'week-ago': '"2 of 7 days"',
        'oldest-day': '"1 of 7 days"',
        tomorrow: '"2 of 7 days"',
      },
      'drop-upper': {
        'every-day': '"7 of 7 days"',
        'today-only': '"1 of 7 days"',
        recent: '"3 of 7 days"',
        'week-ago': '"1 of 7 days"',
        'oldest-day': '"1 of 7 days"',
        tomorrow: '"2 of 7 days"',
      },
    },
    probes: {
      'every-day': {
        '5': [
          {
            day: '94',
            start: '94',
            inWeek: 'false',
          },
          {
            day: '95',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '96',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '97',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '98',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '99',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '100',
            start: '94',
            inWeek: 'true',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
      'today-only': {
        '5': [
          {
            day: '100',
            start: '94',
            inWeek: 'true',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
      recent: {
        '5': [
          {
            day: '98',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '99',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '100',
            start: '94',
            inWeek: 'true',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
      'week-ago': {
        '5': [
          {
            day: '93',
            start: '94',
            inWeek: 'false',
          },
          {
            day: '100',
            start: '94',
            inWeek: 'true',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
      'oldest-day': {
        '5': [
          {
            day: '94',
            start: '94',
            inWeek: 'false',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
      tomorrow: {
        '5': [
          {
            day: '100',
            start: '94',
            inWeek: 'true',
          },
          {
            day: '101',
            start: '94',
            inWeek: 'false',
          },
        ],
        '9': [
          {
            today: '100',
          },
        ],
      },
    },
  },
  'leaderboard-order': {
    results: {
      none: {
        small: '"7, 5"',
        twelve: '"9, 4"',
        hundred: '"3, 25, 100"',
        one: '"8"',
        ties: '"5, 5"',
        'order-kept': '"4, 10, 2"',
      },
      'number-sort': {
        small: '"7, 5"',
        twelve: '"12, 9"',
        hundred: '"100, 25, 3"',
        one: '"8"',
        ties: '"5, 5"',
        'order-kept': '"4, 10, 2"',
      },
      'desc-sort': {
        small: '"3, 5"',
        twelve: '"4, 9"',
        hundred: '"3, 25, 100"',
        one: '"8"',
        ties: '"2, 5"',
        'order-kept': '"4, 10, 2"',
      },
      'no-reverse': {
        small: '"3, 5"',
        twelve: '"12, 4"',
        hundred: '"100, 25, 3"',
        one: '"8"',
        ties: '"2, 5"',
        'order-kept': '"4, 10, 2"',
      },
      'map-number': {
        small: '"7, 5"',
        twelve: '"9, 4"',
        hundred: '"3, 25, 100"',
        one: '"8"',
        ties: '"5, 5"',
        'order-kept': '"4, 10, 2"',
      },
      'sort-in-place': {
        small: '"7, 5"',
        twelve: '"12, 9"',
        hundred: '"100, 25, 3"',
        one: '"8"',
        ties: '"5, 5"',
        'order-kept': '"10, 4, 2"',
      },
    },
    probes: {
      small: {
        '3': [
          {
            sorted: '[3, 5, 7]',
          },
        ],
        '4': [
          {
            sorted: '[7, 5, 3]',
            count: '2',
          },
        ],
      },
      twelve: {
        '3': [
          {
            sorted: '[12, 4, 9]',
          },
        ],
        '4': [
          {
            sorted: '[9, 4, 12]',
            count: '2',
          },
        ],
      },
      hundred: {
        '3': [
          {
            sorted: '[100, 25, 3]',
          },
        ],
        '4': [
          {
            sorted: '[3, 25, 100]',
            count: '3',
          },
        ],
      },
      one: {
        '3': [
          {
            sorted: '[8]',
          },
        ],
        '4': [
          {
            sorted: '[8]',
            count: '1',
          },
        ],
      },
      ties: {
        '3': [
          {
            sorted: '[2, 5, 5]',
          },
        ],
        '4': [
          {
            sorted: '[5, 5, 2]',
            count: '2',
          },
        ],
      },
      'order-kept': {
        '3': [
          {
            sorted: '[10, 2, 4]',
          },
        ],
        '4': [
          {
            sorted: '[4, 2, 10]',
            count: '1',
          },
        ],
      },
    },
  },
  'no-habits-yet': {
    results: {
      none: {
        two: '"No habits yet"',
        none: '"No habits yet"',
        three: '"No habits yet"',
        one: '"No habits yet"',
        'slow-store': '"No habits yet"',
      },
      await: {
        two: '"2 habit(s)"',
        none: '"No habits yet"',
        three: '"3 habit(s)"',
        one: '"1 habit(s)"',
        'slow-store': '"2 habit(s)"',
      },
      'length-zero': {
        two: '"undefined habit(s)"',
        none: '"undefined habit(s)"',
        three: '"undefined habit(s)"',
        one: '"undefined habit(s)"',
        'slow-store': '"undefined habit(s)"',
      },
      'await-later': {
        two: '"No habits yet"',
        none: '"No habits yet"',
        three: '"No habits yet"',
        one: '"No habits yet"',
        'slow-store': '"No habits yet"',
      },
      'check-habits': {
        two: '"undefined habit(s)"',
        none: '"undefined habit(s)"',
        three: '"undefined habit(s)"',
        one: '"undefined habit(s)"',
        'slow-store': '"undefined habit(s)"',
      },
      'not-async': {
        two: '"2 habit(s)"',
        none: '"No habits yet"',
        three: '"3 habit(s)"',
        one: '"1 habit(s)"',
        'slow-store': '"No habits yet"',
      },
    },
    probes: {
      two: {
        '6': [
          {
            habits: 'Promise { <pending> }',
            'habits.length': 'undefined',
          },
        ],
      },
      none: {
        '6': [
          {
            habits: 'Promise { <pending> }',
            'habits.length': 'undefined',
          },
        ],
      },
      three: {
        '6': [
          {
            habits: 'Promise { <pending> }',
            'habits.length': 'undefined',
          },
        ],
      },
      one: {
        '6': [
          {
            habits: 'Promise { <pending> }',
            'habits.length': 'undefined',
          },
        ],
      },
      'slow-store': {
        '6': [
          {
            habits: 'Promise { <pending> }',
            'habits.length': 'undefined',
          },
        ],
      },
    },
  },
  'duplicate-accounts': {
    results: {
      none: {
        same: '"Already registered"',
        capital: '"Welcome Ana@mail.com"',
        new: '"Welcome cy@mail.com"',
        spaces: '"Already registered"',
        shouting: '"Welcome BO@MAIL.COM"',
        'saved-lower': '"Welcome Cy@Mail.com"',
      },
      'lower-clean': {
        same: '"Already registered"',
        capital: '"Already registered"',
        new: '"Welcome cy@mail.com"',
        spaces: '"Already registered"',
        shouting: '"Already registered"',
        'saved-lower': '"Welcome cy@mail.com"',
      },
      'lower-compare': {
        same: '"Already registered"',
        capital: '"Already registered"',
        new: '"Welcome cy@mail.com"',
        spaces: '"Already registered"',
        shouting: '"Already registered"',
        'saved-lower': '"Welcome Cy@Mail.com"',
      },
      'lower-no-trim': {
        same: '"Already registered"',
        capital: '"Already registered"',
        new: '"Welcome cy@mail.com"',
        spaces: '"Welcome  bo@mail.com "',
        shouting: '"Already registered"',
        'saved-lower': '"Welcome cy@mail.com"',
      },
      'some-equal': {
        same: '"Already registered"',
        capital: '"Welcome Ana@mail.com"',
        new: '"Welcome cy@mail.com"',
        spaces: '"Already registered"',
        shouting: '"Welcome BO@MAIL.COM"',
        'saved-lower': '"Welcome Cy@Mail.com"',
      },
    },
    probes: {
      same: {
        '4': [
          {
            clean: '"ana@mail.com"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
      capital: {
        '4': [
          {
            clean: '"Ana@mail.com"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
      new: {
        '4': [
          {
            clean: '"cy@mail.com"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
      spaces: {
        '4': [
          {
            clean: '"bo@mail.com"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
      shouting: {
        '4': [
          {
            clean: '"BO@MAIL.COM"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
      'saved-lower': {
        '4': [
          {
            clean: '"Cy@Mail.com"',
            users: '["ana@mail.com", "bo@mail.com"]',
          },
        ],
      },
    },
  },
  'over-budget': {
    results: {
      none: {
        whole: '"OK"',
        halves: '"OK"',
        stickers: '"Over budget"',
        'clearly-over': '"Over budget"',
        'cent-over': '"Over budget"',
      },
      cents: {
        whole: '"OK"',
        halves: '"OK"',
        stickers: '"OK"',
        'clearly-over': '"Over budget"',
        'cent-over': '"Over budget"',
      },
      tolerance: {
        whole: '"OK"',
        halves: '"OK"',
        stickers: '"OK"',
        'clearly-over': '"Over budget"',
        'cent-over': '"OK"',
      },
      'round-one-place': {
        whole: '"OK"',
        halves: '"Over budget"',
        stickers: '"OK"',
        'clearly-over': '"Over budget"',
        'cent-over': '"OK"',
      },
      'round-whole': {
        whole: '"OK"',
        halves: '"Over budget"',
        stickers: '"OK"',
        'clearly-over': '"Over budget"',
        'cent-over': '"OK"',
      },
    },
    probes: {
      whole: {
        '4': [
          {
            p: '5',
            total: '0',
          },
          {
            p: '10',
            total: '5',
          },
        ],
        '6': [
          {
            total: '15',
          },
        ],
        '9': [
          {
            budget: '15',
          },
        ],
      },
      halves: {
        '4': [
          {
            p: '0.5',
            total: '0',
          },
          {
            p: '0.25',
            total: '0.5',
          },
        ],
        '6': [
          {
            total: '0.75',
          },
        ],
        '9': [
          {
            budget: '0.75',
          },
        ],
      },
      stickers: {
        '4': [
          {
            p: '0.1',
            total: '0',
          },
          {
            p: '0.2',
            total: '0.1',
          },
        ],
        '6': [
          {
            total: '0.30000000000000004',
          },
        ],
        '9': [
          {
            budget: '0.3',
          },
        ],
      },
      'clearly-over': {
        '4': [
          {
            p: '8',
            total: '0',
          },
          {
            p: '4',
            total: '8',
          },
        ],
        '6': [
          {
            total: '12',
          },
        ],
        '9': [
          {
            budget: '10',
          },
        ],
      },
      'cent-over': {
        '4': [
          {
            p: '10',
            total: '0',
          },
          {
            p: '0.01',
            total: '10',
          },
        ],
        '6': [
          {
            total: '10.01',
          },
        ],
        '9': [
          {
            budget: '10',
          },
        ],
      },
    },
  },
};
