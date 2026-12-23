import type { WeekReview } from './define.js';

export const WEEK_05_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Git as an undo button',
      text: 'A repository tracks history. Inspect with `git status` and `git diff` before committing. Make small commits with clear messages, use branches for experiments, and prefer safe undo like `git revert`. Commits help, but they are **not** backups.',
    },
    {
      day: 2,
      title: 'Debugging fundamentals',
      text: 'Start with a symptom, compare expected vs actual behavior, read the exact error message and stack trace, use safe console/log evidence, and build a minimal repeatable reproduction.',
    },
    {
      day: 3,
      title: 'Scientific debugging',
      text: 'Move from evidence to a careful loop: reproduce, isolate, hypothesize, test, fix, and confirm (one change at a time).',
    },
    {
      day: 4,
      title: 'Data and storage',
      text: 'Structured data (like JSON-like records) has fields and types; storing and reading data is different from hard-coding it in the UI. Keep examples local and fake.',
    },
    {
      day: 5,
      title: 'APIs and requests',
      text: 'An API is an interface for asking a system for data or actions. Requests and responses have parts you can describe, but in this exercise any API use is **illustrative only** (no real calls).',
    },
    {
      day: 6,
      title: 'Dependencies and package choices',
      text: 'A dependency adds code you did not write. Before adding one, check whether built-in tools are enough, what maintenance/risk it brings, and how to verify it. Avoid installing anything you do not truly need.',
    },
  ],
  ideas: [
    '**Inspect before you record:** read diffs and errors before committing or "fixing."',
    '**Change one thing at a time:** small steps make bugs and history easier to understand.',
    '**Separate real from illustrative:** placeholder data and pretend requests are fine; real keys and live calls are not.',
    '**Explain your choices:** file roles, data flow, and dependency decisions should be understandable to someone else.',
    '**Prove the fix:** a bug is gone only when the same steps work and nothing nearby broke.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Which two Git commands show you what changed before you commit, and what does each show?',
      answer:
        '`git status` shows which files are changed, staged or untracked. `git diff` shows the exact unstaged lines (`git diff --staged` shows what is staged).',
    },
    {
      day: 2,
      ask: 'A button does nothing when you click it. What do you write down before you change any code?',
      answer:
        'The symptom, what you expected, what happened instead, the exact error message, and the steps that make it happen again.',
    },
    {
      day: 3,
      ask: 'Why do you change only one thing at a time while you test a fix?',
      answer:
        'If you change several things and the bug goes away, you do not know which change fixed it, or whether another one added a new problem.',
    },
    {
      day: 4,
      ask: 'A habit is saved as `{ "id": 1, "title": "Read", "done": false }`. Name each field and its type.',
      answer: '`id` is a number, `title` is text, and `done` is true/false.',
    },
    {
      day: 5,
      ask: 'What is an API, in one sentence, and what are the two halves of using one?',
      answer:
        'An interface for asking another system for data or actions. You send a request and get back a response.',
    },
    {
      day: 6,
      ask: 'Name three things to check before you add a package.',
      answer:
        'Whether built-in tools are already enough, whether the package is real and maintained, and what risk or upkeep it adds.',
    },
    {
      day: 1,
      ask: '`git status` lists `notes.txt` as untracked. What does that mean?',
      answer:
        'Git sees the file but is not tracking it yet, so no commit holds it. `git add notes.txt` stages it for the next commit.',
    },
    {
      day: 1,
      ask: 'Name three things to check before you run `git push`.',
      answer:
        'Which commits you are about to send, that they hold no secrets or private data, and that the remote address is the right one.',
    },
    {
      day: 2,
      ask: 'The error points to line 12, but line 12 looks correct. Where do you look next, and why?',
      answer:
        'Look at the code that ran earlier, and follow the stack trace to the function that made the call. The error shows where the program noticed the problem, and the cause may come before it.',
    },
    {
      day: 3,
      ask: 'You test your hypothesis, and the bug is still there. What have you gained, and what do you do next?',
      answer:
        'You have evidence against that cause. Undo the change, write a new hypothesis from the clues you have, and test again with one change.',
    },
    {
      day: 3,
      ask: 'While you fix a bug, you see untidy code next to it. Why do you leave it alone for now?',
      answer:
        'A small fix is easier to understand and review, and less likely to create new bugs. Tidy the code later, as a separate change.',
    },
    {
      day: 4,
      ask: 'In `{ "id": 1003, "habit_id": 102, "completed": false }`, what is `habit_id` for?',
      answer:
        'It links this check-in to the habit whose `id` is 102. That way the name of the habit does not have to be copied into every check-in.',
    },
    {
      day: 5,
      ask: 'An API accepts your key but answers `403 Forbidden`. What is the likely reason, and what do you ask for?',
      answer:
        'The key probably lacks the permission for this action. Ask for only the access the task needs, not for full rights.',
    },
    {
      day: 6,
      ask: 'A teammate repairs a bug by editing a file inside `node_modules/`. Why will this cause trouble?',
      answer:
        'The next install can overwrite the edit. It is also not recorded in `package.json` or the lockfile, so other people never get it.',
    },
    {
      ask: 'Which of the six debugging steps do you skip most often, and what happens when you do?',
      answer:
        'Your own answer. Think of a real bug, and decide what you will do differently next time.',
    },
  ],
  checks: [
    {
      day: 1,
      text: 'Read `git status` and `git diff`, then make a small commit with a clear message',
    },
    { day: 1, text: 'Undo a change safely with `git revert`' },
    { day: 2, text: 'Write a bug down as symptom, expected, actual and steps' },
    { day: 3, text: 'Confirm a fix by repeating the same steps' },
    { day: 4, text: 'Describe the fields and types in a small JSON record' },
    { day: 5, text: 'Describe a request and its response without sending one' },
    { day: 6, text: 'Decide against a package and say why' },
    { day: 2, text: 'Show my bug evidence report with the shortest steps that trigger the bug' },
    { day: 3, text: 'Write a testable hypothesis with one change and the result I expect' },
    { day: 4, text: 'Show my new check-in, written as a JSON object and as a table row' },
  ],
};
