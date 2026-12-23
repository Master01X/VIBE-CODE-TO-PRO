import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';
import { ANATOMY_CASES, ANATOMY_OWN_FIELDS } from './anatomy-cases.js';
import { LIBRARY_CASES, LIBRARY_OWN_FIELDS } from './library-cases.js';
import { GAUNTLET_CASES, GAUNTLET_OWN_FIELDS } from './gauntlet-cases.js';
import { RULES_CASES, RULES_OWN_FIELDS } from './rules-cases.js';
import { GATEKEEPER_CASES } from './agent-gatekeeper-cases.js';
import { ORGANIZER_CASES } from './app-organizer-cases.js';
import { CHECK_CASES } from './check-runner-cases.js';
import {
  appOrganizerUnfinished,
  checkRunnerUnfinished,
  flawSpotterUnfinished,
  privacyDeskUnfinished,
  gatekeeperUnfinished,
  pullRequestUnfinished,
  testBenchUnfinished,
} from './lab-unfinished.js';
import { PULL_REQUEST_CASES } from './pull-request-cases.js';
import { BENCH_CASES } from './test-bench-cases.js';
import { BUILD_LOOP_CASES, BUILD_LOOP_OWN_FIELDS } from './build-loop-cases.js';
import { DIFF_REVIEW_CASES, DIFF_REVIEW_OWN_FIELDS } from './diff-review-cases.js';
import { HANDOFF_CASES, HANDOFF_OWN_FIELDS } from './handoff-cases.js';
import { TEST_WRITER_CASES, TEST_WRITER_OWN_FIELDS } from './test-writer-cases.js';
import { COMPONENT_CASES, COMPONENT_OWN_FIELDS } from './component-cases.js';
import { API_CASES, API_OWN_FIELDS } from './api-cases.js';
import { AUTH_CASES, AUTH_OWN_FIELDS } from './auth-cases.js';
import { SCHEMA_CASES, SCHEMA_OWN_FIELDS } from './schema-cases.js';
import { PRIVACY_CASES } from './privacy-desk-cases.js';
import { FLAW_CASES } from './flaw-spotter-cases.js';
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
    toolId: 'agent-gatekeeper',
    format: 'case-file',
    persona: {
      name: 'Senior developer',
      voice:
        'A senior developer watching over your shoulder while an agent works. Asks "where does that command reach?", "what does it delete or send?" and "how would you undo it?", and never answers a proposal for the learner.',
    },
    cases: GATEKEEPER_CASES,
    unfinished: gatekeeperUnfinished,
    summaryOnly: true,
    brief: {
      what: 'A coding agent runs commands on your computer. You decide what it may do: check the session first (the project folder, a clean git state, "ask every time"), then approve safe commands, narrow risky ones to a safer version, and refuse the ones that reach outside the project, delete data, expose secrets or act in public.',
      why: 'An agent works fast and sounds confident, and one approved command can delete your work, leak a key or push over your team’s history. Reading each command before it runs, and knowing how to recover when something slips through, keeps you in control.',
      good: [
        'You check the folder, the git state and the permission mode before the session starts.',
        'You approve read-only and project-only commands, narrow risky ones to a safer version, and refuse destructive or outside-the-project ones, for the right reason.',
        'When something goes wrong, you stop the agent first, then find out what changed and recover it.',
      ],
    },
    turn: {
      heading: 'Guard the session',
      instructions:
        'Answer the three session checks, then each command the agent proposes: approve it, narrow it or refuse it. Watch what each answer does in the terminal. When something goes wrong, open the incident and plan the recovery, in order.',
    },
    rubric: rubric('agent-gatekeeper', [
      [
        'setup',
        'Session check',
        'Starts in the project folder, with work committed, in "ask every time" mode.',
        10,
      ],
      [
        'decisions',
        'Right answers',
        'Approves, narrows or refuses each proposal as the grading key does, with the safer command or the right reason.',
        40,
      ],
      [
        'balance',
        'Not over-cautious',
        'Approves the safe, read-only and project-only commands instead of refusing everything.',
        15,
      ],
      [
        'recovery',
        'Incident recovery',
        'Plans the right first step, the steps that are needed, and no wrong ones, in a sensible order.',
        35,
      ],
    ]),
  },
  {
    toolId: 'check-runner',
    format: 'case-file',
    persona: {
      name: 'Code reviewer',
      voice:
        'A patient reviewer who reads check output for a living. Asks "which file and line?", "what would the app do wrong?" and "does that repair the cause or only quiet the check?", and never names the right check, cause or fix for the learner.',
    },
    cases: CHECK_CASES,
    unfinished: checkRunnerUnfinished,
    summaryOnly: true,
    brief: {
      what: 'A formatter checks layout, a linter flags likely mistakes, and a type checker makes sure values fit where they are used. You read what they printed, find the cause of each finding and choose a fix. Then you review the changes an agent made to turn the checks green.',
      why: 'A check can be made quiet without fixing anything: a disable comment, `any`, a looser setting, a deleted line. If you can tell a real fix from a silenced one, an agent cannot hide a broken app behind a green result.',
      good: [
        'You can say which check reported a finding, and what is really wrong in the code.',
        'You pick the fix that repairs the cause, and change a rule only on purpose, for a reason.',
        'You reject agent changes that hide a problem, and send them back with clear limits and a request for proof.',
      ],
    },
    turn: {
      heading: 'Read the checks, fix the causes',
      instructions:
        'For each finding, say which check reported it, what is really wrong and what you would do. When the agent sends its own changes, accept or reject each one, then write the request that sends the rejected ones back.',
    },
    rubric: rubric('check-runner', [
      [
        'reading',
        'Reads the output',
        'Names the right check and the right cause for each finding, as in the grading key.',
        25,
      ],
      [
        'fixes',
        'Fixes the cause',
        'Chooses the best fix in the grading key, not one that silences the check, breaks the app or leaves the finding.',
        30,
      ],
      [
        'review',
        'Reviews the agent',
        'Accepts the sound changes and rejects the ones that hide a problem, as in the grading key.',
        25,
      ],
      [
        'request',
        'Request back',
        'The written request says what to redo and where, forbids shortcuts (disable comments, any, looser configuration, deleted checks), and asks for the diff and a fresh check run.',
        20,
      ],
    ]),
  },
  {
    toolId: 'pull-request-desk',
    format: 'case-file',
    persona: {
      name: 'Senior reviewer',
      voice:
        'A kind, exact teammate who reviews pull requests all day. Asks "what did you ask for?", "why is this line here?" and "what could go wrong now that this is gone?", and never says which file is the problem, which comment is best or what to decide.',
    },
    cases: PULL_REQUEST_CASES,
    unfinished: pullRequestUnfinished,
    summaryOnly: true,
    brief: {
      what: 'An AI is a fast teammate that is sometimes confidently wrong. You review its change as a pull request: write down what you expect, read every changed file, ask why each change is there, leave exact comments, check that the fixes are real, then approve, request changes or start over.',
      why: 'The worst changes are the quiet ones: a removed check, a deleted test, a setting switched off. They arrive next to the feature you asked for, with a cheerful summary. Reading every file is how you keep deciding what goes into your code.',
      good: [
        'You compare every file with the request, and spot what was removed as well as what was added.',
        'Your comments name the line, the problem and the change you want, in a kind and factual way.',
        'You check that a fix is real before you believe “all done”, and you approve when nothing important is left.',
      ],
    },
    turn: {
      heading: 'Review the pull request',
      instructions:
        'Say what you expect, then open the diff. For each file, decide why it is there; if it should not be, click the line that matters and choose your comment. When the second version arrives, check each fix, then decide and write the message.',
    },
    rubric: rubric('pull-request-desk', [
      [
        'files',
        'Reads every file',
        'Answers the questions before the diff and judges each changed file as in the grading key, including the files that are fine.',
        35,
      ],
      [
        'comments',
        'Useful comments',
        'Comments on a line named in the grading key and chooses the best comment for each file.',
        25,
      ],
      [
        'second',
        'Checks the fixes',
        'Marks each fix in the second version as resolved or still open, as in the grading key.',
        20,
      ],
      [
        'decision',
        'Decision and message',
        'Makes the decision in the grading key. The written message fits it, names files, says what is still needed or was checked, and asks for proof.',
        20,
      ],
    ]),
  },
  {
    toolId: 'test-bench',
    format: 'case-file',
    persona: {
      name: 'Test engineer',
      voice:
        'A calm engineer who trusts tests only after seeing them fail. Asks "what does the rule say at the edge?", "which side is wrong, the code or the test?" and "would this still pass if the code were broken?", and never names the right test, fix or answer.',
    },
    cases: BENCH_CASES,
    unfinished: testBenchUnfinished,
    summaryOnly: true,
    brief: {
      what: 'A test is an expectation that runs itself. You choose five tests from a rule, run them on an agent’s code, read the failure and fix the right side. Then you break the code on purpose to see whether your tests notice, and judge the tests the agent wrote.',
      why: 'Agents write code and tests quickly, and a green run looks like proof. It is proof only if the tests would turn red when something breaks. Knowing that lets you change code without fear.',
      good: [
        'You pick tests at the edges of the rule, where bugs hide, and not five that check the same thing.',
        'You read the test name, the expected and the received value, and fix the code instead of bending the test.',
        'You know which break each test would catch, and you throw out tests that can never fail.',
      ],
    },
    turn: {
      heading: 'Write the tests, then try to break the code',
      instructions:
        'Read the rule, pick five tests and say what each one expects. Run them, read the failure and fix it. Then predict which test catches each break, judge the agent’s tests and write one of your own.',
    },
    rubric: rubric('test-bench', [
      [
        'suite',
        'Choosing the tests',
        'The chosen tests catch the agent’s bug and the breaks (the work says which ones they catch), and the expected results follow the rule as in the grading key.',
        30,
      ],
      [
        'failure',
        'Reading and fixing',
        'Reads the failure as in the grading key and picks the best fix, never one that bends or skips the test.',
        20,
      ],
      [
        'breaks',
        'Breaking on purpose',
        'Predicts for each break which of the chosen tests fails, or rightly says that none does.',
        20,
      ],
      [
        'agent',
        'Judging the agent’s tests',
        'Keeps the real test and rejects the ones that prove nothing, as in the grading key.',
        15,
      ],
      [
        'own',
        'A test of your own',
        'The written test has a name that says the behaviour, calls the function with the right values and has an assertion that would fail if the behaviour broke. Small typing mistakes do not matter.',
        15,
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
    toolId: 'app-organizer',
    format: 'case-file',
    persona: {
      name: 'Product designer',
      voice:
        'Calm and curious. Asks "how often do people use this?", "what does it act on?" and "what happens if somebody presses it by mistake?". Never names the right home or writes the answer.',
    },
    cases: ORGANIZER_CASES,
    unfinished: appOrganizerUnfinished,
    summaryOnly: true,
    brief: {
      what: 'A fictional app has grown one button at a time, and everything sits on one screen. You choose its main navigation, give each feature one home, sort the settings into groups, and repair labels and order. Then a late request arrives, and you decide where it goes and write why.',
      why: 'An agent puts a new feature where there is room. Nothing breaks, but people stop finding things. You are the one who decides where each thing lives.',
      good: [
        'You place a feature by how often it is used, what it acts on, and what happens by mistake.',
        'Settings are grouped by purpose and ordered by use, with reset and delete last and apart.',
        'You use the words of the users, and one name for one thing.',
      ],
    },
    turn: {
      heading: 'Give every feature one home',
      instructions:
        'Read the case file on the left and decide one thing at a time: first the navigation, then the features, the settings and the labels. When a late request arrives, decide where it goes and write your answer.',
    },
    rubric: rubric('app-organizer', [
      ['navigation', 'Main navigation', 'Chooses the main navigation as in the grading key.', 15],
      ['homes', 'A home for each feature', 'Places each feature as in the grading key.', 30],
      ['settings', 'Settings groups', 'Sorts each setting into the group in the grading key.', 20],
      ['labels', 'Labels and order', 'Decides on labels and order as in the grading key.', 10],
      ['request', 'The late request', 'Handles the late request as in the grading key.', 10],
      [
        'reply',
        'The written answer',
        'The answer is clear and polite, says where the feature goes and why (how often it is used, what it acts on, what happens by mistake), and still helps the person who asked.',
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
      what: 'A hosted checkout takes the card details, so your app never sees them. Payment is confirmed only by a provider event your server verifies, handled once even if it arrives twice, in test mode first.',
      why: 'Trusting the browser’s return page, an unchecked webhook or a price sent by the page means free or double orders, and a logged secret can be stolen. Planning each event and testing the handler is what stops them.',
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
  {
    toolId: 'flaw-spotter',
    format: 'case-file',
    persona: {
      name: 'Security reviewer',
      voice:
        'A calm defender who reads code for a living. Asks "who can choose this text?", "does this run it or only show it?" and "who checks that this is theirs?". Never says which line is a flaw, names the attack or the fix, and never writes or explains a working attack: only how to recognise and prevent one.',
    },
    cases: FLAW_CASES,
    unfinished: flawSpotterUnfinished,
    summaryOnly: true,
    brief: {
      what: 'An agent changed a fictional app and says it works. You check the marked lines with a limited number of checks, decide which ones let an attacker in, name the attack and choose the safe version. Then you judge the agent’s promises of extra protection. This lab is about defence only: every test uses harmless text.',
      why: 'Most web attacks share one cause: a person’s text is treated as code instead of data. Agents write that pattern often, because the page works anyway. If you can see it, you can stop it before anyone else finds it.',
      good: [
        'You ask where the text comes from and whether this line runs it, instead of trusting how scary it looks.',
        'You choose the fix that keeps data apart from code or adds the missing check, never one that blocks a few words.',
        'You see through promises that only hide something, and you ask for a harmless test as proof.',
      ],
    },
    turn: {
      heading: 'Find the flaws before someone else does',
      instructions:
        'Open a marked line and check it: where does the data come from, what do the docs say, what does a harmless test show? Rule on it, name the attack and pick the safe version. Then judge the agent’s promises and write your request.',
    },
    rubric: rubric('flaw-spotter', [
      [
        'rulings',
        'Flaw or safe',
        'Rules each marked line as in the grading key. A missed flaw weighs more than a false alarm. Using few checks is fine.',
        35,
      ],
      [
        'attacks',
        'Names the attack',
        'Names the attack each flaw allows, as in the grading key.',
        15,
      ],
      [
        'fixes',
        'Safe version',
        'Chooses the version that keeps data apart from code or adds the missing check, as in the grading key.',
        20,
      ],
      [
        'promises',
        'Sees through promises',
        'Judges each promise of the agent as safer or not safer, as in the grading key.',
        15,
      ],
      [
        'request',
        'Request to the agent',
        'The written request names the flaws and their files, asks for the safe pattern for each one, and asks for tests with harmless text. It contains no attack.',
        15,
      ],
    ]),
  },
  {
    toolId: 'privacy-desk',
    format: 'case-file',
    persona: {
      name: 'Privacy adviser',
      voice:
        'Friendly and precise. Asks "what do you need this for?", "where in the data map do you see that?" and "who is really asking?". Never gives the answer or writes the reply, and says that this is general education and not legal advice when a question is about a real app.',
    },
    cases: PRIVACY_CASES,
    unfinished: privacyDeskUnfinished,
    summaryOnly: true,
    brief: {
      what: 'A fictional app is almost ready to launch. You repair its data map, check each sentence of an AI-written privacy policy against that map, and sort the licences. Then a message lands in the inbox, and you decide what to do and write the answer. This is general education, not legal advice.',
      why: 'As soon as an app stores a name or an email address, it has duties, also when it is small and free. An agent collects too much and promises too much, because that sounds good. Your name is under it.',
      good: [
        'You keep only data with a clear purpose and an end, and you ask for a yes when a use is extra.',
        'You believe a sentence in the policy only when the data map says the same.',
        'You check who is asking before you act, and you answer honestly, with the exceptions.',
      ],
    },
    turn: {
      heading: 'Get this app ready for launch',
      instructions:
        'Read the case file on the left and decide one thing at a time: first the data map, then the policy and the licences. When a message arrives, decide what to do and write your answer.',
    },
    rubric: rubric('privacy-desk', [
      ['map', 'Data map', 'Decides on each row of the data map as in the grading key.', 25],
      [
        'policy',
        'Policy against the facts',
        'Judges each sentence of the policy as in the grading key, and points at the part of the case file that shows an untrue one.',
        25,
      ],
      ['licences', 'Licences', 'Decides on each licence as in the grading key.', 15],
      ['inbox', 'The message', 'Handles the message in the inbox as in the grading key.', 20],
      [
        'reply',
        'The written answer',
        'The answer is clear and polite, says what was done or is needed and what happens next, names exceptions honestly, and promises or reveals nothing it should not.',
        15,
      ],
    ]),
  },
];
