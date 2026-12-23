import type { WeekReview } from './define.js';

export const WEEK_17_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Why projects tangle',
      text: 'Limited context, missing rules and stacked patches make a project hard to understand. When the same bug keeps returning, pause and ask for a diagnosis before any new edit.',
    },
    {
      day: 2,
      title: 'Rules and a map',
      text: 'A short architecture note says what each module owns. Project rules hold lasting conventions, the decision log holds reasons, and the task prompt holds the one change you want now.',
    },
    {
      day: 3,
      title: 'Small, testable changes',
      text: 'Give each change one clear purpose, follow a nearby pattern, and say what must stay the same. Read the whole diff, and report only the checks that really ran.',
    },
    {
      day: 4,
      title: 'Stop, compare, decide',
      text: 'Protect uncommitted work, then compare the current state with a known-good one. Revert a small, clear mistake; repair when evidence supports the cause; otherwise keep investigating.',
    },
    {
      day: 5,
      title: 'Find the root cause',
      text: 'Reproduce the bug, keep facts apart from hypotheses, and pick one small check that tells the causes apart. Then fix one cause and add a test that failed before the fix.',
    },
    {
      day: 6,
      title: 'The rescue mission',
      text: 'Pause, compare, reproduce, diagnose, choose, verify, clean up, and write a post-mortem. The post-mortem improves the process and blames nobody.',
    },
  ],
  ideas: [
    'When fixes pile up, stop fixing and start looking.',
    'A guess stays a guess until a check supports it.',
    'One change, one purpose, one clear way to check it.',
    'Protect your work before you try to rescue it.',
    'If a rule matters, write it down where the AI can see it.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Your project shows several signs of a tangle. Why is a complete rewrite not the right first step?',
      answer:
        'The signs are warnings, not proof that the project is beyond repair. First record the evidence and take one small step to understand the problem.',
    },
    {
      day: 1,
      ask: 'A server sends the same reminder twice. A quick fix adds a duplicate check in the browser. Why will this probably not help?',
      answer:
        'The sending happens on the server, so a check in the browser does not control it. The patch is in the wrong place.',
    },
    {
      day: 2,
      ask: 'Why should an architecture note stay short instead of describing all the code?',
      answer:
        'It is a map of the main parts and what each one owns. A short note is easier to read and to keep up to date, and an outdated note confuses people.',
    },
    {
      day: 2,
      ask: 'Decode this line from a decision log: `Review when: reminder volume changes.`',
      answer:
        'It names the condition for looking at the decision again. Until the number of reminders changes, the team keeps its choice.',
    },
    {
      day: 2,
      ask: 'Which kinds of information must never go into project notes?',
      answer: 'Credentials, private customer data and sensitive operational details.',
    },
    {
      day: 3,
      ask: 'Why should acceptance criteria also name something that must not change?',
      answer:
        'A change can do what you asked and still break something else. Naming what must stay the same makes such damage easy to notice.',
    },
    {
      day: 3,
      ask: 'The AI ends its report with `Checks: everything should be fine.` What is missing?',
      answer:
        'Which checks ran and their exact results. "Should be fine" is an expectation, not evidence.',
    },
    {
      day: 4,
      ask: 'What is a speculative patch, and why does it make a tangle worse?',
      answer:
        'It is a change made without enough evidence that it addresses the cause. It adds one more unknown to a state you already do not understand.',
    },
    {
      day: 4,
      ask: 'What is a read-only check? Give one example.',
      answer:
        'A look at the project that changes nothing in its files or state, such as comparing the current code with an older commit.',
    },
    {
      day: 5,
      ask: 'Which one is the fact, and which one is the hypothesis: "Two handlers are registered" and "Both handlers send the reminder"?',
      answer:
        'The first is a fact if you have seen both registrations. The second is a hypothesis until a check shows that both really send it.',
    },
    {
      day: 5,
      ask: 'One possible cause sounds very convincing, but you have no evidence for it. How sure should you be?',
      answer:
        'Not very sure: mark it as low confidence. Confidence comes from evidence, not from how good the story sounds.',
    },
    {
      day: 5,
      ask: 'You asked for a diagnosis, but the AI proposes a code change at once. What do you ask it?',
      answer:
        'What evidence supports this change, and whether a smaller check is possible first. You approve no edit until that is clear.',
    },
    {
      day: 6,
      ask: 'After a repair, an old workaround looks useless. What do you do before you remove it?',
      answer:
        'Find out what it was for, and confirm that it is no longer needed or has been safely replaced.',
    },
    {
      day: 6,
      ask: 'When should a rescue also lead to a change in your project rules or architecture note?',
      answer:
        'When the problem showed that a rule or a clear boundary was missing. Writing it down helps to prevent the same trouble.',
    },
    {
      ask: 'Which sign of a tangle have you seen in your own work, and what will you do first next time?',
      answer:
        'Your own answer. A good first step pauses new changes and records what you see, instead of asking for another quick fix.',
    },
  ],
  checks: [
    { day: 1, text: 'Name three reasons why AI projects tangle' },
    { day: 1, text: 'Write a request that asks for a diagnosis and forbids edits' },
    { day: 2, text: 'Show my one-page project map with a clear job for each module' },
    { day: 2, text: 'Show three project rules that can be answered with yes or no' },
    { day: 3, text: 'Turn a broad request into one focused change with acceptance criteria' },
    { day: 4, text: 'Explain how a revert differs from deleting history' },
    { day: 4, text: 'Explain what makes a saved state known-good' },
    { day: 5, text: 'Rank possible causes with the evidence for and against each one' },
    { day: 6, text: 'Show my completed rescue worksheet' },
    { day: 6, text: 'Show my blameless post-mortem with one prevention step' },
  ],
};
