import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';
import { ANATOMY_CASES, ANATOMY_OWN_FIELDS } from './anatomy-cases.js';
import { LIBRARY_CASES, LIBRARY_OWN_FIELDS } from './library-cases.js';
import { GAUNTLET_CASES, GAUNTLET_OWN_FIELDS } from './gauntlet-cases.js';
import { RULES_CASES, RULES_OWN_FIELDS } from './rules-cases.js';
import { BUILD_LOOP_CASES, BUILD_LOOP_OWN_FIELDS } from './build-loop-cases.js';
import { DIFF_REVIEW_CASES, DIFF_REVIEW_OWN_FIELDS } from './diff-review-cases.js';
import { HANDOFF_CASES, HANDOFF_OWN_FIELDS } from './handoff-cases.js';
import { TEST_WRITER_CASES, TEST_WRITER_OWN_FIELDS } from './test-writer-cases.js';
import { COMPONENT_CASES, COMPONENT_OWN_FIELDS } from './component-cases.js';
import { API_CASES, API_OWN_FIELDS } from './api-cases.js';
import { AUTH_CASES, AUTH_OWN_FIELDS } from './auth-cases.js';
import { SCHEMA_CASES, SCHEMA_OWN_FIELDS } from './schema-cases.js';
import { PAYMENT_CASES, PAYMENT_OWN_FIELDS } from './payment-cases.js';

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
 * The task and rubric of each lab match what its tool asks for and saves, since that saved
 * work is what the Scorer reads.
 */
