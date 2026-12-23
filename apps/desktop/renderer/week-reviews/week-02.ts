import type { WeekReview } from './define.js';

export const WEEK_02_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Why you write it down',
      text: 'Under pressure, people skip checks they never decided on. A manifesto is one page of decisions you make while you are calm, for the moments when you are not.',
    },
    {
      day: 1,
      title: 'The six parts',
      text: 'My role, what I hand to the AI, what I keep for myself, my rules, what I do when things go wrong, and a promise to myself. The rules are the heart of the page.',
    },
    {
      day: 1,
      title: 'From wish to rule',
      text: 'A useful rule says **when** it applies, **what** you do, and how you **check** it. Give each rule one action, and avoid words such as "try to", "usually" and "properly".',
    },
    {
      day: 1,
      title: 'Five topics to cover',
      text: 'Context, small steps, checking claims, reviewing code, and secrets and private data. You choose the rules, but none of the five stays empty.',
    },
    {
      day: 1,
      title: 'The pressure test',
      text: 'Take a hard moment, find the rule that covers it, say what you would do, and look for the gap. A gap on paper is a good result, because you can still add the missing rule.',
    },
    {
      day: 1,
      title: 'Keep it alive',
      text: 'Save a version each time you change the page, with one line on what changed and why. When you break a rule, improve the check or change the rule.',
    },
  ],
  ideas: [
    'Decide while you are calm, and you will not have to decide under pressure.',
    'If you cannot break it, it is not a rule.',
    'One rule, one action.',
    'You can hand over the task, but not the responsibility.',
    'A gap found on paper is cheaper than a gap found at 11 at night.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'What is a manifesto in this lesson? Say it in one sentence.',
      answer:
        'One page, in your own words, with the decisions on how you will work with AI, made while you are calm for the moments when you are not.',
    },
    {
      day: 1,
      ask: 'Name the six parts of the page.',
      answer:
        'My role, what I hand to the AI, what I keep for myself, my rules, when things go wrong, and a promise to myself.',
    },
    {
      day: 1,
      ask: 'You need to decide how the main parts of your app fit together. Does this go on the "hand to the AI" list or the "keep for myself" list, and why?',
      answer:
        'Keep it for yourself. It needs your judgment and knowledge of your project that the AI does not have. You can still ask the AI for options.',
    },
    {
      day: 1,
      ask: 'Decode this rule: "When the AI uses a function I do not know, I look it up in the official docs. I broke it if my code has a function I never looked up." Which part is the when, the what and the check?',
      answer:
        'When: the AI uses a function I do not know. What: I look it up in the official docs. Check: my code has a function I never looked up.',
    },
    {
      day: 1,
      ask: 'Why do many good checks start with "I broke it if..."?',
      answer:
        'A sign that you broke a rule is often the easiest thing to spot. One clear case is enough to know.',
    },
    {
      day: 1,
      ask: 'Turn this wish into a rule with a check: "I\'ll explain clearly what I want."',
      answer:
        'For example: "Before I ask for code, I give one example of the result I want. I broke it if I asked for code without an example." Yours is good if it has a moment, one action and a check.',
    },
    {
      day: 1,
      ask: 'Which of the five topics does the question "When do I start a fresh chat?" belong to?',
      answer: 'Context, because it is about what the AI can see while it works.',
    },
    {
      day: 1,
      ask: 'You have a rule about what you never paste into a chat. What else should your rules on secrets answer?',
      answer: 'What you do if it happens anyway. A rule for the mistake helps you act at once.',
    },
    {
      day: 1,
      ask: 'In the pressure test, why do you say what you would do, and not only name the rule?',
      answer:
        'A concrete plan shows what it depends on. If it needs something that no rule makes sure of, you have found a gap.',
    },
    {
      day: 1,
      ask: 'Which rule in the sample page was still weak: "I won\'t accept code I can\'t explain" or "If a result looks too perfect, I\'ll test it harder"? Why?',
      answer:
        'The second one. It does not say what "too perfect" means or what "test it harder" asks you to do, so you cannot tell whether you kept it.',
    },
    {
      day: 1,
      ask: 'Why do you keep the older versions of your page?',
      answer:
        'They let you see how your thinking changed during the course, and which rules stayed true.',
    },
    {
      ask: 'Which of your own rules will be hardest to keep, and in what moment?',
      answer:
        'Your own answer. Name a real moment from your work, and check that the rule tells you what to do in it.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain why a written rule holds up better than a good intention' },
    { day: 1, text: 'Turn a vague wish into a rule with a when, a what and a check' },
    { day: 1, text: 'Name the five topics that my rules must cover' },
    { day: 1, text: 'Show my manifesto with all six parts and at least five rules' },
    { day: 1, text: 'Show the check for the rule I find hardest to keep' },
    { day: 1, text: 'Test one of my rules against a hard moment and say what I would do' },
    { day: 1, text: 'Show my saved first version in the Manifesto Editor' },
  ],
};
