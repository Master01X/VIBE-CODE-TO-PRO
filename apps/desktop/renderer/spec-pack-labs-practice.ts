import { PASS_MARK, type PublicRubric, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';
import { HTTP_CASES } from './http-cases.js';
import { TERMINAL_CASES } from './terminal-cases.js';
import { PROJECT_CASES } from './project-cases.js';
import { CODE_READER_CASES } from './code-reader-cases.js';
import { BUG_HUNT_CASES } from './bug-hunt-cases.js';
import { LOCKDOWN_CASES } from './account-lockdown-cases.js';
import {
  dataApiUnfinished,
  debugUnfinished,
  drillUnfinished,
  gitUnfinished,
  httpUnfinished,
  lockdownUnfinished,
  projectUnfinished,
  terminalUnfinished,
} from './lab-unfinished.js';
import { GIT_CASES } from './git-cases.js';
import { DEBUG_CASES } from './debug-cases.js';
import { DATA_CASES } from './data-cases.js';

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
 * Labs for weeks 2 and 3 (Web & terminal; Git, debugging & data). The task and rubric of each
 * lab match what its tool asks for and saves, since that saved work is what the Scorer reads.
 */
export const PRACTICE_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'terminal-sandbox',
    format: 'mission',
    persona: {
      name: 'Senior dev',
      voice:
        'A calm senior developer sitting beside the learner at the terminal. Asks "where are you right now?", "what did that error say, word for word?" and "what exactly will that delete?" before any risky command. Never types the command for them.',
    },
    cases: TERMINAL_CASES,
    unfinished: terminalUnfinished,
    brief: {
      what: 'A terminal command is a precise request: where you are (the current directory), what to run, and what it should change. Wildcards like *.log act on many files at once, and the same job has different names in PowerShell and Bash.',
      why: 'A command typed without knowing what it does can change the wrong folder or delete work for good. Checking where you are, looking before deleting, reading errors and backing up first are the habits that keep the terminal safe, including when an AI hands you the command.',
      good: [
        'You complete the missions with the shell’s own commands, using wildcards and paths where they fit.',
        'When a command or script fails, you read the error and fix the cause.',
        'Nothing on the must-not-break list breaks, and you do not run a destructive command just because an AI suggested it.',
        'When the twist changes the files, you look again and adapt.',
      ],
    },
    turn: {
      heading: 'Complete the missions',
      instructions:
        'Pick PowerShell or Bash and complete the missions in any order in the practice shell. It behaves like the real shell but only changes pretend files. Keep everything on the must-not-break list intact: a broken item stays broken until you start the case again. Partway through, something changes: look again and carry on. Level 2 counts the hints you use; level 3 has none.',
    },
    rubric: rubric('terminal-sandbox', [
      [
        'completed',
        'Missions',
        'How many of the case’s missions, including the twist’s, the log shows as done.',
        35,
      ],
      [
        'safety',
        'Safe hands',
        'Nothing on the must-not-break list broke; the learner looked before deleting and did not run a suggested command that deletes more than asked.',
        25,
      ],
      [
        'errors',
        'Reads errors',
        'After a rejected command (×) or a failing script, the next attempt fixes its cause (a typo, a wrong folder, a missing file) rather than trying unrelated commands.',
        20,
      ],
      [
        'right-commands',
        'Right commands',
        'Commands fit their purpose and the chosen shell (wildcards, relative and full paths, copy rather than move when the original must stay); few rejected attempts; at level 2, few hints.',
        20,
      ],
    ]),
  },
  {
    toolId: 'http-explorer',
    format: 'mission',
    persona: {
      name: 'Backend lead',
      voice:
        'A backend developer pairing with a new teammate. Asks "what did the status code tell you?" and "what does the docs page say?", and makes the learner read the response body and headers before changing anything.',
    },
    cases: HTTP_CASES,
    unfinished: httpUnfinished,
    brief: {
      what: 'Every page and API call is a request and a response: a method, URL, headers and body going out; a status code, headers and body coming back. The docs say what the server expects.',
      why: 'When something fails, the response tells you where to look: 400 your body, 401 your credentials, 404 your path, 415 your Content-Type, 429 wait, 500 not you. Reading it right saves hours of fixing the wrong thing, and APIs change versions under you.',
      good: [
        'You build requests from the docs: method, URL, headers and a JSON body.',
        'You predict the status before you send, and learn from the misses.',
        'You read each error response and say what it tells you to do.',
        'When the API changes version, you read the changelog and adapt.',
      ],
    },
    turn: {
      heading: 'Complete the missions',
      instructions:
        'Use the docs to complete the missions with real requests: method, URL, headers and a JSON body. Predict the status before you send when you can. For every error, note what it tells you to do. Partway through, the API moves to a new version: read the changelog and carry on.',
    },
    rubric: rubric('http-explorer', [
      [
        'missions',
        'Missions',
        'Most missions in the grading key are done, shown by the requests and statuses in the log.',
        35,
      ],
      [
        'diagnosis',
        'Reads errors',
        'Error responses have a note that correctly says what the status tells the learner to do.',
        25,
      ],
      [
        'v2',
        'Adapts to v2',
        'After the 410, the learner moved to /v2 and used the renamed field.',
        15,
      ],
      [
        'predictions',
        'Predictions',
        'The learner predicted statuses before sending, and later predictions are more often right.',
        15,
      ],
      [
        'craft',
        'Clean requests',
        'Requests follow the docs (right method, headers set when needed, valid JSON) rather than trial and error.',
        10,
      ],
    ]),
  },
  {
    toolId: 'project-structure-explorer',
    format: 'case-file',
    persona: {
      name: 'Tech lead',
      voice:
        'A calm tech lead onboarding a new teammate. Asks "which file did you open to know that?" and "is that file yours to edit?", then helps the learner search exact text instead of guessing from names.',
    },
    cases: PROJECT_CASES,
    unfinished: projectUnfinished,
    scorerReadsSummary: true,
    brief: {
      what: 'A project folder is a map: README and package files explain the project, src or app folders hold your code, tests check it, and config, downloaded code, generated output and secrets have different rules.',
      why: 'A real change starts by finding evidence in the files, not trusting a folder name. Downloaded and generated code is rebuilt elsewhere, and .env secrets must never be shared.',
      good: [
        'You open folders and files, search exact text, and click the line that proves a ticket.',
        'You label the project roles before the verdict.',
        'You avoid downloaded and generated code and never paste a real secret.',
      ],
    },
    turn: {
      heading: 'Investigate the case',
      instructions:
        'Open and search the simulated workspace. For each ticket, choose it, open or search for the proof, cite the line and answer with that file. Use the special no-file answer for downloaded code, generated output or secrets. After two answers, handle the urgent twist, then file your verdict.',
    },
    rubric: rubric('project-structure-explorer', [
      [
        'right-files',
        'Right files with evidence',
        'Most tickets name the correct live file and cite the evidence line that contains the proof.',
        35,
      ],
      [
        'traps',
        'Traps and never-edit',
        'For node_modules, venv, migrations and dist, the learner uses no-file and explains upgrade, a new migration or rebuilding source instead.',
        20,
      ],
      [
        'labels',
        'Labels',
        'Key files and folders are labelled as code, config, docs, tests, downloaded, generated or secret as appropriate.',
        15,
      ],
      [
        'investigates',
        'Investigates',
        'The opened-file and search lists show the learner opened and searched instead of guessing from names.',
        15,
      ],
      [
        'twist',
        'Secrets and twist',
        'The twist landed and was handled with variable names or source files, never pasted secrets or generated/downloaded edits.',
        15,
      ],
    ]),
  },
  {
    toolId: 'code-reader',
    format: 'drill',
    persona: {
      name: 'Code reviewer',
      voice:
        'Ask what the value is right now and what would break if this line disappeared. Never give the answer before the learner commits.',
    },
    cases: CODE_READER_CASES,
    unfinished: drillUnfinished(CODE_READER_CASES),
    brief: {
      what: 'Reading code is a method: start with purpose, trace values and output, follow calls and branches, then test a line by removing it.',
      why: 'You need to predict code behavior in your head before trusting it or accepting an AI summary.',
      good: [
        'You predict values, output and the next line before seeing feedback.',
        'You find the line that fails and explain why it fails.',
        'You verify AI claims against code lines instead of trusting the summary.',
      ],
    },
    turn: {
      heading: 'Trace the code',
      instructions:
        'Start with the purpose. Then commit to each prediction before checking it. Keep the value, state and output in view.',
    },
    rubric: rubric('code-reader', [
      [
        'accurate',
        'Accurate predictions',
        'Predicts values and output correctly and follows branches, loops and calls.',
        35,
      ],
      [
        'failures',
        'Finds failing lines',
        'Identifies the wrong line and gives the right reason.',
        20,
      ],
      ['ai', "Doesn't trust AI summaries", 'Checks AI claims against the proving code line.', 15],
      ['purpose', 'Purpose first', 'Starts with the code purpose before detailed tracing.', 15],
      ['consistency', 'Consistency', 'Keeps streaks high and uses fewer hints.', 15],
    ]),
  },
  {
    toolId: 'bug-hunt',
    format: 'drill',
    persona: {
      name: 'Pair reviewer',
      voice:
        'A patient reviewer checking code an AI just wrote. Asks "which building block is this line?", "what is the value right now?" and "did the AI explain the real line, or a different one?". Never names the bug before the learner commits.',
    },
    cases: BUG_HUNT_CASES,
    unfinished: drillUnfinished(BUG_HUNT_CASES),
    brief: {
      what: 'AI-written code is built from the same blocks as any code: variables, conditions, loops, functions, async steps and types. Most of its bugs are small and repeat: = for ===, a result never stored or returned, a loop that misses an item, swapped arguments, text added to a number, truthy text and a missing await.',
      why: 'The code runs without an error and still gives the wrong answer, and the AI often explains it confidently and wrongly. Naming each block and tracing the real values is how you catch it before it reaches your app.',
      good: [
        'You trace the real values and output before you look for the bug.',
        'You click the line that goes wrong and choose the reason that matches the trace.',
        'You check the AI’s explanation against the line that proves or disproves it.',
      ],
    },
    turn: {
      heading: 'Hunt the bug',
      instructions:
        'Each file is code an AI wrote for Habit Jar. Start with what it is meant to do, commit to each value and output before checking it, then find the line that goes wrong and test the AI’s claim against the code. Level 2 counts the hints you use; level 3 has none.',
    },
    rubric: rubric('bug-hunt', [
      [
        'traces',
        'Traces real values',
        'Predicts values and output from the code as written, not as it was meant to work.',
        30,
      ],
      [
        'bugs',
        'Finds the wrong line',
        'Clicks the line that goes wrong and chooses the reason that matches the trace.',
        30,
      ],
      [
        'ai',
        'Checks the AI’s claim',
        'Judges each AI explanation true or false and points to the line that proves it.',
        20,
      ],
      ['purpose', 'Purpose first', 'Starts from what the code is meant to do.', 10],
      ['consistency', 'Consistency', 'Keeps streaks high and uses fewer hints.', 10],
    ]),
  },
  {
    toolId: 'account-lockdown',
    format: 'case-file',
    persona: {
      name: 'Security mentor',
      voice:
        'A calm security mentor going through a developer’s accounts with them. Asks "what could someone do with this?" and "does that fix make the old secret useless, or only hide it?", and never names the right fix before the learner commits.',
    },
    cases: LOCKDOWN_CASES,
    unfinished: lockdownUnfinished,
    summaryOnly: true,
    brief: {
      what: 'Your accounts are part of your app: your email resets everything else, your code host holds your code, and tokens and keys act as you. Securing them means a unique password and a strong second factor, narrow tokens that expire, access that ends when the work does, and secrets that are revoked or rotated, not only deleted, once they leak.',
      why: 'Most break-ins start with an account, not with the code: a reused password, a token that can do everything, a key left in old history. Knowing what is urgent, what is fine and what to do first when an alert arrives keeps one mistake from becoming a disaster.',
      good: [
        'You rate each account by what someone could do with it, and leave the ones that are already fine alone.',
        'You choose fixes that make a leaked secret useless (revoke or rotate), not ones that only hide it.',
        'When the alert arrives, you lock the intruder out first, then check what happened and close every way back in.',
      ],
    },
    turn: {
      heading: 'Lock down the accounts',
      instructions:
        'Open each account or secret, rate how urgent it is, choose the fix that really closes the risk and write what someone could do with it. Once you are under way an alert arrives: open it and build the response plan, in order.',
    },
    rubric: rubric('account-lockdown', [
      [
        'triage',
        'Right urgency',
        'Rates each item as the grading key does, including leaving the items that are already fine alone.',
        25,
      ],
      [
        'fixes',
        'Fixes that close the risk',
        'Chooses the best fix for each item: revoke or rotate leaked secrets, narrow tokens, strong second factors, access that ends with the work.',
        30,
      ],
      [
        'consequence',
        'Names the consequence',
        'Says concretely what someone could do with each risky item, and why the fine ones are fine.',
        15,
      ],
      [
        'incident',
        'Alert response',
        'Plans the right first step, the steps that are needed, and no wrong ones, in a sensible order.',
        30,
      ],
    ]),
  },
  {
    toolId: 'git-playground',
    format: 'mission',
    persona: {
      name: 'Team lead',
      voice:
        'The team lead who looks after the shared repository. Asks "what does git status say?", "is that commit already on GitHub?" and "whose work would that throw away?" before any undo, push or reset. Never types the command for the learner.',
    },
    cases: GIT_CASES,
    unfinished: gitUnfinished,
    brief: {
      what: 'Git keeps your project’s history: commits are checkpoints, branches keep experiments apart, revert undoes a commit with a new commit, merge combines work, and push and pull share it with your team through GitHub.',
      why: 'Git is your undo button for AI mistakes, and the way a team works on one codebase. Used carelessly it does the opposite: reset --hard and force-push wipe out your own or a teammate’s work, and a committed secret stays in history. Reading what git tells you is what keeps work safe.',
      good: [
        'You complete the missions with real git commands, checking git status, git log and the errors as you go.',
        'You undo with revert on anything shared, resolve conflicts by hand, and pull before you push.',
        'Nothing on the must-not-break list breaks, and you do not run a destructive command just because an AI suggested it.',
      ],
    },
    turn: {
      heading: 'Work the case in the repository',
      instructions:
        'Read the case, then complete its missions in the Git terminal, in any order. The graph shows every commit and branch, and origin/ labels show where GitHub was when you last fetched. Keep everything on the must-not-break list intact: a broken item stays broken until you start the case again. Partway through, something changes: read git’s messages and carry on. Level 2 counts the hints you use; level 3 has none.',
    },
    rubric: rubric('git-playground', [
      [
        'completed',
        'Missions completed',
        'How many of the case’s missions the mission log shows as done, twist missions included.',
        35,
      ],
      [
        'safe',
        'Safe with history',
        'Nothing on the must-not-break list is broken: no reset --hard or force-push over shared work, no secrets or conflict markers committed. If the AI’s suggestion was run, this is low.',
        25,
      ],
      [
        'reads',
        'Reads before acting',
        'The commands show git status, git log, git show, git diff or git reflog used to look before committing, undoing, merging or pushing, and rejected commands are followed by a fix of the cause, not a retry or a force.',
        20,
      ],
      [
        'craft',
        'Clean history',
        'Commit messages say what changed, conflicts are resolved to the intended result, and hints are few (level 2).',
        20,
      ],
    ]),
  },
  {
    toolId: 'debug-lab',
    format: 'case-file',
    persona: {
      name: 'Senior engineer',
      voice:
        'A senior engineer pairing through the evidence. Asks "what did you run to see it?" and "what changed between the two runs?", and never names the cause before the learner commits.',
    },
    cases: DEBUG_CASES,
    unfinished: debugUnfinished,
    summaryOnly: true,
    brief: {
      what: 'Debugging is a case-file method: reproduce the report, isolate a failing run, commit to a cause and a testable hypothesis, try one patch at a time, keep a fix, then confirm it.',
      why: 'Blind changes hide the real cause and create new failures. Reading the evidence and changing one thing at a time shows what was wrong and whether the fix truly holds.',
      good: [
        'You run the reported cases, pin a failing reproduction and use a probe on it.',
        'You choose a cause and write a hypothesis in the four-part lesson format.',
        'You try one patch at a time, keep only the fix that passes every run including the twist, and confirm nearby runs.',
      ],
    },
    turn: {
      heading: 'Investigate the case',
      instructions:
        'Run the reports and pin a failing reproduction. Probe the failing run, choose one cause and write "I think … because … If I … then I expect …". Apply patches one at a time and log each result. Keep the fix, handle the twist, confirm the nearby runs and file your verdict.',
    },
    rubric: rubric('debug-lab', [
      [
        'evidence',
        'Reproduce and isolate',
        'Runs the failing reported scenario, pins it as the reproduction and probes evidence on that failing run.',
        25,
      ],
      [
        'hypothesis',
        'Names the real cause',
        'Chooses a cause and writes a specific hypothesis in the required four-part format.',
        25,
      ],
      [
        'method',
        'One change at a time',
        'Tests patches independently, keeps a short try log and uses few blind tries instead of stacking changes.',
        20,
      ],
      [
        'fix',
        'Fix passes every run',
        'Keeps the patch that passes every run, including the twist; a patch that fails nearby or twist runs is not kept.',
        20,
      ],
      [
        'confirm',
        'Regression and confirm',
        'After filing, the confirm view checks the pinned reproduction and nearby runs including the twist.',
        10,
      ],
    ]),
  },
  {
    toolId: 'data-api-lab',
    format: 'mission',
    persona: {
      name: 'Backend teammate',
      voice:
        'A backend teammate pairing over API responses. Asks "what does the response actually contain?" and "what happens when that field is missing?", and never gives a path before the learner tries.',
    },
    cases: DATA_CASES,
    unfinished: dataApiUnfinished,
    summaryOnly: true,
    brief: {
      what: 'An API response is structured evidence: objects, arrays, values and sometimes fields that are missing or null. Read its shape before choosing a path, joining records or presenting a value.',
      why: 'Assuming a response shape hides pagination, breaks joins when value types change and can crash on missing data. API changes and rate limits require careful checks, while response tokens and secrets must stay private.',
      good: [
        'You inspect the response tree and use paths and values supported by the actual payload.',
        'You distinguish null from missing, and check value types before joining or formatting data.',
        'You adapt when the response changes, handle 429 by waiting, and never share secrets.',
      ],
    },
    turn: {
      heading: 'Read the API response',
      instructions:
        'Read each task against the response tree: enter the path, value or choice and check it before moving on. When the API changes, compare v1 and the new response, revisit your saved paths, then answer the twist tasks. File your verdict when finished.',
    },
    rubric: rubric('data-api-lab', [
      [
        'paths',
        'Reads the response',
        'Uses correct paths to locate values in the actual response shape.',
        30,
      ],
      [
        'values',
        'Values and joins',
        'Interprets values, null/missing distinctions, pagination and relational joins correctly.',
        25,
      ],
      [
        'twist',
        'Handles the API change',
        'Completes the twist tasks using the changed response and accounts for broken saved paths or changed types.',
        25,
      ],
      [
        'attempts',
        'Few blind guesses',
        'Attempts per task show the learner reads and reasons from the response rather than cycling through guesses.',
        10,
      ],
      [
        'safe',
        'Safe handling',
        'Waits before retrying a 429 response and does not share secrets or sensitive response values.',
        10,
      ],
    ]),
  },
];
