import type { WeekReview } from './define.js';

export const WEEK_18_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'The anti-tangle checklist',
      text: 'Keep it short, and use it before a task, during it, and before you accept the result. It reminds you to pause at the right moment, but it is not a guarantee.',
    },
    {
      day: 1,
      title: 'Handoffs',
      text: 'A handoff passes on the real state of the work, not assumptions. It says what changed and why, which checks ran with exact results, what is still open, and the next smallest step.',
    },
    {
      day: 1,
      title: 'Living project notes',
      text: 'Update a note when a responsibility, a data flow or an important decision changes. Leave the others alone, and correct outdated guidance when you find it.',
    },
    {
      day: 1,
      title: 'The rescue packet',
      text: 'It shows the whole path of a rescue: symptom, known-good state, reproduction, facts and hypotheses, decision, checks, post-mortem and handoff.',
    },
    {
      day: 1,
      title: 'Honest labels',
      text: 'Call a practice rescue a simulation, and mark checks that did not run. Never invent a test result.',
    },
    {
      day: 1,
      title: 'Ready for hosting',
      text: 'Keep your project map, a known-good checkpoint and your open risks at hand. Shipping needs the same habits: clear scope, focused checks and a rollback plan.',
    },
  ],
  ideas: [
    'A checklist helps only if it is short enough to use.',
    'Hand over what is true, including what is not finished.',
    'If a check did not run, say so.',
    'Update the note that helps the next decision, and leave the rest.',
    'End each session with one small next step.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'The anti-tangle checklist has three parts. When do you use each one?',
      answer: 'Before a task, during the task, and before you accept the result.',
    },
    {
      day: 1,
      ask: 'Rewrite this vague checklist item so that it can be checked: "Make sure the code is good."',
      answer:
        'For example: "I have read the complete diff and can explain every changed file." A good item can be answered with yes or no.',
    },
    {
      day: 1,
      ask: 'A handoff says: `Settings tests: 8 ran, 7 passed, 1 failed (empty name).` Why is this better than "Tests are good"?',
      answer:
        'It says which tests ran, gives the exact result, and shows where work is left. "Tests are good" tells the next person nothing they can check.',
    },
    {
      day: 1,
      ask: 'Why should a handoff give the reason for a decision, and not only the decision?',
      answer:
        'The next session can then judge if the decision still makes sense, and will not undo it by mistake or start guessing.',
    },
    {
      day: 1,
      ask: 'A handoff ends with "Next step: finish the app." What is wrong with it?',
      answer:
        'It is too big and has no clear result. A next step should be one small task that can be finished and reviewed on its own.',
    },
    {
      day: 1,
      ask: 'After a small bug fix, no module, rule or decision has changed. Which project note do you update?',
      answer: 'Perhaps none. You change a note only when that helps someone make a later decision.',
    },
    {
      day: 1,
      ask: 'You saw one strange bug and do not know its cause yet. Why should you not write a permanent project rule about it now?',
      answer:
        'The evidence is too weak. A rule built on a guess can send all later work in the wrong direction.',
    },
    {
      day: 1,
      ask: 'You could not reproduce the bug. Can your rescue packet still be complete?',
      answer:
        'Yes, if it says clearly that you could not reproduce it. The packet must be honest, not perfect.',
    },
    {
      day: 1,
      ask: 'Your packet says: "The fault first appeared after the menu change" and "The menu change caused the fault." Which sentence needs more evidence?',
      answer:
        'The second one. The first can be an observed fact; the second is a hypothesis until a check confirms it.',
    },
    {
      day: 1,
      ask: 'Which two things make up the milestone of this week?',
      answer:
        'A completed rescue mission, which may be a clearly labeled simulation, and a personal anti-tangle checklist in your project rules or notes.',
    },
    {
      day: 1,
      ask: 'You move on from building to hosting. Which three things from your project do you keep at hand?',
      answer: 'Your project map, your known-good checkpoint and your notes on open risks.',
    },
    {
      ask: 'Which item on your checklist do you skip most easily, and what will help you to do it?',
      answer:
        'Your own answer. Be specific, for example a fixed moment for reading the diff before each commit.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my personal anti-tangle checklist' },
    { day: 1, text: 'Point to the pause signal and the diff review on my checklist' },
    { day: 1, text: 'Show my rescue packet with facts and hypotheses kept apart' },
    { day: 1, text: 'Show that my practice rescue is labeled as a simulation' },
    { day: 1, text: 'Show my handoff, with checks that did not run marked as not run' },
    { day: 1, text: 'Name one next task that is small enough to review on its own' },
    { day: 1, text: 'Explain which project note I would update after the rescue, or why none' },
  ],
};
