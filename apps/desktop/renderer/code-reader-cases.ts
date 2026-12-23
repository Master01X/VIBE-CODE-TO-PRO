import type { LabCase } from './lab-engine.js';

export type DrillRoundKind = 'purpose' | 'value' | 'output' | 'next' | 'fail' | 'remove' | 'ai';

/** Where the trace pauses: just before a traced line runs for the n-th time, or `'end'`. */
export type TracePoint = readonly [line: number, occurrence: number] | 'end';

/** What really happens when a line is deleted, checked by running the code without it. */
export type RemovedEffect =
  { readonly throws: 'ReferenceError' | 'TypeError' } | { readonly prints: readonly string[] };

/** One round as written in the bank; the panels before and after are derived from the trace. */
export interface RoundSpec {
  readonly id: string;
  readonly kind: DrillRoundKind;
  readonly prompt: string;
  /** The paused (highlighted) line. */
  readonly line: number;
  readonly answer: string;
  /** One or two sentences: why the answer is right. */
  readonly why: string;
  /** Levels 1-2: points at the method, never at the answer. */
  readonly hint?: string;
  readonly options?: readonly string[];
  /** `next` rounds: answer by clicking a code line, or by choosing an option. */
  readonly pick?: 'line' | 'option';
  /** `next` rounds answered by a line: which run of the paused line is meant (default 1). */
  readonly occurrence?: number;
  readonly proofLine?: number;
  readonly failReason?: string;
  readonly failOptions?: readonly string[];
  /** Execution rounds: where the trace is paused once this round is answered. */
  readonly at?: TracePoint;
  /** Execution rounds: the state panel at `at` (expression → value as the debugger shows it). */
  readonly state?: Readonly<Record<string, string>>;
  /** Execution rounds: everything printed by `at`. */
  readonly printed?: readonly string[];
  /** `value` rounds: the expression asked about. */
  readonly ask?: string;
  /** `remove` rounds: the real effect of deleting the paused line. */
  readonly removed?: RemovedEffect;
}

export interface DrillRound extends RoundSpec {
  readonly stateBefore: Readonly<Record<string, string>>;
  readonly stateAfter: Readonly<Record<string, string>>;
  readonly outputBefore: readonly string[];
  readonly outputAfter: readonly string[];
}

/** How a snippet runs in the trace tests: plain JS, a fetch that answers 404, or a page. */
export type SnippetEnv = 'plain' | 'fetch-404' | 'dom-two-clicks';

export interface CodeSnippet {
  readonly id: string;
  readonly title: string;
  readonly purpose: string;
  readonly code: string;
  readonly env: SnippetEnv;
  /** Lines the trace tests pause on (each starts a statement). */
  readonly trace: readonly number[];
  /** What the code really prints (for a page: the label text after two clicks). */
  readonly finalOutput: readonly string[];
  /** A snippet with a bug: the one-line fix and what the fixed code prints. */
  readonly fix?: {
    readonly line: number;
    readonly text: string;
    readonly output: readonly string[];
  };
  readonly rounds: readonly DrillRound[];
}

/** One line of a step-through: the line that just ran, then every variable in scope and the output. */
export interface DrillStep {
  readonly line: number;
  readonly vars: readonly (readonly [name: string, value: string])[];
  readonly out: readonly string[];
}

/** A snippet's step-through, and how many steps each round lets the learner see once answered. */
export interface DrillSteps {
  readonly steps: readonly DrillStep[];
  readonly reach: Readonly<Record<string, number>>;
}

export interface CodeReaderCase extends LabCase {
  readonly snippets: readonly CodeSnippet[];
}

export interface SnippetSpec extends Omit<CodeSnippet, 'code' | 'rounds' | 'env'> {
  readonly code: readonly string[];
  readonly env?: SnippetEnv;
  readonly rounds: readonly RoundSpec[];
}

/**
 * Builds the panels the learner sees: a round that moves the trace shows the state and output
 * at its pause point once answered; a what-if round (purpose, remove, AI claim, the bug hunt)
 * leaves both panels as they were. So a panel never shows what a later round asks.
 */
export const snippet = (spec: SnippetSpec): CodeSnippet => {
  let state: Readonly<Record<string, string>> = {};
  let printed: readonly string[] = [];
  const rounds = spec.rounds.map((round): DrillRound => {
    const stateBefore = state;
    const outputBefore = printed;
    if (round.at) {
      state = round.state ?? {};
      printed = round.printed ?? printed;
    }
    return { ...round, stateBefore, stateAfter: state, outputBefore, outputAfter: printed };
  });
  return { ...spec, env: spec.env ?? 'plain', code: spec.code.join('\n'), rounds };
};

const purposeHint = 'Skim to the end first: what does the code show or give back at the end?';
export const TF = ['True', 'False'] as const;

export interface CaseSpec extends Omit<CodeReaderCase, 'answerKey'> {
  /** For the Scorer: the misreadings this set's wrong answers stand for. */
  readonly misconceptions: readonly string[];
}

export const makeCase = ({ misconceptions, ...base }: CaseSpec): CodeReaderCase => ({
  ...base,
  answerKey: [
    `Set: ${base.title}.`,
    ...base.snippets.flatMap((s) => [
      `${s.title}: purpose: ${s.purpose}`,
      ...s.rounds.map(
        (r) =>
          `  ${r.id} (${r.kind}): ${r.answer}${r.failReason ? ` because ${r.failReason}` : ''}${r.proofLine ? `; proof line ${r.proofLine}` : ''}. ${r.why}`,
      ),
    ]),
    `Common wrong answers and what they show: ${misconceptions.join(' ')}`,
  ].join('\n'),
});

