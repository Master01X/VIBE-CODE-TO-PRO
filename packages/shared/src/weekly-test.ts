import { z } from 'zod';
import { SlugSchema } from './common.js';
import { COURSE_WEEK_COUNT, WEEKLY_TEST_PASS_MARK } from './course-schedule.js';

export interface WeeklyTestConcept {
  readonly id: string;
  readonly lessonIds: readonly string[];
  readonly label: string;
  readonly correct: string;
  readonly distractors: readonly [string, string, string];
}

const concept = (
  week: number,
  number: number,
  lessonIds: readonly string[],
  label: string,
  correct: string,
  distractors: readonly [string, string, string],
): WeeklyTestConcept => ({
  id: `week-${week}-concept-${number}`,
  lessonIds,
  label,
  correct,
  distractors,
});

export const WEEKLY_TEST_CONCEPTS: Readonly<Record<number, readonly WeeklyTestConcept[]>> = {
  1: [
    concept(
      1,
      1,
      ['week-01-day-1', 'week-01-day-2'],
      'Context determines AI output',
      'Give the AI relevant context, constraints and acceptance criteria.',
      [
        'Ask for code before stating the goal.',
        'Assume the AI already knows the project rules.',
        'Use one vague request for every change.',
      ],
    ),
    concept(
      1,
      2,
      ['week-01-day-3', 'week-01-day-4'],
      'Verify AI output',
      'Treat confident output as a claim to test, especially for invented APIs or packages.',
      [
        'Trust the answer because it sounds complete.',
        'Never run or review generated code.',
        'Use a package name just because the AI suggests it.',
      ],
    ),
    concept(
      1,
      3,
      ['week-01-day-5', 'week-01-day-6'],
      'Director mindset',
      'Keep ownership of scope, decisions, review and acceptance.',
      [
        'Let the AI choose architecture without constraints.',
        'Accept output until a user finds a problem.',
        'Skip explaining assumptions.',
      ],
    ),
  ],
  2: [
    concept(
      2,
      1,
      ['week-01-day-7'],
      'Review AI limitations',
      'Differentiate a useful AI pattern match from a claim that needs project evidence.',
      [
        'Prefer speed over checking evidence.',
        'Assume unknown behavior is correct.',
        'Reuse old context after a new project starts.',
      ],
    ),
    concept(
      2,
      2,
      ['week-01-day-7'],
      'Practice the director role',
      'State the goal, constraints and how success will be verified.',
      [
        'Describe only an attractive outcome.',
        'Ask the AI to judge its own security without evidence.',
        'Hide the out-of-scope work.',
      ],
    ),
    concept(
      2,
      3,
      ['week-01-day-7'],
      'Apply the manifesto',
      'Use a repeatable personal rule that keeps decisions and verification explicit.',
      [
        'Accept every suggestion until the app crashes.',
        'Keep assumptions outside the written plan.',
        'Change several slices at once.',
      ],
    ),
  ],
  3: [
    concept(
      3,
      1,
      ['week-02-day-1'],
      'Trace a web request',
      'Identify the browser, server, URL and response in a request/response flow.',
      [
        'The browser stores every server rule.',
        'A 404 proves the server returned the requested data.',
        'DNS is not involved in a URL request.',
      ],
    ),
    concept(
      3,
      2,
      ['week-02-day-2', 'week-02-day-3'],
      'Separate app layers',
      'HTML structures, CSS styles and JavaScript behavior; backend rules live on the server.',
      [
        'JavaScript is always the database.',
        'CSS validates server data.',
        'The browser owns all authorization rules.',
      ],
    ),
    concept(
      3,
      3,
      ['week-02-day-4', 'week-02-day-5', 'week-02-day-6'],
      'Read tools and project structure',
      'Use the terminal and file map to locate commands, inputs and outputs.',
      [
        'Run commands without reading their directory.',
        'Hide secrets in generated folders.',
        'Explain code from its title alone.',
      ],
    ),
  ],
  4: [
    concept(
      4,
      1,
      ['week-02-day-7'],
      'Trace a web project',
      'Follow structure, behavior and network flow end to end before judging a result.',
      [
        'Inspect only the final visual state.',
        'Assume one file owns every responsibility.',
        'Ignore browser and server evidence.',
      ],
    ),
    concept(
      4,
      2,
      ['week-02-day-7'],
      'Diagnose a web fault',
      'Match the symptom to the likely browser, network or server layer, then test it.',
      [
        'Change every file to make the symptom disappear.',
        'Treat a CSS issue as a database migration.',
        'Skip reproducing the case.',
      ],
    ),
    concept(
      4,
      3,
      ['week-02-day-7'],
      'Explain project structure',
      'A README, manifest, source folder and generated dependencies serve distinct roles.',
      [
        'The README is private configuration.',
        'node_modules should be edited by hand.',
        'package.json stores learner notes.',
      ],
    ),
  ],
  5: [
    concept(
      5,
      1,
      ['week-03-day-1'],
      'Use Git safely',
      'Make a meaningful commit or branch before an experimental AI change.',
      [
        'Commit only at the final release.',
        'Revert by deleting all project history.',
        'Keep a broken experiment in the main branch.',
      ],
    ),
    concept(
      5,
      2,
      ['week-03-day-2', 'week-03-day-3'],
      'Diagnose bugs scientifically',
      'Reproduce, isolate, form a hypothesis, test, fix and confirm.',
      [
        'Change several guesses together.',
        'Assume the first stack trace line is the root cause.',
        'Stop after the visible error disappears.',
      ],
    ),
    concept(
      5,
      3,
      ['week-03-day-4', 'week-03-day-5', 'week-03-day-6'],
      'Understand data and dependencies',
      'Use JSON/API data deliberately and review package choices and API boundaries.',
      [
        'Objects and arrays are interchangeable in every API.',
        'A package is safe if its name sounds official.',
        'API keys belong in browser code.',
      ],
    ),
  ],
  6: [
    concept(
      6,
      1,
      ['week-03-day-7'],
      'Consolidate developer literacy',
      'Choose evidence across Git, debugging and data rather than guessing from one signal.',
      [
        'A passing UI means the server is secure.',
        'Git history cannot help reproduce a mistake.',
        'A stack trace alone proves root cause.',
      ],
    ),
    concept(
      6,
      2,
      ['week-03-day-7'],
      'Explain a small project',
      'Trace files and behavior while identifying what is uncertain and verified.',
      [
        'Describe code only from its AI summary.',
        'Mark every output as certain.',
        'Skip the data path.',
      ],
    ),
    concept(
      6,
      3,
      ['week-03-day-7'],
      'Milestone review',
      'Combine working behavior, meaningful Git history and explicit verification.',
      [
        'One screenshot is enough evidence.',
        'Ten cosmetic commits satisfy the milestone.',
        'Do not explain structure.',
      ],
    ),
  ],
  7: [
    concept(
      7,
      1,
      ['week-04-day-1', 'week-04-day-2'],
      'Turn an idea into a spec',
      'State the audience, problem, must-haves, constraints and success criteria.',
      [
        'Start with technology and skip the user.',
        'Keep every nice-to-have in the first scope.',
        'Let success remain subjective.',
      ],
    ),
    concept(
      7,
      2,
      ['week-04-day-3', 'week-04-day-4'],
      'Design scope and flows',
      'Use user stories and MVP cuts to keep the first journey small and observable.',
      [
        'Bundle unrelated features into the MVP.',
        'Write stories without a user or outcome.',
        'Maximize scope before testing feasibility.',
      ],
    ),
    concept(
      7,
      3,
      ['week-04-day-5', 'week-04-day-6'],
      'Model data and architecture',
      'Define entities and relationships, then choose a stack that fits the documented flow.',
      [
        'Choose a framework only for its popularity.',
        'Invent relationships after writing UI code.',
        'Put every concern in one module.',
      ],
    ),
  ],
  8: [
    concept(
      8,
      1,
      ['week-04-day-7'],
      'Review the wireframe',
      'Check that the screen flow matches the PRD, stories and MVP scope.',
      [
        'A polished visual state hides missing decisions.',
        'Wireframes prove a database design.',
        'Scope can contradict the PRD without review.',
      ],
    ),
    concept(
      8,
      2,
      ['week-04-day-7'],
      'Design before implementation',
      'Use low-fidelity screens to resolve the path and handoff details first.',
      [
        'Draw every end state without an input path.',
        'Ask AI to choose interaction semantics from vague screenshots.',
        'Skip labels and states.',
      ],
    ),
    concept(
      8,
      3,
      ['week-04-day-7'],
      'Cross-check the spec',
      'A PRD, stories, data model, architecture and wireframes must agree.',
      [
        'Each artifact may describe a separate product.',
        'The MVP is the sum of every idea.',
        'Contradictions are acceptable until launch.',
      ],
    ),
  ],
  9: [
    concept(
      9,
      1,
      ['week-05-day-1', 'week-05-day-2'],
      'Build context-rich prompts',
      'Give the AI role, goal, relevant context, task, constraints and acceptance criteria.',
      [
        'Paste all repository files to improve focus.',
        'Leave acceptance criteria implicit.',
        'Ask for code before reviewing the plan.',
      ],
    ),
    concept(
      9,
      2,
      ['week-05-day-3', 'week-05-day-4'],
      'Use scoped prompting techniques',
      'Use plan-first, small slices, exact evidence and positive/negative examples.',
      [
        'Submit ten changes as one prompt.',
        'Use "clean" instead of measurable constraints.',
        'Ignore a failing check and ask for a longer answer.',
      ],
    ),
    concept(
      9,
      3,
      ['week-05-day-5', 'week-05-day-6'],
      'Create reusable prompts',
      'A reusable template names inputs, constraints, acceptance criteria and output format.',
      [
        'A rules file replaces project context.',
        'Reuse a template without adapting the task.',
        'Judge a prompt only by tone.',
      ],
    ),
  ],
  10: [
    concept(
      10,
      1,
      ['week-05-day-7'],
      'Milestone prompt library',
      'Reuse prompts only when they preserve scope and measurable acceptance criteria.',
      [
        'The same prompt fits every repository.',
        'Adjectives replace acceptance criteria.',
        'A longer prompt fixes missing evidence.',
      ],
    ),
    concept(
      10,
      2,
      ['week-05-day-7'],
      'Review prompt quality',
      'Compare candidate prompts by correctness, maintainability and fit.',
      [
        'Choose the prettiest answer.',
        'Accept output that fails an acceptance criterion.',
        'Ignore constraints that do not appear in the code.',
      ],
    ),
    concept(
      10,
      3,
      ['week-05-day-7'],
      'Maintain rules',
      'Keep project conventions in a persistent rules file and verify the AI follows them.',
      [
        'Rules file entries are optional suggestions.',
        'Security constraints need no evidence.',
        'Ask for all changes without a diff.',
      ],
    ),
  ],
  11: [
    concept(
      11,
      1,
      ['week-06-day-1', 'week-06-day-2'],
      'Run the build loop',
      'Plan, build one slice, run it, review the diff and commit a working state.',
      [
        'Start with ten features.',
        'Commit broken code to preserve evidence.',
        'Skip running after implementation.',
      ],
    ),
    concept(
      11,
      2,
      ['week-06-day-3'],
      'Use handoffs and tests',
      'Capture decisions and tests so a fresh session can continue safely.',
      [
        'Long chat history is a complete handoff.',
        'Tests should describe only the implementation.',
        'Delete failing tests to reach green.',
      ],
    ),
    concept(
      11,
      3,
      ['week-06-day-4', 'week-06-day-5', 'week-06-day-5-optional'],
      'Control agent modes and experiments',
      'Use branches and time limits, and stop after a stuck loop instead of adding volume.',
      [
        'One model mode is always sufficient.',
        'Branches replace verification.',
        'Continue longer after thirty stuck minutes without changing approach.',
      ],
    ),
  ],
  12: [
    concept(
      12,
      1,
      ['week-07-day-1', 'week-07-day-2'],
      'Structure frontend work',
      'Break screens into components and handle responsive and accessible states.',
      [
        'Accessibility is a final visual color choice.',
        'One component should own every responsibility.',
        'Responsive behavior needs no state checks.',
      ],
    ),
    concept(
      12,
      2,
      ['week-07-day-3'],
      'Handle backend boundaries',
      'Validate input and use environment variables, routes and explicit error handling on the server.',
      [
        'Browser validation replaces server validation.',
        'Environment values belong in source.',
        'A 200 response proves every edge case.',
      ],
    ),
    concept(
      12,
      3,
      ['week-07-day-4', 'week-07-day-5', 'week-07-day-5-optional'],
      'Integrate and show async states',
      'Use REST safely and distinguish loading, empty, error and recovery states.',
      [
        'Loading and empty mean the same thing.',
        'A third-party API key needs no scope limit.',
        'Hide failed input instead of offering recovery.',
      ],
    ),
  ],
  13: [
    concept(
      13,
      1,
      ['week-08-day-1'],
      'Plan database changes',
      'Use migrations and model relationships instead of editing a running schema ad hoc.',
      [
        'A schema change needs no rollback plan.',
        'Seed data is production user data.',
        'Tables exist without relationships.',
      ],
    ),
    concept(
      13,
      2,
      ['week-08-day-2', 'week-08-day-3'],
      'Separate authentication and authorization',
      'Authentication establishes identity; authorization decides what that identity may do.',
      [
        'A signed-in user may read every record.',
        'Login proves permission for all actions.',
        'Client menus replace server access checks.',
      ],
    ),
    concept(
      13,
      3,
      ['week-08-day-4', 'week-08-day-5', 'week-08-day-6'],
      'Use storage and payments safely',
      'Validate uploads and use a hosted checkout, provider webhooks and test mode.',
      [
        'Browser MIME type is enough validation.',
        'Store raw card data in the app.',
        'Payment webhooks need no signature review.',
      ],
    ),
  ],
  14: [
    concept(
      14,
      1,
      ['week-08-day-7'],
      'Complete the full-stack milestone',
      'Verify the integrated database, auth, storage and notification behavior.',
      [
        'A successful sign-up proves every endpoint.',
        'One happy-path check covers authorization.',
        'Third-party success needs no current documentation.',
      ],
    ),
    concept(
      14,
      2,
      ['week-08-day-7'],
      'Integrate third-party services',
      'Read current official docs and verify the provider-specific contract.',
      [
        'The provider SDK guarantees business rules.',
        'Past examples replace current docs.',
        'Secrets can be included in request examples.',
      ],
    ),
    concept(
      14,
      3,
      ['week-08-day-7'],
      'Explain the shipped journey',
      'Trace a user action across frontend, backend and persistent data.',
      [
        'The milestone is complete after UI deployment.',
        'Database writes need no error state.',
        'Email delivery is guaranteed at send time.',
      ],
    ),
  ],
  15: [
    concept(
      15,
      1,
      ['week-09-day-1', 'week-09-day-2'],
      'Protect secrets and dependencies',
      'Redact sensitive values, use environment variables and review package provenance.',
      [
        'A .env file is safe to paste into a chat.',
        'An AI-invented package name is harmless until imported.',
        'Pinned dependencies can never need review.',
      ],
    ),
    concept(
      15,
      2,
      ['week-09-day-3', 'week-09-day-4'],
      'Validate and authorize',
      'Validate at the server and verify cross-user access for every operation.',
      [
        'The frontend prevents any unauthorized request.',
        'Successful input syntax proves ownership.',
        'Hide an item in UI code to secure it.',
      ],
    ),
    concept(
      15,
      3,
      ['week-09-day-5', 'week-09-day-6'],
      'Secure web and AI features',
      'Understand HTTPS, cookies, CORS, untrusted AI content and usage limits.',
      [
        'CORS makes an API safe.',
        'Prompt text is trusted server instruction.',
        'User text cannot affect an AI tool call.',
      ],
    ),
  ],
  16: [
    concept(
      16,
      1,
      ['week-09-day-7', 'week-09-day-7-optional'],
      'Review security and recovery',
      'Use a checklist that covers privacy, backups and recovery rather than relying on launch luck.',
      [
        'A backup is proven by writing it, not restoring it.',
        'Privacy review happens after collecting data.',
        'Recovery needs no tested rollback.',
      ],
    ),
    concept(
      16,
      2,
      ['week-09-day-7'],
      'Break your own app',
      'Test cross-user access, malicious input and exposed history with controlled evidence.',
      [
        'One happy-path test proves security.',
        'Delete only the visible secret after a leak.',
        'Red-team findings do not need fixes.',
      ],
    ),
    concept(
      16,
      3,
      ['week-09-day-7'],
      'Choose a secure default',
      'Prefer proven providers, least privilege and explicit abuse limits.',
      [
        'Roll custom authentication for a first app.',
        'Give public endpoints unlimited AI usage.',
        'Collect every field that might be useful later.',
      ],
    ),
  ],
  17: [
    concept(
      17,
      1,
      ['week-10-day-1', 'week-10-day-2'],
      'Prevent project tangles',
      'Keep architecture docs, rules, module boundaries and focused tasks.',
      [
        'More context always improves a long chat.',
        'Duplicated code is harmless if both copies work.',
        'One session can safely own every concern.',
      ],
    ),
    concept(
      17,
      2,
      ['week-10-day-3', 'week-10-day-4'],
      'Make small safe changes',
      'Reproduce, isolate and change one root-cause area at a time.',
      [
        'Fix symptoms until tests pass.',
        'Add unrelated patches to unblock a run.',
        'Delete the last known-good commit.',
      ],
    ),
    concept(
      17,
      3,
      ['week-10-day-5', 'week-10-day-6', 'week-10-day-7-optional'],
      'Untangle and repair',
      'Find the last good state, isolate evidence and remove failed patches after the root fix.',
      [
        'Revert and redo one change only as a last resort.',
        'The first hypothesis is the root cause.',
        'Clean up after behavior is verified.',
      ],
    ),
  ],
  18: [
    concept(
      18,
      1,
      ['week-10-day-7'],
      'Use an anti-tangle checklist',
      'Verify behavior, debt and decision history before continuing feature work.',
      [
        'A passing diff proves architecture is coherent.',
        'Dead code may remain without impact.',
        'Decision logs replace tests.',
      ],
    ),
    concept(
      18,
      2,
      ['week-10-day-7'],
      'Summarize and restart',
      'A precise state summary can reset context when a chat becomes contradictory.',
      [
        'A long chat summary includes every early message.',
        'Restarting removes the need for verification.',
        'No handoff is needed when a session is fresh.',
      ],
    ),
    concept(
      18,
      3,
      ['week-10-day-7'],
      'Complete rescue evidence',
      'Record reproduction, isolation, root fix and cleanup in a post-mortem.',
      [
        'The rescue is complete at the first green build.',
        'Failed patches remain as fallback code.',
        'A post-mortem can omit why the change fixed it.',
      ],
    ),
  ],
  19: [
    concept(
      19,
      1,
      ['week-11-day-1', 'week-11-day-2'],
      'Separate environments',
      'Use local, staging and production with appropriate configuration and release boundaries.',
      [
        'Staging can share production secrets.',
        'Local success proves production readiness.',
        'A free host always fits every workload.',
      ],
    ),
    concept(
      19,
      2,
      ['week-11-day-3', 'week-11-day-4'],
      'Deploy from controlled changes',
      'Use Git, CI and production-only secrets to create a reviewable release.',
      [
        'Pushes need no pre-deploy checks.',
        'Production environment values belong in source.',
        'A preview deployment is the production database.',
      ],
    ),
    concept(
      19,
      3,
      ['week-11-day-5', 'week-11-day-6', 'week-11-day-7-optional', 'week-11-day-8-optional'],
      'Prepare and operate launch',
      'Review domains, data, monitoring, rollback and maintenance readiness.',
      [
        'HTTPS alone makes a launch safe.',
        'A rollback plan need not be tested.',
        'Monitoring starts after the first incident.',
      ],
    ),
  ],
  20: [
    concept(
      20,
      1,
      ['week-11-day-7'],
      'Launch deliberately',
      'Publish only after pre-launch checks and a communication plan with a rollback.',
      [
        'A launch is complete without a URL.',
        'First-user feedback replaces technical monitoring.',
        'Rollback can be invented during an incident.',
      ],
    ),
    concept(
      20,
      2,
      ['week-11-day-7'],
      'Keep a shipped app healthy',
      'Monitor, back up, update dependencies and review alerts on a schedule.',
      [
        'A backup is the same as a recovery drill.',
        'Dependency updates need no testing.',
        'Maintenance can stop after launch.',
      ],
    ),
    concept(
      20,
      3,
      ['week-11-day-7'],
      'Retire responsibly',
      'Document limits, migrate or export user data and stop a service safely.',
      [
        'Silent retirement protects users.',
        'Logs can keep every raw payload forever.',
        'A replacement can expose old credentials.',
      ],
    ),
  ],
  21: [
    concept(
      21,
      1,
      ['week-12-day-1', 'week-12-day-2', 'week-12-day-2-optional'],
      'Use agents and tools responsibly',
      'Bound scope and permissions, minimize context and verify external actions independently.',
      [
        'An agent needs every tool to investigate.',
        'Tool output is self-verifying.',
        'A checkpoint grants an agent permission.',
      ],
    ),
    concept(
      21,
      2,
      ['week-12-day-3', 'week-12-day-4'],
      'Coordinate and improve work',
      'Agree interfaces before parallel work and optimize only from measured user-visible evidence.',
      [
        'Parallel work can share unowned files.',
        'Caching fixes every slow page.',
        'A quality tool alone proves correctness.',
      ],
    ),
    concept(
      21,
      3,
      ['week-12-day-5', 'week-12-day-5-optional', 'week-12-day-6'],
      'Communicate professional limits',
      'Make estimates, reviews and portfolio claims evidence-based and honest.',
      [
        'Promises should hide uncertainty.',
        'A portfolio claim can exceed the evidence.',
        'Human review adds no information.',
      ],
    ),
  ],
  22: [
    concept(
      22,
      1,
      ['week-12-day-7'],
      'Build the capstone',
      'Choose a small complete journey and plan before implementation.',
      [
        'The capstone should include every idea.',
        'A plan can be replaced by a long prompt.',
        'A demo without a user journey is enough.',
      ],
    ),
    concept(
      22,
      2,
      ['week-12-day-7'],
      'Verify and launch responsibly',
      'Use security, deployment and rollback evidence rather than assumptions.',
      [
        'A successful build proves privacy and security.',
        'No live deployment is needed to claim launch.',
        'Known failures do not need records.',
      ],
    ),
    concept(
      22,
      3,
      ['week-12-day-7'],
      'Reflect from evidence',
      'Compare the baseline with the final product and document limitations honestly.',
      [
        'A portfolio claim needs no example.',
        'The final app proves every skill automatically.',
        'Reflection should hide mistakes.',
      ],
    ),
  ],
};