export const BUILD_STAGE_LABS: readonly SpecPackLab[] = [
  // ---- Prompting (week 5) ----
  {
    toolId: 'prompt-anatomy',
    format: 'case-file',
    persona: {
      name: 'A senior engineer',
      voice:
        'Asks "which part would the AI have to guess?" and "could you check that criterion?"; never sorts a sentence for the learner.',
    },
    cases: ANATOMY_CASES,
    keepFields: ANATOMY_OWN_FIELDS,
    brief: {
      what: 'A useful prompt has seven parts: role and goal, context, task, constraints, examples, acceptance criteria and output format. Every part you leave out is something the AI guesses.',
      why: 'Vague prompts get confident, off-target work. Writing each part on purpose is how you get the change you meant.',
      good: [
        'You fill all seven parts for a real feature of your project.',
        'Constraints and acceptance criteria are specific and checkable.',
        'The preview reads as one clear prompt you could send as it is.',
      ],
    },
    turn: {
      heading: 'Build a structured prompt',
      instructions:
        'Pick one small feature of your project and write a prompt for it, part by part: role and goal, context, task, constraints, examples, acceptance and output format. Watch the live preview. Ask the Guide which part an AI would still have to guess.',
    },
    rubric: rubric('prompt-anatomy', [
      ['complete', 'All seven parts', 'Every part of the prompt is filled with real content.', 15],
      [
        'context-task',
        'Context and task',
        'The context gives what the AI needs to know about the project, and the task is one clear, small change.',
        25,
      ],
      [
        'constraints',
        'Constraints',
        'Constraints limit scope and protect the project (files to touch or not, libraries, no secrets).',
        20,
      ],
      [
        'acceptance',
        'Acceptance criteria',
        'Acceptance criteria are observable checks that say when the change is done.',
        25,
      ],
      [
        'format',
        'Output format',
        'Says exactly what to return (for example a plan first, or a diff with an explanation).',
        15,
      ],
    ]),
  },
  {
    toolId: 'prompt-library',
    format: 'case-file',
    persona: {
      name: 'A tech lead',
      voice:
        'Asks "which template fits this request?" and "would you send that slot as it is?"; never picks for the learner.',
    },
    cases: LIBRARY_CASES,
    keepFields: LIBRARY_OWN_FIELDS,
    brief: {
      what: 'A prompt library is a set of reusable templates for common jobs: feature request, bug report, refactor, code review, explain-like-I’m-new and security review. Each has slots for context, constraints and what to return.',
      why: 'Writing every prompt from scratch is slow and you forget the important parts. Good templates make clear, scoped prompts the default.',
      good: [
        'You adapt a template to your own project instead of saving it unchanged.',
        'Your saved prompts keep slots for context, constraints and acceptance criteria.',
        'Each saved prompt has a clear title saying when to use it.',
      ],
    },
    turn: {
      heading: 'Build your library',
      instructions:
        'Open the templates, pick the ones you will use, adapt each to your project and save it with a clear title. Aim for at least two saved prompts, for example a bug report and a code review. Ask the Guide what your templates still leave the AI to guess.',
    },
    rubric: rubric('prompt-library', [
      ['saved', 'Prompts saved', 'At least two prompts are saved in the library.', 20],
      [
        'adapted',
        'Adapted to the project',
        'Saved prompts are changed from the built-in templates with details of the learner’s own project.',
        30,
      ],
      [
        'slots',
        'Reusable slots',
        'Each saved prompt keeps clear places for context, constraints and acceptance criteria.',
        30,
      ],
      [
        'titles',
        'Clear titles',
        'Titles say when to use each prompt; the library is easy to search.',
        20,
      ],
    ]),
  },
  {
    toolId: 'prompt-gauntlet',
    format: 'case-file',
    persona: {
      name: 'A senior reviewer',
      voice:
        'Asks "what does this level add over the last one?" and "would that output fit the project?"; never ranks a prompt for the learner.',
    },
    cases: GAUNTLET_CASES,
    keepFields: GAUNTLET_OWN_FIELDS,
    brief: {
      what: 'The same feature request can be asked at five levels: lazy, vague, scoped, constrained and excellent. Each level adds a concrete task, a scope or constraint, and acceptance detail.',
      why: 'Writing the levels side by side shows exactly what each addition buys you, and makes the excellent version your habit.',
      good: [
        'You write all five prompts for the same feature, each clearly better than the last.',
        'Each level adds what its name says: scope, then constraints, then acceptance detail.',
        'Your excellent prompt shows all three structure signals.',
      ],
    },
    turn: {
      heading: 'Write five levels',
      instructions:
        'Pick one feature of your project and write it as five prompts, from L1 lazy to L5 excellent. Each level should add what its name says. Check the structure signals under each prompt, and ask the Guide what your L5 still leaves open.',
    },
    rubric: rubric('prompt-gauntlet', [
      [
        'same-feature',
        'Same feature',
        'All five prompts ask for the same feature, so the levels can be compared.',
        15,
      ],
      [
        'progression',
        'Clear progression',
        'Each level is clearly better than the one before and adds what its name says.',
        30,
      ],
      [
        'signals',
        'Structure signals',
        'The higher levels show a concrete task, a scope or constraint, and acceptance detail.',
        25,
      ],
      [
        'excellent',
        'Excellent prompt',
        'L5 is a prompt you could send as it is: specific, scoped, with checkable acceptance criteria.',
        30,
      ],
    ]),
  },
  {
    toolId: 'rules-file-editor',
    format: 'case-file',
    persona: {
      name: 'A team lead',
      voice:
        'Asks "could anyone tell whether this rule was followed?" and "is that true for this project?"; never rules on a line for the learner.',
    },
    cases: RULES_CASES,
    keepFields: RULES_OWN_FIELDS,
    brief: {
      what: 'A project rules file (such as CLAUDE.md or AGENTS.md) tells the AI your stack, conventions, boundaries and how changes are reviewed and tested, so every session starts from the same ground rules.',
      why: 'Without rules, each session invents its own style and scope. A short, specific rules file prevents tangles, but it never replaces checking the AI’s work.',
      good: [
        'Your rules name your real stack and conventions.',
        'A Do Not section sets boundaries and protects secrets.',
        'Every rule is specific enough to check; the lint shows no findings.',
      ],
    },
    turn: {
      heading: 'Write your rules file',
      instructions:
        'Write a rules file for your project: the stack, conventions, how to work (small changes, tests, review) and a Do Not section for boundaries and secrets. Fix every lint finding. Ask the Guide which rule is too vague to follow.',
    },
    rubric: rubric('rules-file-editor', [
      [
        'project',
        'About this project',
        'Names the project’s real stack, structure and conventions, not generic advice.',
        25,
      ],
      [
        'workflow',
        'How to work',
        'Says how changes are made and checked: small steps, tests, review before commit.',
        20,
      ],
      [
        'boundaries',
        'Boundaries and secrets',
        'Includes a Do Not section covering files not to touch, secrets and risky actions.',
        25,
      ],
      [
        'specific',
        'Specific rules',
        'Rules are concrete and checkable; no vague ones such as “keep it clean”; the lint is clear.',
        30,
      ],
    ]),
  },
  // ---- Build workflow (week 6) ----
  {
    toolId: 'build-loop-tracker',
    format: 'case-file',
    persona: {
      name: 'A tech lead',
      voice:
        'Asks "what did you run, and what did the diff show?" and "is that still one slice?"; never makes the call for the learner.',
    },
    cases: BUILD_LOOP_CASES,
    keepFields: BUILD_LOOP_OWN_FIELDS,
    brief: {
      what: 'The build loop: pick one small slice, plan it, build only that, run it, review the diff, fix or accept, commit, and repeat.',
      why: 'Big asks produce big, tangled changes you cannot check. One small, verified slice at a time keeps the app working and you in control.',
      good: [
        'Your loop note names one small slice of your project.',
        'You tick the steps you have really done, in order.',
        'The note says what you ran, what the diff showed, and what you committed.',
      ],
    },
    turn: {
      heading: 'Log one loop',
      instructions:
        'Take one small slice of your project through the loop. Tick each step as you do it, and write a loop note: the slice, what you ran to check it, what the diff showed and what you committed or fixed. Ask the Guide whether your slice was small enough.',
    },
    rubric: rubric('build-loop-tracker', [
      [
        'slice',
        'Small slice',
        'The note names one small, specific change, not a whole feature or app.',
        25,
      ],
      [
        'steps',
        'Steps in order',
        'Steps are ticked in order; run it and review the diff come before commit.',
        25,
      ],
      [
        'evidence',
        'Evidence of checking',
        'The note says what was run or tested and what the diff review found.',
        30,
      ],
      [
        'outcome',
        'Clear outcome',
        'The note ends with what was committed or what needs fixing next.',
        20,
      ],
    ]),
  },
  {
    toolId: 'diff-reviewer',
    format: 'case-file',
    persona: {
      name: 'A senior reviewer',
      voice:
        'Asks "is that file part of the slice?" and "what does that minus line take away?"; never approves or rejects for the learner.',
    },
    cases: DIFF_REVIEW_CASES,
    keepFields: DIFF_REVIEW_OWN_FIELDS,
    brief: {
      what: 'Before a commit, a professional reads git status (which files changed) and git diff (exactly which lines), then decides: commit the slice, fix forward, or abandon the experiment and go back to the last good commit.',
      why: 'AI changes arrive with extras: a rename, a removed check, a debug line, a password. A commit you reviewed is a save point you can trust; one you did not is a bug you have saved.',
      good: [
        'Every changed file is checked against the files you planned.',
        'Each concern names the file and line and says why it matters.',
        'The decision follows the evidence, and an approval comes with a clear commit message.',
      ],
    },
    turn: {
      heading: 'Review a change before you commit',
      instructions:
        'Write the files your plan allowed. Paste git status --short and git diff from your project (remove any real secret first). Write a review note for each concern with its file and line, then approve and commit, fix forward or abandon the experiment. Ask the Guide whether your decision fits the evidence.',
    },
    rubric: rubric('diff-reviewer', [
      ['scope', 'Planned files', 'The files the plan allowed are written as real file names.', 15],
      [
        'evidence',
        'Status and diff read',
        'Real git status and unified diff output are reviewed, and files outside the plan are noticed.',
        25,
      ],
      [
        'notes',
        'Precise review notes',
        'Each concern names its file and line and says why it matters, including secrets, debug leftovers and removed checks.',
        25,
      ],
      [
        'decision',
        'Decision fits the evidence',
        'Out-of-scope files, secrets or broken behaviour are never approved; fix forward or abandon is chosen when they appear.',
        25,
      ],
      [
        'message',
        'Commit message',
        'An approval comes with a one-line, imperative message of at most 72 characters that says what now works.',
        10,
      ],
    ]),
  },
  {
    toolId: 'handoff-notes',
    format: 'case-file',
    persona: {
      name: 'A teammate taking over tomorrow',
      voice:
        'Asks "could I start from this without asking you?" and "how do you know that works?"; never writes the note for the learner.',
    },
    cases: HANDOFF_CASES,
    keepFields: HANDOFF_OWN_FIELDS,
    brief: {
      what: 'A handoff note (PROGRESS.md) lets a fresh session or a teammate continue without guessing: what is done, what is true now, the decisions and why, the next small steps, known issues and what not to touch.',
      why: 'Long AI sessions drift: decisions get buried, rejected ideas come back, and “fixed” stops meaning fixed. A short note built from evidence is how you start fresh without losing work or repeating mistakes.',
      good: [
        'Completed work and the current state rest on evidence: commits, test runs, what the browser showed.',
        'Every decision says why, so a new session does not undo it.',
        'Next steps are small and concrete with a check before the change, and nothing secret is in the note.',
      ],
    },
    turn: {
      heading: 'Write the note a fresh session starts from',
      instructions:
        'Fill the six sections for where your project stands now (Fill from Build Loop drafts Completed work and Next steps). Check the state before you write it: run your tests and look at git status. Then ask the Guide whether a fresh session could continue from your note without asking you anything.',
    },
    rubric: rubric('handoff-notes', [
      [
        'done-state',
        'Done and current state',
        'Completed work names finished features or files; the current state says what works, what does not, and how it was checked.',
        25,
      ],
      [
        'decisions',
        'Decisions with reasons',
        'Each decision says why, so a new session keeps it.',
        20,
      ],
      [
        'next',
        'Next steps',
        'Two or three small steps that start with a verb, with a check before the change.',
        20,
      ],
      [
        'issues',
        'Known issues',
        'Problems named honestly, with where they show, and matching the current state.',
        15,
      ],
      [
        'protect',
        'Do not touch and safety',
        'Names the files or behaviour to leave alone; no keys, passwords or personal data anywhere in the note.',
        20,
      ],
    ]),
  },
  {
    toolId: 'test-writer',
    format: 'case-file',
    persona: {
      name: 'A test-minded senior developer',
      voice:
        'Asks "what would I see if this broke?" and "is the code wrong, or the test?"; never writes the checks for the learner.',
    },
    cases: TEST_WRITER_CASES,
    keepFields: TEST_WRITER_OWN_FIELDS,
    brief: {
      what: 'Test-first planning: before building a feature, write the checks that show it works, as things a user could see: the normal case, edge cases, failure cases and what must keep working. After the build, read the results: trust them, or find whether the code, the test or the spec is wrong.',
      why: 'AI says “done” confidently. Checks written first make “done” observable, catch old behaviour breaking, and stop anyone, you or the AI, from bending a test to fit broken code.',
      good: [
        'Each check has a starting point, an action and a result the user can see.',
        'Normal, edge and failure cases are covered, plus one check that protects what already works.',
        'A failing check is fixed on the right side: the code, the test, or a question about the spec.',
      ],
    },
    turn: {
      heading: 'Write the checks before the code',
      instructions:
        'Pick one feature of your project that is not built yet. Write its checks stage by stage: the normal case, edge cases, failure cases and what must keep working. Hand them to the AI with the prompt the tool writes, then tick each check you saw pass. Ask the Guide which case you missed.',
    },
    rubric: rubric('test-writer', [
      [
        'behaviour',
        'Observable checks',
        'Each check has a starting point, an action and a result the user can see, not code.',
        30,
      ],
      [
        'edge',
        'Edge cases',
        'Includes edges such as empty input, zero, limits, repeats or midnight.',
        20,
      ],
      ['failure', 'Failure cases', 'Says what the user sees when something goes wrong.', 20],
      [
        'protect',
        'Protects what works',
        'At least one check guards existing behaviour near the change.',
        15,
      ],
      [
        'enough',
        'Enough, and run',
        'At least four distinct checks, ticked as passing only after they were seen to pass.',
        15,
      ],
    ]),
  },
  // ---- Full-stack design (weeks 7 and 8) ----
  {
    toolId: 'component-playground',
    format: 'case-file',
    persona: {
      name: 'A front-end lead',
      voice:
        'Asks "what is this part\'s one job?", "where does this data come from?" and "what does the user see when it fails?"; never designs the screen for the learner.',
    },
    cases: COMPONENT_CASES,
    keepFields: COMPONENT_OWN_FIELDS,
    brief: {
      what: 'A component is one part of the screen with one job. It gets data in (props), may keep state, and reports events out to the part that owns the data. Every component has states, loaded, loading, error and empty, and must work on a phone and on a wide screen.',
      why: "Screens built as one big block, or from parts that guess where data comes from, are hard to change and break when data is slow, missing or wrong. Planning the parts, the data and every state first is what makes a front end solid, and what lets you check the AI's code against a plan.",
      good: [
        'Each component has one job, and the repeated part is one component used many times.',
        'Data in, state and events out are traced, and guesses are labelled to confirm.',
        'Every state is designed and checked at 390 px and 1280 px, and no message leaks internals.',
      ],
    },
    turn: {
      heading: 'Plan one screen as components',
      instructions:
        'Pick one screen of your project. Name its regions and the components you would build, trace their data and events, write what your main component shows in each state and preview it at both widths, plan the form if there is one, and list what you will read in the project before editing. Then ask the Guide which part has more than one job.',
    },
    rubric: rubric('component-playground', [
      [
        'split',
        'Regions and components',
        "The screen's regions and components each have one job, named in PascalCase, with the repeated part marked.",
        25,
      ],
      [
        'data',
        'Data and events',
        'Data in, state and events out are traced for three components or more, and guesses are labelled to confirm.',
        20,
      ],
      [
        'states',
        'Every state',
        'What the component shows loaded, loading, on error and empty, previewed at 390 px and 1280 px.',
        25,
      ],
      [
        'feedback',
        'Messages and form',
        'Validation and error messages say what happened and what to do, and never show internals or secrets.',
        15,
      ],
      [
        'confirm',
        'Read before editing',
        'Names what to read in the project first, such as package.json or a similar screen, and what each confirms.',
        15,
      ],
    ]),
  },
  {
    toolId: 'api-builder',
    format: 'case-file',
    persona: {
      name: 'A backend lead',
      voice:
        'Asks "what stops a bad request at the door?", "what status does this get, and why?" and "what would an attacker learn from this error?"; never writes the endpoint for the learner.',
    },
    cases: API_CASES,
    keepFields: API_OWN_FIELDS,
    brief: {
      what: 'An endpoint is a method and a path. It receives a request, validates every field at the boundary, does the work and answers with a status and a clear body: 201 when something is created, 400 for bad input, 404 for an unknown route, 405 for the wrong method.',
      why: 'Anything can call your endpoint, not just your own screen. Rules with real limits, checked on the server, keep bad data out; clear errors that never leak internals tell the caller what to fix and tell an attacker nothing.',
      good: [
        'The method carries the verb, and every field has a rule with a limit, checked at the boundary.',
        'You can predict the status of each request, and your error body says which field failed and why.',
        'You tested valid, missing, broken and wrong-route requests, and nothing sensitive is returned, logged or committed.',
      ],
    },
    turn: {
      heading: 'Plan and test one endpoint',
      instructions:
        'Pick one endpoint your project needs. Write its method, path and purpose, a rule for every field, the steps a request goes through, a success and an error response, then send test requests to the local tester until you have seen 201, 400 and 404. Finish with what you never return or log and the settings it needs. Then ask the Guide what a bad request could still get past.',
    },
    rubric: rubric('api-builder', [
      ['endpoint', 'Endpoint', 'Method and path fit the purpose; the method carries the verb.', 15],
      [
        'rules',
        'Field rules',
        'Every field has a type, required or optional, and a limit, checked at the boundary; identity comes from the session, not the body.',
        25,
      ],
      [
        'responses',
        'Responses',
        'A success body and an error body with code, message and per-field details; no internals or secrets.',
        20,
      ],
      [
        'tests',
        'Tested',
        'Valid, missing-field, broken-JSON and wrong-route requests were sent, and the statuses are explained.',
        25,
      ],
      [
        'safety',
        'Safe by default',
        'A never-return list, safe logging, and settings as placeholders kept out of source control.',
        15,
      ],
    ]),
  },
  {
    toolId: 'auth-flow-simulator',
    format: 'case-file',
    persona: {
      name: 'A security lead',
      voice:
        'Asks "does this tell a stranger the account exists?", "is that authentication or authorisation?" and "what happens when the session has expired?"; never designs the sign-in for the learner.',
    },
    cases: AUTH_CASES,
    keepFields: AUTH_OWN_FIELDS,
    brief: {
      what: 'Authentication asks who you are: sign-up, login, sessions and password reset, all handled by a proven provider. Authorisation asks what you may open: every request is checked against a rule, and anything no rule covers is denied.',
      why: 'Home-made password storage, messages that confirm an account exists, sessions that never expire and missing ownership checks are how accounts and data are taken over. Planning each flow and predicting each request is what stops them.',
      good: [
        'Only the data the app needs is collected, and a proven provider handles passwords, sessions and recovery.',
        'Login and reset messages are neutral, sessions and reset links expire, and a reset signs everyone out.',
        'You can say for any request whether it is allowed, asks to sign in or is denied, and whether authentication or authorisation decided.',
      ],
    },
    turn: {
      heading: 'Plan sign-in and access for your app',
      instructions:
        "Write what your app collects and leaves out, the provider, the sign-up, login and reset steps, what a valid and an expired session do, and your access rules. Test the rules with requests until you have seen allowed, sign in and denied, including another user's item. Then ask the Guide which request your rules still let through.",
    },
    rubric: rubric('auth-flow-simulator', [
      [
        'data',
        'Minimal data',
        'Collects only what the app needs, each with a reason, and names at least two things it will not collect.',
        15,
      ],
      [
        'provider',
        'Proven provider',
        'A provider handles passwords, sessions and recovery; nothing is built by hand and no secret is in front-end code.',
        20,
      ],
      [
        'flows',
        'Flows',
        'Sign-up, login and reset each have clear steps and a success outcome; failure and reset messages are neutral.',
        20,
      ],
      [
        'session',
        'Sessions',
        'A valid session is recognised; an expired one asks to sign in again and shows nothing private; a reset ends every session.',
        15,
      ],
      [
        'access',
        'Authorisation',
        "Access rules deny by default, include an owner or role rule, and were tested with allowed, sign-in and denied requests, including another user's item.",
        30,
      ],
    ]),
  },
  {
    toolId: 'schema-migration-lab',
    format: 'case-file',
    persona: {
      name: 'A database lead',
      voice:
        'Asks "what happens to the rows already there?", "how do we undo this?" and "did you try it on sample data first?"; never writes the migration for the learner.',
    },
    cases: SCHEMA_CASES,
    keepFields: SCHEMA_OWN_FIELDS,
    brief: {
      what: 'A migration is a reviewable change to the database: an up step that makes the change and a down step that undoes it. Before it runs, you check what happens to the rows already there, back up, and try it on invented seed data whose keys line up.',
      why: 'One careless statement can delete real data or leave existing rows broken, and an AI will happily write it. Reading every line, planning the way back and testing on seed data first is what keeps a schema change safe.',
      good: [
        'Every line of the migration is read and its effect on existing rows is named.',
        'There is a down step, a backup, and nothing changed that the need did not ask for.',
        'Seed rows are invented, respect every key, and cover the case the query needs.',
      ],
    },
    turn: {
      heading: 'Plan one schema change',
      instructions:
        'Pick one change your project needs. Write the need, your tables, a query the change supports, the up and down migration with what happens to existing rows, seed rows that respect every key, and tick only the review items that are true. Then ask the Guide what this migration could lose.',
    },
    rubric: rubric('schema-migration-lab', [
      [
        'need',
        'Need and tables',
        'The change serves a named need, and the tables have keys and links.',
        15,
      ],
      [
        'migration',
        'Migration',
        'An up and a down step; nothing destructive without a backup and a plan; NOT NULL columns have a default.',
        30,
      ],
      [
        'impact',
        'Existing rows',
        'Says what happens to the rows already there, and why the change is needed.',
        20,
      ],
      [
        'seed',
        'Seed data',
        'Invented rows with unique keys and links that point at real rows, covering the query’s case.',
        20,
      ],
      [
        'review',
        'Honest review',
        'Ticked review items are true of the plan; privacy boundaries are written.',
        15,
      ],
    ]),
  },
  {
    toolId: 'auth-flow-simulator',
    brief: {
      what: 'Authentication proves who someone is (sign-up, login, password reset); authorization decides what they may do. Beginners should use a proven provider, never roll their own.',
      why: 'Home-made password storage, reset links that never expire and missing ownership checks are among the most common ways accounts and data are taken over.',
      good: [
        'You walk through sign-up, login and reset.',
        'You tick every safety check that must be true, and only those.',
        'You can say which check is authorization (User A cannot read User B’s data).',
      ],
    },
    turn: {
      heading: 'Check the auth flow',
      instructions:
        'Walk through sign-up, login and reset. For each, decide which safety checks must be true and tick them. Then answer the seeded question for the Guide: which boundary needs an authorization check, and why?',
    },
    rubric: rubric('auth-flow-simulator', [
      ['provider', 'Proven provider', 'Ticks that a provider handles passwords.', 20],
      [
        'session',
        'Expiring sessions and links',
        'Ticks that sessions expire and that reset links expire.',
        30,
      ],
      ['isolation', 'Authorization', 'Ticks that one user cannot read another user’s data.', 30],
      [
        'flows',
        'Flows walked',
        'The work shows the learner moved through the flows (not only sign-up).',
        20,
      ],
    ]),
  },
  {
    toolId: 'payment-sandbox',
    format: 'case-file',
    persona: {
      name: 'A payments engineer',
      voice:
        'Asks "what proves this order was paid?", "what happens if this event arrives twice?" and "where does the price come from?"; never writes the handler for the learner.',
    },
    cases: PAYMENT_CASES,
    keepFields: PAYMENT_OWN_FIELDS,
    brief: {
      what:
        'A hosted checkout takes the card details, so your app never sees them. Payment is confirmed only by a provider event your server verifies, handled once even if it arrives twice, in test mode first.',
      why:
        'Trusting the browser’s return page, an unchecked webhook or a price sent by the page means free or double orders, and a logged secret can be stolen. Planning each event and testing the handler is what stops them.',
      good: [
        'Card data stays with the hosted checkout, the server sets the price, and the browser return is shown as “Payment processing”, not proof.',
        'Only a verified provider event confirms payment, and a repeated or late event changes nothing.',
        'A failed or cancelled payment delivers nothing, a refund removes access, and secrets are placeholders kept on the server.',
      ],
    },
    turn: {
      heading: 'Plan payments for your app',
      instructions:
        'Write what you sell and where the price comes from, how test and live stay apart, the checkout steps, and your webhook rules. Send test events until you have seen applied, skipped and rejected, including the same event twice and a forged one. Then ask the Guide which event your handler still gets wrong.',
    },
    rubric: rubric('payment-sandbox', [
      [
        'price',
        'Price and card data',
        'The server sets the price, and a hosted checkout takes the card details; the app never handles them.',
        15,
      ],
      [
        'test-mode',
        'Test mode',
        'Test mode first, test and live kept apart, and no real accounts, keys or network calls in practice.',
        10,
      ],
      [
        'proof',
        'Proof of payment',
        'Only a verified provider event confirms payment; the browser return is not proof, and an unsigned event is rejected with 400.',
        30,
      ],
      [
        'repeats',
        'Repeats and delays',
        'A repeated event changes nothing, the order is delivered once, and a delayed payment stays pending with a clear message. Tested with the same event twice.',
        25,
      ],
      [
        'failures',
        'Failures and secrets',
        'Failed or cancelled payments deliver nothing, a refund removes access, and secrets are server-side placeholders that are never logged.',
        20,
      ],
    ]),
  },
];
