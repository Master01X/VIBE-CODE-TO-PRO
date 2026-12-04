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
 * Labs for weeks 2 and 3 (Web & terminal; Git, debugging & data). The task and rubric of each
 * lab match what its tool asks for and saves, since that saved work is what the Scorer reads.
 */
export const PRACTICE_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'terminal-sandbox',
    brief: {
      what: 'A terminal command is a precise request: where you are (the current directory), what to run, and what it should change. The same job has different command names in PowerShell and in Bash.',
      why: 'A command typed without knowing what it does can change the wrong folder. Knowing the few everyday commands, and checking where you are first, is the habit that keeps the terminal safe.',
      good: [
        'You move around, make folders and files, and run a script with the shell’s own commands.',
        'When a command fails, you read the error and fix the cause instead of guessing.',
        'You delete only what you mean to, after reading the confirmation.',
      ],
    },
    turn: {
      heading: 'Complete the missions',
      instructions:
        'Pick PowerShell or Bash and work through the eight missions in the practice shell: find where you are, look around, make your practice folder, write and run hello-terminal, then clean up old-test safely. It behaves like the real shell but only changes pretend files. Try the command yourself first; use a hint, or ask the Guide, when you are stuck.',
    },
    rubric: rubric('terminal-sandbox', [
      [
        'completed',
        'Missions completed',
        'How many of the eight missions the mission log shows as complete.',
        40,
      ],
      [
        'errors',
        'Reads errors',
        'After a rejected command (×), the next attempt fixes its cause (a typo, a wrong folder) rather than trying unrelated commands.',
        25,
      ],
      [
        'right-commands',
        'Right commands',
        'Commands fit their purpose and use the chosen shell’s names; few rejected attempts overall.',
        20,
      ],
      [
        'safe-cleanup',
        'Safe clean-up',
        'Only old-test was deleted: the practice folder, the script and notes.txt are still there (the clean-up mission is complete).',
        15,
      ],
    ]),
  },
  {
    toolId: 'http-explorer',
    brief: {
      what: 'Every page and API call is a request and a response: a method and path going out, a status code and a body coming back. The status code is the server’s short answer.',
      why: 'When something fails, the request and response tell you where: a 404 is a wrong address or missing item, a 429 means too many requests, a 500 is the server’s own fault. Misreading them sends you fixing the wrong thing.',
      good: [
        'You predict the status code and body before you send a request.',
        'You try the error cases (missing item, rate limited), not only the success.',
        'You can say what each status code tells you to do next.',
      ],
    },
    turn: {
      heading: 'Predict, then send',
      instructions:
        'Before each mock request, predict the status code and what the body will show. Then send it and compare. Try the habit detail, the missing item and the rate-limited presets, and change the path to a request of your own. Tell the Guide your predictions; it will push back if they are off.',
    },
    rubric: rubric('http-explorer', [
      [
        'sent',
        'Requests sent',
        'The work shows mock requests were actually sent and a response inspected.',
        30,
      ],
      [
        'error-cases',
        'Error cases tried',
        'A non-success preset (missing item or rate limited) was sent, not only the 200 response.',
        30,
      ],
      [
        'own-path',
        'Own request',
        'The path was changed to a sensible request of the learner’s own (a real resource path), not left at the default.',
        25,
      ],
      [
        'local',
        'Understands it is local',
        'The saved result shows the learner worked with the local mock and no real request left the app.',
        15,
      ],
    ]),
  },
  {
    toolId: 'project-structure-explorer',
    brief: {
      what: 'A project folder has a shape: README.md explains it, package.json lists scripts and dependencies, src/ holds your code, node_modules/ holds downloaded code, and .env holds private values.',
      why: 'Knowing where things live tells you which files a change should touch and which you must never edit or share. AI advice that edits node_modules or commits .env causes lost work and leaked secrets.',
      good: [
        'You open the folders and read what each file is for.',
        'You answer the quiz correctly: what package.json is for.',
        'You can say which files must never be shared (.env) or edited by hand (node_modules).',
      ],
    },
    turn: {
      heading: 'Map the project',
      instructions:
        'Open the folders in the tree and read what each file is for. Then answer the quiz: what is package.json? Before you answer, tell the Guide which files you would never commit or edit by hand, and why.',
    },
    rubric: rubric('project-structure-explorer', [
      [
        'quiz',
        'Quiz answered correctly',
        'The saved quiz answer is the correct one: package.json lists the project’s dependencies and scripts.',
        50,
      ],
      [
        'first-try',
        'Not a guess',
        'The saved result shows the correct answer, with no sign the learner clicked through every option.',
        20,
      ],
      [
        'secrets',
        'Knows what is private',
        'The work shows the learner understands .env holds secrets that are never shared.',
        15,
      ],
      [
        'completed',
        'Exercise completed',
        'The tool’s result is saved, so the exercise was finished, not just opened.',
        15,
      ],
    ]),
  },
  {
    toolId: 'code-reader',
    brief: {
      what: 'Reading code is a method: first the purpose, then follow each line, asking what it does and what happens if it fails.',
      why: 'You cannot judge AI code you cannot read. Tracing it shows what it really does, which is often not what the AI says it does.',
      good: [
        'You select each line and explain it in your own words.',
        'You say what happens when the request fails and where that error goes.',
        'Your explanation is accurate, without inventing behaviour the code does not have.',
      ],
    },
    turn: {
      heading: 'Explain the code',
      instructions:
        'Select each line of the load() function and explain it in your own words in the explanation box. Answer the seeded question too: what happens to the caller when the error is thrown, and where must it be caught?',
    },
    rubric: rubric('code-reader', [
      [
        'lines',
        'Every line explained',
        'All five lines are marked as explained and the explanation covers each of them.',
        25,
      ],
      [
        'accurate',
        'Accurate',
        'Says correctly what fetch, the response.ok check, the throw and response.json() do; nothing invented.',
        30,
      ],
      [
        'failure',
        'Failure path',
        'Explains that the thrown error rejects the promise returned by load(), so the caller must catch it (try/catch with await, or .catch).',
        30,
      ],
      ['own-words', 'Own words', 'Plain, clear explanation in the learner’s own words.', 15],
    ]),
  },
  {
    toolId: 'git-playground',
    brief: {
      what: 'Git keeps your project’s history: a commit saves a checkpoint, a branch is a safe place to experiment, revert undoes a commit with a new commit, and merge combines work.',
      why: 'Git is your undo button for AI mistakes, but only if you use it safely. Rewriting history (reset --hard, force push) can wipe out work you can never get back; revert keeps it.',
      good: [
        'You make commits with clear messages and check the state with git status before each step.',
        'You try the experiment on its own branch, so main stays safe.',
        'You undo with git revert, which keeps history, rather than rewriting it.',
      ],
    },
    turn: {
      heading: 'Practise the safe Git workflow',
      instructions:
        'Work through the nine missions in the practice repository, following the lesson: git init, check the state, stage and commit practice.txt, make a safe-experiment branch and commit a change there, read the history, undo the experiment with git revert, then merge the branch back into main. Watch the commit graph change as you go. Use a hint, or ask the Guide, when you are stuck.',
    },
    rubric: rubric('git-playground', [
      [
        'completed',
        'Missions completed',
        'How many of the nine missions the mission log shows as complete.',
        35,
      ],
      [
        'safe-undo',
        'Safe undo',
        'The experiment was undone with git revert (a Revert commit is in the history), not with git reset --hard.',
        25,
      ],
      [
        'checks',
        'Checks before acting',
        'The commands show git status, git diff or git log used to look before staging, committing or undoing.',
        20,
      ],
      [
        'messages',
        'Clear history',
        'Commit messages say what changed, and the experiment was made on its own branch.',
        20,
      ],
    ]),
  },
  {
    toolId: 'debug-lab',
    brief: {
      what: 'Debugging is a method, not guessing: reproduce the bug reliably, isolate it, state a testable hypothesis, test it, fix it, then confirm it stays fixed.',
      why: 'Guessing and changing many things at once hides the real cause and creates new bugs. The method finds the cause even when you do not know the code well.',
      good: [
        'You write a specific, testable hypothesis for the seeded bug.',
        'You work through the steps in order and tick only those you have done.',
        'You confirm the fix with the missed-day example and pick the right evidence.',
      ],
    },
    turn: {
      heading: 'Fix the streak bug',
      instructions:
        'The streak never resets after a missed day. Work through the six steps in order. Write your hypothesis in your own words (what is wrong and why), pick the evidence you would use, apply the fix shown and confirm it with the missed-day example. Tick a step only when you have really done it.',
    },
    rubric: rubric('debug-lab', [
      [
        'hypothesis',
        'Testable hypothesis',
        'The hypothesis names the cause (the reset compares dates instead of counting the days between them) and how to test it.',
        35,
      ],
      [
        'method',
        'Method followed',
        'Steps are ticked in order, ending with Confirm; no step skipped.',
        25,
      ],
      [
        'confirmed',
        'Fix confirmed',
        'The fix is applied and confirmed with the missed-day example.',
        20,
      ],
      [
        'evidence',
        'Right evidence',
        'The chosen evidence fits a logic bug (for example the console or a stack trace), and the learner can say why.',
        20,
      ],
    ]),
  },
  {
    toolId: 'data-api-lab',
    brief: {
      what: 'APIs send data as JSON: objects with named fields and arrays of items. A request asks for only what you need, keeps keys private and respects the rate limit.',
      why: 'If you misread the JSON you show the wrong data; if you ask for more than you need or ignore rate limits, you risk leaks and blocked requests.',
      good: [
        'You edit the sample JSON so it stays valid and the table shows your rows.',
        'You set a sensible request limit and call the mock API.',
        'You can say what a check-ins table needs to point back to one habit (a habit_id).',
      ],
    },
    turn: {
      heading: 'Shape the data',
      instructions:
        'Edit the sample JSON: add a habit of your own and keep the JSON valid, so the table shows every row. Set the row limit and call the mock API. Then answer the seeded question for the Guide: what would a check-ins table need so each row points back to one habit?',
    },
    rubric: rubric('data-api-lab', [
      [
        'valid-json',
        'Valid JSON',
        'The edited JSON parses: the saved result shows rows were read, not a parse failure.',
        35,
      ],
      [
        'own-data',
        'Own data',
        'The JSON was changed from the sample with a sensible new record using the same fields (id, name, streak).',
        25,
      ],
      [
        'api-call',
        'API called sensibly',
        'The mock API was called with a limit that makes sense for the rows (not zero).',
        25,
      ],
      [
        'shape',
        'Consistent shape',
        'Every record has the same fields and types, so it would load into one table.',
        15,
      ],
    ]),
  },
];
