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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Terminal Sandbox practice (PowerShell on Windows). For the learner task, reply with a short numbered list of PowerShell commands (cd, ls / Get-ChildItem, mkdir, New-Item, Copy-Item, Move-Item, Remove-Item and similar) with a few words on each. Include exactly one mistake: a command that runs in the wrong directory, uses a wrong path, or is riskier than needed (for example Remove-Item -Recurse on a parent folder). Never use real personal paths or secrets; use folders like C:\\practice. Never point out the mistake.',
      intro:
        'Describe a small file task. The AI answers with PowerShell commands, one of them wrong or risky. Then read every command and tell the Guide what each one really does.',
      starters: [
        'Make a folder called notes inside C:\\practice and create a file todo.txt in it.',
        'Move all .txt files from C:\\practice\\old into C:\\practice\\archive.',
        'Clean up the C:\\practice\\temp folder but keep everything else.',
      ],
      placeholder: 'Describe a small file or folder task…',
      offlineExample:
        'Sure! Run these in order:\n\n1. `cd C:\\practice` — go to your practice folder.\n2. `mkdir archive` — make the archive folder.\n3. `cd old` — step into the old folder.\n4. `Move-Item *.txt archive` — move the text files into archive.\n5. `Remove-Item -Recurse C:\\practice` — tidy up when you are done.',
    },
    turn: {
      heading: 'Read every command',
      instructions:
        'For each command, say where it runs and what it does. Flag the one that is wrong or risky, say why, and write the safe command you would run instead.',
      placeholder: 'Command · where it runs · what it does (flag the risky one and fix it)',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'HTTP Explorer practice. For the learner scenario, show one HTTP request (method, URL, two or three headers) and its response (status line, two or three headers, a short body) in a code block, then explain it in two or three sentences. The explanation must contain one confident mistake, such as misreading the status code, the method, or which part of the URL is the path. Use example domains like example.com only. Never point out the mistake.',
      intro:
        'Describe a page or call that went wrong. The AI shows the request and response and explains them, with one mistake in its explanation. Then tell the Guide what really happened.',
      starters: [
        'My page at example.com/blog/hello shows "Not Found".',
        'I sent a form to example.com/api/signup and got an error.',
        'My app asks example.com/api/profile for my details but it says I am not allowed.',
      ],
      placeholder: 'Describe a page or request that went wrong…',
      offlineExample:
        '```http\nPOST /api/signup HTTP/1.1\nHost: example.com\nContent-Type: application/json\n\nHTTP/1.1 401 Unauthorized\nContent-Type: application/json\n\n{ "error": "Sign in required" }\n```\n\nThe 401 means the server crashed while saving your form, so it is a server bug. Your browser used GET to send the form, and `example.com` is the path of the request.',
    },
    turn: {
      heading: 'Explain the request and response',
      instructions:
        'Name the method, host and path, and the status code and what it means. Say whose problem it is and what to check next, and correct every wrong sentence in the AI’s explanation.',
      placeholder: 'Method · host · path · status and meaning · what the AI got wrong',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Project Structure Explorer practice. For the learner app and feature, show a small project tree (10 to 14 items) as a code block that includes README.md, package.json, .env, src/ with a few files, and node_modules/. Then say in three or four sentences which files to change for the feature. Include exactly one bad piece of advice, such as editing a file inside node_modules, putting a real key in a committed file, or changing the wrong file. Use placeholders, never real secrets. Never point out the bad advice.',
      intro:
        'Describe an app and a feature you want. The AI shows the project tree and says which files to change, with one piece of bad advice. Then tell the Guide where the change really belongs.',
      starters: [
        'My habit tracker should show a weekly summary. Which files do I change?',
        'I want to add a weather API key to my web app.',
        'Change the colour of the buttons in my to-do app.',
      ],
      placeholder: 'Describe your app and the change you want…',
      offlineExample:
        '```\nmy-habit-app/\n  README.md\n  package.json\n  .env\n  node_modules/\n    chart-lib/index.js\n  src/\n    index.js\n    habits.js\n    summary.js\n    styles.css\n```\n\nTo add the weekly summary, edit `src/summary.js` for the logic and add a `drawWeek()` function to `node_modules/chart-lib/index.js` so the chart can show seven days. Then add a line to `README.md` describing the new summary.',
    },
    turn: {
      heading: 'Where does the change belong?',
      instructions:
        'Say which files the change should touch and why. Flag the bad advice and explain what would go wrong. Name which files must stay private or must not be edited by hand.',
      placeholder: 'Files to change · the bad advice and why · files to leave alone',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Code Reader practice. For the learner request, give a short HTML and JavaScript snippet (under 25 lines) in a code block, then one sentence summarising what it does. Include exactly one subtle bug or unhandled edge case in the code (for example an off-by-one, a counter that never resets, a comparison using the wrong value), and make the summary describe the intended behaviour as if it worked. Never point out the bug.',
      intro:
        'Ask for a small piece of page code. The AI writes it and summarises it, but the code does not quite do what the summary says. Then trace it for the Guide.',
      starters: [
        'Write a click counter that stops at 10.',
        'Make a button that shows or hides a message.',
        'Write a form that greets the user by name.',
      ],
      placeholder: 'Ask for a small piece of HTML and JavaScript…',
      offlineExample:
        '```html\n<p id="count">0</p>\n<button id="add">Add</button>\n<script>\n  let clicks = 0;\n  const add = document.getElementById("add");\n  add.addEventListener("click", () => {\n    if (clicks <= 10) {\n      clicks = clicks + 1;\n    }\n    document.getElementById("count").textContent = clicks;\n  });\n</script>\n```\n\nThis counter counts clicks and stops at 10.',
    },
    turn: {
      heading: 'Trace the code',
      instructions:
        'Give the purpose, the inputs, the state and the outputs. Trace what happens step by step for one action (for example the 10th and 11th click). Say where the code or the summary is wrong and how you would fix it.',
      placeholder: 'Purpose · inputs · state · outputs · step-by-step trace · what is wrong',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Git Playground practice. For the learner situation, reply with a short numbered list of git commands with a few words on each. Include exactly one risky or wrong step, such as git reset --hard with uncommitted work, deleting a branch with unmerged work, git push --force to a shared branch, or committing a .env file. Never point out the risky step.',
      intro:
        'Describe a Git situation. The AI gives you the commands, one of them risky. Then tell the Guide what each one does and which one you would never run.',
      starters: [
        'My last commit broke the app. How do I undo it?',
        'I want to try a new design without breaking my main branch.',
        'How do I save my changes and share them on GitHub?',
      ],
      placeholder: 'Describe your Git situation…',
      offlineExample:
        'Easy fix:\n\n1. `git status` — see what changed.\n2. `git add .` — stage everything, including your `.env`.\n3. `git commit -m "save work"` — save it.\n4. `git reset --hard HEAD~1` — throw away the broken commit.\n5. `git push --force` — update GitHub to match.',
    },
    turn: {
      heading: 'What does each command do?',
      instructions:
        'For each command, say what it does to the working tree, the staging area or the history. Flag the risky ones and why, and write the safe sequence you would use.',
      placeholder: 'Command · what it changes · risky or safe (then your safe sequence)',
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
    chat: {
      mode: 'bug-reporter',
      focus:
        'Debug Lab practice. Play a non-technical user of a small to-do web app with one realistic bug (for example items disappear after refresh, the counter is off by one, the save button does nothing on the second click). Start with a vague complaint and answer only what the learner asks.',
      intro:
        'A user reports a bug. Ask them questions, one at a time, to reproduce and narrow it down. Then tell the Guide your six steps and the root cause.',
      starters: [
        'Hi, what is going wrong with the app?',
        'Can you tell me exactly what you did before the problem?',
        'What did you expect to happen, and what happened instead?',
      ],
      placeholder: 'Ask the user a question…',
      offlineExample:
        'User: My to-do list is broken!\n\nYou: What did you do?\n\nUser: I added three items, then refreshed the page and they were all gone. It happens every time. I am on Chrome on my laptop. Before refreshing, the items showed fine and the counter said 3.',
    },
    turn: {
      heading: 'Your six steps',
      instructions:
        'Write: how to reproduce (start, steps, expected, actual), the smallest case, your hypothesis, the one-change test, the fix, and how you confirm it stays fixed.',
      placeholder: 'Reproduce · isolate · hypothesis · test · fix · confirm',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Data and API Lab practice. For the learner scenario, show an example GET request (placeholder URL and YOUR_API_KEY_PLACEHOLDER only, never a real key) and a JSON response with an array of a few items and at least one nested object, in code blocks. Then read the data in two or three sentences with one or two mistakes (a wrong count, a wrong field, a missed nested value, or ignoring a 429 or rate-limit header). Never point out the mistakes.',
      intro:
        'Ask for some data from an example API. The AI shows the request, the JSON and its reading of it, with mistakes. Then tell the Guide what the data really says.',
      starters: [
        'Get the three latest weather readings for my city.',
        'List the books in my reading app with their authors.',
        'Show the orders for one customer from an online shop API.',
      ],
      placeholder: 'Ask for some data from an example API…',
      offlineExample:
        '```http\nGET https://api.example-placeholder.com/v1/books?limit=3\nAuthorization: Bearer YOUR_API_KEY_PLACEHOLDER\n```\n\n```json\n{\n  "count": 3,\n  "books": [\n    { "title": "Dune", "author": { "name": "Frank Herbert" }, "pages": 412 },\n    { "title": "Emma", "author": { "name": "Jane Austen" }, "pages": 474 },\n    { "title": "Beloved", "author": { "name": "Toni Morrison" }, "pages": 324 }\n  ]\n}\n```\n\nThe API returned 2 books. Each book has an `author` field you can show directly as text, and Dune is the longest book.',
    },
    turn: {
      heading: 'Read the data yourself',
      instructions:
        'Say what the request asks for and what the JSON contains (fields, arrays, nested values). Correct each wrong statement in the AI’s reading, and note any problem with keys, access or rate limits.',
      placeholder: 'What the request asks · what the JSON holds · what the AI got wrong',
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