export const CODE_READER_CASES: readonly CodeReaderCase[] = [
  makeCase({
    id: 'variables-and-reassignment',
    tier: 1,
    title: 'Variables that change',
    brief:
      'Two short scripts where a variable is given a new value. Keep the current value of each variable in your head, line by line.',
    misconceptions: [
      'Answering with the starting value means the learner reads a variable as fixed, not as a box whose content is replaced.',
      'Expecting every line to print means they confuse changing a value with showing it.',
      'Answering with quotes in printed text means they mix up a string value with what console.log shows.',
    ],
    snippets: [
      snippet({
        id: 'basket',
        title: 'basket.js',
        purpose: 'Work out a basket total with tax and print it.',
        code: [
          'let total = 20;',
          'total = total + 5;',
          'const tax = 2;',
          'total = total + tax;',
          'console.log(total);',
        ],
        trace: [1, 2, 3, 4, 5],
        finalOutput: ['27'],
        rounds: [
          {
            id: 'basket-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Work out a basket total with tax and print it',
            options: [
              'Print the total after each step: 20, 25 and 27',
              'Work out a basket total with tax and print it',
              'Print the basket total before tax',
            ],
            hint: purposeHint,
            why: 'Only line 5 prints, and by then total includes the extra 5 and the tax.',
          },
          {
            id: 'basket-after-2',
            kind: 'value',
            prompt: 'What is `total` after line 2?',
            line: 2,
            ask: 'total',
            answer: '25',
            options: ['20', '5', '25', '205'],
            hint: 'Work out the right side with the current value first, then store the result back in total.',
            why: 'total + 5 uses the current 20, and the result 25 replaces the old value.',
            at: [3, 1],
            state: { total: '25' },
          },
          {
            id: 'basket-after-4',
            kind: 'value',
            prompt: 'What is `total` after line 4?',
            line: 4,
            ask: 'total',
            answer: '27',
            options: ['22', '25', '29', '27'],
            hint: 'Start from the total that line 2 left, not from 20.',
            why: 'Line 2 made total 25; line 4 adds tax (2).',
            at: [5, 1],
            state: { total: '27', tax: '2' },
          },
          {
            id: 'basket-remove-tax',
            kind: 'remove',
            prompt: 'If line 3 were deleted, what would happen when the code runs?',
            line: 3,
            answer: 'Line 4 stops with an error: tax is not defined',
            options: [
              'It prints 25',
              'Line 4 stops with an error: tax is not defined',
              'It prints 27 anyway',
              'It prints NaN',
            ],
            hint: 'Find where tax is used. Can a line use a name that was never created?',
            why: 'Line 4 reads tax, which would no longer exist, so JavaScript throws a ReferenceError.',
            removed: { throws: 'ReferenceError' },
          },
          {
            id: 'basket-print',
            kind: 'output',
            prompt: 'What does line 5 print?',
            line: 5,
            answer: '27',
            options: ['total', '20, 25, 27', '27', '25'],
            hint: 'console.log shows the value inside total at that moment, not its name.',
            why: 'It prints the current value of total.',
            at: 'end',
            state: { total: '27', tax: '2' },
            printed: ['27'],
          },
        ],
      }),
      snippet({
        id: 'greeting',
        title: 'greeting.js',
        purpose: 'Build a greeting for Ada and print it.',
        code: [
          'const first = "Ada";',
          'let message = "Hi";',
          'message = message + " " + first;',
          'message = message + "!";',
          'console.log(message);',
        ],
        trace: [1, 2, 3, 4, 5],
        finalOutput: ['Hi Ada!'],
        rounds: [
          {
            id: 'greeting-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Build a greeting for Ada and print it',
            options: [
              'Print Hi, then Ada, on two lines',
              'Change the name Ada to Hi',
              'Build a greeting for Ada and print it',
            ],
            hint: purposeHint,
            why: 'Lines 3 and 4 add to message; only line 5 prints.',
          },
          {
            id: 'greeting-after-3',
            kind: 'value',
            prompt: 'What is `message` after line 3?',
            line: 3,
            ask: 'message',
            answer: '"Hi Ada"',
            options: ['"HiAda"', '"Hi Ada"', '"Hi"', '"Ada"'],
            hint: '+ joins pieces of text exactly as written, including the " " in the middle.',
            why: '"Hi" + " " + "Ada" joins three pieces into "Hi Ada".',
            at: [4, 1],
            state: { first: '"Ada"', message: '"Hi Ada"' },
          },
          {
            id: 'greeting-after-4',
            kind: 'value',
            prompt: 'What is `message` after line 4?',
            line: 4,
            ask: 'message',
            answer: '"Hi Ada!"',
            options: ['"Hi!"', '"!"', '"Hi Ada"', '"Hi Ada!"'],
            hint: 'message already holds what line 3 built.',
            why: 'Line 4 adds "!" to the end of "Hi Ada".',
            at: [5, 1],
            state: { first: '"Ada"', message: '"Hi Ada!"' },
          },
          {
            id: 'greeting-remove-4',
            kind: 'remove',
            prompt: 'If line 4 were deleted, what would line 5 print?',
            line: 4,
            answer: 'Hi Ada',
            options: ['Hi Ada!', 'Hi', 'Hi Ada', 'An error: message is not defined'],
            hint: 'message is still created on line 2. Which change would be missing?',
            why: 'Only the "!" is added on line 4; without it message stays "Hi Ada".',
            removed: { prints: ['Hi Ada'] },
          },
          {
            id: 'greeting-print',
            kind: 'output',
            prompt: 'What does line 5 print?',
            line: 5,
            answer: 'Hi Ada!',
            options: ['"Hi Ada!"', 'Hi Ada!', 'message', 'Hi! Ada'],
            hint: 'Quotes mark text in code. Does console.log show them?',
            why: 'console.log prints the text itself, without the quotes.',
            at: 'end',
            state: { first: '"Ada"', message: '"Hi Ada!"' },
            printed: ['Hi Ada!'],
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'if-else',
    tier: 1,
    title: 'Branches: if and else',
    brief:
      'Two scripts that choose what to do. Test each condition with the real values and follow only the branch that runs.',
    misconceptions: [
      'Clicking a line inside a skipped branch means the learner reads code top to bottom without testing the condition.',
      'Expecting every branch to set the value means they think if / else if / else runs more than one block.',
      'Saying only members get free shipping means they read || as "and".',
      'Thinking a deleted line changes the result even though it never runs means they do not yet ask "does this line run?".',
    ],
    snippets: [
      snippet({
        id: 'ticket',
        title: 'ticket.js',
        purpose: 'Pick a ticket price by age and print it.',
        code: [
          'const age = 15;',
          'let price;',
          'if (age < 12) {',
          '  price = 5;',
          '} else if (age < 18) {',
          '  price = 8;',
          '} else {',
          '  price = 12;',
          '}',
          'console.log("Ticket: " + price);',
        ],
        trace: [1, 2, 3, 4, 6, 8, 10],
        finalOutput: ['Ticket: 8'],
        rounds: [
          {
            id: 'ticket-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Pick a ticket price by age and print it',
            options: [
              'Refuse a ticket to anyone under 18',
              'Pick a ticket price by age and print it',
              'Print the three ticket prices',
            ],
            hint: purposeHint,
            why: 'The if / else if / else sets one price for the age, and line 10 prints it.',
          },
          {
            id: 'ticket-branch',
            kind: 'next',
            pick: 'line',
            prompt: 'The checks start at line 3. Which line that sets `price` runs? Click it.',
            line: 3,
            answer: 'Line 6',
            hint: 'Test each condition with age = 15. The first one that is true wins; the rest are skipped.',
            why: '15 < 12 is false; 15 < 18 is true, so line 6 runs and the else is skipped.',
            at: [6, 1],
            state: { age: '15', price: 'undefined' },
          },
          {
            id: 'ticket-price',
            kind: 'value',
            prompt: 'What is `price` after line 6?',
            line: 6,
            ask: 'price',
            answer: '8',
            options: ['5', '12', '8', 'undefined'],
            hint: 'Only one block of an if / else if / else runs.',
            why: 'Line 6 sets price to 8, and the else on line 8 never runs.',
            at: [10, 1],
            state: { age: '15', price: '8' },
          },
          {
            id: 'ticket-remove-4',
            kind: 'remove',
            prompt: 'If line 4 were deleted, what would the code print?',
            line: 4,
            answer: 'Ticket: 8, as before',
            options: [
              'Ticket: undefined',
              'Ticket: 8, as before',
              'Ticket: 12',
              'An error on line 3',
            ],
            hint: 'Does line 4 even run when age is 15?',
            why: 'Line 4 only runs for ages under 12, so for 15 nothing changes.',
            removed: { prints: ['Ticket: 8'] },
          },
          {
            id: 'ticket-print',
            kind: 'output',
            prompt: 'What does line 10 print?',
            line: 10,
            answer: 'Ticket: 8',
            options: ['Ticket: price', 'Ticket: 8', 'Ticket: 5 8 12', 'Ticket: 12'],
            hint: 'The text "Ticket: " is joined to the value inside price.',
            why: 'price holds 8, so the joined text is Ticket: 8.',
            at: 'end',
            state: { age: '15', price: '8' },
            printed: ['Ticket: 8'],
          },
        ],
      }),
      snippet({
        id: 'shipping',
        title: 'shipping.js',
        purpose: 'Give free shipping for 3 or more items or for members, then print the cost.',
        code: [
          'const items = 3;',
          'const member = false;',
          'let shipping = 4;',
          'if (items >= 3 || member) {',
          '  shipping = 0;',
          '}',
          'if (member) {',
          '  console.log("Thanks for being a member!");',
          '}',
          'console.log("Shipping: " + shipping);',
        ],
        trace: [1, 2, 3, 4, 5, 7, 8, 10],
        finalOutput: ['Shipping: 0'],
        rounds: [
          {
            id: 'shipping-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Give free shipping for 3+ items or for members, then print the cost',
            options: [
              'Give free shipping only to members',
              'Give free shipping for 3+ items or for members, then print the cost',
              'Thank every customer and print the shipping cost',
            ],
            hint: purposeHint,
            why: 'Line 4 sets shipping to 0 when either condition is true; line 10 prints the cost.',
          },
          {
            id: 'shipping-or',
            kind: 'next',
            pick: 'line',
            prompt: 'Line 4 is about to be checked. Which line runs next? Click it.',
            line: 4,
            answer: 'Line 5',
            hint: '|| needs only one side to be true. Is items >= 3 true?',
            why: '3 >= 3 is true, so the whole condition is true even though member is false.',
            at: [5, 1],
            state: { items: '3', member: 'false', shipping: '4' },
          },
          {
            id: 'shipping-member',
            kind: 'next',
            pick: 'line',
            prompt: 'Line 7 is about to be checked. Which line runs next? Click it.',
            line: 7,
            answer: 'Line 10',
            hint: 'member is false. What happens to the block on lines 7 to 9?',
            why: 'if (member) is false, so line 8 is skipped and the code goes on at line 10.',
            at: [10, 1],
            state: { items: '3', member: 'false', shipping: '0' },
          },
          {
            id: 'shipping-claim',
            kind: 'ai',
            prompt:
              'An AI says: “Only members get free shipping.” True or false? Then click the line that proves it.',
            line: 4,
            answer: 'False',
            options: TF,
            proofLine: 4,
            hint: 'Read the condition on line 4 word by word.',
            why: 'Line 4 also gives free shipping to anyone with 3 or more items.',
          },
          {
            id: 'shipping-print',
            kind: 'output',
            prompt: 'What does the code print?',
            line: 10,
            answer: 'Shipping: 0',
            options: [
              'Shipping: 4',
              'Thanks for being a member! then Shipping: 0',
              'Shipping: 0',
              'Shipping: 04',
            ],
            hint: 'Count the console.log lines that actually run.',
            why: 'Line 8 is skipped, so only line 10 prints, with shipping now 0.',
            at: 'end',
            state: { items: '3', member: 'false', shipping: '0' },
            printed: ['Shipping: 0'],
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'loops-and-functions',
    tier: 1,
    title: 'Loops and function calls',
    brief:
      'A loop that adds up a list, and a function called twice. Track the loop counter turn by turn, and follow each call into the function and back.',
    misconceptions: [
      'Answering 10 for the running total mid-loop means the learner jumps to the end instead of tracing each turn.',
      'Clicking line 3 after the last turn means they forget the condition is checked before every turn, including the last.',
      'Answering 10 50 for the deleted return means they think a function gives back its input by default.',
      'Answering 12, 60 means they expect console.log to add commas between values.',
    ],
    snippets: [
      snippet({
        id: 'sum',
        title: 'sum.js',
        purpose: 'Add up the numbers in a list and print the sum.',
        code: [
          'const nums = [2, 3, 5];',
          'let total = 0;',
          'for (let i = 0; i < nums.length; i++) {',
          '  total = total + nums[i];',
          '}',
          'console.log(total);',
        ],
        trace: [1, 2, 3, 4, 6],
        finalOutput: ['10'],
        rounds: [
          {
            id: 'sum-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Add up the numbers in a list and print the sum',
            options: [
              'Print each number in the list',
              'Count how many numbers are in the list',
              'Add up the numbers in a list and print the sum',
            ],
            hint: purposeHint,
            why: 'The loop adds every item to total, and line 6 prints total once at the end.',
          },
          {
            id: 'sum-mid-loop',
            kind: 'value',
            prompt: 'Line 4 has run twice and is about to run a third time. What is `total` now?',
            line: 4,
            ask: 'total',
            answer: '5',
            options: ['3', '5', '10', '2'],
            hint: 'Write total down after each turn: start at 0, add nums[0], then add nums[1].',
            why: 'Turn 1 adds 2, turn 2 adds 3: 0 + 2 + 3 = 5.',
            at: [4, 3],
            state: { nums: '[2, 3, 5]', i: '2', total: '5' },
          },
          {
            id: 'sum-exit',
            kind: 'next',
            pick: 'line',
            occurrence: 3,
            prompt:
              'Line 4 has just run for the third time (i = 2). After i++ and the check, which line runs next? Click it.',
            line: 4,
            answer: 'Line 6',
            hint: 'i becomes 3. The condition is i < nums.length. Is 3 < 3?',
            why: '3 < 3 is false, so the loop ends and the code goes on after it, at line 6.',
            at: [6, 1],
            state: { nums: '[2, 3, 5]' },
          },
          {
            id: 'sum-after-loop',
            kind: 'value',
            prompt: 'What is `total` once the loop has finished?',
            line: 6,
            ask: 'total',
            answer: '10',
            options: ['7', '15', '10', '5'],
            hint: 'The third turn adds nums[2]. Is there a fourth turn?',
            why: 'The last turn adds 5. Then i becomes 3, and 3 < 3 is false, so the loop stops.',
            at: [6, 1],
            state: { nums: '[2, 3, 5]', total: '10' },
          },
          {
            id: 'sum-print',
            kind: 'output',
            prompt: 'What does line 6 print?',
            line: 6,
            answer: '10',
            options: ['2 3 5', '10', 'total', '5'],
            hint: 'Line 6 is outside the loop. How many times does it run?',
            why: 'It runs once, after the loop, and prints the final total.',
            at: 'end',
            state: { nums: '[2, 3, 5]', total: '10' },
            printed: ['10'],
          },
        ],
      }),
      snippet({
        id: 'add-tax',
        title: 'add-tax.js',
        purpose: 'Add 20% tax to two prices and print both.',
        code: [
          'function addTax(price) {',
          '  const tax = price * 0.2;',
          '  return price + tax;',
          '}',
          'const shirt = addTax(10);',
          'const shoes = addTax(50);',
          'console.log(shirt, shoes);',
        ],
        trace: [2, 3, 5, 6, 7],
        finalOutput: ['12 60'],
        rounds: [
          {
            id: 'tax-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Add 20% tax to two prices and print both',
            options: [
              'Add the two prices together',
              'Add 20% tax to two prices and print both',
              'Print only the tax on each item',
            ],
            hint: purposeHint,
            why: 'addTax returns a price plus 20%, and it is used for both items before printing.',
          },
          {
            id: 'tax-call',
            kind: 'next',
            pick: 'line',
            prompt: 'Line 5 calls addTax(10). Which line runs next? Click it.',
            line: 5,
            answer: 'Line 2',
            hint: 'A call jumps into the body of the function.',
            why: 'Calling addTax runs its body, starting at line 2, with price = 10.',
            at: [2, 1],
            state: { price: '10' },
          },
          {
            id: 'tax-shirt',
            kind: 'value',
            prompt: 'What is `shirt` after line 5?',
            line: 5,
            ask: 'shirt',
            answer: '12',
            options: ['10', '2', '12', '0.2'],
            hint: 'tax is 10 × 0.2. What does line 3 hand back?',
            why: 'tax is 2, and the function returns 10 + 2, which line 5 stores in shirt.',
            at: [6, 1],
            state: { shirt: '12' },
          },
          {
            id: 'tax-remove-return',
            kind: 'remove',
            prompt: 'If line 3 were deleted, what would line 7 print?',
            line: 3,
            answer: 'undefined undefined',
            options: ['10 50', 'undefined undefined', '2 10', '12 60'],
            hint: 'What does a function give back when it has no return?',
            why: 'Without return, a function gives back undefined, so shirt and shoes are both undefined.',
            removed: { prints: ['undefined undefined'] },
          },
          {
            id: 'tax-print',
            kind: 'output',
            prompt: 'What does line 7 print?',
            line: 7,
            answer: '12 60',
            options: ['12, 60', '60 12', 'shirt shoes', '12 60'],
            hint: 'console.log with two values prints them in order, on one line.',
            why: 'shoes is 50 + 10 = 60; the two values print separated by a space.',
            at: 'end',
            state: { shirt: '12', shoes: '60' },
            printed: ['12 60'],
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'array-methods',
    tier: 2,
    title: 'Array methods: map, filter, reduce',
    brief:
      'Lists transformed in one line each. Know what each method gives back, and find the bug that turns a cart total into NaN.',
    misconceptions: [
      'Saying prices is doubled means the learner thinks map changes the original list instead of returning a new one.',
      'Keeping 40 in the filter means they read > as >=.',
      'Expecting [6, 9, 15] means they think an arrow function with { } returns its last expression.',
      'Blaming reduce means they look where the symptom appears, not where the wrong value is made.',
    ],
    snippets: [
      snippet({
        id: 'prices',
        title: 'prices.js',
        purpose: 'Double each price, keep those over 40, and print them.',
        code: [
          'const prices = [10, 30, 20];',
          'const doubled = prices.map((n) => n * 2);',
          'const high = doubled.filter((n) => n > 40);',
          'console.log(high);',
          'console.log(prices);',
        ],
        trace: [1, 2, 3, 4, 5],
        finalOutput: ['[ 60 ]', '[ 10, 30, 20 ]'],
        rounds: [
          {
            id: 'prices-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Double each price, keep those over 40, and print them',
            options: [
              'Double the prices in the original list and print it',
              'Print the prices that were over 40 before doubling',
              'Double each price, keep those over 40, and print them',
            ],
            hint: purposeHint,
            why: 'map doubles into a new list, filter keeps the values over 40, and line 4 prints them.',
          },
          {
            id: 'prices-map',
            kind: 'value',
            prompt: 'What is `doubled` after line 2?',
            line: 2,
            ask: 'doubled',
            answer: '[20, 60, 40]',
            options: ['[10, 30, 20]', '[20, 60, 40]', '120', '[60]'],
            hint: 'map makes a new list with one result for each item, in the same order.',
            why: 'Each price is multiplied by 2: 10 → 20, 30 → 60, 20 → 40.',
            at: [3, 1],
            state: { prices: '[10, 30, 20]', doubled: '[20, 60, 40]' },
          },
          {
            id: 'prices-filter',
            kind: 'value',
            prompt: 'What is `high` after line 3?',
            line: 3,
            ask: 'high',
            answer: '[60]',
            options: ['[60, 40]', '[30]', 'true', '[60]'],
            hint: 'filter keeps items whose test is true. Test each of 20, 60 and 40.',
            why: 'Only 60 > 40. 40 > 40 is false, so 40 is dropped.',
            at: [4, 1],
            state: { prices: '[10, 30, 20]', doubled: '[20, 60, 40]', high: '[60]' },
          },
          {
            id: 'prices-claim',
            kind: 'ai',
            prompt:
              'An AI says: “Line 2 doubles the prices inside `prices`.” True or false? Then click the line that proves it.',
            line: 2,
            answer: 'False',
            options: TF,
            proofLine: 5,
            hint: 'Find a line that shows prices after the map has run.',
            why: 'map returns a new list; line 5 prints prices unchanged: [ 10, 30, 20 ].',
          },
          {
            id: 'prices-print',
            kind: 'output',
            prompt: 'What do lines 4 and 5 print?',
            line: 5,
            answer: '[ 60 ] then [ 10, 30, 20 ]',
            options: [
              '[ 60 ] then [ 20, 60, 40 ]',
              '[ 60 ] then [ 10, 30, 20 ]',
              '60 then 10 30 20',
              '[ 60 ] then [ 60 ]',
            ],
            hint: 'Does map or filter change prices itself?',
            why: 'map and filter return new lists, so prices is printed exactly as it started.',
            at: 'end',
            state: { prices: '[10, 30, 20]', doubled: '[20, 60, 40]', high: '[60]' },
            printed: ['[ 60 ]', '[ 10, 30, 20 ]'],
          },
        ],
      }),
      snippet({
        id: 'cart-total',
        title: 'cart-total.js',
        purpose: 'Add 50% to each cart price and print the total.',
        code: [
          'const cart = [4, 6, 10];',
          'const withMarkup = cart.map((n) => {',
          '  n * 1.5;',
          '});',
          'const total = withMarkup.reduce((sum, n) => sum + n, 0);',
          'console.log(total);',
        ],
        trace: [1, 2, 3, 5, 6],
        finalOutput: ['NaN'],
        fix: { line: 3, text: '  return n * 1.5;', output: ['30'] },
        rounds: [
          {
            id: 'cart-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Add 50% to each cart price and print the total',
            options: [
              'Print each price with 50% added',
              'Add 50% to each cart price and print the total',
              'Add up the cart, then add 50% to the sum',
            ],
            hint: purposeHint,
            why: 'map is meant to raise each price, reduce adds them, and line 6 prints the total.',
          },
          {
            id: 'cart-map',
            kind: 'value',
            prompt: 'What is `withMarkup` after line 4?',
            line: 2,
            ask: 'withMarkup',
            answer: '[undefined, undefined, undefined]',
            options: ['[6, 9, 15]', '[undefined, undefined, undefined]', '[4, 6, 10]', 'undefined'],
            hint: 'An arrow function with { } gives back only what a return statement hands it.',
            why: 'The callback works out n * 1.5 but returns nothing, so map stores undefined for each item.',
            at: [5, 1],
            state: { cart: '[4, 6, 10]', withMarkup: '[undefined, undefined, undefined]' },
          },
          {
            id: 'cart-print',
            kind: 'output',
            prompt: 'What does line 6 actually print?',
            line: 6,
            answer: 'NaN',
            options: ['30', '20', 'undefined', 'NaN'],
            hint: 'reduce starts at 0. What is 0 + undefined?',
            why: '0 + undefined is NaN ("not a number"), and NaN plus anything stays NaN.',
            at: 'end',
            state: {
              cart: '[4, 6, 10]',
              withMarkup: '[undefined, undefined, undefined]',
              total: 'NaN',
            },
            printed: ['NaN'],
          },
          {
            id: 'cart-bug',
            kind: 'fail',
            prompt: 'The total should be 30. Click the line where it goes wrong, then choose why.',
            line: 3,
            answer: '3',
            failReason: 'It works out the new price but never returns it',
            failOptions: [
              'reduce should start at 1, not 0',
              'It works out the new price but never returns it',
              'map changes cart instead of making a new list',
              '1.5 must be written as 150%',
            ],
            hint: 'Which line is meant to produce each new price, and does it hand it back?',
            why: 'Line 3 calculates n * 1.5 and throws it away. With return (or no braces) the total is 30.',
          },
          {
            id: 'cart-claim',
            kind: 'ai',
            prompt:
              'An AI says: “The bug is in reduce on line 5.” True or false? Then click the line that proves it.',
            line: 5,
            answer: 'False',
            options: TF,
            proofLine: 3,
            hint: 'Where is the first wrong value made?',
            why: 'reduce adds correctly; it is given undefined values because line 3 returns nothing.',
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'objects-and-returns',
    tier: 2,
    title: 'Objects, references and returns',
    brief:
      'Two names for one object, a copy that is really separate, and a function that forgets to give its answer back.',
    misconceptions: [
      'Answering 1 for cart.count means the learner thinks const saved = cart copies the object.',
      'Answering 10 for cart.count means they think { ...cart } is the same object.',
      'Answering Mo for line 8 means they read a calculation as if it were returned.',
      'Blaming trim means they look at the method instead of where its result goes.',
    ],
    snippets: [
      snippet({
        id: 'shared-cart',
        title: 'shared-cart.js',
        purpose: 'Show which names share one object and which hold a copy.',
        code: [
          'const cart = { count: 1 };',
          'const saved = cart;',
          'saved.count = 3;',
          'const copy = { ...cart };',
          'copy.count = 10;',
          'console.log(cart.count, saved.count, copy.count);',
        ],
        trace: [1, 2, 3, 4, 5, 6],
        finalOutput: ['3 3 10'],
        rounds: [
          {
            id: 'shared-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Show which names share one object and which hold a copy',
            options: [
              'Make three separate carts',
              'Add up the items in three carts',
              'Show which names share one object and which hold a copy',
            ],
            hint: purposeHint,
            why: 'saved points at the same object as cart; copy is a new object.',
          },
          {
            id: 'shared-after-3',
            kind: 'value',
            prompt: 'What is `cart.count` after line 3?',
            line: 3,
            ask: 'cart.count',
            answer: '3',
            options: ['1', 'undefined', '3', '4'],
            hint: 'Line 2 does not copy anything. What does saved point at?',
            why: 'saved and cart are two names for one object, so changing saved.count changes cart.count.',
            at: [4, 1],
            state: { cart: '{ count: 3 }', saved: '{ count: 3 }' },
          },
          {
            id: 'shared-claim',
            kind: 'ai',
            prompt:
              'An AI says: “Line 2 makes a backup of the cart, so changing `saved` is safe.” True or false? Then click the line that proves it.',
            line: 2,
            answer: 'False',
            options: TF,
            proofLine: 3,
            hint: 'Look for a line that changes saved, and check what happens to cart.',
            why: 'Line 3 changes saved.count and cart.count changes with it: line 2 copied the reference, not the object.',
          },
          {
            id: 'shared-print',
            kind: 'output',
            prompt: 'What does line 6 print?',
            line: 6,
            answer: '3 3 10',
            options: ['10 10 10', '1 3 10', '3 3 10', '3 3 3'],
            hint: 'Two of the names share one object.',
            why: 'cart and saved show the shared object (3); copy shows its own count (10).',
            at: 'end',
            state: { cart: '{ count: 3 }', saved: '{ count: 3 }', copy: '{ count: 10 }' },
            printed: ['3 3 10'],
          },
        ],
      }),
      snippet({
        id: 'display-name',
        title: 'display-name.js',
        purpose: 'Return the name to show for a user, or Guest when the name is empty.',
        code: [
          'function displayName(user) {',
          '  if (!user.name) {',
          '    return "Guest";',
          '  }',
          '  user.name.trim();',
          '}',
          'console.log(displayName({ name: "" }));',
          'console.log(displayName({ name: "  Mo " }));',
        ],
        trace: [2, 3, 5, 7, 8],
        finalOutput: ['Guest', 'undefined'],
        fix: { line: 5, text: '  return user.name.trim();', output: ['Guest', 'Mo'] },
        rounds: [
          {
            id: 'name-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Return the name to show for a user, or Guest when it is empty',
            options: [
              'Remove users whose name is empty',
              'Return the name to show for a user, or Guest when it is empty',
              'Print every user’s name in capitals',
            ],
            hint: purposeHint,
            why: 'The function is meant to give back a tidy name, with Guest as the fallback.',
          },
          {
            id: 'name-empty',
            kind: 'next',
            pick: 'line',
            prompt:
              'The first call has name "". Line 2 is about to be checked. Which line runs next? Click it.',
            line: 2,
            answer: 'Line 3',
            hint: 'An empty string counts as false. So what is !""?',
            why: '"" is falsy, so !user.name is true and the early return on line 3 runs.',
            at: [3, 1],
            state: { user: '{ name: "" }' },
          },
          {
            id: 'name-first-print',
            kind: 'output',
            prompt: 'What does line 7 print?',
            line: 7,
            answer: 'Guest',
            options: ['undefined', 'Guest', '""', 'Mo'],
            hint: 'Follow the early return back to the call.',
            why: 'The function returns "Guest" at line 3, and line 7 prints it.',
            at: [8, 1],
            state: {},
            printed: ['Guest'],
          },
          {
            id: 'name-second-print',
            kind: 'output',
            prompt: 'What does line 8 print?',
            line: 8,
            answer: 'undefined',
            options: ['Mo', '  Mo ', 'Guest', 'undefined'],
            hint: 'Line 5 trims the name. Where does the trimmed name go?',
            why: 'The name is not empty, so line 5 runs, but its result is not returned: the function gives back undefined.',
            at: 'end',
            state: {},
            printed: ['Guest', 'undefined'],
          },
          {
            id: 'name-bug',
            kind: 'fail',
            prompt: 'Line 8 should print Mo. Click the line where it goes wrong, then choose why.',
            line: 5,
            answer: '5',
            failReason: 'It trims the name but does not return it',
            failOptions: [
              'trim() deletes the whole name',
              'The check on line 2 is the wrong way round',
              'It trims the name but does not return it',
              'console.log cannot print what a function returns',
            ],
            hint: 'What does a function give back when it reaches its end with no return?',
            why: 'Line 5 makes "Mo" and drops it. return user.name.trim() fixes it.',
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'async-and-dom',
    tier: 2,
    title: 'Async code and the page',
    brief:
      'The lesson’s load() function when the server says 404, and a click counter that never counts. Follow what runs now and what runs later.',
    misconceptions: [
      'Expecting the error message first means the learner thinks await pauses the whole script.',
      'Saying fetch throws on 404 means they trust a common belief instead of reading line 3.',
      'Sending the error to .then means they do not know a thrown error rejects the promise.',
      'Answering 2 clicks means they read clicks + 1 as a change to clicks.',
    ],
    snippets: [
      snippet({
        id: 'load',
        title: 'load.js',
        purpose: 'Load the menu, and report an error when the server says no.',
        env: 'fetch-404',
        code: [
          'async function load(url) {',
          '  const response = await fetch(url);',
          '  if (!response.ok) throw new Error("Load failed: " + response.status);',
          '  return response.json();',
          '}',
          'load("/api/menu")',
          '  .then((menu) => console.log(menu.length + " items"))',
          '  .catch((error) => console.log(error.message));',
          'console.log("Loading…");',
        ],
        trace: [2, 3, 6, 9],
        finalOutput: ['Loading…', 'Load failed: 404'],
        rounds: [
          {
            id: 'load-purpose',
            kind: 'purpose',
            prompt: 'What is this code for? (The server will answer 404: not found.)',
            line: 1,
            answer: 'Load the menu, and report an error when the server says no',
            options: [
              'Keep loading the menu until it works',
              'Print the menu items one by one',
              'Load the menu, and report an error when the server says no',
            ],
            hint: purposeHint,
            why: 'load() fetches the menu and throws on a bad answer; .catch reports the error.',
          },
          {
            id: 'load-await',
            kind: 'next',
            pick: 'line',
            prompt:
              'Line 2 is waiting for fetch to answer. While it waits, which line runs next? Click it.',
            line: 2,
            answer: 'Line 9',
            hint: 'await pauses only the function it is in. Does the rest of the script wait?',
            why: 'load() hands back a promise and the script carries on to line 9; load() resumes when fetch answers.',
            at: [9, 1],
            state: {},
          },
          {
            id: 'load-first-print',
            kind: 'output',
            prompt: 'What is printed first?',
            line: 9,
            answer: 'Loading…',
            options: ['Load failed: 404', 'Loading…', '0 items', 'Nothing until fetch answers'],
            hint: 'Which console.log runs before fetch has answered?',
            why: 'Line 9 runs straight away, while load() is still waiting at line 2.',
            at: [3, 1],
            state: { response: '{ ok: false, status: 404 }' },
            printed: ['Loading…'],
          },
          {
            id: 'load-claim',
            kind: 'ai',
            prompt:
              'An AI says: “fetch throws an error by itself when the server answers 404.” True or false? Then click the line that proves it.',
            line: 3,
            answer: 'False',
            options: TF,
            proofLine: 3,
            hint: 'If fetch threw on 404, would line 3 be needed?',
            why: 'fetch resolves with any answer from the server; the code must check response.ok and throw itself, on line 3.',
          },
          {
            id: 'load-error-path',
            kind: 'next',
            pick: 'option',
            prompt: 'response.ok is false, so line 3 throws. Where does the error go?',
            line: 3,
            answer: 'To .catch on line 8',
            options: [
              'To .then on line 7',
              'It crashes the app at line 3',
              'To .catch on line 8',
              'Back to line 2 to try again',
            ],
            hint: 'A throw inside an async function rejects the promise it returned.',
            why: 'The promise from load() is rejected, so .then is skipped and .catch receives the error.',
          },
          {
            id: 'load-second-print',
            kind: 'output',
            prompt: 'What is printed second?',
            line: 8,
            answer: 'Load failed: 404',
            options: ['0 items', 'Error', 'Load failed: 404', 'undefined items'],
            hint: 'Which callback receives the error, and what does it print?',
            why: '.catch prints error.message, which line 3 built from the status.',
            at: 'end',
            state: {},
            printed: ['Loading…', 'Load failed: 404'],
          },
        ],
      }),
      snippet({
        id: 'counter-page',
        title: 'counter.html',
        purpose: 'Count clicks on a button and show the count on the page.',
        env: 'dom-two-clicks',
        code: [
          '<button id="add">Add</button>',
          '<p id="count">Clicks: 0</p>',
          '<script>',
          '  let clicks = 0;',
          '  const button = document.getElementById("add");',
          '  const label = document.getElementById("count");',
          '  button.addEventListener("click", () => {',
          '    clicks + 1;',
          '    label.textContent = "Clicks: " + clicks;',
          '  });',
          '</script>',
        ],
        trace: [4, 5, 6, 7, 8, 9],
        finalOutput: ['Clicks: 0'],
        fix: { line: 8, text: '    clicks = clicks + 1;', output: ['Clicks: 2'] },
        rounds: [
          {
            id: 'counter-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Count clicks on a button and show the count on the page',
            options: [
              'Add a new button each time you click',
              'Count clicks on a button and show the count on the page',
              'Show the time of the last click',
            ],
            hint: purposeHint,
            why: 'The click listener is meant to add 1 and write the new count into the paragraph.',
          },
          {
            id: 'counter-when',
            kind: 'next',
            pick: 'option',
            prompt: 'Line 7 runs once, when the page loads. When do lines 8 and 9 run?',
            line: 7,
            answer: 'Each time the button is clicked',
            options: [
              'Straight after line 7, once',
              'Each time the button is clicked',
              'Before line 4',
              'Only when the page reloads',
            ],
            hint: 'addEventListener stores a function for later. When is it called?',
            why: 'Line 7 only registers the function; the browser calls it on every click.',
          },
          {
            id: 'counter-claim',
            kind: 'ai',
            prompt:
              'An AI says: “The listener runs once when the page loads.” True or false? Then click the line that proves it.',
            line: 7,
            answer: 'False',
            options: TF,
            proofLine: 7,
            hint: 'Read the first argument of addEventListener.',
            why: 'Line 7 attaches the function to the "click" event, so it runs on clicks, not on load.',
          },
          {
            id: 'counter-value',
            kind: 'value',
            prompt: 'The learner clicks Add twice. What is `clicks` now?',
            line: 8,
            ask: 'clicks',
            answer: '0',
            options: ['2', '1', '0', 'undefined'],
            hint: 'Line 8 works out clicks + 1. Where is the result stored?',
            why: 'clicks + 1 is calculated and thrown away; nothing assigns it back to clicks.',
            at: 'end',
            state: { clicks: '0', 'label.textContent': '"Clicks: 0"' },
          },
          {
            id: 'counter-bug',
            kind: 'fail',
            prompt:
              'After two clicks the page should say Clicks: 2. Click the line where it goes wrong, then choose why.',
            line: 8,
            answer: '8',
            failReason: 'It adds 1 but never stores the result in clicks',
            failOptions: [
              'getElementById finds the wrong element',
              'The listener is attached to the wrong event',
              'textContent cannot show numbers',
              'It adds 1 but never stores the result in clicks',
            ],
            hint: 'Which line is meant to change clicks, and does it?',
            why: 'Line 8 needs clicks = clicks + 1 (or clicks++). Line 9 then shows the new count.',
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'closures-and-loops',
    tier: 3,
    title: 'Closures, loop bounds and lying comments',
    brief:
      'Counters that remember, a loop that runs one turn too many, and an AI-written function whose comment says the opposite of what it does.',
    misconceptions: [
      'Answering 3 for b’s count means the learner thinks every counter shares one count.',
      'Answering 6 for scores[3] means they think an index past the end gives the last item.',
      'Answering 4 for the average means they trust the intent instead of tracing the bounds.',
      'Trusting the comment means they read the summary instead of the code: splice changes the list it is given.',
    ],
    snippets: [
      snippet({
        id: 'counters',
        title: 'counters.js',
        purpose: 'Make counters that each remember their own count.',
        code: [
          'function makeCounter() {',
          '  let count = 0;',
          '  return function () {',
          '    count = count + 1;',
          '    return count;',
          '  };',
          '}',
          'const a = makeCounter();',
          'const b = makeCounter();',
          'a();',
          'a();',
          'console.log(a(), b());',
        ],
        trace: [2, 4, 8, 9, 10, 11, 12],
        finalOutput: ['3 1'],
        rounds: [
          {
            id: 'counters-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Make counters that each remember their own count',
            options: [
              'Make one counter shared by the whole program',
              'Count how many counters have been made',
              'Make counters that each remember their own count',
            ],
            why: 'Each call to makeCounter creates a new count and a function that keeps using it.',
          },
          {
            id: 'counters-claim',
            kind: 'ai',
            prompt:
              'An AI says: “a and b share one count.” True or false? Then click the line that proves it.',
            line: 9,
            answer: 'False',
            options: TF,
            proofLine: 2,
            why: 'Line 2 runs on every call to makeCounter, so a and b each get their own count.',
          },
          {
            id: 'counters-third-a',
            kind: 'value',
            prompt:
              'Line 12 calls a() for the third time. Line 4 is about to run. What is `count`?',
            line: 4,
            ask: 'count',
            answer: '2',
            options: ['0', '3', '1', '2'],
            why: 'a’s count went to 1 on line 10 and to 2 on line 11; it is about to become 3.',
            at: [4, 3],
            state: { count: '2' },
          },
          {
            id: 'counters-first-b',
            kind: 'value',
            prompt: 'Then b() is called. Line 4 is about to run inside b. What is `count` there?',
            line: 4,
            ask: 'count',
            answer: '0',
            options: ['3', '2', '0', '1'],
            why: 'b has its own count, created by its own call to makeCounter, and never increased yet.',
            at: [4, 4],
            state: { count: '0' },
          },
          {
            id: 'counters-print',
            kind: 'output',
            prompt: 'What does line 12 print?',
            line: 12,
            answer: '3 1',
            options: ['3 3', '1 1', '4 2', '3 1'],
            why: 'a’s third call returns 3; b’s first call returns 1.',
            at: 'end',
            state: {},
            printed: ['3 1'],
          },
        ],
      }),
      snippet({
        id: 'average',
        title: 'average.js',
        purpose: 'Work out the average score.',
        code: [
          'const scores = [2, 4, 6];',
          'let total = 0;',
          'for (let i = 0; i <= scores.length; i++) {',
          '  total = total + scores[i];',
          '}',
          'console.log("Average: " + total / scores.length);',
        ],
        trace: [1, 2, 4, 6],
        finalOutput: ['Average: NaN'],
        fix: {
          line: 3,
          text: 'for (let i = 0; i < scores.length; i++) {',
          output: ['Average: 4'],
        },
        rounds: [
          {
            id: 'average-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Work out the average score',
            options: ['Find the highest score', 'Work out the average score', 'Print every score'],
            why: 'It adds the scores and divides by how many there are.',
          },
          {
            id: 'average-past-end',
            kind: 'value',
            prompt: 'Line 4 is about to run a fourth time, with i = 3. What is `scores[i]`?',
            line: 4,
            ask: 'scores[i]',
            answer: 'undefined',
            options: ['6', 'undefined', '0', 'NaN'],
            why: 'The list has indexes 0, 1 and 2. Reading index 3 gives undefined, not an error.',
            at: [4, 4],
            state: { scores: '[2, 4, 6]', i: '3', total: '12' },
          },
          {
            id: 'average-total',
            kind: 'value',
            prompt: 'What is `total` after the loop?',
            line: 6,
            ask: 'total',
            answer: 'NaN',
            options: ['12', '15', 'undefined', 'NaN'],
            why: '12 + undefined is NaN, so the right total of 12 is lost on the extra turn.',
            at: [6, 1],
            state: { scores: '[2, 4, 6]', total: 'NaN' },
          },
          {
            id: 'average-bug',
            kind: 'fail',
            prompt: 'The average should be 4. Click the line where it goes wrong, then choose why.',
            line: 3,
            answer: '3',
            failReason: 'The loop runs one turn too many: <= instead of <',
            failOptions: [
              'total should start at 1',
              'Line 6 divides by the wrong number',
              'The loop runs one turn too many: <= instead of <',
              'scores[i] should be scores(i)',
            ],
            why: 'With <=, i reaches 3, one past the last index. i < scores.length stops at 2 and gives 4.',
          },
          {
            id: 'average-print',
            kind: 'output',
            prompt: 'What does line 6 print?',
            line: 6,
            answer: 'Average: NaN',
            options: ['Average: 4', 'Average: 3', 'Average: NaN', 'Average: undefined'],
            why: 'NaN divided by 3 is still NaN.',
            at: 'end',
            state: { scores: '[2, 4, 6]', total: 'NaN' },
            printed: ['Average: NaN'],
          },
        ],
      }),
      snippet({
        id: 'unique-tags',
        title: 'unique-tags.js',
        purpose: 'Remove duplicate tags from a list (the comment was written by an AI).',
        code: [
          '// Returns a new list without duplicates. Does not change the input.',
          'function unique(list) {',
          '  for (let i = list.length - 1; i > 0; i--) {',
          '    if (list.indexOf(list[i]) !== i) list.splice(i, 1);',
          '  }',
          '  return list;',
          '}',
          'const tags = ["js", "css", "js"];',
          'const clean = unique(tags);',
          'console.log(clean, tags, clean === tags);',
        ],
        trace: [3, 4, 6, 8, 9, 10],
        finalOutput: ["[ 'js', 'css' ] [ 'js', 'css' ] true"],
        rounds: [
          {
            id: 'unique-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 2,
            answer: 'Remove duplicate tags from a list',
            options: [
              'Sort the tags',
              'Remove duplicate tags from a list',
              'Count how often each tag appears',
            ],
            why: 'A tag is removed when an earlier copy of it exists.',
          },
          {
            id: 'unique-claim',
            kind: 'ai',
            prompt:
              'The comment says it “does not change the input”. True or false? Then click the line that proves it.',
            line: 1,
            answer: 'False',
            options: TF,
            proofLine: 4,
            why: 'splice on line 4 removes items from list itself, which is the caller’s array.',
          },
          {
            id: 'unique-tags-after',
            kind: 'value',
            prompt: 'After line 9, what is `tags`?',
            line: 9,
            ask: 'tags',
            answer: '["js", "css"]',
            options: ['["js", "css", "js"]', '["css"]', '["js", "css"]', '[]'],
            why: 'unique changed the array that tags points at; no copy was made.',
            at: [10, 1],
            state: { tags: '["js", "css"]', clean: '["js", "css"]' },
          },
          {
            id: 'unique-print',
            kind: 'output',
            prompt: 'What does line 10 print?',
            line: 10,
            answer: "[ 'js', 'css' ] [ 'js', 'css' ] true",
            options: [
              "[ 'js', 'css' ] [ 'js', 'css', 'js' ] false",
              "[ 'js', 'css' ] [ 'js', 'css', 'js' ] true",
              "[ 'js', 'css' ] [ 'js', 'css' ] true",
              "[ 'js', 'css' ] [ 'js', 'css' ] false",
            ],
            why: 'clean and tags are the same array, so both show the change and === is true.',
            at: 'end',
            state: { tags: '["js", "css"]', clean: '["js", "css"]' },
            printed: ["[ 'js', 'css' ] [ 'js', 'css' ] true"],
          },
        ],
      }),
    ],
  }),
  makeCase({
    id: 'order-equality-mutation',
    tier: 3,
    title: 'Run order, loose equality and shared arrays',
    brief:
      'When promises and timers really run, a quantity check fooled by ==, and a helper that reorders the caller’s list.',
    misconceptions: [
      'Putting B before C means the learner thinks a 0 ms timer runs before promise callbacks.',
      'Putting C or B before D means they think callbacks interrupt the code that is running.',
      'Saying 0 == "" is false means they do not know == converts both sides to numbers.',
      'Answering 30 for the first price means they think passing an array to a function copies it.',
    ],
    snippets: [
      snippet({
        id: 'run-order',
        title: 'run-order.js',
        purpose: 'Show the order in which plain code, promise callbacks and timers run.',
        code: [
          'console.log("A");',
          'setTimeout(() => console.log("B"), 0);',
          'Promise.resolve().then(() => console.log("C"));',
          'console.log("D");',
        ],
        trace: [1, 2, 3, 4],
        finalOutput: ['A', 'D', 'C', 'B'],
        rounds: [
          {
            id: 'order-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Show the order in which plain code, promises and timers run',
            options: [
              'Print A, B, C and D after a short delay',
              'Wait for a timer before carrying on',
              'Show the order in which plain code, promises and timers run',
            ],
            why: 'Each line schedules or prints a letter, so the printed order shows what runs when.',
          },
          {
            id: 'order-timer',
            kind: 'next',
            pick: 'option',
            prompt: 'The timer on line 2 has a delay of 0 ms. When does its callback run?',
            line: 2,
            answer: 'After the current code and all promise callbacks',
            options: [
              'Immediately, before line 3',
              'After the current code and all promise callbacks',
              'Right after line 4, before any promise callback',
              'Never: a 0 ms timer is not set',
            ],
            why: 'Timers wait for the current code to finish and for the promise (microtask) queue to empty.',
          },
          {
            id: 'order-print',
            kind: 'output',
            prompt: 'In what order are the letters printed?',
            line: 4,
            answer: 'A then D then C then B',
            options: [
              'A then B then C then D',
              'A then D then B then C',
              'A then C then D then B',
              'A then D then C then B',
            ],
            why: 'A and D are plain code; C is a promise callback (runs next); B is a timer (runs last).',
            at: 'end',
            state: {},
            printed: ['A', 'D', 'C', 'B'],
          },
          {
            id: 'order-remove',
            kind: 'remove',
            prompt: 'If line 4 were deleted, what would be printed?',
            line: 4,
            answer: 'A then C then B',
            options: ['A then B then C', 'A then C then B', 'A then B', 'A then C'],
            why: 'The callbacks keep their order: the promise callback still runs before the timer.',
            removed: { prints: ['A', 'C', 'B'] },
          },
        ],
      }),
      snippet({
        id: 'quantity',
        title: 'quantity.js',
        purpose: 'Turn an order quantity into a message, asking for one when it is missing.',
        code: [
          'function describe(qty) {',
          '  if (qty == "") return "Please enter a quantity";',
          '  return "You ordered " + qty;',
          '}',
          'console.log(describe(3));',
          'console.log(describe(0));',
          'console.log(describe(""));',
        ],
        trace: [2, 3, 5, 6, 7],
        finalOutput: ['You ordered 3', 'Please enter a quantity', 'Please enter a quantity'],
        fix: {
          line: 2,
          text: '  if (qty === "") return "Please enter a quantity";',
          output: ['You ordered 3', 'You ordered 0', 'Please enter a quantity'],
        },
        rounds: [
          {
            id: 'qty-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Turn an order quantity into a message, asking for one when it is missing',
            options: [
              'Check that the quantity is in stock',
              'Add the three quantities together',
              'Turn an order quantity into a message, asking for one when it is missing',
            ],
            why: 'describe returns a message for each quantity; the check is meant to catch an empty box.',
          },
          {
            id: 'qty-loose',
            kind: 'value',
            prompt: 'In the second call qty is 0. Line 2 is about to run. What is `qty == ""`?',
            line: 2,
            ask: 'qty == ""',
            answer: 'true',
            options: ['false', 'undefined', 'true', '0'],
            why: '== turns "" into the number 0 before comparing, so 0 == "" is true.',
            at: [2, 2],
            state: { qty: '0' },
            printed: ['You ordered 3'],
          },
          {
            id: 'qty-print',
            kind: 'output',
            prompt: 'What does line 6 print?',
            line: 6,
            answer: 'Please enter a quantity',
            options: ['You ordered 0', 'You ordered', 'Please enter a quantity', 'undefined'],
            why: 'The loose check on line 2 is true for 0, so the early return runs.',
            at: [2, 3],
            state: { qty: '""' },
            printed: ['You ordered 3', 'Please enter a quantity'],
          },
          {
            id: 'qty-claim',
            kind: 'ai',
            prompt:
              'An AI says: “`qty == ""` is only true for an empty string.” True or false? Then click the line that proves it.',
            line: 2,
            answer: 'False',
            options: TF,
            proofLine: 6,
            why: 'Line 6 passes 0, and it gets the empty-box message: 0 == "" is true too.',
          },
          {
            id: 'qty-bug',
            kind: 'fail',
            prompt:
              'Ordering 0 should say “You ordered 0”. Click the line where it goes wrong, then choose why.',
            line: 2,
            answer: '2',
            failReason: '== treats 0 and "" as equal, so 0 counts as empty',
            failOptions: [
              'Line 3 cannot join text and a number',
              'describe is called before it is defined',
              '== treats 0 and "" as equal, so 0 counts as empty',
              'console.log cannot print 0',
            ],
            why: 'With === no conversion happens: 0 === "" is false, and only the empty string asks for a quantity.',
          },
        ],
      }),
      snippet({
        id: 'cheapest',
        title: 'cheapest.js',
        purpose: 'Find the cheapest price, then show the first price as listed.',
        code: [
          'const prices = [30, 10, 20];',
          'function cheapest(list) {',
          '  list.sort((a, b) => a - b);',
          '  return list[0];',
          '}',
          'console.log("Cheapest: " + cheapest(prices));',
          'console.log("First listed: " + prices[0]);',
        ],
        trace: [1, 3, 4, 6, 7],
        finalOutput: ['Cheapest: 10', 'First listed: 10'],
        fix: {
          line: 3,
          text: '  return [...list].sort((a, b) => a - b)[0];',
          output: ['Cheapest: 10', 'First listed: 30'],
        },
        rounds: [
          {
            id: 'cheapest-purpose',
            kind: 'purpose',
            prompt: 'What is this code for?',
            line: 1,
            answer: 'Find the cheapest price, then show the first price as listed',
            options: [
              'Sort the prices and print them all',
              'Remove the cheapest price from the list',
              'Find the cheapest price, then show the first price as listed',
            ],
            why: 'Line 6 asks for the cheapest; line 7 shows the list’s first price.',
          },
          {
            id: 'cheapest-prices',
            kind: 'value',
            prompt: 'Line 7 is about to run. What is `prices` now?',
            line: 7,
            ask: 'prices',
            answer: '[10, 20, 30]',
            options: ['[30, 10, 20]', '[10]', '[30, 20, 10]', '[10, 20, 30]'],
            why: 'list and prices are the same array, and sort reorders it in place.',
            at: [7, 1],
            state: { prices: '[10, 20, 30]' },
            printed: ['Cheapest: 10'],
          },
          {
            id: 'cheapest-bug',
            kind: 'fail',
            prompt:
              'Line 7 should show 30, the first price as listed. Click the line where it goes wrong, then choose why.',
            line: 3,
            answer: '3',
            failReason: 'sort reorders the caller’s array in place',
            failOptions: [
              'list[0] is the last item',
              'a - b sorts from high to low',
              'sort reorders the caller’s array in place',
              'prices is copied when it is passed to cheapest',
            ],
            why: 'Sorting a copy ([...list].sort(...)) finds the cheapest without touching prices.',
          },
          {
            id: 'cheapest-print',
            kind: 'output',
            prompt: 'What does line 7 print?',
            line: 7,
            answer: 'First listed: 10',
            options: [
              'First listed: 30',
              'First listed: 20',
              'First listed: 10',
              'First listed: undefined',
            ],
            why: 'After the sort inside cheapest, the first item of prices is 10, not 30.',
            at: 'end',
            state: { prices: '[10, 20, 30]' },
            printed: ['Cheapest: 10', 'First listed: 10'],
          },
        ],
      }),
    ],
  }),
];
