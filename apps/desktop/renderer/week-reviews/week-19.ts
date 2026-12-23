import type { WeekReview } from './define.js';

export const WEEK_19_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Three environments',
      text: 'Local is for building, staging is for checking a release, and production serves real users. They can run the same code, but each needs its own database, credentials and data.',
    },
    {
      day: 2,
      title: 'Choosing hosting',
      text: 'List what the app needs first, then compare static hosting, serverless functions and servers. Start with the simplest option you can run and recover, and check limits and prices in the official documentation.',
    },
    {
      day: 3,
      title: 'Deploy from Git',
      text: 'A change goes through review, automatic checks (CI) and a preview before it reaches production. Passing checks are useful evidence, not a guarantee.',
    },
    {
      day: 4,
      title: 'Production secrets',
      text: 'You may document the name of a secret, but its value belongs in the secret store of your host. Give each key only the rights it needs. Replace a key that may have leaked.',
    },
    {
      day: 5,
      title: 'Domains and live data',
      text: 'DNS leads visitors to your app, and HTTPS protects the connection. Before a migration, check that it works with the running version, test it on realistic data, and have a restore you have practiced.',
    },
    {
      day: 6,
      title: 'Launch, watch, roll back',
      text: 'Test the important user journeys on the deployed app, then watch errors, usage and costs. Write the rollback plan before the release, and remember that it may not undo changes to data.',
    },
  ],
  ideas: [
    'Same code, separate data and separate keys.',
    'Pick the simplest hosting you can run and repair.',
    'Share the name of a secret, never its value.',
    'Deployed does not mean working.',
    'You can roll back code, but data may not come back with it.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'Staging and production can run the same code. Name three things they must not share.',
      answer: 'Their credentials, their database and their permissions.',
    },
    {
      day: 1,
      ask: 'Decode this line in an environment inventory: `DATABASE_URL = <provided-by-host>`.',
      answer:
        'The app needs a setting named `DATABASE_URL`. The text in brackets is a placeholder, and the real value is set at the hosting provider.',
    },
    {
      day: 2,
      ask: 'Before you compare hosting providers, what should you know about your own app? Name three things.',
      answer:
        'Any three: whether it needs server code, a database, file storage or scheduled jobs, how much traffic you expect, where data must be stored, who will run it, and what it may cost.',
    },
    {
      day: 2,
      ask: 'A hosting decision ends with `Review when: a job needs more time than the function limit allows.` Why is this line useful?',
      answer:
        'It names the moment when the choice may no longer fit. Until then the team can stay with the simple option.',
    },
    {
      day: 3,
      ask: 'Your app builds without errors on your own computer. What does this not prove?',
      answer:
        'That the hosted environment is set up correctly. Its settings, services and permissions can be different.',
    },
    {
      day: 3,
      ask: 'What is a protected branch, and why is it a good source for production releases?',
      answer:
        'It is a branch with rules that restrict or review changes. This helps to keep unreviewed work from going live.',
    },
    {
      day: 4,
      ask: 'You want the log to show that the mail key is set. How do you do this safely?',
      answer:
        'Log only whether the value exists, such as "mail key: set". Never print the value itself.',
    },
    {
      day: 4,
      ask: 'What does it mean to rotate a key, and when do you do it?',
      answer:
        'You replace it with a new key and update the services that use it. You do it when the key may have leaked or its owner changes.',
    },
    {
      day: 5,
      ask: 'You found DNS record values in an old tutorial. Why should you not copy them?',
      answer:
        'They may be wrong for your provider or out of date. Use the current instructions of your provider, and change only a domain you are allowed to manage.',
    },
    {
      day: 5,
      ask: 'What does it mean that a migration is backward-compatible with the running app?',
      answer:
        'The version that is live now keeps working after the database has changed. An added optional column that the old version ignores is an example.',
    },
    {
      day: 5,
      ask: 'A plan says that the product can tolerate a loss window of one hour. What does this mean for the backups?',
      answer: 'At most the last hour of data may be lost. A backup once a day would not be enough.',
    },
    {
      day: 6,
      ask: 'The host reports `Deployment successful`, but nobody can sign in. How can both be true?',
      answer:
        'The message only says that the release was built and published. A missing setting or a service that is down can still break the app.',
    },
    {
      day: 6,
      ask: 'What should a good alert tell the person who receives it?',
      answer: 'Which signal crossed which limit, how users are affected, and what to do first.',
    },
    {
      day: 6,
      ask: 'After a bad release, someone wants to restore the database backup from last night. What could be lost?',
      answer:
        'Everything that users saved correctly since that backup. Someone responsible must weigh this before the restore.',
    },
    {
      ask: 'If you put your own app online this week, which step would you feel least sure about, and why?',
      answer: 'Your own answer. Name the step, and one check that would make you more confident.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my environment map with separate services and data' },
    { day: 1, text: 'Explain what local, staging and production are for' },
    { day: 2, text: 'Show my comparison of two hosting options and the reason for my choice' },
    { day: 3, text: 'Show my release pipeline, with the steps that need a person' },
    { day: 3, text: 'Explain what passing CI checks prove and what they do not' },
    { day: 4, text: 'Show my list of secrets with names, owners and scope, but no values' },
    { day: 4, text: 'Explain what to do first when a key has leaked' },
    { day: 5, text: 'Name four things to check before a migration runs in production' },
    { day: 6, text: 'Show my rollback note with a trigger, an action and a data warning' },
    { day: 6, text: 'Decide go or no-go for a release, with evidence' },
  ],
};
