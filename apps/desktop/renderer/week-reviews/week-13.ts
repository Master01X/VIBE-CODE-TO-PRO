import type { WeekReview } from './define.js';

export const WEEK_13_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Databases and migrations',
      text: 'Each table stores one kind of thing, and keys link the tables. A **migration** is a recorded change to that structure. Read every one before it runs, back up important data, and try it on invented data first.',
    },
    {
      day: 2,
      title: 'Authentication',
      text: 'Authentication answers "Who are you?" through sign-up, login, sessions and password reset. Use a proven, maintained provider and never build your own. Collect only the personal data you need.',
    },
    {
      day: 3,
      title: 'Authorization',
      text: 'Authorization answers "What may you do?" for each action on each record. The server checks roles and ownership on every request and refuses when no rule allows it. Test the refused cases too.',
    },
    {
      day: 4,
      title: 'File uploads and storage',
      text: 'An uploaded file is untrusted: its name, size and type were chosen by someone else. Set a size limit and a list of allowed formats, store it under an ID your system makes, and check permission on every access.',
    },
    {
      day: 5,
      title: 'Payments',
      text: "Let the provider's hosted checkout take the card data. An order becomes paid only after a verified event reaches your server, and a repeated event must not deliver twice. Keep test mode and live mode apart.",
    },
    {
      day: 6,
      title: 'Email and notifications',
      text: 'Transactional messages tell people what they need to know; marketing needs consent and a way to stop. Use clear senders and templates, keep secrets out of messages and logs, and limit retries so nobody gets the same message twice.',
    },
  ],
  ideas: [
    'Read every migration before it runs.',
    'Never build your own login system.',
    'Signed in does not mean allowed.',
    "A file's name and type are claims, not facts.",
    'A thank-you page is not proof of payment.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Decode this link in a tool-lending app: `loans.tool_id` refers to `tools.tool_id`. What does it say in plain words?',
      answer:
        'Each loan points to one tool. The same tool can appear in many loans over time, so this is a one-to-many relationship.',
    },
    {
      day: 1,
      ask: 'An AI migration adds an optional column `category` to `tools` and deletes the column `owner_member_id`. Which step worries you more, and why?',
      answer:
        'Deleting `owner_member_id`, because the app forgets who owns each tool. Without a backup that data is gone. The new optional column leaves the existing data as it is.',
    },
    {
      day: 1,
      ask: 'Good migrations are reviewable, recoverable and traceable. What does each word mean?',
      answer:
        'Reviewable: you can read the change before it runs. Recoverable: there is a plan to undo or repair it. Traceable: the history shows what changed, when and why.',
    },
    {
      day: 2,
      ask: 'Sign-up, login, session, password reset: which one creates, which one proves, which one remembers, and which one helps you back in?',
      answer:
        'Sign-up creates the account, login proves who you are, the session remembers that you are signed in, and the reset helps the real owner back in.',
    },
    {
      day: 2,
      ask: "Your sign-in provider gives you a value its docs call public and a second value it calls secret. Which one may go into the browser's code?",
      answer:
        'Only the one the docs call public. Anyone can inspect code in the browser, so the secret stays on the server.',
    },
    {
      day: 3,
      ask: 'Rewrite this rule so that two people would decide the same: "Users can access notes."',
      answer:
        'For example: "A signed-in member may read, edit and delete the notes they own, and may not see or change any other notes." It names the person, the action, the record and the condition.',
    },
    {
      day: 3,
      ask: 'You tested only actions that should be allowed, and all of them worked. What do you still not know?',
      answer:
        'Whether the server refuses what it should refuse. A missing check only shows up when you test the denied cases.',
    },
    {
      day: 4,
      ask: 'Why does an uploaded file need more care than you would expect from a simple photo?',
      answer:
        'It crosses a trust boundary: your app receives bytes that someone else chose, so the file can be too large, wrongly labeled or harmful.',
    },
    {
      day: 4,
      ask: 'An app promises "Your photo is erased everywhere at once", but backups keep it for 30 days. What should it say instead?',
      answer:
        'The truth, for example: "Your photo is removed from your profile now, and from our backups within 30 days." Never promise more than really happens.',
    },
    {
      day: 5,
      ask: 'A customer pays and closes the browser at once. How does your server still learn about the payment?',
      answer:
        'Through a **webhook**: the provider sends an event straight to your server, so the browser is not needed.',
    },
    {
      day: 5,
      ask: 'What does "idempotent" mean when your server handles a payment event?',
      answer:
        'Handling the same event again has no extra effect. For example, the server remembers the event ID and skips it the second time.',
    },
    {
      day: 5,
      ask: 'Two events about one order arrive in an order you did not expect. What should your server base its decision on?',
      answer:
        'On the trusted state of the order that it knows now and on fixed rules, not on guesses about timing.',
    },
    {
      day: 6,
      ask: 'You send receipts from one template with placeholders such as `{billing_period}`. Why is that safer than writing each one new?',
      answer:
        'You can check one text for private data instead of many, and the placeholders show exactly which data goes in.',
    },
    {
      day: 6,
      ask: 'A mail comes from "Team" with the subject "URGENT!!! OPEN NOW". Name two things that make it look like spam.',
      answer:
        'The sender does not say which app it is, and the subject shouts instead of saying what happened. Such mails get complaints and are more likely to be filtered.',
    },
    {
      ask: 'Think of an app you want to build. Which personal detail would it ask for, and which feature needs it?',
      answer:
        'Your own answer. If you cannot name a feature that needs the detail, do not collect it.',
    },
  ],
  checks: [
    {
      day: 1,
      text: 'Show my schema plan with three tables, their primary keys and two relationships',
    },
    { day: 1, text: 'Explain what a proposed migration does to the rows that already exist' },
    { day: 2, text: 'Show my sign-up, login and password reset flows' },
    { day: 2, text: 'Explain authentication and authorization in one sentence each' },
    { day: 3, text: 'Show my permission matrix with allowed and denied cases' },
    { day: 3, text: 'Write a refusal that gives away nothing private' },
    { day: 4, text: 'Show my file policy with limits, formats, access and deletion' },
    { day: 5, text: 'Show my payment flow with a repeated event and a late event' },
    { day: 5, text: 'Explain why card data belongs only in the hosted checkout' },
    { day: 6, text: 'Show my notification plan with three templates and a retry limit' },
  ],
};
