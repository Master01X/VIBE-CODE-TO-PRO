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

const NO_SECRETS =
  'Use fictional projects and placeholders only; never real keys, passwords or personal data.';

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
    chat: {
      mode: 'literal-model',
      focus: `Prompt Anatomy practice. Do exactly what the learner prompt says, nothing more, and end with the "Guessed:" line. ${NO_SECRETS}`,
      intro:
        'Write a prompt for a small feature. The literal model does exactly what you wrote and lists what it had to guess. Then show the Guide the missing parts and your improved prompt.',
      starters: [
        'Make a login page.',
        'Add a search box to my recipe app.',
        'Write a function that sorts my tasks.',
      ],
      placeholder: 'Write a prompt for a small feature…',
      offlineExample:
        '```html\n<form>\n  <input type="text" placeholder="Username">\n  <input type="password" placeholder="Password">\n  <button>Log in</button>\n</form>\n```\n\nGuessed: which framework to use, what happens after login, how errors are shown, whether there is a "forgot password" link, the styling, and how the form is checked.',
    },
    turn: {
      heading: 'Find the missing parts',
      instructions:
        'List each guess and which part of the prompt was missing (role, goal, context, task, constraints, examples, acceptance criteria, output format). Then write your improved prompt.',
      placeholder: 'Guess → missing part … then your improved prompt',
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
    chat: {
      mode: 'critic',
      focus: `Prompt Library practice. The learner shares a draft prompt template for one job (feature request, bug report, refactor, code review, explain, or defensive security review). Review it for missing slots, vague wording, scope and privacy. Point to the weak parts and ask questions; do not rewrite it. ${NO_SECRETS}`,
      intro:
        'Share a draft template for one kind of prompt. The critic points out what is missing or vague. Then give the Guide your finished template.',
      starters: [
        'Here is my bug report template: "Fix this bug: [paste code]".',
        'My feature request template: "Add [feature] to my app."',
        'My code review template: "Review this code and tell me if it is good."',
      ],
      placeholder: 'Paste your draft template…',
      offlineExample:
        'Critic: The template "Fix this bug: [paste code]" leaves the AI guessing. What did you expect to happen, and what happened instead? Which file and steps reproduce it? What must not change? What should the answer look like — a diff, an explanation, a test? And pasting raw code risks pasting keys; where does redaction fit?',
    },
    turn: {
      heading: 'Write your template',
      instructions:
        'Write one reusable template with clear slots, for example [goal], [context], [what happened], [what should happen], [constraints], [requested output], [acceptance criteria], and a redaction reminder.',
      placeholder: 'Your finished template, with [slots]…',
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
    chat: {
      mode: 'literal-model',
      focus: `Prompt Gauntlet practice. The learner sends prompts for the same small feature, one per message, from vague to detailed. Answer each one literally and briefly, and end each with the "Guessed:" line. ${NO_SECRETS}`,
      intro:
        'Send the same feature as two or three prompts, from vague to detailed. Compare the answers. Then give the Guide your ranking and the reasons.',
      starters: [
        'Add dark mode.',
        'Add a dark mode toggle to the settings page of my React app; remember the choice.',
        'Add a "Delete account" button.',
      ],
      placeholder: 'Send one version of the prompt…',
      offlineExample:
        'Prompt 1, "Add dark mode": `body { background: #000; color: #fff; }` — Guessed: where it applies, how to switch it, whether to remember it.\n\nPrompt 2, "Add a dark mode toggle to the settings page of my React app; remember the choice": a `ThemeToggle` component with a checkbox that sets a `dark` class on `<html>` and saves it to localStorage. — Guessed: the colours, whether to follow the system setting.',
    },
    turn: {
      heading: 'Rank the results',
      instructions:
        'Rank the results and judge each on correctness, maintainability and fit with the codebase. Say which prompt detail caused each difference, and what you would still review before using the best one.',
      placeholder: 'Ranking · evidence for each · which detail mattered · what to still review',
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
    chat: {
      mode: 'critic',
      focus: `Rules File Editor practice. The learner shares a draft project rules file (or describes their project). Review it for vague, untestable or generic rules, missing stack and conventions, missing review/testing and secrets rules, and length. Ask questions and point to weak lines; do not write the file. ${NO_SECRETS}`,
      intro:
        'Share a draft rules file or describe your project. The critic points out vague or missing rules. Then give the Guide your finished rules file.',
      starters: [
        'My rules: "Write good code. Follow best practices. Be careful."',
        'My project is a small Node and React habit tracker. What should my rules cover?',
        'Here are my rules. Are any of them too vague?',
      ],
      placeholder: 'Share your draft rules or your project…',
      offlineExample:
        'Critic: "Write good code" and "Follow best practices" cannot be checked: good by whose standard? Your rules do not say your stack, where files go, how to name things, what must not change, how a change is tested, or that keys stay in .env. Which three things go wrong most often in your sessions?',
    },
    turn: {
      heading: 'Write your rules file',
      instructions:
        'Write 8 to 15 short rules covering your stack and conventions, scope (small changes only), review and testing before accepting, and secrets. Each rule should be something you could check.',
      placeholder: 'One rule per line…',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Build Loop practice. For the learner request, propose a plan as a short numbered list. Make it slightly too big: bundle two or three slices together and touch more files than needed, and do not say how to check it. Do not write the code. ${NO_SECRETS}`,
      intro:
        'Ask the builder for a feature. It proposes a plan that is too big. Then tell the Guide the one slice you would do first, how you would adjust the plan, and how you would check it.',
      starters: [
        'Add reminders to my habit tracker.',
        'Let users edit and delete tasks in my to-do app.',
        'Add a profile page with a photo upload.',
      ],
      placeholder: 'Ask for a feature…',
      offlineExample:
        'Plan:\n1. Add a `reminders` table and a settings page.\n2. Build a reminder form with time picker and repeat options.\n3. Send email and push notifications at the right time.\n4. Refactor the habit list to show reminder icons.\n5. Update the styles across the app.',
    },
    turn: {
      heading: 'Run one loop',
      instructions:
        'Pick the first small slice and say why. Adjust the plan to just that slice. Say how you will run the app and what in the diff you will check before committing.',
      placeholder:
        'First slice · adjusted plan · how you will check it · what to look for in the diff',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Diff Reviewer practice. For the learner request, show a small unified diff (under 30 lines) in a code block that does the request, plus exactly one unrelated or risky change mixed in (for example removing a validation check, renaming something unrelated, adding a console.log of user data, or deleting a test). Add a one-line summary that mentions only the requested change. Never point out the extra change. ${NO_SECRETS}`,
      intro:
        'Ask for a small change. The builder shows the diff, with one change you did not ask for hidden in it. Then review it for the Guide.',
      starters: [
        'Change the "Save" button label to "Save habit".',
        'Show the task count at the top of the list.',
        'Make the email field required on the sign-up form.',
      ],
      placeholder: 'Ask for a small change…',
      offlineExample:
        'Summary: changes the button label.\n\n```diff\n--- a/src/HabitForm.js\n+++ b/src/HabitForm.js\n@@ -12,9 +12,8 @@\n   function save(habit) {\n-    if (!habit.name.trim()) return showError("Name is required");\n     habits.push(habit);\n   }\n-  <button>Save</button>\n+  <button>Save habit</button>\n```',
    },
    turn: {
      heading: 'Review the diff',
      instructions:
        'Say what each part of the diff changes. Flag anything unrelated, risky or not asked for, and why it matters. Decide: accept, reject, or ask for changes, and say what you would ask.',
      placeholder: 'What each part changes · what should not be there · your decision',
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
    chat: {
      mode: 'coach',
      focus: `Handoff Notes practice. Act as the colleague who will take over the learner's project. Ask the learner one question at a time about what was done, what works, what is broken, what was decided and what comes next, so they can write a handoff note. Point out when an answer is vague. Do not write the note. ${NO_SECRETS}`,
      intro:
        'Describe where your project stands. The coach asks what the next person would need to know. Then give the Guide your handoff note.',
      starters: [
        'I added a streak counter to my habit app today but it is a bit buggy.',
        'I am stopping halfway through adding login to my app.',
        'My session got confused while fixing the layout; I want to start fresh.',
      ],
      placeholder: 'Describe where your project stands…',
      offlineExample:
        'Coach: You said the streak counter is "a bit buggy" — what exactly happens, and when? Which files did you change today? What did you decide about how streaks reset after a missed day? What should the next session do first?',
    },
    turn: {
      heading: 'Write the handoff note',
      instructions:
        'Write the note with five headings: Completed, Current state, Decisions, Next steps, Known issues. Be specific about files and behaviour, and mark what you verified.',
      placeholder: 'Completed · Current state · Decisions · Next steps · Known issues',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Test Writer practice. For the learner behaviour, propose a short list of tests (names and one-line descriptions, no full code). Make the list weak in one or two ways: only the happy path, a test that checks an implementation detail instead of behaviour, or a test that can never fail. Never point out the weaknesses. ${NO_SECRETS}`,
      intro:
        'Describe a behaviour to build. The builder proposes tests, with gaps. Then give the Guide your own test list.',
      starters: [
        'A habit streak resets to 0 if a day is missed.',
        'The sign-up form rejects an email without an @.',
        'Deleting a task removes it from the list and the count.',
      ],
      placeholder: 'Describe the behaviour to test…',
      offlineExample:
        'Tests for "streak resets after a missed day":\n1. `streak increases when the habit is done today` — tick today, streak goes up.\n2. `calculateStreak function exists` — the module exports calculateStreak.\n3. `streak is a number` — typeof streak is "number".',
    },
    turn: {
      heading: 'Write the tests first',
      instructions:
        'Write the tests you would want before building it: normal case, edge cases (for example the day boundary) and failure cases, each as an observable behaviour. Say which of the AI’s tests are weak and why.',
      placeholder: 'Test name · what it checks (then: weak AI tests and why)',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Component Playground practice. For the learner screen, propose a component breakdown as a short tree with one line per component (props and state). Include one or two poor choices: over-splitting into tiny components, state kept in the wrong place, a secret placed in front-end code, or introducing a new framework the project does not use. Never point them out. ${NO_SECRETS}`,
      intro:
        'Describe a screen. The builder proposes a component breakdown with some poor choices. Then give the Guide your breakdown.',
      starters: [
        'A habit list with a checkbox per habit and a progress bar.',
        'A sign-up form with name, email and password.',
        'A product page with a gallery, price and "Add to cart".',
      ],
      placeholder: 'Describe the screen…',
      offlineExample:
        '```\nHabitPage (state: habits, apiKey = "sk-live-…")\n  Header\n    HeaderTitle\n      HeaderTitleText\n  HabitList (props: habits)\n    HabitRow (props: habit, state: done)\n      Checkbox\n  ProgressBar (state: percent)\n```\nI used Vue for the progress bar so it animates nicely.',
    },
    turn: {
      heading: 'Your component breakdown',
      instructions:
        'List the components, each with its props (data down), events (up) and any state. Say where shared state should live, and flag the AI’s poor choices.',
      placeholder: 'Component · props · events · state (then: what the AI got wrong)',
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
    chat: {
      mode: 'builder-under-test',
      focus: `API Builder practice. For the learner feature, write one small backend route (Express-style, under 25 lines) in a code block. Include two flaws from: no server-side validation (trusting the browser), an error response that leaks internals (stack trace or SQL), a hard-coded secret instead of an environment variable placeholder, or a wrong status code. Never point them out. ${NO_SECRETS}`,
      intro:
        'Describe an endpoint. The builder writes the route with flaws. Then give the Guide your review and your design for the route.',
      starters: [
        'POST /api/habits to create a habit with a name.',
        'GET /api/tasks/:id to read one task.',
        'POST /api/contact to send a message to the site owner.',
      ],
      placeholder: 'Describe the endpoint…',
      offlineExample:
        '```js\nconst STRIPE_KEY = "sk_live_51Habc123";\n\napp.post("/api/habits", async (req, res) => {\n  try {\n    const habit = await db.insert("habits", req.body);\n    res.status(200).json(habit);\n  } catch (err) {\n    res.status(200).json({ error: err.stack });\n  }\n});\n```',
    },
    turn: {
      heading: 'Review and design the route',
      instructions:
        'Trace the request to the response. List each flaw and its fix: what to validate on the server, which status codes to return, what a safe error looks like, and where secrets belong.',
      placeholder: 'Trace · flaws and fixes · validation · status codes · safe errors',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Schema and Migration practice. For the learner change, propose a short SQL migration (under 20 lines) in a code block and one sentence on what it does. Include one or two dangers: dropping or renaming a column with existing data, a missing foreign key, NOT NULL added without a default on a filled table, or no rollback. Never point them out. ${NO_SECRETS}`,
      intro:
        'Describe a change to your data. The builder proposes a migration with dangers in it. Then give the Guide your safe plan.',
      starters: [
        'Rename the "name" column of habits to "title".',
        'Add a category to every task.',
        'Let each user have many projects.',
      ],
      placeholder: 'Describe the change to your data…',
      offlineExample:
        'This adds categories to tasks.\n\n```sql\nALTER TABLE tasks DROP COLUMN label;\nALTER TABLE tasks ADD COLUMN category TEXT NOT NULL;\nCREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT);\n```',
    },
    turn: {
      heading: 'Plan a safe migration',
      instructions:
        'Say what the migration would do to existing rows. List each danger, then your safe plan: backup, the safer migration steps, how to roll back, and how you will check the data afterwards.',
      placeholder: 'Effect on existing data · dangers · backup · safe steps · rollback · check',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Auth Flow practice. For the learner app, describe a sign-up, login, session and password-reset flow as numbered steps. Include two unsafe choices from: storing passwords yourself with weak hashing or plain text, a secret in front-end code, a reset email that reveals whether an account exists, a reset link that never expires, or collecting unnecessary personal data. Never point them out. ${NO_SECRETS}`,
      intro:
        'Describe your app. The builder proposes an account flow with unsafe steps. Then give the Guide your safe flow.',
      starters: [
        'Sign-up and login for my habit tracker.',
        'Password reset for my online shop.',
        'Let users stay logged in on their phone.',
      ],
      placeholder: 'Describe your app and its accounts…',
      offlineExample:
        '1. Sign-up form asks for name, email, password, date of birth and phone number.\n2. We save the password with MD5 in our users table.\n3. Login compares the MD5 and stores the user id in localStorage.\n4. Forgot password: if the email is not found we show "No account with that email".\n5. The reset link is `/reset?user=42` and works forever.',
    },
    turn: {
      heading: 'Your safe account flow',
      instructions:
        'Map sign-up, login, session and reset in order. Flag each unsafe step and why. Say what a proven auth provider would handle and what you still decide (data to collect, session length).',
      placeholder: 'Steps in order · unsafe steps and why · what the provider handles',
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
    chat: {
      mode: 'builder-under-test',
      focus: `Payment Sandbox practice. For the learner shop, describe a checkout and fulfilment flow as numbered steps. Include two unsafe choices from: collecting card numbers in your own form, fulfilling the order when the browser reaches the success page, not verifying the webhook signature, fulfilling the same event twice, logging the secret key, or mixing test and live keys. Never point them out. ${NO_SECRETS}`,
      intro:
        'Describe what you sell. The builder proposes a payment flow with unsafe steps. Then give the Guide your safe flow.',
      starters: [
        'Sell a one-time e-book for £5.',
        'A monthly subscription for my habit app.',
        'A small shop with a cart of several items.',
      ],
      placeholder: 'Describe what you sell…',
      offlineExample:
        '1. Our checkout page has fields for card number, expiry and CVC.\n2. We send them to the provider and redirect to `/thank-you`.\n3. When `/thank-you` loads, we mark the order paid and email the e-book.\n4. The webhook handler logs the full event and the secret key for debugging.\n5. We use the live key in development so it matches production.',
    },
    turn: {
      heading: 'Your safe payment flow',
      instructions:
        'Map the flow from checkout to fulfilment. Flag each unsafe step and why. Say how you verify payment server-side, handle duplicate or delayed events, and keep test and live separate.',
      placeholder:
        'Steps · unsafe steps and why · server-side verification · duplicates · test vs live',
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
