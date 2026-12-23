import type { WeekReview } from './define.js';

export const WEEK_14_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Outside services',
      text: 'A third-party integration gives your app skills you do not have to build. But you do not control the service: its versions, prices and limits can change, and each one adds a new trust boundary.',
    },
    {
      day: 1,
      title: 'Official docs first',
      text: 'Look up the supported version, authentication, limits, errors and data rules in the current official docs. Note the source and the date, and mark open questions as unverified.',
    },
    {
      day: 1,
      title: 'Checking AI claims',
      text: 'An AI claim is a hypothesis. Find the official page, then compare the version, the exact feature, who may hold the key, the limits and the error codes.',
    },
    {
      day: 1,
      title: 'Safe credentials',
      text: 'Keys stay on the server, out of client code, commits, screenshots and logs. Use separate keys for test and production, and send a service only the data it needs.',
    },
    {
      day: 1,
      title: 'The core of Version 0.5',
      text: 'Four things are required: a schema with migrations, proven authentication, access per user, and a main task that works from start to end. Uploads, payments and email are optional.',
    },
    {
      day: 1,
      title: 'Scope and evidence',
      text: 'Mark each line of the checklist as Done, Not in scope or Blocked, with evidence or a reason. A small version that is proven beats a large one that is fragile.',
    },
  ],
  ideas: [
    'Read the source before you build on it.',
    'An AI claim is a guess until the docs confirm it.',
    'Secrets stay on the server.',
    'The main task must work without the extras.',
    'Done needs evidence.',
  ],
  solid: 10,
  reread: 7,
  quiz: [
    {
      day: 1,
      ask: 'Why should your server check the reply of an outside service before using it?',
      answer:
        'The reply is outside data. It can be missing a field, have a new format or be an error, so treat it as untrusted until you have checked it.',
    },
    {
      day: 1,
      ask: '"Add payments" is too vague to look up in the docs. Write a clearer version.',
      answer:
        'For example: "Let a signed-in user pay once for a coach review, through the hosted checkout in test mode." It says who does what, and with which feature.',
    },
    {
      day: 1,
      ask: 'The docs of an email service say: "Request size limit: 2 MB total message payload." You want to attach a 3 MB file. What does the line tell you?',
      answer:
        'It will not work. The whole message, with text and attachment together, may be at most 2 MB, so your app has to check the size before it sends.',
    },
    {
      day: 1,
      ask: 'What does it mean to treat an AI claim as a hypothesis?',
      answer:
        'It may be right, but you do not build on it until the current official source confirms it.',
    },
    {
      day: 1,
      ask: 'For some claims you should never rely on memory or an AI alone. Name three areas where this matters most.',
      answer: 'Three of: security, billing, data loss, and behavior that users can see.',
    },
    {
      day: 1,
      ask: 'An AI quotes a real limit from the official docs, but it belongs to another product of the same company. Which check finds this mistake?',
      answer:
        'The scope check: is the claim about the exact feature we want to use? A true fact about another product is still wrong for you.',
    },
    {
      day: 1,
      ask: 'Your server sends a request to create something, gets no answer, and wants to send it again. What do you look up in the docs first?',
      answer:
        'Whether the request is safe to repeat (idempotency). The first one may have worked, and a repeat could do the same thing twice.',
    },
    {
      day: 1,
      ask: 'Which three statuses can a line in the milestone checklist have?',
      answer: 'Done, Not in scope (documented), or Blocked with a reason.',
    },
    {
      day: 1,
      ask: 'A checklist says "Uploads: Done", but nobody can show a test or a result. Is the line correct?',
      answer:
        'No. Done needs evidence. Until there is some, the line should be Blocked with a reason, or Not in scope if uploads can wait.',
    },
    {
      day: 1,
      ask: 'What is scope creep, and which sentence in a meeting is a typical sign of it?',
      answer:
        'The work grows beyond the agreed goal. A typical sign is "We could also add...", said before the core is finished.',
    },
    {
      day: 1,
      ask: 'Why is a small Version 0.5 with proof better than a large one with many half-finished extras?',
      answer:
        'Its main task works, so you can rely on it and build on it. Extras that half work delay you and add more places where something can fail.',
    },
    {
      ask: 'Which outside service would you most like to add to an app of your own, and does the main task need it?',
      answer:
        'Your own answer. If the main task works without it, write it down as "not in scope for now" and finish the core first.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my scope decision for StudySprint, with a reason for each row' },
    { day: 1, text: 'Show my ExampleMail notes: version, use of the key, one limit and one error' },
    { day: 1, text: 'Correct two false AI claims with facts from the docs' },
    {
      day: 1,
      text: 'Explain where a credential lives and three places where it must never appear',
    },
    { day: 1, text: 'Name the four required parts of Version 0.5' },
    { day: 1, text: 'Explain why a failed email must not damage a saved study plan' },
    { day: 1, text: 'Show my Version 0.5 checklist with a status and evidence on every line' },
  ],
};
