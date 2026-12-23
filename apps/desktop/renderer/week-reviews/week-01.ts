import type { WeekReview } from './define.js';

export const WEEK_01_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'How AI works',
      text: "The AI predicts likely text from the context it can see. It doesn't know your project unless you put it on the desk, and it forgets between chats. Think: fast, literal junior developer.",
    },
    {
      day: 2,
      title: 'The Magic Wand Fallacy',
      text: 'Vague, huge requests produce demos with fake data, no error handling and hidden assumptions. A senior developer asks Who / What / Data / Rules / Failure / Scope first, and builds a thin "walking skeleton" before anything big.',
    },
    {
      day: 3,
      title: 'Strengths and weaknesses',
      text: 'Strong on well-worn patterns (boilerplate, explaining, tests, refactoring, well-described bugs). Weak where it needs hidden info or judgment (your rules, large codebases, long memory, security, architecture, saying "I don\'t know").',
    },
    {
      day: 4,
      title: 'Hallucinations',
      text: 'Confident, fluent, false output: invented functions, fake packages, outdated APIs, wrong explanations, false claims about its own work. Defense: run it, read the docs, verify packages, test claims.',
    },
    {
      day: 5,
      title: 'The Director mindset',
      text: 'You wear three hats (product owner, architect, reviewer). Review every change, apply the comprehension test, and use the AI as a tutor.',
    },
    {
      day: 6,
      title: 'Assumption Hunter',
      text: 'Every vague prompt hides dozens of silent decisions. Finding them (using the category checklist) shows you what to specify.',
    },
  ],
  ideas: [
    'Context is everything the AI can see, and nothing else exists for it.',
    'Vague in, generic out.',
    "Confident doesn't mean correct.",
    'Small steps, always working.',
    'You are the director.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Explain in two sentences how an AI coding tool decides what code to write.',
      answer:
        'It predicts the most likely useful continuation based on the text (context) in front of it, drawing on patterns from its training.',
    },
    {
      day: 1,
      ask: 'What is the context window, and why does it matter in a long conversation?',
      answer:
        "It's the maximum text the AI can hold at once; as a chat gets long, early details fade or get dropped, so earlier rules may be forgotten.",
    },
    {
      day: 2,
      ask: 'Why do vague prompts lead to generic apps?',
      answer: 'Missing details are filled with the most common choices, which are generic.',
    },
    {
      day: 2,
      ask: 'List the six question groups a senior developer asks before building.',
      answer: 'Who, What, Data, Rules, Failure, Scope.',
    },
    {
      day: 2,
      ask: "What's a walking skeleton? Give an example for a project of your own.",
      answer:
        'A thin end-to-end version that actually works, e.g., "add a habit, mark it done today, see the streak. Not included: accounts, reminders."',
    },
    {
      day: 3,
      ask: 'State the rule that predicts what AI is good or bad at.',
      answer: 'Strong on well-worn patterns; weak where it needs unseen information or judgment.',
    },
    {
      day: 3,
      ask: 'Give two reasons AI is weak at security.',
      answer:
        "Insecure code is common in training data, and security requires reasoning about attackers, which pattern-matching doesn't provide. Also, it can't see your whole system.",
    },
    {
      day: 4,
      ask: 'Why does an AI "hallucinate" instead of admitting it doesn\'t know?',
      answer:
        'Its default behavior is generating the most likely continuation; a confident guess fits that better than refusing.',
    },
    {
      day: 4,
      ask: 'Name three types of hallucination and a way to catch each.',
      answer:
        'E.g., invented method → run it and see "is not a function"; fake package → look it up on the registry; outdated API → check the docs for your version; wrong explanation → test the claim; false claim of work done → run it yourself.',
    },
    {
      day: 4,
      ask: 'Why is a hallucinated package name a security threat?',
      answer:
        'Attackers can publish malware under names AI tools commonly invent, and people who install blindly get compromised.',
    },
    {
      day: 5,
      ask: 'What are the three hats of the director mindset?',
      answer: 'Product owner, architect, reviewer.',
    },
    {
      day: 5,
      ask: 'What is the comprehension test?',
      answer: 'Can you explain what the change does and what would break if it were removed?',
    },
    {
      day: 5,
      ask: 'Decode: `ReferenceError: total is not defined at cart.js:8:15`. What does it tell you?',
      answer: 'A variable named `total` is used before it exists, in `cart.js` line 8, column 15.',
    },
    {
      day: 6,
      ask: 'Name three categories from the Assumption Hunter checklist and one assumption in each from your baseline app.',
      answer: 'Your own answer, from your table.',
    },
    {
      ask: 'Which of the Seven Principles do you find hardest to follow so far, and why?',
      answer: 'Your own answer, so be honest; it tells you where to focus.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain how AI coding tools work in two sentences' },
    { day: 1, text: 'Explain context and the context window with an analogy' },
    { day: 3, text: 'Name three strengths and three weaknesses, and why' },
    { day: 4, text: 'Spot an invented function or fake package' },
    { day: 5, text: 'Run the review routine on AI-written code' },
    { day: 5, text: 'Decode a basic error message' },
    { day: 6, text: 'Find assumptions in a vague AI-built app' },
    { day: 6, text: 'Show my saved baseline app with its table of 10+ assumptions' },
    { day: 6, text: 'Show my improved prompt and its result, both saved' },
    { day: 4, text: 'Show the Hallucination Log I started' },
  ],
};
