import type { WeekReview } from './define.js';

export const WEEK_11_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'The build loop',
      text: 'Pick one small slice, ask for a plan, adjust and approve it, build only that slice, run the app, read the diff, give feedback or accept, and commit. Then repeat. You decide when a slice is done.',
    },
    {
      day: 2,
      title: 'Commits and branches',
      text: 'A commit is a save point for a small change that works. Look at the status and the diff before each one. A branch keeps a risky experiment away from your stable work, but it does not replace a backup or a review.',
    },
    {
      day: 3,
      title: 'Fresh sessions and handoffs',
      text: 'When a chat gets long or confused, start a new one with a handoff note: completed work, current state, decisions, next steps and known issues. Agree on the checks before the code. Tests help you catch regressions, but they do not prove that everything is right.',
    },
    {
      day: 4,
      title: 'Getting unstuck',
      text: 'Use separate modes to plan, build and review, and get a second opinion when a problem is unclear. Make a small edit by hand when you understand the fix. Set a time limit, and change your approach when it ends.',
    },
    {
      day: 5,
      title: 'The Version 0.1 milestone',
      text: 'Start from a state you trust, with one limited feature and clear acceptance criteria. Commit after each step and record your evidence. If a step fails, stop, go back to the last good checkpoint and try something smaller.',
    },
    {
      day: 6,
      title: 'Testing an AI change',
      text: 'Write down what should happen, record a baseline, and watch the new test fail before the AI builds the feature. Afterwards, compare the test count and read the test files in the diff. Turn each bug you find into a regression test.',
    },
  ],
  ideas: [
    'One small slice at a time.',
    'A confident answer is not proof.',
    'Save a working state before you try something risky.',
    'When you are stuck, change the approach, not only the prompt.',
    'Check the tests as carefully as the code.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'The AI has sent you a plan. What do you do before it writes any code?',
      answer:
        'Read the plan, correct wrong assumptions and take out everything that is not part of the slice. Then approve it.',
    },
    {
      day: 1,
      ask: 'The AI writes "This should work." How do you treat this sentence?',
      answer: 'As a suggestion. It becomes more than that when you run the app and read the diff.',
    },
    {
      day: 1,
      ask: 'Turn this into precise feedback: "The empty list is broken."',
      answer:
        'For example: "When the list is empty, I see a blank area. I expected the text \'No tasks yet\'. Please change only that." It names what happens, what you expected and the smallest fix.',
    },
    {
      day: 2,
      ask: 'What is wrong with the commit message `updates`?',
      answer:
        'It does not say what changed. A useful message does, such as `Add message for empty list`.',
    },
    {
      day: 2,
      ask: 'Why is a destructive reset a poor way to undo a mistake?',
      answer:
        'It can throw away work and hide what happened, which makes recovery harder. It is safer to make a small corrective change, or to leave the experiment on its branch.',
    },
    {
      day: 3,
      ask: 'Why do you start a new session with a handoff note, and not with the whole old chat?',
      answer:
        'The note holds only the facts and decisions that are true now. The old chat would bring back outdated instructions and mixed topics.',
    },
    {
      day: 3,
      ask: 'Decode this line from a handoff note: "The total is wrong after a book is removed." Which section does it belong in?',
      answer: 'Known issues, because it names a problem that is already found but not yet fixed.',
    },
    {
      day: 3,
      ask: 'Your project has no test framework. How can you still ask for tests first?',
      answer:
        'Ask for two or three small checks in plain words. Each one has a starting state, an action, an expected result and a way to see it.',
    },
    {
      day: 4,
      ask: 'Two AI assistants give you different advice. What helps you choose?',
      answer:
        'A clear goal that you can check. Compare each answer with it and with the evidence you have, not with how sure the answer sounds.',
    },
    {
      day: 4,
      ask: 'A fix looks like one line, but you do not understand the code around it. Do you edit it by hand?',
      answer:
        'Not yet. Ask for an explanation or gather evidence first. Editing by hand is for small changes that you understand.',
    },
    {
      day: 5,
      ask: 'What does a successful commit not prove?',
      answer:
        'That the work is correct, complete or secure. It only saves a point that you can come back to.',
    },
    {
      day: 5,
      ask: 'Improve this acceptance criterion: "The Git history is clean."',
      answer:
        'For example: "Each commit holds one step, and its message says what the step is for." Now anyone can check it.',
    },
    {
      day: 6,
      ask: 'Decode: the baseline was `24 passed`. You added one test, and the new report says only `24 passed`. What does this tell you?',
      answer:
        'You expected 25, so one test was removed or does not run. Find out which one before you accept the change.',
    },
    {
      day: 6,
      ask: 'A user finds a bug in your app. What do you write before you fix it?',
      answer:
        'A test that shows the bug and fails. After the fix it passes, and it stays as a regression test so the bug cannot return unnoticed.',
    },
    {
      ask: 'Which step of the build loop do you tend to rush?',
      answer:
        'Your own answer. Slow down at that step in your next slice, because that is where mistakes can slip through.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain the steps of the build loop in order' },
    { day: 1, text: 'Write a request for a plan that covers one small slice' },
    { day: 2, text: 'Write a commit message that says what one change does' },
    { day: 2, text: 'Show my branch plan with a safe way back to the stable work' },
    { day: 3, text: 'Show my handoff note with its five sections' },
    { day: 3, text: 'Show my three checks, with one that protects what already works' },
    { day: 4, text: 'Explain why two AIs that agree are not proof' },
    { day: 5, text: 'Show my project rules file and my progress file for Version 0.1' },
    { day: 6, text: 'Explain what I record before an AI changes working code' },
    { day: 6, text: 'Name three signs in a diff that a test was weakened' },
  ],
};
