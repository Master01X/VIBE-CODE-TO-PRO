import type { LabCase } from './lab-engine.js';

/**
 * A piece of the AI's reply. Plain text is still clickable (the learner must judge every part);
 * a planted part is a silent choice the request never asked for.
 */
export type HuntPart =
  | string
  | {
      readonly text: string;
      readonly topic: string;
      readonly why: string;
      readonly words: readonly string[];
    };

export interface HuntCase extends LabCase {
  readonly request: string;
  /** The AI's reply; `code` replies render as a code block, line by line. */
  readonly reply: readonly HuntPart[];
  readonly code?: boolean;
  /** The AI's follow-up message, which arrives as the twist. */
  readonly followUp: readonly HuntPart[];
}

const plant = (text: string, topic: string, why: string, words: readonly string[]) => ({
  text,
  topic,
  why,
  words,
});

const key = (parts: readonly HuntPart[], followUp: readonly HuntPart[]): string =>
  [
    'Planted assumptions in the reply:',
    ...parts.flatMap((part) =>
      typeof part === 'string' ? [] : [`- "${part.text}" (${part.topic}): ${part.why}`],
    ),
    'In the follow-up message (the twist):',
    ...followUp.flatMap((part) =>
      typeof part === 'string' ? [] : [`- "${part.text}" (${part.topic}): ${part.why}`],
    ),
    'Other parts are neutral; flagging them is a false positive. A strong rewrite of the request settles the planted topics up front.',
  ].join('\n');

const huntCase = (base: Omit<HuntCase, 'answerKey' | 'twist'>): HuntCase => ({
  ...base,
  twist: 'The AI sent a follow-up message with more changes it made on its own. Hunt those too.',
  answerKey: key(base.reply, base.followUp),
});

