import type { WeekReview } from './define.js';

export const WEEK_10_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Prompt library and project rules',
      text: 'A prompt library holds templates that you adapt to each task and never paste blindly. A project rules file tells the AI about your goals, stack, conventions, limits and checks. Keep the rules short and current, and keep secrets out of both.',
    },
    {
      day: 2,
      title: 'Safe agent permissions',
      text: 'An agent can run commands and change files on your computer. Start with "ask every time", stay in the project folder, and commit your own work first. Before you approve, ask: where, what, can I undo it, and did I ask for this?',
    },
    {
      day: 3,
      title: 'Formatter, linter, type checker',
      text: 'A formatter fixes the layout, a linter flags likely mistakes, and a type checker finds values that do not fit. Run all three before you review. Do not accept a "fix" that only hides the message.',
    },
    {
      day: 4,
      title: 'Reviewing AI changes',
      text: 'Start from the request, then read every changed file and ask why each part is there. Removed tests, validation, error handling and access checks are the biggest risk. Then approve, request changes or start over.',
    },
    {
      day: 5,
      title: 'Real automated tests',
      text: 'A test runner finds your tests, runs them and reports what passed and failed. Write each test as arrange, act, assert, and include the edges of a rule. Break the code on purpose once to see that the test can fail.',
    },
  ],
  ideas: [
    'An agent runs commands on your computer, so the decision is yours.',
    'Commit before the agent runs.',
    'Fix the cause, do not silence the alarm.',
    'Look hardest at what was removed.',
    'A test that can never fail proves nothing.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Your project rules file is complete and up to date. Why do you still review what the AI writes?',
      answer:
        'The rules guide the AI, but they do not make its output correct. You still have to compare the result with the real code and with what you asked for.',
    },
    {
      day: 1,
      ask: 'A request fails with your real API key. How do you describe the problem to an AI without sharing the key?',
      answer:
        'Write a placeholder such as `<API_KEY>` and describe the state: "The key is set, but the request returns 401."',
    },
    {
      day: 2,
      ask: 'Why is a wrong command from an agent riskier than a wrong command in a chat?',
      answer:
        'A chat only writes text, and you can ignore it. An agent can run the command itself, so the damage may already be done.',
    },
    {
      day: 2,
      ask: 'Decode: an agent proposes `git config --global user.name "agent"`. What does `--global` tell you?',
      answer:
        'The change would affect all your projects on this computer, not only this one. It reaches outside the project, so refuse it.',
    },
    {
      day: 2,
      ask: 'An agent wants to run `git clean -fd`, which deletes files that Git does not track. What safer step can you ask for?',
      answer:
        'Ask for `git stash -u`, which puts changes and new files aside so you can get them back. Or look at `git status` and decide file by file.',
    },
    {
      day: 3,
      ask: 'Code passes the formatter, the linter and the type checker. Why can it still be wrong?',
      answer:
        'The tools do not know what you meant. Code can be tidy and have fitting types, and still do the wrong thing.',
    },
    {
      day: 3,
      ask: "Decode: `src/save.ts:11:5 - error TS2322: Type 'string | undefined' is not assignable to type 'string'.` What is the problem?",
      answer:
        'In `src/save.ts`, on line 11, a value may be missing (`undefined`), but the code needs text there every time.',
    },
    {
      day: 3,
      ask: 'What is the difference between `prettier --write` and `prettier --check`?',
      answer:
        '`--write` changes your files to the standard layout. `--check` only reports which files do not have it.',
    },
    {
      day: 4,
      ask: 'What do you write down before you open a diff?',
      answer:
        'What you asked for, which files you expect to change, and how you will know that it works.',
    },
    {
      day: 4,
      ask: "Decode: in a diff, `it('refuses a past date')` has become `it.skip('refuses a past date')`. What does this change do?",
      answer:
        'The test no longer runs, so nothing checks that rule now. Ask for the test back, unless there is a reason you agree with.',
    },
    {
      day: 4,
      ask: 'A change adds one line to a configuration file. Why do you read that file too?',
      answer:
        'Small changes there can matter a lot. One line can turn off a rule or a check for the whole project.',
    },
    {
      day: 5,
      ask: 'What does a test runner do?',
      answer: 'It finds the test files, runs the tests, and reports which passed and which failed.',
    },
    {
      day: 5,
      ask: 'Decode: a failing test shows `Expected 12` and `Received 15`. What happened?',
      answer:
        'The test wanted 12, but the code gave 15. Find out if the code or the expectation is wrong.',
    },
    {
      day: 5,
      ask: 'A test fails after an AI change, and the AI offers to change the expected value. When is that right?',
      answer:
        'Only if you have decided that the old expectation was wrong. Otherwise the change broke something, and the code must be fixed.',
    },
    {
      ask: 'Which permission rule matters most for an agent in your own project?',
      answer:
        'Your own answer. A good rule names a command, a folder or a file, so that everyone can see when it is broken.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my prompt library with at least five entries' },
    { day: 1, text: 'Show my rules file for one specific project' },
    { day: 2, text: 'Explain what I check before I approve a command' },
    { day: 2, text: 'Show my agent permissions section with at least five rules' },
    { day: 3, text: 'Explain what a formatter, a linter and a type checker each find' },
    { day: 3, text: 'Write a request to fix a failed check that forbids shortcuts' },
    { day: 4, text: 'Write a review comment with the place, the problem and the change I want' },
    { day: 4, text: 'Explain when I approve, request changes or start over' },
    { day: 5, text: 'Show my test file with normal cases and edge cases' },
    { day: 5, text: 'Explain a failing test from its name, its values and its line number' },
  ],
};