export type WeeklyTestFormat =
  'multiple-choice' | 'scenario' | 'spot-the-mistake' | 'ordering' | 'matching';

export const WeeklyTestQuestionSchema = z
  .object({
    id: SlugSchema,
    conceptId: SlugSchema,
    variant: z.number().int().min(1).max(3),
    format: z.enum(['multiple-choice', 'scenario', 'spot-the-mistake', 'ordering', 'matching']),
    prompt: z.string().min(1).max(500),
    options: z
      .array(z.object({ id: SlugSchema, text: z.string().min(1).max(300) }))
      .min(2)
      .max(6),
    correctOptionId: SlugSchema,
  })
  .strict();

export const WeeklyTestAttemptSchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().min(1).max(COURSE_WEEK_COUNT),
    attemptNumber: z.number().int().positive(),
    questions: z.array(WeeklyTestQuestionSchema).min(1).max(12),
  })
  .strict();

export type WeeklyTestQuestion = z.infer<typeof WeeklyTestQuestionSchema>;
export type WeeklyTestAttempt = z.infer<typeof WeeklyTestAttemptSchema>;

const hashText = (text: string): number => {
  let hash = 2166136261;
  for (const character of text) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const rotate = <T>(items: readonly T[], offset: number): T[] =>
  items.map((_, index) => items[(index + offset) % items.length]!);

export const drawWeeklyTestAttempt = (
  week: number,
  attemptNumber = 1,
  previous?: Pick<WeeklyTestAttempt, 'id' | 'questions'>,
  seed = `${week}:${attemptNumber}`,
): WeeklyTestAttempt => {
  if (!WEEKLY_TEST_CONCEPTS[week]) throw new Error(`Unknown weekly test: ${week}`);
  const baseHash = hashText(seed);
  const previousVariant = new Map(
    previous?.questions.map((question) => [question.conceptId, question.variant]) ?? [],
  );

  const questions = WEEKLY_TEST_CONCEPTS[week]!.map((item, conceptIndex) => {
    let variant = ((baseHash + conceptIndex + attemptNumber) % 3) + 1;
    if (previousVariant.has(item.id) && variant === previousVariant.get(item.id)) {
      variant = (variant % 3) + 1;
    }
    const formats: WeeklyTestFormat[] = ['multiple-choice', 'scenario', 'spot-the-mistake'];
    const format = formats[variant - 1]!;
    const prompts = [
      `Which choice best applies ${item.label.toLowerCase()}?`,
      `A learner is deciding how to handle ${item.label.toLowerCase()}. Which action is most consistent with the course?`,
      `Spot the mistakes: three of these options are wrong. Which one fits “${item.label}”?`,
    ];
    const allOptions = [item.correct, ...item.distractors];
    const shuffled = rotate(allOptions, (baseHash + conceptIndex + variant) % allOptions.length);
    const correctIndex = shuffled.indexOf(item.correct);
    return {
      id: `week-${week}-attempt-${attemptNumber}-question-${conceptIndex + 1}`,
      conceptId: item.id,
      variant,
      format,
      prompt: prompts[variant - 1]!,
      options: shuffled.map((text, optionIndex) => ({
        id: `option-${optionIndex + 1}`,
        text,
      })),
      correctOptionId: `option-${correctIndex + 1}`,
    };
  });

  return {
    id: `week-${week}-attempt-${attemptNumber}`,
    week,
    attemptNumber,
    questions,
  };
};

export interface WeeklyTestResult {
  readonly passed: boolean;
  readonly score: number;
  readonly passMark: number;
  readonly missedLessonIds: readonly string[];
  readonly missedConceptIds: readonly string[];
}

export const gradeWeeklyTestAttempt = (
  attempt: WeeklyTestAttempt,
  answers: Readonly<Record<string, string>>,
): WeeklyTestResult => {
  const missed = attempt.questions.filter(
    (question) => answers[question.id] !== question.correctOptionId,
  );
  const score = Math.round(
    ((attempt.questions.length - missed.length) / attempt.questions.length) * 100,
  );
  const missedLessonIds = Array.from(
    new Set(
      missed.flatMap(
        (question) =>
          WEEKLY_TEST_CONCEPTS[attempt.week]?.find((item) => item.id === question.conceptId)
            ?.lessonIds ?? [],
      ),
    ),
  );
  return {
    passed: score >= WEEKLY_TEST_PASS_MARK,
    score,
    passMark: WEEKLY_TEST_PASS_MARK,
    missedLessonIds,
    missedConceptIds: missed.map((question) => question.conceptId),
  };
};
