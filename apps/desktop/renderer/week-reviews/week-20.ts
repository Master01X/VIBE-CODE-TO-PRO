import type { WeekReview } from './define.js';

export const WEEK_20_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Launch decision',
      text: 'A launch rests on evidence: which release it is, what was checked, what is still unknown, and who responds if something goes wrong. If a critical check is unknown, delay, choose a smaller audience, or accept the risk openly with a plan.',
    },
    {
      day: 1,
      title: 'Launch size',
      text: 'A launch can be a private preview, a few invited users, or a public release. Match the size to your confidence and to the harm a fault could do.',
    },
    {
      day: 1,
      title: 'Safe feedback',
      text: 'Ask what people tried, expected and saw, the steps, and their device or browser. Never ask for passwords, codes, payment details or private records, and explain how you will use the feedback.',
    },
    {
      day: 1,
      title: 'From report to work',
      text: 'Write each report as a short issue, and keep what was seen apart from the suspected cause. Order the issues by impact, risk, frequency and evidence. Then make the smallest safe fix.',
    },
    {
      day: 1,
      title: 'Maintenance',
      text: 'Shipping includes upkeep: dependencies, backups, monitoring, costs, access, data and user reports. Each task needs an owner, a rhythm and evidence that it was done.',
    },
    {
      day: 1,
      title: 'Shipping packet',
      text: 'Eight short sections hold the facts and plans behind a release. Mark each item honestly as done with evidence, simulated or unknown. If the app is not deployed, write that and name the next safe step.',
    },
  ],
  ideas: [
    'A launch is a decision, not a button.',
    'Unknown does not mean done.',
    'Start small while you still have a lot to learn.',
    'Impact and risk set the order, not the loudest voice.',
    'A clear "not yet" beats a claim you cannot support.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'What must every remaining risk have before you launch?',
      answer: 'An owner, and an agreed response in case the risk becomes real.',
    },
    {
      day: 1,
      ask: 'You have already announced the launch date, but a critical check is still unknown. Why does the announcement not settle the matter?',
      answer:
        'An announcement tells people about the app but checks nothing. You still have to delay, reduce the audience, or accept the risk openly with a plan to limit the harm.',
    },
    {
      day: 1,
      ask: 'Name the three launch sizes from the lesson, from the smallest to the largest.',
      answer: 'A private preview, a few invited users, and a public release.',
    },
    {
      day: 1,
      ask: 'What four things do you explain to people who join a preview?',
      answer:
        'What is ready, what is experimental, how to report a problem, and what information they should not send.',
    },
    {
      day: 1,
      ask: 'StudySprint passes its main checks in staging. A database restore was never rehearsed, and nobody has confirmed that alerts arrive. Which launch fits now?',
      answer:
        'At most a limited preview with a few invited testers and fictional data. A public launch has to wait until the restore, the alerts and the domain are settled.',
    },
    {
      day: 1,
      ask: 'An issue holds a title, the user goal, and the observed and expected behavior. Which four parts of the issue template are still missing?',
      answer:
        'The reproduction steps, the impact with the number of users affected, the evidence with private data removed, and the first next step.',
    },
    {
      day: 1,
      ask: 'Which four things decide the order in which you handle reports?',
      answer:
        'User impact, security or data risk, how often the problem happens, and the evidence you have.',
    },
    {
      day: 1,
      ask: 'Decode this maintenance line: `Access: Sam, every three months, list of removed accounts saved`.',
      answer:
        'Access is the area, Sam is the owner, every three months is the rhythm, and the saved list is the evidence that it was done.',
    },
    {
      day: 1,
      ask: 'You run a small app with few users. What is a realistic maintenance rhythm to start with?',
      answer:
        'A monthly review, plus an extra check after a risky release. More risk or more use calls for a shorter rhythm.',
    },
    {
      day: 1,
      ask: 'Why does the recovery note treat the database separately from the rollback to an earlier release?',
      answer:
        'Going back to an earlier release changes the code that runs. It does not bring back data that was lost or changed, so the data needs its own recovery plan.',
    },
    {
      day: 1,
      ask: 'Your environment map lists the production services. What do you leave out of it?',
      answer:
        'The secret values, such as passwords and keys. The map only shows which services each environment uses.',
    },
    {
      ask: 'What is the next smallest step that would bring your own app closer to a launch, and what will prove that it is done?',
      answer:
        'Your own answer. It should name one owner, one specific step, and evidence that another person could check.',
    },
  ],
  checks: [
    { day: 1, text: 'Explain why a launch is a decision, and name the evidence it needs' },
    {
      day: 1,
      text: 'Show my launch decision for StudySprint and what must be true before it grows',
    },
    { day: 1, text: 'Show my shipping packet, with every unknown item marked as unknown' },
    { day: 1, text: 'Show my feedback request that tells testers what not to send' },
    {
      day: 1,
      text: 'Write a report as an issue with goal, observed and expected behavior, and steps',
    },
    { day: 1, text: 'Put three reports in order and give the reason for each place' },
    { day: 1, text: 'Write a maintenance task with an owner, a rhythm and evidence' },
  ],
};