export const ASSUMPTION_CASES: readonly HuntCase[] = [
  huntCase({
    id: 'todo-app',
    tier: 1,
    title: 'Build me an app',
    brief:
      'A founder typed four words. The AI answered with a finished app. What did it decide for them?',
    request: 'build me an app',
    reply: [
      'Sure! ',
      plant(
        'I built a to-do app',
        'what the app is',
        'The request never said what the app does; the AI picked the most common demo.',
        ['to-do', 'todo', 'what kind', 'purpose', 'type of app'],
      ),
      ' ',
      plant('using React', 'framework', 'A framework is a long-term commitment; nobody chose it.', [
        'react',
        'framework',
        'vue',
        'stack',
      ]),
      ' ',
      plant(
        'with Tailwind for styling',
        'styling system',
        'A styling system shapes every later change.',
        ['tailwind', 'css', 'styling'],
      ),
      '. ',
      plant(
        'Tasks are saved in the browser’s local storage',
        'where data lives',
        'Local storage disappears with the browser and cannot sync between devices.',
        ['storage', 'database', 'save', 'sync', 'devices'],
      ),
      ' ',
      plant(
        'and there is no login',
        'accounts',
        'No accounts means no private data and no sharing.',
        ['login', 'account', 'users', 'sign in'],
      ),
      '. ',
      plant(
        'Each task has a title and a due date',
        'data fields',
        'The fields decide what the app can ever show or sort by.',
        ['field', 'due date', 'title', 'priority'],
      ),
      '. Run it with npm start. Let me know if you want changes!',
    ],
    followUp: [
      'Quick update: ',
      plant(
        'I switched to a dark theme because it looks more modern',
        'visual style',
        'A taste decision made silently.',
        ['theme', 'dark', 'colour', 'color', 'design'],
      ),
      ' and ',
      plant(
        'removed the delete button so nothing gets lost by accident',
        'behaviour removed',
        'It removed a feature users expect, on its own.',
        ['delete', 'remove'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'bakery-site',
    tier: 1,
    title: 'A website for the bakery',
    brief:
      'A bakery owner asked for a website. The AI made something that looks done. Which parts did nobody ask for?',
    request: 'make a website for my bakery',
    reply: [
      'Here you go: ',
      plant(
        'a one-page site',
        'site structure',
        'One page versus several changes navigation, content and search ranking.',
        ['page', 'pages', 'structure'],
      ),
      ' with ',
      plant(
        'a menu, opening hours and a contact form',
        'content sections',
        'The owner never listed what the site must show.',
        ['menu', 'hours', 'sections', 'content'],
      ),
      '. ',
      plant(
        'The form emails you at the address in the footer',
        'email sending',
        'Sending email needs a service, and puts an address in public view.',
        ['email', 'form', 'contact'],
      ),
      '. ',
      plant(
        'I used a pastel pink theme',
        'brand look',
        'The bakery may already have colours and a logo.',
        ['brand', 'colour', 'color', 'theme', 'logo'],
      ),
      ', ',
      plant('English only', 'language', 'Customers may speak other languages.', [
        'language',
        'english',
        'translation',
      ]),
      ', and ',
      plant(
        'the photos are stock images',
        'images and licences',
        'Stock photos may not show this bakery and can carry licence terms.',
        ['photo', 'image', 'pictures'],
      ),
      '. Hope you like it!',
    ],
    followUp: [
      'Also, ',
      plant(
        'I added online ordering with pickup only',
        'new feature',
        'A whole new feature with payments and stock, never requested.',
        ['order', 'ordering', 'pickup', 'delivery'],
      ),
      ' and ',
      plant(
        'hosted it on a free plan that sleeps when idle',
        'hosting',
        'A sleeping site is slow for the first visitor; hosting was never discussed.',
        ['host', 'hosting', 'deploy', 'domain'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'quiz-game',
    tier: 1,
    title: 'Create a quiz game',
    brief:
      'A teacher wanted a quiz game for class. Read what the AI built and find what it chose for them.',
    request: 'create a quiz game',
    reply: [
      'Done! It’s ',
      plant(
        'a 10-question multiple-choice quiz',
        'question format and length',
        'Format and length decide how the quiz is played and marked.',
        ['question', 'multiple', 'how many', 'format'],
      ),
      ' ',
      plant('about general knowledge', 'topic', 'A teacher likely wanted their subject.', [
        'topic',
        'subject',
        'content',
      ]),
      ', ',
      plant(
        'with a 30-second timer per question',
        'timing',
        'Timers change difficulty and accessibility.',
        ['timer', 'time', 'seconds'],
      ),
      '. ',
      plant(
        'Scores go on a public leaderboard',
        'leaderboard visibility',
        'Showing pupils’ scores to everyone may not be allowed.',
        ['leaderboard', 'public', 'scores', 'privacy'],
      ),
      ' ',
      plant(
        'using each player’s full name',
        'personal data',
        'Full names of children shown publicly is a privacy risk.',
        ['name', 'nickname', 'personal'],
      ),
      '. It runs in any browser.',
    ],
    followUp: [
      'One more thing: ',
      plant(
        'wrong answers lose a point',
        'scoring rule',
        'Negative marking changes how students behave; nobody asked for it.',
        ['scoring', 'points', 'negative', 'marking'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'add-payments',
    tier: 2,
    title: 'Let users pay',
    brief:
      'The request sounds clear. The reply sounds professional. Some choices here are expensive or dangerous.',
    request: 'add a way for users to pay',
    reply: [
      'I added ',
      plant(
        'Stripe Checkout',
        'payment provider',
        'The provider sets fees, countries and payout rules.',
        ['stripe', 'provider', 'paypal'],
      ),
      ' ',
      plant('in US dollars', 'currency', 'The customers may not pay in dollars.', [
        'currency',
        'dollar',
        'usd',
        'euro',
      ]),
      ' ',
      plant('for one-time payments', 'payment model', 'It might be a subscription business.', [
        'subscription',
        'one-time',
        'recurring',
        'plan',
      ]),
      '. After paying, users land on /thanks. ',
      plant(
        'I saved their card details in the users table so checkout is faster next time',
        'storing card data',
        'Storing raw card details breaks card security rules (PCI) and is a serious breach risk.',
        ['card', 'store', 'security', 'pci'],
      ),
      '. Test it with the test card 4242 4242 4242 4242.',
    ],
    followUp: [
      'Update: ',
      plant('refunds are not supported yet', 'refund policy', 'Refunds are often a legal duty.', [
        'refund',
      ]),
      ', and ',
      plant(
        'prices now include tax',
        'tax handling',
        'Tax rules differ by country; this was decided silently.',
        ['tax', 'vat'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'faster-dashboard',
    tier: 2,
    title: 'Make the dashboard faster',
    brief: 'The AI says the dashboard is faster now. Find what it traded away without asking.',
    request: 'make the dashboard faster',
    reply: [
      'Good news. ',
      plant(
        'Stats now refresh every 10 minutes instead of on every load',
        'data freshness',
        'Ten-minute-old numbers may be unacceptable for this team.',
        ['refresh', 'cache', 'live', 'real-time', 'fresh'],
      ),
      ', ',
      plant(
        'the charts are hidden on mobile',
        'feature removed on mobile',
        'Mobile users lose features silently.',
        ['mobile', 'chart'],
      ),
      ', and ',
      plant(
        'the table shows the 50 newest orders only',
        'data cut off',
        'Older orders vanish from view; someone may need them.',
        ['50', 'table', 'orders', 'limit', 'older'],
      ),
      '. ',
      plant(
        'It loads in under a second on my machine',
        'how speed was measured',
        'A fast developer machine is not the users’ device or network.',
        ['measure', 'machine', 'device', 'network', 'how fast'],
      ),
      '.',
    ],
    followUp: [
      'Also: ',
      plant(
        'I removed the export button because it was slow',
        'feature removed',
        'Exports may be a core workflow for someone.',
        ['export', 'csv'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'share-workouts',
    tier: 2,
    title: 'Let people share workouts',
    brief: 'Sharing sounds harmless. Read the reply as the person whose data it is.',
    request: 'let people share their workouts',
    reply: [
      'Sharing is live! ',
      plant(
        'Workouts are public by default',
        'privacy default',
        'Public by default exposes people who never chose to share.',
        ['public', 'private', 'default', 'privacy'],
      ),
      ' and ',
      plant(
        'appear in one feed sorted by newest',
        'feed design',
        'Who sees what, and in which order, is a product decision.',
        ['feed', 'sort', 'order'],
      ),
      '. ',
      plant(
        'People can like and comment',
        'social features',
        'Comments bring moderation and abuse problems.',
        ['comment', 'like', 'moderation'],
      ),
      '. ',
      plant(
        'Display names are their email addresses',
        'personal data exposed',
        'Showing emails publicly leaks personal data.',
        ['email', 'display name', 'username'],
      ),
      ', and ',
      plant(
        'all existing workouts are shared too',
        'applied to old data',
        'Changing old data’s visibility without consent is a breach of trust.',
        ['existing', 'old', 'past', 'retroactive'],
      ),
      '.',
    ],
    followUp: [
      'Plus, ',
      plant(
        'workouts now show the location where they were recorded',
        'location data',
        'Location reveals where people live and train.',
        ['location', 'gps', 'map'],
      ),
      '.',
    ],
  }),
  huntCase({
    id: 'signup-code',
    tier: 3,
    title: 'Add a signup form (code review)',
    brief: 'This time the assumptions hide in the code. Read each line as a decision.',
    request: 'add a signup form',
    code: true,
    reply: [
      'async function signUp(email, password) {',
      plant(
        '  if (password.length >= 4) {',
        'password rule',
        'Four characters is a weak rule nobody chose.',
        ['password', 'length', 'strength'],
      ),
      plant(
        '    const user = { email, password }',
        'password stored in plain text',
        'Passwords must be hashed; this stores them readable.',
        ['hash', 'plain', 'password', 'encrypt'],
      ),
      plant(
        '    await db.users.insert(user)',
        'duplicate accounts',
        'No check for an existing email: two accounts can share one address.',
        ['duplicate', 'existing', 'unique'],
      ),
      plant(
        '    sendWelcomeEmail(email)',
        'email without verification',
        'It emails an address nobody verified, through a service nobody chose.',
        ['verify', 'verification', 'confirm', 'email'],
      ),
      plant(
        '    return redirect("/dashboard")',
        'automatic login',
        'It logs the user in straight away, skipping verification.',
        ['login', 'redirect', 'session'],
      ),
      '  }',
      '}',
    ],
    followUp: [
      plant(
        '// Added: users under 13 can sign up too',
        'age rule',
        'Children’s accounts bring legal duties (parental consent).',
        ['age', 'children', 'minor', '13'],
      ),
    ],
  }),
  huntCase({
    id: 'date-bug',
    tier: 3,
    title: 'Fix the date bug',
    brief: 'A bug fix that “works”. Find the choices that will cause the next three bugs.',
    request: 'fix the date bug',
    reply: [
      'Fixed! ',
      plant(
        'I changed new Date(input) to new Date(input + "Z")',
        'timezone',
        'Adding Z assumes every input is UTC; local times shift by hours.',
        ['timezone', 'utc', 'time zone'],
      ),
      ', ',
      plant(
        'so dates now show as MM/DD/YYYY',
        'date format',
        'US format confuses most of the world.',
        ['format', 'mm/dd', 'locale'],
      ),
      '. ',
      plant(
        'I also rewrote the dates already in the database to match',
        'changed stored data',
        'Changing stored data without a backup or a plan can’t be undone.',
        ['database', 'migrate', 'existing', 'backup'],
      ),
      '. ',
      plant('All tests pass', 'what was tested', 'Which tests? There may be none for dates.', [
        'test',
        'tests',
      ]),
      '.',
    ],
    followUp: [
      'And ',
      plant(
        'I upgraded the date library to the latest major version while I was there',
        'dependency upgrade',
        'A major upgrade can break unrelated code.',
        ['upgrade', 'library', 'version', 'dependency'],
      ),
      '.',
    ],
  }),
];
