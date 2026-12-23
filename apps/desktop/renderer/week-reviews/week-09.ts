import type { WeekReview } from './define.js';

export const WEEK_09_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Interview the AI',
      text: 'Let the AI ask you one focused question at a time before it plans anything. Answer, allow "unknown", and label facts, assumptions and open questions. Then correct its summary, so you stay in control.',
    },
    {
      day: 2,
      title: 'Assembling your Spec Pack',
      text: 'The PRD, user flow, data model, architecture, wireframes and feature list must tell one story. A critic review finds gaps and contradictions; you accept, revise or reject each point, with a reason.',
    },
    {
      day: 3,
      title: 'The anatomy of a prompt',
      text: 'A strong prompt combines these parts: role/goal; relevant context; scoped task; constraints; examples; acceptance criteria; output format. You do not need every part every time, but missing context, scope or acceptance criteria often leads to vague or risky output.',
    },
    {
      day: 4,
      title: 'Core techniques',
      text: 'Plan first. Work in small slices. Show exact evidence. Give examples. Ask for options with trade-offs. Ask the AI to explain its work. Switch it into a reviewer role. Replace vague adjectives with limits you can check.',
    },
    {
      day: 5,
      title: 'Reusable templates',
      text: 'Six starting points: feature, bug report, refactor, code review, beginner explanation and defensive security review. Adapt each one: fill in real context, remove what does not apply and update the acceptance criteria.',
    },
    {
      day: 6,
      title: 'The Prompt Gauntlet',
      text: 'The same feature request gives very different results depending on the prompt. Compare results on correctness, maintainability and fit with the codebase. Even the best prompt can give wrong code, so you still review it.',
    },
  ],
  ideas: [
    'Let the AI ask before it answers.',
    'Give context, scope and a definition of done.',
    'One small slice at a time.',
    'Adapt a template; never paste it blindly.',
    'Take out secrets and private data before you share.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Why let the AI interview you before you ask it for a plan?',
      answer:
        'It brings out missing context. Without it, the AI fills the gaps with its own guesses and you get a plan for a product you did not describe.',
    },
    {
      day: 2,
      ask: "Two parts of your Spec Pack disagree. What do you do with the AI's suggested fix?",
      answer:
        'Decide yourself: accept, revise or reject it, and write down why. Do not let the AI rewrite the plan silently.',
    },
    {
      day: 3,
      ask: 'Name four parts of a strong prompt. Which one tells you when the work is done?',
      answer:
        'Any four of: role/goal, context, scoped task, constraints, examples, acceptance criteria, output format. The acceptance criteria tell you when it is done.',
    },
    {
      day: 4,
      ask: 'Turn "make it fast and clean" into something you can check.',
      answer:
        'For example: "The list shows within one second with 200 items, and no new libraries are added." Any limit you can measure or see counts.',
    },
    {
      day: 5,
      ask: 'What must you do to a template before you use it?',
      answer:
        'Fill in the real context, remove the parts that do not apply, update the acceptance criteria, and replace secrets or private data with placeholders.',
    },
    {
      day: 6,
      ask: 'An excellent prompt gives you tidy code. Name two things you still check.',
      answer:
        'Any two of: it is correct, including odd cases; it is easy to maintain; it fits the existing code; it did not add anything you did not ask for.',
    },
    {
      day: 1,
      ask: 'When should the AI stop its interview, and what should it give you then?',
      answer:
        'When it has enough information for the goal you stated. Then it gives you a summary with confirmed facts, assumptions and open questions, for you to correct.',
    },
    {
      day: 2,
      ask: 'How do you trace one goal through a Spec Pack?',
      answer:
        'Follow it from the PRD to the user flow, the wireframe, the feature list, the data fields and the architecture. If a link is missing or disagrees, write it down as a finding.',
    },
    {
      day: 3,
      ask: 'What is the difference between a constraint and an acceptance criterion in a prompt?',
      answer:
        'A constraint limits how the work is done, such as "do not touch `app.js`". An acceptance criterion says what must be true at the end, such as "the help text appears below the field".',
    },
    {
      day: 3,
      ask: 'A prompt begins "You are the best engineer in the world" and then says only "fix my app". Why does the role not save it?',
      answer:
        'A role only guides the point of view and tone. It cannot replace the missing context, the clear task and the acceptance criteria.',
    },
    {
      day: 4,
      ask: 'The AI explains its change and says that nothing can break. How do you use this explanation?',
      answer:
        'As help for your review, not as proof. Compare it with the real diff, the behavior of the app and your acceptance criteria.',
    },
    {
      day: 5,
      ask: 'You use the security review template on a project. Which limits must the prompt state?',
      answer:
        'It covers only code you own or have permission to review. Its purpose is defense: find problems, fix them and verify the fixes safely, with no attack instructions and no systems of other people.',
    },
    {
      day: 6,
      ask: 'Why do all five prompts in the Prompt Gauntlet ask for the same feature in the same project?',
      answer:
        'Because only the prompt changes, you can trace differences in the results to what each prompt said or left out.',
    },
    {
      day: 6,
      ask: 'Your score note says: "Fit 2/2, looks good." Rewrite it so that it gives evidence.',
      answer:
        'For example: "Fit 2/2: it edits `app.js`, reuses the `.card` class and adds no library." Any note that points to a file, a rule or a check counts.',
    },
    {
      ask: 'Look at the last request you sent to an AI. Which part of a strong prompt was missing, and what did the AI have to guess?',
      answer:
        'Your own answer. Rewrite that request with the missing part, and keep the better version.',
    },
  ],
  checks: [
    { day: 1, text: 'Run an interview with one question at a time and correct the summary' },
    { day: 2, text: 'Find a contradiction between two parts of a Spec Pack' },
    { day: 3, text: 'Write a prompt with context, scope, constraints and acceptance criteria' },
    { day: 4, text: 'Ask for a plan before any code, then approve one small slice' },
    { day: 5, text: 'Pick the right template for a feature, a bug or a review' },
    { day: 6, text: 'Judge two AI results by evidence instead of by looks' },
    { day: 2, text: 'Show my Spec Pack review, with a decision and a reason for every finding' },
    { day: 4, text: 'Rewrite a vague request so that it holds a limit I can check' },
    { day: 5, text: 'Show my prompt library with its six templates' },
  ],
};
