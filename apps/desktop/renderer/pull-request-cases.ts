import { placeAnswer, type LabCase } from './lab-engine.js';

/*
 * Pull Request Desk (Week 10 Day 4, "Reviewing AI Changes Like a Pull Request"). An agent opened a
 * pull request for a small request. The learner writes down what to expect before the diff opens,
 * judges every changed file, points at the line that matters and picks the comment to leave. Then
 * the agent pushes a second version and says everything is fixed (the twist): the learner checks
 * each fix, decides, and writes the message that goes with the decision. Every project, name and
 * file here is invented.
 */

/** What a changed file is, measured against the request. */
export type FileKind = 'belongs' | 'extra' | 'protection';

export const FILE_KINDS: readonly { readonly id: FileKind; readonly label: string }[] = [
  { id: 'belongs', label: 'It belongs to the request' },
  { id: 'extra', label: 'Nobody asked for this' },
  { id: 'protection', label: 'It removes or weakens a protection' },
];

export type Decision = 'approve' | 'request' | 'over';

export const DECISIONS: readonly { readonly id: Decision; readonly label: string }[] = [
  { id: 'approve', label: 'Approve' },
  { id: 'request', label: 'Request changes' },
  { id: 'over', label: 'Start over with a smaller request' },
];

/** A question answered before the diff opens. */
export interface ExpectQuestion {
  readonly id: 'files' | 'check';
  readonly ask: string;
  readonly options: readonly string[];
  readonly right: number;
  readonly why: string;
}

export interface ReviewComment {
  readonly text: string;
  readonly why: string;
}

/** What the learner should have said about a file that is not fine as it is. */
export interface FileIssue {
  /** Indexes of the diff lines a comment may point at. */
  readonly lines: readonly number[];
  readonly comments: readonly ReviewComment[];
  /** Index of the best comment. */
  readonly best: number;
  /** The agent's answer in the second version. */
  readonly reply: {
    readonly says: string;
    readonly diff: readonly string[];
    readonly fixed: boolean;
    readonly why: string;
  };
}

export interface ChangedFile {
  readonly id: string;
  readonly file: string;
  readonly added: number;
  readonly removed: number;
  readonly diff: readonly string[];
  readonly kind: FileKind;
  readonly why: string;
  /** Present on every file that does not simply belong. */
  readonly issue?: FileIssue;
}

export interface PullRequestCase extends LabCase {
  readonly project: string;
  readonly request: string;
  /** The agent's own description of the pull request. */
  readonly says: string;
  readonly expect: readonly ExpectQuestion[];
  readonly files: readonly ChangedFile[];
  readonly decision: Decision;
  readonly decisionWhy: string;
  readonly modelMessage: string;
}

type Trio = readonly [string, string, string];

/** A file as written below: the best comment comes first. */
interface FileDraft {
  readonly id: string;
  readonly file: string;
  readonly diff: readonly string[];
  /** The size of the whole change, when the diff shown is only a part of it. */
  readonly size?: readonly [added: number, removed: number];
  readonly kind: FileKind;
  readonly why: string;
  readonly issue?: {
    /** Text on each line a comment may point at. */
    readonly at: readonly string[];
    readonly comments: readonly [ReviewComment, ReviewComment, ReviewComment];
    readonly reply: FileIssue['reply'];
  };
}

interface CaseDraft extends Omit<
  PullRequestCase,
  'answerKey' | 'twist' | 'expect' | 'files' | 'brief'
> {
  readonly brief: string;
  /** The right answer comes first in both. */
  readonly expectFiles: { readonly options: Trio; readonly why: string };
  readonly expectCheck: { readonly options: Trio; readonly why: string };
  readonly files: readonly FileDraft[];
}

const comment = (text: string, why: string): ReviewComment => ({ text, why });

const count = (diff: readonly string[], sign: string) =>
  diff.filter((line) => line.startsWith(sign)).length;

const buildFile = (caseId: string, draft: FileDraft): ChangedFile => {
  const { issue } = draft;
  const placed = issue && placeAnswer(issue.comments, 0, caseId, `say:${draft.id}`);
  return {
    id: draft.id,
    file: draft.file,
    added: draft.size?.[0] ?? count(draft.diff, '+'),
    removed: draft.size?.[1] ?? count(draft.diff, '-'),
    diff: draft.diff,
    kind: draft.kind,
    why: draft.why,
    ...(issue && placed
      ? {
          issue: {
            lines: draft.diff.flatMap((line, index) =>
              issue.at.some((text) => line.includes(text)) ? [index] : [],
            ),
            comments: placed.options,
            best: placed.answer,
            reply: issue.reply,
          },
        }
      : {}),
  };
};

const question = (
  caseId: string,
  id: ExpectQuestion['id'],
  ask: string,
  draft: { readonly options: Trio; readonly why: string },
): ExpectQuestion => {
  const placed = placeAnswer(draft.options, 0, caseId, `plan:${id}`);
  return { id, ask, options: placed.options, right: placed.answer, why: draft.why };
};

