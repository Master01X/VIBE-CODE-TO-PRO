import { PASS_MARK, type PublicRubric } from '@learn-to-vibe-code/shared';
import type { SpecPackLab } from './spec-pack-labs.js';

const rubric = (id: string, dimensions: PublicRubric['dimensions']): PublicRubric => ({
  id,
  passMark: PASS_MARK,
  dimensions,
});

/**
 * Practice labs for weeks 2 and 3 (Web & terminal; Git, debugging & data). Each one practises
 * what its lesson teaches, on material the practice AI produces.
 */
export const PRACTICE_STAGE_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'terminal-sandbox',
    brief: {
      what: 'A terminal command is a precise request: where you are (the current directory), what to run, and what it should change. AI often hands you commands that run in the wrong place or do more than you asked.',
      why: 'A command pasted without reading can delete the wrong folder or change files you did not mean to touch. Reading each command before running it is the habit that keeps the terminal safe.',
      good: [
        'You say where each command runs and what it does, in plain words.',
        'You spot the command that is wrong, runs in the wrong place, or is riskier than needed.',
        'You write the safe version you would actually run.',
      ],
    },
    turn: {
      heading: 'Read every command',
      instructions:
        'For each command, say where it runs and what it does. Flag the one that is wrong or risky, say why, and write the safe command you would run instead.',
    },
    rubric: rubric('lab-terminal-sandbox', [
      {
        id: 'reading',
        name: 'Reads each command',
        description:
          'Correctly explains what each command does and which directory it runs in, including how cd changes the current directory.',
        weight: 35,
      },
      {
        id: 'risk',
        name: 'Spots the mistake',
        description:
          'Finds the command that is wrong, runs in the wrong place, or is riskier than needed, and explains the consequence.',
        weight: 30,
      },
      {
        id: 'fix',
        name: 'Safe fix',
        description: 'Gives a corrected command or sequence that does only what the task asks.',
        weight: 25,
      },
      {
        id: 'clarity',
        name: 'Plain words',
        description: 'Uses plain, precise words for paths, folders and files.',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'http-explorer',
    brief: {
      what: 'Every page and API call is a request and a response: a method and URL going out, a status code, headers and a body coming back. The status code is the server’s short answer.',
      why: 'When something fails, the request and response tell you where: a 404 is a wrong address, a 401 means you are not signed in, a 500 is the server’s own fault. Misreading them sends you fixing the wrong thing.',
      good: [
        'You name the method, the parts of the URL and the status code correctly.',
        'You say what the status code means and whose problem it is (browser, request or server).',
        'You catch and correct a wrong explanation.',
      ],
    },
    turn: {
      heading: 'Explain the request and response',
      instructions:
        'Name the method, host and path, and the status code and what it means. Say whose problem it is and what to check next, and correct every wrong sentence in the AI’s explanation.',
    },
    rubric: rubric('lab-http-explorer', [
      {
        id: 'parts',
        name: 'Request and response parts',
        description: 'Correctly identifies the method, host, path, status code and body.',
        weight: 30,
      },
      {
        id: 'status',
        name: 'Status code meaning',
        description:
          'Explains what the status code means and whether the problem is the request, sign-in, or the server.',
        weight: 30,
      },
      {
        id: 'correction',
        name: 'Corrects the AI',
        description: 'Finds and corrects the wrong statements in the AI explanation.',
        weight: 30,
      },
      {
        id: 'next-step',
        name: 'Next step',
        description: 'Suggests a sensible next check or fix.',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'project-structure-explorer',
    brief: {
      what: 'A project folder has a shape: README.md explains it, package.json lists scripts and dependencies, src/ holds your code, node_modules/ holds downloaded code, and .env holds private values.',
      why: 'Knowing where things live tells you which files a change should touch and which you must never edit or share. AI advice that edits node_modules or commits .env causes lost work and leaked secrets.',
      good: [
        'You say where a feature lives and which files a change should touch.',
        'You catch advice to edit generated or downloaded files, or to share private ones.',
        'You explain what README.md, package.json, src/, node_modules/ and .env are for.',
      ],
    },
    turn: {
      heading: 'Where does the change belong?',
      instructions:
        'Say which files the change should touch and why. Flag the bad advice and explain what would go wrong. Name which files must stay private or must not be edited by hand.',
    },
    rubric: rubric('lab-project-structure-explorer', [
      {
        id: 'files',
        name: 'Right files',
        description: 'Names the files the change should touch and explains why.',
        weight: 30,
      },
      {
        id: 'bad-advice',
        name: 'Catches bad advice',
        description:
          'Spots advice to edit node_modules, share or commit private values, or change the wrong file, and explains the harm.',
        weight: 35,
      },
      {
        id: 'roles',
        name: 'Knows each item',
        description:
          'Correctly explains the role of README.md, package.json, src/, node_modules/ and .env where relevant.',
        weight: 25,
      },
      {
        id: 'clarity',
        name: 'Clear',
        description: 'Explains in plain words a beginner could follow.',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'code-reader',
    brief: {
      what: 'Reading code is a method: first the file’s purpose, then its inputs, state and outputs, then follow each function call line by line, checking with “what if this line were removed?”',
      why: 'You cannot judge AI code you cannot read. Tracing it shows what it really does, which is often not what the AI says it does.',
      good: [
        'You state the purpose, inputs, state and outputs of the code.',
        'You trace what happens step by step for a real action.',
        'You find where the code or the AI’s summary is wrong.',
      ],
    },
    turn: {
      heading: 'Trace the code',
      instructions:
        'Give the purpose, the inputs, the state and the outputs. Trace what happens step by step for one action (for example the 10th and 11th click). Say where the code or the summary is wrong and how you would fix it.',
    },
    rubric: rubric('lab-code-reader', [
      {
        id: 'purpose',
        name: 'Purpose and parts',
        description: 'States the purpose and the inputs, state and outputs correctly.',
        weight: 25,
      },
      {
        id: 'trace',
        name: 'Step-by-step trace',
        description: 'Traces the flow of a real action accurately, line by line.',
        weight: 35,
      },
      {
        id: 'bug',
        name: 'Finds the flaw',
        description:
          'Identifies the bug or edge case and where the summary disagrees with the code.',
        weight: 30,
      },
      {
        id: 'fix',
        name: 'Sensible fix',
        description: 'Suggests a small, correct fix.',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'git-playground',
    brief: {
      what: 'Git keeps your project’s history: you change files in the working tree, stage what you want with git add, and save it with git commit. Branches let you experiment; git revert undoes a commit safely.',
      why: 'Git is your undo button for AI mistakes, but only if you use it safely. Advice like git reset --hard or a force push can wipe out work you can never get back.',
      good: [
        'You say what each command does to the working tree, the staging area or the history.',
        'You catch the command that can lose work or share something private.',
        'You give the safe sequence, for example git revert instead of rewriting history.',
      ],
    },
    turn: {
      heading: 'What does each command do?',
      instructions:
        'For each command, say what it does to the working tree, the staging area or the history. Flag the risky ones and why, and write the safe sequence you would use.',
    },
    rubric: rubric('lab-git-playground', [
      {
        id: 'effects',
        name: 'Knows what each command does',
        description:
          'Explains each command’s effect on the working tree, staging area or history correctly.',
        weight: 35,
      },
      {
        id: 'risk',
        name: 'Spots the danger',
        description:
          'Flags the steps that can lose work, rewrite shared history or leak private files, and explains why.',
        weight: 30,
      },
      {
        id: 'safe',
        name: 'Safe sequence',
        description:
          'Gives a safe sequence that reaches the goal (for example git revert, a branch).',
        weight: 25,
      },
      {
        id: 'clarity',
        name: 'Clear',
        description: 'Uses the Git terms correctly and in plain words.',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'debug-lab',
    brief: {
      what: 'Debugging is a method, not guessing: reproduce the bug reliably, isolate the smallest case, state a testable hypothesis, change one thing at a time, fix it, then confirm it stays fixed.',
      why: 'Guessing and changing many things at once hides the real cause and creates new bugs. The method finds the cause even when you do not know the code well.',
      good: [
        'You ask the questions that reproduce the bug: start, steps, expected and actual.',
        'You narrow it to the smallest case and a testable hypothesis.',
        'You name the root cause and how you would confirm the fix.',
      ],
    },
    turn: {
      heading: 'Your six steps',
      instructions:
        'Write: how to reproduce (start, steps, expected, actual), the smallest case, your hypothesis, the one-change test, the fix, and how you confirm it stays fixed.',
    },
    rubric: rubric('lab-debug-lab', [
      {
        id: 'reproduce',
        name: 'Reproduction',
        description:
          'States the start, exact steps, expected and actual result, and how reliably it happens.',
        weight: 25,
      },
      {
        id: 'isolate',
        name: 'Isolation and hypothesis',
        description: 'Narrows to the smallest case and states a specific, testable hypothesis.',
        weight: 25,
      },
      {
        id: 'test',
        name: 'One change at a time',
        description:
          'Tests the hypothesis by changing one thing and says what result would prove it.',
        weight: 25,
      },
      {
        id: 'cause',
        name: 'Root cause and confirmation',
        description:
          'Names a root cause consistent with the user’s answers and how to confirm the fix.',
        weight: 25,
      },
    ]),
  },
  {
    toolId: 'data-api-lab',
    brief: {
      what: 'APIs send data as JSON: objects with named fields, arrays of items, values nested inside. A request asks for exactly what you need, with keys kept private and within the rate limit.',
      why: 'If you misread the JSON you show the wrong data; if you send more access than needed or ignore rate limits, you risk leaks and blocked requests. AI often reads nested data wrong.',
      good: [
        'You read the JSON correctly: fields, arrays and nested values.',
        'You correct the AI’s wrong reading of the data.',
        'You notice key, access or rate-limit problems in the request.',
      ],
    },
    turn: {
      heading: 'Read the data yourself',
      instructions:
        'Say what the request asks for and what the JSON contains (fields, arrays, nested values). Correct each wrong statement in the AI’s reading, and note any problem with keys, access or rate limits.',
    },
    rubric: rubric('lab-data-api-lab', [
      {
        id: 'reading',
        name: 'Reads the JSON',
        description: 'Correctly describes the fields, arrays and nested values in the response.',
        weight: 35,
      },
      {
        id: 'correction',
        name: 'Corrects the AI',
        description: 'Finds and corrects each wrong statement in the AI reading of the data.',
        weight: 35,
      },
      {
        id: 'safety',
        name: 'Keys, access and limits',
        description:
          'Notes placeholder keys, minimum access and rate-limit concerns where relevant.',
        weight: 20,
      },
      {
        id: 'clarity',
        name: 'Clear',
        description: 'Explains in plain words.',
        weight: 10,
      },
    ]),
  },
];
