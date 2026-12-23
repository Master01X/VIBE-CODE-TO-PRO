import type { WeekReview } from './define.js';

export const WEEK_16_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Privacy, recovery and evidence',
      text: 'Collect only the data a feature needs, and decide who sees it and how long you keep it. A backup counts only when a restore has been practiced. On your security checklist, mark an item Verified only when you have seen evidence.',
    },
    {
      day: 2,
      title: 'Common web attacks',
      text: "XSS, SQL injection and command injection share one cause: user text is treated as code. Keep data and code apart with escaped output, parameterized queries and argument lists. CSRF is different: another site misuses a signed-in user's browser.",
    },
    {
      day: 3,
      title: 'Privacy law and licences',
      text: 'Even a small, free app can have legal duties when it stores personal data. Build a data map first, then write a privacy policy that matches it. Plan deletion requests before launch, and check the licence of all code, fonts and images you use.',
    },
  ],
  ideas: [
    'Collect less, protect less.',
    'A backup you have never restored is only a hope.',
    'Never glue user text into a page, a query or a command.',
    '"Unknown" is an honest answer, and "Verified" needs evidence.',
    "A privacy policy must describe your app, not someone else's.",
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'You want to add a new field for personal data. Name three questions you ask first.',
      answer:
        'Any three: which feature needs it, whether less data would do, who may access it and why, how long it is needed, and how users can ask about it or manage it.',
    },
    {
      day: 1,
      ask: 'When may you mark a checklist item "Not applicable", and what do you write next to it?',
      answer:
        'Only when the item really does not apply to your app. You write down the reason why.',
    },
    {
      day: 1,
      ask: 'Decode this line from a recovery plan: `Retention: 30 days. Restore owner: developer.`',
      answer:
        'Each backup copy is kept for 30 days, and the developer is responsible for the restore procedure.',
    },
    {
      day: 1,
      ask: 'You call your app "hardened". What does this word claim, and what does it not claim?',
      answer:
        'It claims that you made and checked specific security improvements. It does not claim that the app is free of risk.',
    },
    {
      day: 2,
      ask: 'What does a Content Security Policy tell the browser, and why is it useful even if you already escape output?',
      answer:
        'It says which scripts are allowed to run. If an injected script slips through one day, the browser can still block it.',
    },
    {
      day: 2,
      ask: 'Why do you set `HttpOnly` on a session cookie?',
      answer:
        'Script in the page then cannot read the cookie, so an XSS flaw cannot simply be used to steal it.',
    },
    {
      day: 2,
      ask: "Decode the `?` in `db.query('SELECT * FROM tasks WHERE id = ?', [taskId])`.",
      answer:
        'It is a placeholder. The value of `taskId` is passed separately, so the database always treats it as data and never as part of the SQL.',
    },
    {
      day: 2,
      ask: 'An ORM normally protects you from SQL injection. When does it not?',
      answer: 'When you use its "raw" query feature and join user text into the SQL yourself.',
    },
    {
      day: 2,
      ask: 'A user is signed in and wants to change their email address. Why does a careful app ask for the password again?',
      answer:
        'A big change needs fresh proof that the user really wants it. A request forged by another site can use the cookie, but it does not know the password.',
    },
    {
      day: 3,
      ask: 'What is a data map, and which four things does it record?',
      answer:
        'It is a table of the personal data your app handles. It records what you collect, why, who receives it, and how long you keep it.',
    },
    {
      day: 3,
      ask: 'An app gives the email addresses of its users to an advertiser without asking them. Which PDPA principle does this break most clearly?',
      answer: 'Disclosure: do not share data for other purposes without consent.',
    },
    {
      day: 3,
      ask: 'What does the number "72 hours" stand for in the GDPR?',
      answer:
        'A reportable data breach must normally be reported to the supervisory authority within 72 hours of becoming aware of it.',
    },
    {
      day: 3,
      ask: 'You deleted an account last week, and today you must restore an older backup. What do you have to watch for?',
      answer:
        'The backup may still contain the deleted account. Make sure that the restore does not bring it back.',
    },
    {
      day: 3,
      ask: 'What is the main difference between a permissive licence and a copyleft licence?',
      answer:
        'A permissive licence (such as MIT) lets you use the code in almost any app if you keep the notice. A copyleft licence (such as GPL) may require you to share your own source code under the same licence.',
    },
    {
      ask: 'Which personal data does your own app or app idea collect, and which field could you drop?',
      answer:
        'Your own answer. Each field you keep should have a clear purpose; a field without one is the one to drop.',
    },
  ],
  checks: [
    { day: 1, text: 'Show my security checklist with a status for each item' },
    { day: 1, text: 'Name the evidence behind each item I marked Verified' },
    { day: 1, text: 'Show my recovery note with a safe test restore' },
    { day: 2, text: 'Explain "data treated as code" in my own words' },
    { day: 2, text: 'Rewrite an unsafe database query with parameters' },
    { day: 2, text: 'Explain CSRF and two defenses against it' },
    { day: 2, text: 'Show my five review questions for changes that touch user input' },
    { day: 3, text: 'Show my data map, with a purpose and a retention period in every row' },
    { day: 3, text: 'List the steps of a deletion request, including backups' },
    { day: 3, text: 'Explain why code without a licence may not be reused' },
  ],
};