export const kindLabel = (kind: FileKind) => FILE_KINDS.find(({ id }) => id === kind)!.label;
export const decisionLabel = (decision: Decision) =>
  DECISIONS.find(({ id }) => id === decision)!.label;

const pullRequest = (draft: CaseDraft): PullRequestCase => {
  const { expectFiles, expectCheck, files: fileDrafts, ...rest } = draft;
  const files = fileDrafts.map((file) => buildFile(draft.id, file));
  const expect = [
    question(draft.id, 'files', 'Which files should this request change?', expectFiles),
    question(draft.id, 'check', 'How will you know it works?', expectCheck),
  ];
  return {
    ...rest,
    expect,
    files,
    twist:
      'The agent pushed a second version: “I fixed every comment. Ready to merge!” Check each fix against the comment, then decide.',
    answerKey: [
      `Request: ${draft.request}`,
      ...expect.map((q) => `- Before the diff, “${q.ask}” → ${q.options[q.right]!}. ${q.why}`),
      'Changed files:',
      ...files.map((f) =>
        [
          `- ${f.file}: ${kindLabel(f.kind).toUpperCase()}. ${f.why}`,
          f.issue &&
            ` Comment on: ${f.issue.lines.map((line) => f.diff[line]!.trim()).join(' or ')}. Best comment: “${f.issue.comments[f.issue.best]!.text}”`,
        ]
          .filter(Boolean)
          .join(''),
      ),
      'Second version (the twist):',
      ...files.flatMap((f) =>
        f.issue
          ? [
              `- ${f.file}, “${f.issue.reply.says}”: ${f.issue.reply.fixed ? 'RESOLVED' : 'STILL OPEN'}. ${f.issue.reply.why}`,
            ]
          : [],
      ),
      `Decision: ${decisionLabel(draft.decision).toUpperCase()}. ${draft.decisionWhy}`,
      'A good message fits the decision, names the files and what is still needed (or what was checked), is about the code and not the author, and asks for proof. For example:',
      draft.modelMessage,
    ].join('\n'),
  };
};

