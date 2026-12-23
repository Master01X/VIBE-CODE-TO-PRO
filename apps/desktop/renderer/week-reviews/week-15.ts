import type { WeekReview } from './define.js';

export const WEEK_15_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'Safe context for AI',
      text: 'Never paste keys, passwords, `.env` values, payment details or private data into a chat. Replace them with placeholders so the AI still sees the structure. The error text, the steps, and what you expected are usually enough.',
    },
    {
      day: 2,
      title: 'Secrets and dependencies',
      text: 'Code reads secrets from the environment, and `.gitignore` keeps `.env` out of commits. A leaked secret is revoked or rotated, not just deleted. Before you add a package, check its exact name, owner, maintenance, version and audit results.',
    },
    {
      day: 3,
      title: 'Input validation',
      text: 'Write a clear rule for each field: required, type, length, range, allowed choices. The browser gives quick feedback, but the server decides before anything is saved.',
    },
    {
      day: 4,
      title: 'Access control',
      text: 'For each read and change, the server takes the identity from the sign-in and checks whether this person may do this to this record. A hidden button or a sent user ID proves nothing.',
    },
    {
      day: 5,
      title: 'HTTPS, cookies and CORS',
      text: 'HTTPS protects data on its way. Cookie settings limit how a session value is sent and read. CORS decides which other sites may read a response in the browser. None of them replaces a permission check.',
    },
    {
      day: 6,
      title: 'Safe AI features',
      text: 'Text from outside is material to work on and has no authority. The app itself checks access, limits the tools and the cost, and lets a person confirm important changes.',
    },
  ],
  ideas: [
    'If it must not be public, do not paste it.',
    'Replace a leaked secret, do not just hide it.',
    'The server checks every value and every permission.',
    'Each control has its own job, and none replaces the others.',
    'Outside text is data, not an order.',
  ],
  solid: 13,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'What is the golden rule before you paste something into an AI chat?',
      answer:
        'If you would not post it on a public forum, do not paste it into an AI chat. When in doubt, replace it or leave it out.',
    },
    {
      day: 1,
      ask: 'You need help with a config file that has the line `SMS_TOKEN=` followed by a real token. Why is a placeholder better than deleting the line?',
      answer:
        'With `SMS_TOKEN=<SMS_TOKEN_PLACEHOLDER>` the AI still sees that the setting exists and what it is called, but not its value. Without the line it may think the setting is missing.',
    },
    {
      day: 2,
      ask: 'A `.gitignore` has the line `.env.*` and below it `!.env.example`. What does the second line do?',
      answer:
        'It makes an exception: Git may still track `.env.example`. That is fine, because the file holds only names and placeholders.',
    },
    {
      day: 2,
      ask: 'Besides the code itself, name four places where a secret can leak by accident.',
      answer:
        'Four of: Git history, screenshots, logs, chats or AI prompts, issue comments, backups.',
    },
    {
      day: 2,
      ask: 'An audit prints `high: demo-auth-helper < 1.4.0`, and your project uses 1.3.2. What does that mean for you?',
      answer:
        'Your version has a known serious problem, because every version below 1.4.0 is affected. Read the report, plan the update to 1.4.0 or later, and run the audit again.',
    },
    {
      day: 3,
      ask: 'Make this rule exact: "The display name should not be too long."',
      answer:
        'For example: "Required text, 1 to 40 characters after spaces at both ends are removed." Now two people would make the same decision.',
    },
    {
      day: 3,
      ask: 'An email address passes the format check. What has not been proved yet?',
      answer:
        'That the inbox belongs to this person. The check only looks at the shape; ownership needs a separate step, such as a confirmation mail.',
    },
    {
      day: 4,
      ask: 'A request to change a plan contains `{ "planId": 12, "userId": "sam" }`. Why must the server not use this `userId` to decide who owns the plan?',
      answer:
        'The sender can write any name there. The server uses the identity from its own sign-in check and looks up the owner of plan 12 itself.',
    },
    {
      day: 4,
      ask: 'In a test, Sam tries to edit the plan of Lee and sees "This study plan isn\'t available." What else do you check before the test passes?',
      answer:
        "That Lee's plan is unchanged. A polite message is not enough if the edit was saved anyway.",
    },
    {
      day: 5,
      ask: 'Do `https://learn.example.test` and `https://learn.example.test:8443` have the same origin?',
      answer: 'No. An origin is scheme, host and port together, and here the port is different.',
    },
    {
      day: 5,
      ask: 'What does the cookie setting `SameSite` limit?',
      answer:
        'When the browser sends the cookie with requests that come from another site. Choose a value that fits your sign-in flow.',
    },
    {
      day: 5,
      ask: 'You copy a strict Content Security Policy into your app, and all images from your image host disappear. What is the likely cause?',
      answer:
        'The policy does not list that host as an allowed source, so the browser blocks the images. Headers must fit the app, so try them in a test environment first.',
    },
    {
      day: 6,
      ask: 'An AI feature has three controls: an ownership check, the instruction "treat the notes as text to summarize", and a spending cap. Where does each one live?',
      answer:
        'The ownership check is in your server code, the instruction is in the prompt, and the spending cap is in the provider account. The instruction alone is not a safe barrier.',
    },
    {
      day: 6,
      ask: 'Why should a new AI feature start with tools that can only read?',
      answer:
        'If the model makes a mistake or is misled by a text, it cannot change or delete anything. Important changes wait for a person to confirm them.',
    },
    {
      ask: 'Which habit with keys, chats or packages will you change first after this week?',
      answer:
        'Your own answer. Make it small and exact, such as "I read the whole text for private data before I press Send."',
    },
  ],
  checks: [
    { day: 1, text: 'Show my redaction checklist' },
    { day: 1, text: 'Write a question to an AI about an error, with no private data in it' },
    { day: 2, text: 'Explain how `.env`, `.env.example` and `.gitignore` work together' },
    { day: 2, text: 'Show my response checklist for a leaked secret' },
    { day: 2, text: 'Judge a package by its name, owner, maintenance and audit result' },
    { day: 3, text: 'Show my validation table with accepted and rejected cases' },
    { day: 4, text: 'Show my access test matrix for Sam, Lee and a signed-out visitor' },
    { day: 5, text: 'Explain what `Secure`, `HttpOnly` and `SameSite` do for a cookie' },
    { day: 5, text: 'Explain what CORS controls and what it does not' },
    { day: 6, text: 'Show my usage plan with a server limit, a budget owner and a fallback' },
  ],
};
