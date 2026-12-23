import type { WeekReview } from './define.js';

export const WEEK_22_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'A scope you can finish',
      text: 'Choose one useful problem and a small set of user journeys. Write a one-page brief, set a time budget, and decide on a smaller fallback version.',
    },
    {
      day: 1,
      title: 'The course loop',
      text: 'State one goal, review the plan, make a small change, read the full diff, run focused checks, and save a known-good state. Then update the handoff and begin the next task.',
    },
    {
      day: 1,
      title: 'One complete journey',
      text: 'Finish one path from start to end before you add features. It includes clear validation, loading, empty and error states, and it shows each user only the data they may see.',
    },
    {
      day: 1,
      title: 'Quality and security',
      text: 'Think about input checks, access, secrets, packages, limits and logs while you build. Report exactly which checks ran. A passing check is evidence only for what it covers.',
    },
    {
      day: 1,
      title: 'A truthful status',
      text: 'Choose one: ready for a limited preview, ready for public launch, or not ready to launch. The status must match what was really configured and checked.',
    },
    {
      day: 1,
      title: 'Baseline and reflection',
      text: 'Repeat the baseline challenge and compare both results. Look at your context, assumptions, checks and judgment, not only at the amount of code.',
    },
  ],
  ideas: [
    'Finish one journey before you start the next feature.',
    'Plan, build small, read, check, save.',
    'A check proves only what it checks.',
    'Let your status match your evidence.',
    'The AI can write the code, but you stay responsible for it.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'Name five parts of the one-page brief for a capstone.',
      answer:
        'Any five of: problem and audience, primary user journey, must-have behavior, what is out of scope, the data it needs, external services and why, known risks and constraints, and the evidence that will show it works.',
    },
    {
      day: 1,
      ask: 'Your idea has nine features, and you have ten hours. How do you decide what stays?',
      answer:
        'Choose one core user journey and keep only what it needs. Write everything else under "out of scope".',
    },
    {
      day: 1,
      ask: 'Which four things do you agree on with the AI before it starts the first small task?',
      answer: 'The files, the interfaces, the checks, and the stop conditions.',
    },
    {
      day: 1,
      ask: 'The AI writes "All checks passed" but shows no output. What do you do before you save the change?',
      answer:
        'Read the full diff, run the checks yourself, and look at the exact results. The sentence alone is not evidence.',
    },
    {
      day: 1,
      ask: 'What would a complete journey in a small planning app look like, with one thing that can go wrong?',
      answer:
        'For example: create a plan, save it and open it again. If the save fails, the user sees a helpful message.',
    },
    {
      day: 1,
      ask: 'How can you test safely that users see only the data they are allowed to see?',
      answer:
        'Use two test accounts with invented data. Sign in with one account, and try to open the data of the other. The app should refuse.',
    },
    {
      day: 1,
      ask: 'Your check report says: `lint: passed, types: passed, tests: not run`. What may you claim?',
      answer:
        'Only that the lint and type checks passed. You have no test evidence that the features behave correctly.',
    },
    {
      day: 1,
      ask: 'When may you write "ready for public launch"?',
      answer:
        'Only when the required checks and responsibilities have evidence and owners. If important points are unknown, the public launch has to wait.',
    },
    {
      day: 1,
      ask: 'Your capstone runs only on your own computer. Can it still be a success?',
      answer:
        'Yes. A local prototype can be a good capstone if it does what you planned and you describe its status truthfully.',
    },
    {
      day: 1,
      ask: 'What does the comparison with your baseline tell you that counting lines of code does not?',
      answer:
        'It shows how your process and judgment changed: the context you gave, the assumptions you noticed, what you verified, and how correct and easy to maintain the result is.',
    },
    {
      day: 1,
      ask: 'In the final self-assessment you mark one skill as "not yet". What do you do with that result?',
      answer:
        'Use it to choose what to learn next. It is no reason to hide the gap or to claim more than you can show.',
    },
    {
      ask: 'Which practice from this course has changed your way of working the most? Give one concrete example.',
      answer:
        'Your own answer. A good example names what you did before, what you do now, and what it helped you find or avoid.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my brief with one core journey, what is out of scope and a fallback' },
    {
      day: 1,
      text: 'Show my plan for one small task, with acceptance criteria and stop conditions',
    },
    { day: 1, text: 'Explain the core journey in a few steps, with one failure and its message' },
    { day: 1, text: 'Show my check notes, with checks I ran kept apart from planned ones' },
    { day: 1, text: 'Name my launch status, the evidence for it and the open risks' },
    { day: 1, text: 'Compare my baseline with my capstone, using concrete examples' },
    { day: 1, text: 'Explain what I built, what I verified and what is still unknown' },
  ],
};