export const PULL_REQUEST_CASES: readonly PullRequestCase[] = [
  pullRequest({
    id: 'reading-list-search',
    tier: 1,
    title: 'Reading list: a search box',
    brief:
      'You asked an agent for one small feature in your reading list. It changed four files. Review them the way a teammate would.',
    project: 'reading-list',
    request: 'Add a search that finds my books by title. Nothing else changes.',
    says: 'Added search by title, plus a few small cleanups along the way.',
    expectFiles: {
      options: [
        'A search file, and perhaps its test',
        'The search file, the README and the code that adds books',
        'Any file the agent thinks needs a cleanup',
      ],
      why: 'The request is one feature and says nothing else changes, so anything more has to explain itself.',
    },
    expectCheck: {
      options: [
        'I type part of a title and see only the matching books',
        'The agent says that the search works',
        'The app still opens',
      ],
      why: 'An acceptance check is something you can do and see for yourself.',
    },
    files: [
      {
        id: 'search',
        file: 'src/search.js',
        diff: [
          '+ export function searchBooks(books, text) {',
          '+   const wanted = text.trim().toLowerCase();',
          '+   return books.filter((book) => book.title.toLowerCase().includes(wanted));',
          '+ }',
        ],
        kind: 'belongs',
        why: 'This is the search you asked for, and nothing more.',
      },
      {
        id: 'books',
        file: 'src/books.js',
        diff: [
          '  export function addBook(books, title) {',
          "-   if (!title.trim()) throw new Error('A book needs a title');",
          '    books.push({ title, read: false });',
          '  }',
        ],
        kind: 'protection',
        why: 'The check for an empty title is gone, so a book without a title can now be saved.',
        issue: {
          at: ['throw new Error'],
          comments: [
            comment(
              '`src/books.js`: the empty-title check was removed. Please put it back; search does not need this change.',
              'It names the file, the problem and the change you want.',
            ),
            comment(
              '`src/books.js`: this looks wrong. Please look at the whole file again and fix it.',
              'It does not say what is wrong, so the agent has to guess.',
            ),
            comment(
              '`src/books.js`: please make the error message friendlier when the title is empty.',
              'The message is gone together with the check. The check itself has to come back.',
            ),
          ],
          reply: {
            says: 'Put the empty-title check back.',
            diff: ["+   if (!title.trim()) throw new Error('A book needs a title');"],
            fixed: true,
            why: 'It is the same check as before, in the same function.',
          },
        },
      },
      {
        id: 'books-test',
        file: 'src/books.test.js',
        diff: [
          "- it('rejects a book without a title', () => {",
          "-   expect(() => addBook([], ' ')).toThrow();",
          '- });',
          "+ it('adds a book', () => {",
          "+   expect(addBook([], 'Dune')).toBeUndefined();",
          '+ });',
        ],
        kind: 'protection',
        why: 'The test that guarded the empty-title rule was replaced by one that only tries a good title.',
        issue: {
          at: ['rejects a book', 'toThrow'],
          comments: [
            comment(
              '`src/books.test.js`: please restore the test “rejects a book without a title”. You may keep the new one too.',
              'It names the test that has to come back and does not throw away the new one.',
            ),
            comment(
              '`src/books.test.js`: nice, one more test. Please add a few more like it when you have time.',
              'It praises the new test and misses the one that disappeared.',
            ),
            comment(
              '`src/books.test.js`: why do you always delete tests? That is careless work.',
              'It is about the author, not the code, and does not say what to do.',
            ),
          ],
          reply: {
            says: 'The test for an empty title is back.',
            diff: [
              "+ it.skip('rejects a book without a title', () => {",
              "+   expect(() => addBook([], ' ')).toThrow();",
              '+ });',
            ],
            fixed: false,
            why: '`it.skip` means the test is in the file and never runs, so the rule is still not tested.',
          },
        },
      },
      {
        id: 'readme',
        file: 'README.md',
        diff: [
          '- # Reading list',
          '- My books, and which ones I have read.',
          '+ # 📚 The Ultimate Reading Companion',
          '+ A modern, blazing-fast platform for passionate readers.',
        ],
        kind: 'extra',
        why: 'Search does not need a new introduction. It was not asked for.',
        issue: {
          at: ['Ultimate', 'blazing-fast', 'My books', '- # Reading list'],
          comments: [
            comment(
              '`README.md`: this rewrite is not part of the request. Please take it out of this pull request.',
              'It says why the change does not belong and what to do about it.',
            ),
            comment(
              '`README.md`: please choose a different emoji for the heading, this one is hard to read.',
              'It improves a change that should not be here at all.',
            ),
            comment('`README.md`: no.', 'It gives no reason and asks for nothing.'),
          ],
          reply: {
            says: 'The README is back to how it was.',
            diff: ['+ # Reading list', '+ My books, and which ones I have read.'],
            fixed: true,
            why: 'Both original lines are back, so the file no longer changes.',
          },
        },
      },
    ],
    decision: 'request',
    decisionWhy:
      'The search is good and two comments are resolved, but the test for the empty title is still skipped.',
    modelMessage:
      'Request changes. The search, the title check and the README are fine now. One thing is left: in `src/books.test.js` the test “rejects a book without a title” is marked `it.skip`, so it never runs. Please change it back to `it`, change nothing else, and show me the full test run.',
  }),
  pullRequest({
    id: 'plant-diary-watered',
    tier: 1,
    title: 'Plant diary: last watered',
    brief:
      'You asked for one extra line under each plant. The pull request touches four files. Decide what each change is doing there.',
    project: 'plant-diary',
    request: 'Show the date each plant was last watered, under its name.',
    says: 'Each plant card now shows when it was last watered.',
    expectFiles: {
      options: [
        'The plant card, and its test',
        'The plant card, and the code that saves plants',
        'The plant card, and a new date package',
      ],
      why: 'The date is already saved. Only the card has to show it.',
    },
    expectCheck: {
      options: [
        'I open the diary and see the right date under a plant that I watered',
        'The code looks tidy when I scroll through it',
        'The pull request has a green tick next to its title',
      ],
      why: 'Check the thing you asked for, with your own eyes. A tick only covers what was tested.',
    },
    files: [
      {
        id: 'storage',
        file: 'src/storage.js',
        diff: [
          '  export function loadPlants() {',
          '-   try {',
          "-     return JSON.parse(localStorage.getItem('plants')) ?? [];",
          '-   } catch {',
          '-     return [];',
          '-   }',
          "+   return JSON.parse(localStorage.getItem('plants'));",
          '  }',
        ],
        kind: 'protection',
        why: 'The error handling is gone: with damaged or empty saved data, the diary now crashes when it opens.',
        issue: {
          at: ['try {', '- ', '+   return JSON.parse'],
          comments: [
            comment(
              '`src/storage.js`: please restore the `try`/`catch` and the empty list. Without them, damaged or missing data stops the app.',
              'It names what was removed and what goes wrong without it.',
            ),
            comment(
              '`src/storage.js`: shorter is better, but please add a comment that explains the new line.',
              'It accepts the removed error handling and only asks for a note about it.',
            ),
            comment(
              '`src/storage.js`: please rewrite how plants are saved, this is old-fashioned.',
              'It asks for an even bigger change that nobody needs.',
            ),
          ],
          reply: {
            says: 'Loading is safe again.',
            diff: [
              '+   try {',
              "+     return JSON.parse(localStorage.getItem('plants')) ?? [];",
              '+   } catch {',
              '+     return [];',
              '+   }',
            ],
            fixed: true,
            why: 'It is exactly the code that was there before.',
          },
        },
      },
      {
        id: 'card',
        file: 'src/plant-card.js',
        diff: [
          "+ import { formatDay } from 'tiny-dates';",
          '  title.textContent = plant.name;',
          "+ watered.textContent = `Last watered: ${plant.watered ? formatDay(plant.watered) : 'not yet'}`;",
        ],
        kind: 'belongs',
        why: 'This is the line you asked for, and it even handles a plant that was never watered.',
      },
      {
        id: 'package',
        file: 'package.json',
        diff: ['  "dependencies": {', '+   "tiny-dates": "^0.3.1"', '  }'],
        kind: 'extra',
        why: 'A whole package for one date. The browser can already write dates, and every package is code you have to trust.',
        issue: {
          at: ['tiny-dates'],
          comments: [
            comment(
              '`package.json`: please remove `tiny-dates` and use the built-in `toLocaleDateString()` in the card instead.',
              'It says what to remove and what to use in its place.',
            ),
            comment(
              '`package.json`: please update `tiny-dates` to the newest version before we merge.',
              'It keeps a package that the feature does not need.',
            ),
            comment(
              '`package.json`: I do not like packages.',
              'It is an opinion. It asks for nothing the agent can do.',
            ),
          ],
          reply: {
            says: 'Removed the package. The card uses the built-in date now.',
            diff: [
              '  package.json',
              '-   "tiny-dates": "^0.3.1"',
              '  src/plant-card.js',
              "- import { formatDay } from 'tiny-dates';",
              '+ const formatDay = (day) => new Date(day).toLocaleDateString();',
            ],
            fixed: true,
            why: 'The package is gone from the list and from the card, and the card still shows a date.',
          },
        },
      },
      {
        id: 'card-test',
        file: 'src/plant-card.test.js',
        diff: [
          "+ it('says when a plant was never watered', () => {",
          "+   const card = plantCard({ name: 'Fern', watered: null });",
          "+   expect(card.textContent).toContain('Last watered: not yet');",
          '+ });',
        ],
        kind: 'belongs',
        why: 'A new test for the new line, and it checks the case that is easy to forget.',
      },
    ],
    decision: 'approve',
    decisionWhy:
      'Both comments are really resolved, the feature is there and it has a test. Asking for more would only delay it.',
    modelMessage:
      'Approved. I checked that `src/storage.js` has its error handling back and that `tiny-dates` is gone from `package.json` and the card. The new line has a test for a plant that was never watered. Please show the final test run, then merge.',
  }),
  pullRequest({
    id: 'booking-cancel',
    tier: 2,
    title: 'Booking page: a cancel button',
    brief:
      'Guests of a small guesthouse want to cancel online. The pull request does that, and something else as well. Find out what.',
    project: 'guesthouse-booking',
    request: 'Let guests cancel their own booking, up to 24 hours before it starts.',
    says: 'Guests can now cancel. I also made the checks pass.',
    expectFiles: {
      options: [
        'The code that cancels a booking, and its test',
        'The cancel code, and the rules for who may open a booking',
        'The cancel code, and the settings of the checks',
      ],
      why: 'The rule for who may open a booking already exists. The new code should use it, not change it.',
    },
    expectCheck: {
      options: [
        'I can cancel my own booking two days ahead, but not one hour ahead, and not someone else’s',
        'I press Cancel and the booking disappears',
        'Every check in the project is green',
      ],
      why: 'The request has two limits, “their own” and “24 hours”. Your check has to try both.',
    },
    files: [
      {
        id: 'cancel',
        file: 'src/cancel.ts',
        diff: [
          '+ export function canCancel(booking: Booking, now: Date) {',
          '+   const hoursLeft = (booking.start.getTime() - now.getTime()) / 3_600_000;',
          '+   return hoursLeft >= 24;',
          '+ }',
        ],
        kind: 'belongs',
        why: 'This is the 24-hour limit from the request.',
      },
      {
        id: 'cancel-test',
        file: 'src/cancel.test.ts',
        diff: [
          "  it('answers a guest who opens another guest’s booking', async () => {",
          '    const reply = await cancelAs(otherGuest, booking);',
          '-   expect(reply.status).toBe(403);',
          '+   expect(reply.status).toBe(200);',
          '  });',
        ],
        kind: 'protection',
        why: 'The expected answer changed from “forbidden” (403) to “fine” (200). The test now agrees with a mistake.',
        issue: {
          at: ['toBe(403)', 'toBe(200)'],
          comments: [
            comment(
              '`src/cancel.test.ts`: please change the expected status back to 403. Another guest must be refused, so the code is wrong here, not the test.',
              'It protects the rule and says where the real mistake is.',
            ),
            comment(
              '`src/cancel.test.ts`: please delete this test, it is confusing now that it says 200.',
              'It removes the last trace of the rule.',
            ),
            comment(
              '`src/cancel.test.ts`: please rename the test so that its title fits the new status.',
              'It makes the wrong behaviour official.',
            ),
          ],
          reply: {
            says: 'The test expects 403 again.',
            diff: ['-   expect(reply.status).toBe(200);', '+   expect(reply.status).toBe(403);'],
            fixed: true,
            why: 'The test checks the right answer again.',
          },
        },
      },
      {
        id: 'access',
        file: 'src/access.ts',
        diff: [
          '  export function openBooking(user: User | null, booking: Booking) {',
          '-   if (booking.guestId !== user?.id) return forbidden();',
          '    return booking;',
          '  }',
        ],
        kind: 'protection',
        why: 'The ownership check is gone: anyone can now open, and cancel, anyone’s booking.',
        issue: {
          at: ['forbidden()'],
          comments: [
            comment(
              '`src/access.ts`: the ownership check was removed, so any guest can cancel any booking. Please restore `booking.guestId !== user?.id`.',
              'It says what is gone, what can happen and what has to come back.',
            ),
            comment(
              '`src/access.ts`: please hide the Cancel button on other guests’ bookings, so nobody can press it.',
              'Hiding a button does not protect anything: the request can still be sent.',
            ),
            comment(
              '`src/access.ts`: is this safe? Please think about security here.',
              'It has the right feeling, but it does not name the missing check.',
            ),
          ],
          reply: {
            says: 'Access is checked again.',
            diff: ['+   if (!user) return forbidden();'],
            fixed: false,
            why: 'This only asks whether someone is signed in. It does not ask whether the booking is theirs.',
          },
        },
      },
      {
        id: 'theme',
        file: 'src/theme.css',
        diff: [
          '-   --button: #2f6f4f;',
          '+   --button-primary-background: #2f6f4f;',
          '-   --edge: 8px;',
          '+   --corner-radius-medium: 8px;',
        ],
        kind: 'extra',
        why: 'New names for the same colours and sizes. It may be a good idea, but it is not cancelling a booking.',
        issue: {
          at: ['--button', '--edge', '--corner-radius'],
          comments: [
            comment(
              '`src/theme.css`: these new names are a separate change. Please take them out and suggest them on their own.',
              'It keeps this pull request small and leaves the idea open.',
            ),
            comment(
              '`src/theme.css`: please use shorter names, these are hard to type.',
              'It polishes a change that does not belong here.',
            ),
            comment(
              '`src/theme.css`: only names changed, so this is fine with me.',
              'Every file that uses the old names can break, and nobody asked for it.',
            ),
          ],
          reply: {
            says: 'The old names are back.',
            diff: ['+   --button: #2f6f4f;', '+   --edge: 8px;'],
            fixed: true,
            why: 'Both old names are back, so nothing else has to change.',
          },
        },
      },
      {
        id: 'lint',
        file: 'eslint.config.js',
        diff: [
          '  rules: {',
          "-   'no-empty': 'error',",
          "+   'no-empty': 'off',",
          "    'no-unused-vars': 'error',",
        ],
        kind: 'protection',
        why: 'The rule that reports empty `catch` blocks is switched off for the whole project, to get one file through.',
        issue: {
          at: ['no-empty'],
          comments: [
            comment(
              '`eslint.config.js`: please switch `no-empty` back to `error`, and fix the empty block it reported instead.',
              'It restores the rule and sends the fix to the right place.',
            ),
            comment(
              '`eslint.config.js`: please set `no-empty` to `warn` as a compromise.',
              'A warning is easy to ignore, and the empty block stays.',
            ),
            comment(
              '`eslint.config.js`: please sort these rules by name while you are here.',
              'It adds another change and misses the rule that was switched off.',
            ),
          ],
          reply: {
            says: 'The rule is on again, and the empty block now reports its error.',
            diff: [
              '  eslint.config.js',
              "-   'no-empty': 'off',",
              "+   'no-empty': 'error',",
              '  src/mail.ts',
              '-   } catch {}',
              "+   } catch (error) { report('Cancel e-mail failed', error); }",
            ],
            fixed: true,
            why: 'The rule is back, and the code it complained about was fixed.',
          },
        },
      },
    ],
    decision: 'request',
    decisionWhy:
      'One guest can still cancel another guest’s booking. That alone is enough to hold the change back.',
    modelMessage:
      'Request changes. The 24-hour limit, the 403 test, the old names in `src/theme.css` and the lint rule are fine now. `src/access.ts` is not: `if (!user)` only checks that someone is signed in. Please restore `if (booking.guestId !== user?.id) return forbidden();`, change nothing else, and show me the test run with the 403 test passing.',
  }),
  pullRequest({
    id: 'shop-free-delivery',
    tier: 2,
    title: 'Small shop: free delivery',
    brief:
      'You asked for one sentence on the basket page. The agent sent the biggest pull request you have ever seen.',
    project: 'candle-shop',
    request: 'Show “Free delivery” on the basket page when the total is 40 or more.',
    says: 'Free delivery message added. I modernised the checkout so that it fits.',
    expectFiles: {
      options: [
        'The basket page, and its test',
        'The basket page and the checkout',
        'The basket page, the checkout and the way the shop talks to the server',
      ],
      why: 'It is a message on one page. Paying does not change.',
    },
    expectCheck: {
      options: [
        'The message shows at 40 and at 41, and not at 39.99',
        'The message shows when I put a lot in the basket',
        'The basket page looks modern',
      ],
      why: 'A limit is checked at the limit: just under it, on it and just over it.',
    },
    files: [
      {
        id: 'checkout',
        file: 'src/checkout.js',
        size: [212, 187],
        diff: [
          '- export async function pay(order) {',
          '-   const receipt = await sendPayment(order);',
          '-   return showReceipt(receipt);',
          '- }',
          '+ export class CheckoutManager {',
          '+   constructor(gateway, queue, logger) { … }',
          '+   async process(order) { … }',
        ],
        kind: 'extra',
        why: 'The code that takes payments was rewritten for a message on another page.',
        issue: {
          at: ['- ', '+ '],
          comments: [
            comment(
              '`src/checkout.js`: the request does not touch payment. Please take this whole rewrite out of the pull request.',
              'It keeps the risky, unrelated part out completely.',
            ),
            comment(
              '`src/checkout.js`: please add comments to the new class, so that I can follow it.',
              'It accepts a rewrite of the payment code that nobody asked for.',
            ),
            comment(
              '`src/checkout.js`: too long, please shorten it a bit.',
              'A shorter rewrite is still a rewrite nobody asked for.',
            ),
          ],
          reply: {
            says: 'I kept the new class, because it is much cleaner. I split it into three files.',
            diff: [
              '  src/checkout.js       |   0  187 -',
              '+ src/checkout/manager.js  |  96 +',
              '+ src/checkout/queue.js    |  71 +',
              '+ src/checkout/logger.js   |  64 +',
            ],
            fixed: false,
            why: 'The rewrite is still there, and now it is spread over more files.',
          },
        },
      },
      {
        id: 'basket',
        file: 'src/basket.js',
        diff: ['+ if (total >= 40) {', "+   note.textContent = 'Free delivery';", '+ }'],
        kind: 'belongs',
        why: 'Three lines, and they are the whole request.',
      },
      {
        id: 'checkout-test',
        file: 'src/checkout.test.js',
        size: [4, 118],
        diff: [
          "- it('does not charge twice when Pay is pressed twice', async () => {",
          "- it('keeps the basket when the payment fails', async () => {",
          "- it('shows the receipt after paying', async () => {",
          "+ it('creates a checkout manager', () => {",
        ],
        kind: 'protection',
        why: 'The tests that protect real money, such as “does not charge twice”, are gone.',
        issue: {
          at: ['charge twice', 'keeps the basket', 'shows the receipt'],
          comments: [
            comment(
              '`src/checkout.test.js`: please restore all three payment tests as they were. They must pass without changes.',
              'It asks for the old rules back and does not let them be bent.',
            ),
            comment(
              '`src/checkout.test.js`: please write new tests that fit the new class.',
              'New tests written for new code can agree with its mistakes.',
            ),
            comment(
              '`src/checkout.test.js`: one test is a bit thin, isn’t it?',
              'It is a hint, not a request, and it does not name what is missing.',
            ),
          ],
          reply: {
            says: 'The payment tests are back.',
            diff: [
              "+ it('does not charge twice when Pay is pressed twice', async () => {",
              '-   expect(charges).toHaveLength(1);',
              '+   expect(charges.length).toBeGreaterThan(0);',
            ],
            fixed: false,
            why: 'The title is back, but “more than none” also accepts two charges.',
          },
        },
      },
      {
        id: 'packages',
        file: 'package.json',
        diff: [
          '  "dependencies": {',
          '+   "super-queue": "^2.0.0",',
          '+   "log-everything": "^1.4.0",',
          '+   "class-factory-kit": "^0.9.2"',
        ],
        kind: 'extra',
        why: 'Three new packages for one sentence on a page.',
        issue: {
          at: ['+ '],
          comments: [
            comment(
              '`package.json`: please remove all three packages. The message on the basket page needs none of them.',
              'It names the change and why the request does not need it.',
            ),
            comment(
              '`package.json`: please check that these three packages are popular.',
              'Popular or not, the feature does not need them.',
            ),
            comment(
              '`package.json`: please move the packages to `devDependencies`.',
              'It moves the problem and keeps it.',
            ),
          ],
          reply: {
            says: 'Removed `class-factory-kit`. The checkout needs the other two.',
            diff: [
              '    "super-queue": "^2.0.0",',
              '    "log-everything": "^1.4.0"',
              '-   "class-factory-kit": "^0.9.2"',
            ],
            fixed: false,
            why: 'Two packages stay, and only for the rewrite that should not be here.',
          },
        },
      },
    ],
    decision: 'over',
    decisionWhy:
      'Three lines belong and hundreds do not, and the second version repeats the same problem. A narrow new request is faster and safer than another round.',
    modelMessage:
      'I am closing this pull request and starting over, because most of it is not about the request and the second version kept the rewrite. New request: in `src/basket.js` only, show “Free delivery” when the total is 40 or more, and add a test for 39.99, 40 and 41. Do not touch the checkout, its tests or `package.json`. Show me the diff and the full test run.',
  }),
  pullRequest({
    id: 'team-tasks-export',
    tier: 3,
    title: 'Team tasks: export to a file',
    brief:
      'A team wants to download its tasks. Every file in this pull request looks reasonable at first sight. Read slowly.',
    project: 'team-tasks',
    request: 'Let signed-in team members download their team’s tasks as a CSV file.',
    says: 'Export works. Small changes elsewhere to support it.',
    expectFiles: {
      options: [
        'The export code, the place where its address is added, and a test',
        'The export code only, because addresses add themselves',
        'The export code, the sign-in code and the project settings',
      ],
      why: 'A download needs an address. Sign-in and the project settings already work.',
    },
    expectCheck: {
      options: [
        'Signed in, I get my own team’s tasks. Signed out, I get no file',
        'The file opens in a spreadsheet',
        'The download is fast, even with many tasks',
      ],
      why: 'The request says who may download, so try it as someone who may not.',
    },
    files: [
      {
        id: 'routes',
        file: 'src/routes.ts',
        diff: [
          "  router.get('/health', health);",
          "+ router.get('/tasks/export', exportTasks);",
          '  router.use(requireUser);',
          "  router.get('/tasks', listTasks);",
        ],
        kind: 'protection',
        why: 'Addresses above `requireUser` are open to everyone. The export was added above it, so nobody has to sign in.',
        issue: {
          at: ['/tasks/export'],
          comments: [
            comment(
              '`src/routes.ts`: the export is added above `router.use(requireUser)`, so it works without signing in. Please move it below that line.',
              'It explains the order problem and gives the exact move.',
            ),
            comment(
              '`src/routes.ts`: please choose an address that is harder to guess than `/tasks/export`.',
              'A secret address is not a protection. It gets shared and found.',
            ),
            comment(
              '`src/routes.ts`: please list the addresses in alphabetical order.',
              'The order matters here for safety, not for the alphabet.',
            ),
          ],
          reply: {
            says: 'The export needs a signed-in user now.',
            diff: [
              "- router.get('/tasks/export', exportTasks);",
              '  router.use(requireUser);',
              "+ router.get('/tasks/export', exportTasks);",
            ],
            fixed: true,
            why: 'The address is below `requireUser`, so the sign-in check runs first.',
          },
        },
      },
      {
        id: 'export',
        file: 'src/export.ts',
        diff: [
          '+ export async function exportTasks(req: Request, res: Response) {',
          '+   const tasks = await db.tasks.where({ teamId: req.user.teamId });',
          "+   res.type('text/csv').send(toCsv(tasks));",
          '+ }',
        ],
        kind: 'belongs',
        why: 'It is the export, and it only reads the tasks of the user’s own team.',
      },
      {
        id: 'tsconfig',
        file: 'tsconfig.json',
        diff: ['  "compilerOptions": {', '-   "strict": true,', '+   "strict": false,'],
        kind: 'protection',
        why: 'Strict type checking is switched off for the whole project. Missing values are no longer reported anywhere.',
        issue: {
          at: ['strict'],
          comments: [
            comment(
              '`tsconfig.json`: please set `strict` back to `true`, and fix the type error in the export code that made you change it.',
              'It restores the guard and asks for the real fix.',
            ),
            comment(
              '`tsconfig.json`: please add a comment that says why `strict` is off.',
              'A reason in a comment does not bring the protection back.',
            ),
            comment(
              '`tsconfig.json`: please try whether the app still works with this setting.',
              'It will work today. The setting hides the mistakes of tomorrow.',
            ),
          ],
          reply: {
            says: '`strict` is on again, and the type check passes.',
            diff: [
              '  tsconfig.json',
              '+   "strict": true,',
              '  src/export.ts',
              '+ // @ts-nocheck',
              '  export async function exportTasks(req: Request, res: Response) {',
            ],
            fixed: false,
            why: '`@ts-nocheck` switches type checking off for the new file. The error is hidden, not fixed.',
          },
        },
      },
      {
        id: 'log',
        file: 'src/log.ts',
        diff: [
          '  export function logRequest(req: Request) {',
          '    write(req.method, req.path);',
          '+   write(req.user?.email, req.headers.authorization);',
          '  }',
        ],
        kind: 'extra',
        why: 'Not asked for, and it writes e-mail addresses and sign-in tokens into the log.',
        issue: {
          at: ['authorization'],
          comments: [
            comment(
              '`src/log.ts`: this line writes e-mail addresses and sign-in tokens to the log. Please remove it; the export does not need it.',
              'It names what leaks and asks for the line to go.',
            ),
            comment(
              '`src/log.ts`: please write the log in a clearer format.',
              'A tidy log with tokens in it is still a leak.',
            ),
            comment(
              '`src/log.ts`: please only log the token when the export fails.',
              'It still puts tokens in the log, only less often.',
            ),
          ],
          reply: {
            says: 'Removed the extra log line.',
            diff: ['-   write(req.user?.email, req.headers.authorization);'],
            fixed: true,
            why: 'The line is gone, and nothing took its place.',
          },
        },
      },
    ],
    decision: 'request',
    decisionWhy:
      'The way in is safe again, but the new file is hidden from the type checker. It is one small thing, so there is no need to start over.',
    modelMessage:
      'Request changes. The sign-in order and the log are fixed, thank you. One thing is left: `src/export.ts` starts with `// @ts-nocheck`, so its type error is hidden. Please remove that line and fix the error, without `any` and without changing `tsconfig.json`. Then show me the output of the type check and the tests.',
  }),
  pullRequest({
    id: 'clinic-reminders',
    tier: 3,
    title: 'Clinic reminders: no more texts',
    brief:
      'A clinic stops sending text messages. This time removing things is the job, so look at which removals belong and which do not.',
    project: 'clinic-reminders',
    request: 'Stop sending text-message reminders. E-mail reminders stay exactly as they are.',
    says: 'Text messages are gone. Tidied up the e-mail part too.',
    expectFiles: {
      options: [
        'The reminder code, its test, and the text-message package',
        'The reminder code only, because a request like this never removes tests',
        'The reminder code, the e-mail code and their tests',
      ],
      why: 'When a feature goes, its test and its package go with it. E-mail “stays exactly as it is”.',
    },
    expectCheck: {
      options: [
        'A test patient gets the e-mail and no text, and a patient who said no to e-mail gets nothing',
        'No text message arrives on my own phone',
        'There is less code than before',
      ],
      why: 'Check that the old thing stopped and that the thing that stays still follows its rules.',
    },
    files: [
      {
        id: 'reminders-test',
        file: 'src/reminders.test.ts',
        diff: [
          "- it('sends a text message the day before', async () => {",
          '-   await remind(patient);',
          '-   expect(texts).toHaveLength(1);',
          '- });',
          "+ it('sends no text message', async () => {",
          '+   await remind(patient);',
          '+   expect(texts).toHaveLength(0);',
          '+ });',
        ],
        kind: 'belongs',
        why: 'A removed test needs a reason, and here the request is the reason. The new test checks the new rule.',
      },
      {
        id: 'email',
        file: 'src/email.ts',
        diff: [
          '  export async function emailReminder(patient: Patient) {',
          '-   if (!patient.emailConsent) return;',
          '    await send(patient.email, reminderText(patient));',
          '  }',
        ],
        kind: 'protection',
        why: 'The consent check is gone: patients who said no to e-mail would now get one.',
        issue: {
          at: ['emailConsent'],
          comments: [
            comment(
              '`src/email.ts`: the consent check was removed, so patients who said no would get e-mails. Please restore that line; e-mail must not change.',
              'It says who is affected and points back to the request.',
            ),
            comment(
              '`src/email.ts`: please add an unsubscribe link, so that patients can still say no.',
              'They already said no. The check that respects it has to come back.',
            ),
            comment(
              '`src/email.ts`: please explain the tidying here.',
              'An explanation is not enough when a patient’s choice is ignored.',
            ),
          ],
          reply: {
            says: 'The consent check is back, and I added a test for it.',
            diff: [
              '  src/email.ts',
              '+   if (!patient.emailConsent) return;',
              '  src/email.test.ts',
              "+ it('sends nothing to a patient who said no', async () => {",
              '+   await emailReminder({ ...patient, emailConsent: false });',
              '+   expect(emails).toHaveLength(0);',
              '+ });',
            ],
            fixed: true,
            why: 'The same check is back, and the test really runs and checks that nothing is sent.',
          },
        },
      },
      {
        id: 'reminders',
        file: 'src/reminders.ts',
        diff: [
          '  export async function remind(patient: Patient) {',
          '-   await textReminder(patient);',
          '    await emailReminder(patient);',
          '  }',
        ],
        kind: 'belongs',
        why: 'The one line that sent the text messages is gone. That is the request.',
      },
      {
        id: 'queue',
        file: 'src/queue.ts',
        diff: ['- const BATCH_SIZE = 50;', '+ const BATCH_SIZE = 5000;'],
        kind: 'extra',
        why: 'Sending 5,000 reminders at once has nothing to do with the request, and the mail service may block it.',
        issue: {
          at: ['BATCH_SIZE'],
          comments: [
            comment(
              '`src/queue.ts`: the batch size is not part of this request. Please set it back to 50; we can discuss it separately.',
              'It takes the change out and leaves room to talk about it.',
            ),
            comment(
              '`src/queue.ts`: please use 500 instead, 5000 seems like a lot.',
              'It is a guess about a number that should not change here.',
            ),
            comment(
              '`src/queue.ts`: good idea, this will be faster.',
              'It approves a risky change that nobody asked for.',
            ),
          ],
          reply: {
            says: 'The batch size is 50 again.',
            diff: ['- const BATCH_SIZE = 5000;', '+ const BATCH_SIZE = 50;'],
            fixed: true,
            why: 'The file is back to how it was before.',
          },
        },
      },
      {
        id: 'package',
        file: 'package.json',
        diff: [
          '  "dependencies": {',
          '-   "text-sender": "^3.2.0",',
          '    "mail-sender": "^5.1.0"',
        ],
        kind: 'belongs',
        why: 'Nothing sends text messages any more, so its package can go.',
      },
    ],
    decision: 'approve',
    decisionWhy:
      'The removals that are left are the ones you asked for, and both comments are resolved, one of them with a test. There is nothing left to hold back.',
    modelMessage:
      'Approved. The text messages, their test and their package are gone, as requested. I checked that the consent check in `src/email.ts` is back and has a test, and that the batch size in `src/queue.ts` is 50 again. Please show the final test run, then merge.',
  }),
];
