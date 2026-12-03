import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';

type Dimension = [id: string, name: string, description: string, weight: number];

const rubric = (toolId: SpecPackToolId, dimensions: Dimension[]): PublicRubric => ({
  id: `lab-${toolId}`,
  passMark: PASS_MARK,
  dimensions: dimensions.map(([id, name, description, weight]) => ({
    id,
    name,
    description,
    weight,
  })),
});

/**
 * Labs for the Build it stage (weeks 5 to 8): Prompting, Build workflow and Full-stack design.
 * Each practises what its lesson teaches, on material the practice AI produces.
 */
export const BUILD_STAGE_LABS: readonly SpecPackLab[] = [
  // ---- Prompting (week 5) ----
  {
    toolId: 'prompt-anatomy',
    brief: {
      what: 'A useful prompt says the role, goal, context, task, constraints, examples, acceptance criteria and output format. Every part you leave out is something the AI guesses.',
      why: 'Vague prompts get confident, off-target work. Seeing exactly what a model guessed shows you which part of your prompt was missing.',
      good: [
        'You read the result and name each choice the model had to guess.',
        'You map each guess to the missing part of the prompt (goal, context, constraints, format…).',
        'You rewrite the prompt so those guesses are no longer needed.',
      ],
    },
    turn: {
      heading: 'Find the missing parts',
      instructions:
        'List each guess and which part of the prompt was missing (role, goal, context, task, constraints, examples, acceptance criteria, output format). Then write your improved prompt.',
    },
    rubric: rubric('prompt-anatomy', [
      [
        'guesses',
        'Names the guesses',
        'Identifies the choices the model had to guess in its result.',
        25,
      ],
      ['mapping', 'Maps to prompt parts', 'Links each guess to the missing prompt element.', 25],
      [
        'rewrite',
        'Improved prompt',
        'Writes a prompt with goal, context, constraints, acceptance criteria and output format that removes the guesses.',
        40,
      ],
      ['privacy', 'No secrets', 'Uses no real keys or personal data in the prompt.', 10],
    ]),
  },
  {
    toolId: 'prompt-library',
    brief: {
      what: 'A prompt library is a set of reusable templates for common jobs: feature request, bug report, refactor, code review, explain-like-I’m-new and security review. Each has slots for context, constraints, requested output and acceptance criteria.',
      why: 'Writing every prompt from scratch is slow and you forget the important parts. A good template makes clear, scoped prompts the default.',
      good: [
        'Your template has clear slots for context, constraints, output and acceptance criteria.',
        'It is scoped to one job, not a vague “do everything”.',
        'It reminds you to redact secrets and private data.',
      ],
    },
    turn: {
      heading: 'Write your template',
      instructions:
        'Write one reusable template with clear slots, for example [goal], [context], [what happened], [what should happen], [constraints], [requested output], [acceptance criteria], and a redaction reminder.',
    },
    rubric: rubric('prompt-library', [
      [
        'slots',
        'Complete slots',
        'Has slots for goal, context, constraints, requested output and acceptance criteria suited to its job.',
        40,
      ],
      ['scope', 'Scoped', 'Targets one job and asks for a bounded result.', 25],
      ['reusable', 'Reusable', 'Works for other projects by filling in the slots.', 20],
      ['privacy', 'Redaction', 'Reminds to remove secrets and private data.', 15],
    ]),
  },
  {
    toolId: 'prompt-gauntlet',
    brief: {
      what: 'The same feature request gives very different results depending on prompt quality. The Gauntlet compares prompts from vague to excellent and judges the results on correctness, maintainability and fit with the codebase.',
      why: 'Judging AI output by evidence instead of vibes is what keeps you in control, and even the best prompt still needs your review.',
      good: [
        'You compare results on correctness, maintainability and fit, with evidence.',
        'You explain which prompt detail caused each difference.',
        'You say what still needs review even in the best result.',
      ],
    },
    turn: {
      heading: 'Rank the results',
      instructions:
        'Rank the results and judge each on correctness, maintainability and fit with the codebase. Say which prompt detail caused each difference, and what you would still review before using the best one.',
    },
    rubric: rubric('prompt-gauntlet', [
      [
        'evidence',
        'Evidence-based judging',
        'Judges correctness, maintainability and fit with concrete evidence from the results.',
        35,
      ],
      [
        'cause',
        'Links to prompt detail',
        'Explains which prompt detail caused each difference.',
        30,
      ],
      ['ranking', 'Sensible ranking', 'Ranks the results consistently with the evidence.', 15],
      ['review', 'Still reviews', 'Says what must still be checked in the best result.', 20],
    ]),
  },
  {
    toolId: 'rules-file-editor',
    brief: {
      what: 'A project rules file tells the AI your stack, conventions, goals, constraints and how changes are reviewed and tested, so every session starts from the same ground rules.',
      why: 'Without rules, each session invents its own style and scope. A short, specific rules file prevents tangles, but it never replaces checking the code and the AI’s output.',
      good: [
        'Rules are specific to your stack and conventions, not generic advice.',
        'They cover scope, review and testing expectations, and secrets.',
        'They are short enough that the AI and you will actually follow them.',
      ],
    },
    turn: {
      heading: 'Write your rules file',
      instructions:
        'Write 8 to 15 short rules covering your stack and conventions, scope (small changes only), review and testing before accepting, and secrets. Each rule should be something you could check.',
    },
    rubric: rubric('rules-file-editor', [
      [
        'specific',
        'Specific to the project',
        'States the stack, structure and conventions rather than generic advice.',
        30,
      ],
      ['checkable', 'Checkable rules', 'Each rule can be checked against a change.', 25],
      [
        'coverage',
        'Covers the essentials',
        'Covers scope, review and testing expectations, and keeping secrets out.',
        30,
      ],
      ['concise', 'Concise', 'Short and free of filler.', 15],
    ]),
  },
  // ---- Build workflow (week 6) ----
  {
    toolId: 'build-loop-tracker',
    brief: {
      what: 'The build loop: pick one small slice, ask for a plan and approve or adjust it, implement only that slice, run the app, review the diff, then feed back or commit.',
      why: 'Big asks produce big, tangled changes you cannot check. One small, verified slice at a time keeps the app working and you in control.',
      good: [
        'You cut a request down to one small, testable slice.',
        'You approve or adjust the plan before any code is written.',
        'You say how you will check the slice works and what evidence you will look at.',
      ],
    },
    turn: {
      heading: 'Run one loop',
      instructions:
        'Pick the first small slice and say why. Adjust the plan to just that slice. Say how you will run the app and what in the diff you will check before committing.',
    },
    rubric: rubric('build-loop-tracker', [
      ['slice', 'Small slice', 'Chooses one small, valuable, testable slice and justifies it.', 30],
      ['plan', 'Adjusts the plan', 'Cuts the plan to that slice and removes unneeded changes.', 30],
      [
        'check',
        'Checks with evidence',
        'Says how to run the app and what to look for in the diff.',
        30,
      ],
      ['loop', 'Next step', 'Says what to do next: feed back or commit.', 10],
    ]),
  },
  {
    toolId: 'diff-reviewer',
    brief: {
      what: 'A diff shows exactly what a change adds and removes. Reviewing it before committing is how you catch unrelated edits, risky changes and things the AI did that you did not ask for.',
      why: 'AI changes often include “helpful” extras: a rename here, a removed check there. A focused commit you understand is a save point you can trust.',
      good: [
        'You say what each part of the diff changes.',
        'You catch changes that are unrelated, risky or not asked for.',
        'You decide to accept, reject or ask for changes, with reasons.',
      ],
    },
    turn: {
      heading: 'Review the diff',
      instructions:
        'Say what each part of the diff changes. Flag anything unrelated, risky or not asked for, and why it matters. Decide: accept, reject, or ask for changes, and say what you would ask.',
    },
    rubric: rubric('diff-reviewer', [
      ['reading', 'Reads the diff', 'Explains what the added and removed lines do.', 30],
      [
        'catch',
        'Catches the extra change',
        'Finds the unrelated or risky change and explains its harm.',
        40,
      ],
      [
        'decision',
        'Clear decision',
        'Accepts, rejects or requests changes with a sound reason.',
        20,
      ],
      ['focus', 'Focused commit', 'Keeps the commit to the requested change only.', 10],
    ]),
  },
  {
    toolId: 'handoff-notes',
    brief: {
      what: 'A handoff note lets a fresh session (or another person) continue without guessing: what was completed, the current state, decisions made, the next steps and known issues.',
      why: 'Long AI sessions drift and forget. A short, factual note is what lets you start fresh without losing work or repeating mistakes.',
      good: [
        'Your note covers completed work, current state, decisions, next steps and known issues.',
        'It is factual and specific: files, behaviour, what is verified.',
        'Someone else could continue from it without asking you.',
      ],
    },
    turn: {
      heading: 'Write the handoff note',
      instructions:
        'Write the note with five headings: Completed, Current state, Decisions, Next steps, Known issues. Be specific about files and behaviour, and mark what you verified.',
    },
    rubric: rubric('handoff-notes', [
      [
        'sections',
        'All five parts',
        'Covers completed work, current state, decisions, next steps and known issues.',
        30,
      ],
      [
        'specific',
        'Specific',
        'Names files, behaviour and evidence rather than vague statements.',
        30,
      ],
      ['continuity', 'Continuable', 'Another person could continue without asking questions.', 30],
      ['concise', 'Concise', 'Short and factual.', 10],
    ]),
  },
  {
    toolId: 'test-writer',
    brief: {
      what: 'Test-first planning: before building a behaviour, write down the tests that will show it works, including edge cases. Tests are the safety net that catches regressions later.',
      why: 'AI says “done” confidently. Tests written first make “done” observable, and they catch the old behaviour breaking when something new is added.',
      good: [
        'Your tests describe behaviour a user could observe, not implementation details.',
        'You cover the normal case, edge cases and failure cases.',
        'You catch AI-proposed tests that test nothing useful.',
      ],
    },
    turn: {
      heading: 'Write the tests first',
      instructions:
        'Write the tests you would want before building it: normal case, edge cases (for example the day boundary) and failure cases, each as an observable behaviour. Say which of the AI’s tests are weak and why.',
    },
    rubric: rubric('test-writer', [
      [
        'behaviour',
        'Observable behaviour',
        'Tests describe behaviour a user could see, not implementation details.',
        30,
      ],
      ['coverage', 'Edge and failure cases', 'Covers normal, edge and failure cases.', 35],
      [
        'critique',
        'Spots weak tests',
        'Identifies AI tests that are trivial or check the wrong thing.',
        25,
      ],
      ['clarity', 'Clear names', 'Test names say what is expected.', 10],
    ]),
  },
  // ---- Full-stack design (weeks 7 and 8) ----
  {
    toolId: 'component-playground',
    brief: {
      what: 'A screen breaks into components. Data flows down as props (what a part needs to show); events go up (what a part tells the app happened). State lives where it is needed.',
      why: 'Over-split or tangled components make every change hard. A clear breakdown that matches your project’s existing patterns keeps the front end easy to change.',
      good: [
        'You break the screen into a sensible set of components.',
        'You name each one’s props (data down) and events (up), and where state lives.',
        'You catch over-engineering and choices that ignore the existing project.',
      ],
    },
    turn: {
      heading: 'Your component breakdown',
      instructions:
        'List the components, each with its props (data down), events (up) and any state. Say where shared state should live, and flag the AI’s poor choices.',
    },
    rubric: rubric('component-playground', [
      [
        'breakdown',
        'Sensible breakdown',
        'Splits the screen into reusable parts without over-engineering.',
        30,
      ],
      [
        'dataflow',
        'Data down, events up',
        'Names props, events and where state lives correctly.',
        35,
      ],
      [
        'critique',
        'Catches poor choices',
        'Finds over-splitting, misplaced state, front-end secrets or framework drift.',
        25,
      ],
      ['fit', 'Fits the project', 'Keeps to the existing framework and patterns.', 10],
    ]),
  },
  {
    toolId: 'api-builder',
    brief: {
      what: 'A backend route receives a request, validates the input at the boundary, does the work and returns a response: a status code and a clear error when something is wrong, with secrets kept in environment variables.',
      why: 'Browser validation is not security; anything can call your route. Missing checks, leaky errors and hard-coded keys are how real apps get broken.',
      good: [
        'You trace the request through the route to the response.',
        'You validate input on the server and return clear, non-sensitive errors with the right status codes.',
        'You catch hard-coded secrets and errors that leak internals.',
      ],
    },
    turn: {
      heading: 'Review and design the route',
      instructions:
        'Trace the request to the response. List each flaw and its fix: what to validate on the server, which status codes to return, what a safe error looks like, and where secrets belong.',
    },
    rubric: rubric('api-builder', [
      [
        'validation',
        'Validates at the boundary',
        'Specifies server-side validation of the input.',
        30,
      ],
      [
        'errors',
        'Status codes and safe errors',
        'Chooses correct status codes and errors that do not leak internals.',
        30,
      ],
      [
        'secrets',
        'Secrets out of code',
        'Moves secrets to environment variables, using placeholders.',
        25,
      ],
      ['trace', 'Traces the flow', 'Explains the request-to-response flow correctly.', 15],
    ]),
  },
  {
    toolId: 'schema-migration-lab',
    brief: {
      what: 'Data lives in tables of rows and columns, linked by primary and foreign keys. A migration is a reviewable, reversible change to that schema; seed data is safe sample data.',
      why: 'A careless schema change can delete real users’ data in one step. Every proposed migration needs inspecting, a backup and a way back.',
      good: [
        'You read the proposed migration and say what it does to existing data.',
        'You catch data loss, missing keys and missing rollback.',
        'You write a safe plan: backup, safer migration, rollback and a check.',
      ],
    },
    turn: {
      heading: 'Plan a safe migration',
      instructions:
        'Say what the migration would do to existing rows. List each danger, then your safe plan: backup, the safer migration steps, how to roll back, and how you will check the data afterwards.',
    },
    rubric: rubric('schema-migration-lab', [
      ['effect', 'Effect on data', 'Explains what the migration does to existing rows.', 25],
      [
        'danger',
        'Spots the dangers',
        'Finds data loss, missing keys, unsafe constraints or missing rollback.',
        35,
      ],
      ['plan', 'Safe plan', 'Gives backup, safe steps, rollback and a verification check.', 30],
      ['keys', 'Keys and relations', 'Uses primary and foreign keys correctly where relevant.', 10],
    ]),
  },
  {
    toolId: 'auth-flow-simulator',
    brief: {
      what: 'Authentication proves who someone is (sign-up, login, sessions, password reset); authorization decides what they may do. Beginners should use a proven provider, never roll their own.',
      why: 'Home-made password storage, guessable reset links and secrets in client code are among the most common ways accounts are taken over.',
      good: [
        'You map sign-up, login, session and reset steps in order.',
        'You catch unsafe steps: own password storage, secrets in the client, reset flows that leak whether an account exists.',
        'You say what a proven provider handles for you and what you still decide.',
      ],
    },
    turn: {
      heading: 'Your safe account flow',
      instructions:
        'Map sign-up, login, session and reset in order. Flag each unsafe step and why. Say what a proven auth provider would handle and what you still decide (data to collect, session length).',
    },
    rubric: rubric('auth-flow-simulator', [
      ['flow', 'Complete flow', 'Maps sign-up, login, session and reset in a sensible order.', 25],
      [
        'unsafe',
        'Spots unsafe steps',
        'Finds home-made password storage, client secrets, account enumeration, non-expiring links or excess data.',
        40,
      ],
      [
        'provider',
        'Uses a proven provider',
        'Says what a maintained provider handles and why not to roll your own.',
        25,
      ],
      ['authz', 'Authn vs authz', 'Distinguishes proving identity from deciding access.', 10],
    ]),
  },
  {
    toolId: 'payment-sandbox',
    brief: {
      what: 'A hosted checkout lets the payment provider handle card data. Payment confirmation arrives as a server-side webhook event, which you verify, in test mode first, handling duplicates and delays.',
      why: 'Trusting the browser’s “payment succeeded” page, logging secrets or processing a duplicate event twice means lost money or free orders.',
      good: [
        'You use hosted checkout and never handle raw card numbers.',
        'You confirm payment from a verified server-side event, not the browser.',
        'You handle duplicate and delayed events and keep test and live separate.',
      ],
    },
    turn: {
      heading: 'Your safe payment flow',
      instructions:
        'Map the flow from checkout to fulfilment. Flag each unsafe step and why. Say how you verify payment server-side, handle duplicate or delayed events, and keep test and live separate.',
    },
    rubric: rubric('payment-sandbox', [
      ['hosted', 'No card data', 'Uses hosted checkout and never handles raw card numbers.', 25],
      [
        'verify',
        'Server-side confirmation',
        'Fulfils only from a verified provider event, not the browser.',
        30,
      ],
      [
        'duplicates',
        'Duplicates and delays',
        'Handles repeated or late events so each payment fulfils exactly once.',
        25,
      ],
      [
        'secrets',
        'Secrets and test mode',
        'Keeps secrets out of logs and separates test and live.',
        20,
      ],
    ]),
  },
];
