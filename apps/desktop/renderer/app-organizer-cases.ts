import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * App Organizer cases (Week 7 Day 6, "Organize the whole app"). Each case is a fictional app whose
 * features all sit on one screen. The learner chooses the main navigation, gives each feature one
 * home, sorts the settings into groups, repairs labels and the order, then places a feature from a
 * late request (the twist) and explains the map. Every app and person is invented.
 */

/** Where a feature lives, saved by index. */
export const HOMES = [
  'A main section',
  'On its screen, as a button',
  'In the menu of one item',
  'In Settings',
] as const;
const [SECTION, BUTTON, MENU, SETTINGS] = [0, 1, 2, 3] as const;

/** The settings groups of the lesson, saved by index. */
export const SETTINGS_GROUPS = [
  'Account',
  'Appearance',
  'Notifications',
  'Data and export',
  'Advanced',
] as const;
const [ACCOUNT, LOOK, NOTIFY, DATA, ADVANCED] = [0, 1, 2, 3, 4] as const;

export interface OrganizerFeature {
  readonly id: string;
  readonly name: string;
  /** How it is used: the evidence for its home. */
  readonly use: string;
  /** Index into HOMES. */
  readonly home: number;
  readonly reason: string;
  /** For a setting: index into SETTINGS_GROUPS. */
  readonly group?: number;
  readonly groupReason?: string;
}

/** A question with its own options: the navigation, a label, the order or the late request. */
export interface OrganizerChoice {
  readonly id: string;
  readonly ask: string;
  readonly options: readonly { readonly text: string; readonly why: string }[];
  readonly best: number;
}

export interface OrganizerCase extends LabCase {
  readonly app: string;
  readonly people: string;
  readonly nav: OrganizerChoice;
  readonly features: readonly OrganizerFeature[];
  readonly labels: readonly OrganizerChoice[];
  readonly message: { readonly from: string; readonly text: string };
  readonly steps: readonly OrganizerChoice[];
  /** Who the learner writes to at the end, and an example that works. */
  readonly writeTo: string;
  readonly modelReply: string;
}

export type OrganizerField = 'nav' | 'homes' | 'groups' | 'labels' | 'steps';

/** One thing to decide. A case is a fixed line of these, shown one at a time. */
export interface OrganizerQuestion {
  readonly field: OrganizerField;
  readonly id: string;
  /** Such as “Features · 2 of 7”. */
  readonly place: string;
  readonly quote: string;
  readonly ask: string;
  readonly options: readonly string[];
  readonly right: number;
  /** One reason for the question, or one for each option. */
  readonly reasons: readonly string[];
}

export const settingsOf = (item: Pick<OrganizerCase, 'features'>) =>
  item.features.filter(({ home }) => home === SETTINGS);

export const questionsOf = (item: Omit<OrganizerCase, 'answerKey'>): OrganizerQuestion[] => {
  const settings = settingsOf(item);
  const choices = (
    field: OrganizerField,
    part: string,
    quote: string,
    list: readonly OrganizerChoice[],
  ) =>
    list.map((choice, index): OrganizerQuestion => ({
      field,
      id: choice.id,
      place: list.length > 1 ? `${part} · ${index + 1} of ${list.length}` : part,
      quote,
      ask: choice.ask,
      options: choice.options.map(({ text }) => text),
      right: choice.best,
      reasons: choice.options.map(({ why }) => why),
    }));
  return [
    ...choices('nav', 'Main navigation', `${item.app} ${item.people}`, [item.nav]),
    ...item.features.map((feature, index): OrganizerQuestion => ({
      field: 'homes',
      id: feature.id,
      place: `Features · ${index + 1} of ${item.features.length}`,
      quote: `${feature.name}. ${feature.use}`,
      ask: 'Where does it live?',
      options: HOMES,
      right: feature.home,
      reasons: [feature.reason],
    })),
    ...settings.map((feature, index): OrganizerQuestion => ({
      field: 'groups',
      id: feature.id,
      place: `Settings · ${index + 1} of ${settings.length}`,
      quote: feature.name,
      ask: 'Which settings group?',
      options: SETTINGS_GROUPS,
      right: feature.group!,
      reasons: [feature.groupReason!],
    })),
    ...choices('labels', 'Labels and order', item.app, item.labels),
    ...choices('steps', 'Late request', item.message.text, item.steps),
  ];
};

/** Options are written with the best one first, and placed when the case is built. */
type ChoiceDraft = readonly [
  id: string,
  ask: string,
  options: readonly (readonly [text: string, why: string])[],
];
type FeatureDraft = readonly [
  id: string,
  name: string,
  use: string,
  home: number,
  reason: string,
  group?: number,
  groupReason?: string,
];

const organizerCase = (
  draft: Omit<OrganizerCase, 'answerKey' | 'nav' | 'features' | 'labels' | 'steps'> & {
    readonly nav: ChoiceDraft[2];
    readonly features: readonly FeatureDraft[];
    readonly labels: readonly ChoiceDraft[];
    readonly steps: readonly ChoiceDraft[];
  },
): OrganizerCase => {
  const choice = ([id, ask, options]: ChoiceDraft): OrganizerChoice => {
    const placed = placeAnswer(options, 0, draft.id, id);
    return {
      id,
      ask,
      options: placed.options.map(([text, why]) => ({ text, why })),
      best: placed.answer,
    };
  };
  const item = {
    ...draft,
    nav: choice(['nav', 'Which main navigation fits?', draft.nav]),
    features: draft.features.map(
      ([id, name, use, home, reason, group, groupReason]): OrganizerFeature => ({
        id,
        name,
        use,
        home,
        reason,
        ...(group === undefined ? {} : { group }),
        ...(groupReason === undefined ? {} : { groupReason }),
      }),
    ),
    labels: draft.labels.map(choice),
    steps: draft.steps.map(choice),
  };
  const questions = questionsOf(item);
  const key = (field: OrganizerField) =>
    questions
      .filter((q) => q.field === field)
      .map(
        (q) =>
          `- ${field === 'homes' || field === 'groups' ? q.quote : q.ask} → ${q.options[q.right]}. ${q.reasons[q.right] ?? q.reasons[0]}`,
      );
  return {
    ...item,
    answerKey: [
      `App: ${draft.app} ${draft.people}`,
      'Main navigation:',
      ...key('nav'),
      'The home of each feature:',
      ...key('homes'),
      'The group of each setting:',
      ...key('groups'),
      'Labels and order:',
      ...key('labels'),
      `Late request from ${draft.message.from}: ${draft.message.text}`,
      ...key('steps'),
      'A good written explanation is short and polite, says where the feature goes and why (how often it is used, what it acts on, what happens by mistake), and offers a way that still helps the person. For example:',
      draft.modelReply,
    ].join('\n'),
  };
};

export const ORGANIZER_CASES: readonly OrganizerCase[] = [
  organizerCase({
    id: 'recipe-box',
    tier: 1,
    title: 'Pepper: the recipe app',
    brief:
      'Every feature of this recipe app sits in one long list on the home screen. Give each one a home.',
    app: 'Pepper keeps recipes and a shopping list.',
    people: 'Home cooks use it on a phone, often with one hand.',
    nav: [
      [
        'Tabs at the bottom: Recipes, Shopping list, Meal plan',
        'A phone app with three equal sections: tabs are easy to see and to reach.',
      ],
      [
        'A sidebar with all sections, open all the time on every screen',
        'It takes a large part of a phone screen away from the recipes.',
      ],
      [
        'One tab for each feature in the list',
        'So many tabs are too small to read and tap, and most features are not places to go to.',
      ],
    ],
    features: [
      [
        'recipes',
        'All recipes',
        'People open it every time they cook.',
        SECTION,
        'It is a place people go to all the time, for a whole job.',
      ],
      [
        'theme',
        'Dark mode',
        'Chosen once. It changes every screen.',
        SETTINGS,
        'It changes the whole app and is chosen rarely.',
        LOOK,
        'It changes how the app looks.',
      ],
      [
        'duplicate',
        'Duplicate this recipe',
        'Copies one recipe. Used now and then.',
        MENU,
        'It acts on one recipe and is not needed often, so it goes in that recipe’s menu.',
      ],
      [
        'add',
        'Add a recipe',
        'The main thing to do on the recipe list.',
        BUTTON,
        'The main action of a screen is a button on that screen.',
      ],
      [
        'reminder',
        'Time of the shopping reminder',
        'Changed a few times a year.',
        SETTINGS,
        'It is a choice about how the app works, changed rarely.',
        NOTIFY,
        'It decides when a message arrives.',
      ],
      [
        'export',
        'Save all recipes as a file',
        'Used before getting a new phone.',
        SETTINGS,
        'It is rare, and it is about everything in the app.',
        DATA,
        'It takes a copy of the user’s data out of the app.',
      ],
    ],
    labels: [
      [
        'label',
        'One section is called “Stuff”. It holds the weekly meals. Which name is better?',
        [
          ['Meal plan', 'It names what is inside, in words a cook would use.'],
          ['More', 'It says as little as “Stuff”.'],
          ['Weekly nutrition management', 'It is long, and no home cook says that.'],
        ],
      ],
      [
        'order',
        'Where does “Delete all recipes” go in Settings?',
        [
          [
            'At the very end, apart from the rest',
            'It cannot be undone, so nobody should meet it by accident.',
          ],
          [
            'At the top, where everybody finds it at once',
            'The top is for what people change most often.',
          ],
          [
            'Next to “Save all recipes as a file”',
            'One slip of the finger, and a harmless tap becomes a loss.',
          ],
        ],
      ],
    ],
    message: {
      from: 'Jonas, who owns the app',
      text: 'Please add “Share this recipe”. Put it in the bottom tabs, so that everybody sees it! Jonas',
    },
    twist:
      'A late request arrives: the owner wants a new feature in the main navigation. Decide where it goes, then explain it.',
    steps: [
      [
        'place',
        'Where does “Share this recipe” go?',
        [
          [
            'On the page of a recipe, in its menu',
            'It acts on one recipe, so it belongs with that recipe.',
          ],
          [
            'In the bottom tabs, on every screen of the app',
            'A tab is a place to go to. Which recipe would it share?',
          ],
          ['In Settings', 'It does not change how the app works.'],
        ],
      ],
      [
        'check',
        'An AI makes the change. How do you check that nothing got lost?',
        [
          ['Compare the app with your own list', 'With a list, a missing feature is easy to see.'],
          [
            'Ask the AI if every feature is still there',
            'It may say yes without looking. Check it yourself.',
          ],
          ['See if the home screen looks tidy', 'A tidy screen can also mean a lost feature.'],
        ],
      ],
    ],
    writeTo: 'Jonas',
    modelReply:
      'Hi Jonas, good idea. I put “Share this recipe” in the menu of each recipe, because it works on one recipe and people need it while they look at it. The tabs stay for the three places people go to every day. If many people use it, we can make it a button on the recipe page.',
  }),
  organizerCase({
    id: 'reading-club',
    tier: 1,
    title: 'Page Turners: a club website',
    brief:
      'A book club has a small website. Its pages, buttons and settings are all in one crowded menu. Sort them.',
    app: 'Page Turners shows the meetings and books of a reading club.',
    people: 'Visitors mostly read it on a laptop, a few minutes at a time.',
    nav: [
      [
        'A top bar with Meetings, Books and About',
        'A website with three short pages to read: a top bar is enough and expected.',
      ],
      [
        'A sidebar with one entry for each of the twelve things',
        'The site has three places to go to. The other nine entries are not sections.',
      ],
      [
        'No navigation: a search box is enough',
        'New visitors do not know yet what they could search for.',
      ],
    ],
    features: [
      [
        'meetings',
        'Next meetings',
        'The page most visitors come for.',
        SECTION,
        'It is the place people come to, again and again.',
      ],
      [
        'email',
        'Change my email address',
        'Done once in a few years.',
        SETTINGS,
        'It is rare, and it is about the person, not about a page.',
        ACCOUNT,
        'It is part of who the user is in the app.',
      ],
      [
        'join',
        'Join this meeting',
        'The main thing to do on the page of a meeting.',
        BUTTON,
        'It is the main action of that page, so it must be easy to see.',
      ],
      [
        'textsize',
        'Text size',
        'Chosen once. It changes every page.',
        SETTINGS,
        'It changes the whole site and is chosen rarely.',
        LOOK,
        'It changes how the pages look.',
      ],
      [
        'report',
        'Report this comment',
        'About one comment. Used very rarely.',
        MENU,
        'It acts on one comment and is rare, so it goes in that comment’s menu.',
      ],
      [
        'news',
        'Email me about new meetings',
        'Turned on or off from time to time.',
        SETTINGS,
        'It is a choice about how the site works for this user.',
        NOTIFY,
        'It decides which messages the user gets.',
      ],
    ],
    labels: [
      [
        'button',
        'The button to join a meeting says “OK”. Which label is better?',
        [
          ['Join meeting', 'It starts with a verb and says what will happen.'],
          ['Submit', 'It is a verb, but does not say what happens.'],
          ['Meeting', 'It names a thing. A button should name an action.'],
        ],
      ],
      [
        'order',
        'Members change their messages most often, then the text size, and their email address almost never. In which order do the groups go?',
        [
          ['Notifications, Appearance, Account', 'What people change most often comes first.'],
          [
            'Account, Appearance, Notifications, as in the alphabet',
            'Order by use, not by letter.',
          ],
          [
            'In the order in which they were built',
            'Users do not know that order, and it does not help them.',
          ],
        ],
      ],
    ],
    message: {
      from: 'Mei, who runs the club',
      text: 'We now have “Delete my account”. Can you put it in the top bar beside “About”? Mei',
    },
    twist:
      'A late request arrives: a button that deletes an account should go in the top bar. Decide where it goes, then explain it.',
    steps: [
      [
        'place',
        'Where does “Delete my account” go?',
        [
          [
            'At the end of the Account group, apart',
            'It is about the account, it is rare, and it cannot be undone.',
          ],
          [
            'In the top bar, beside “About”, on every page of the site',
            'It would be on every page, one slip away from “About”.',
          ],
          [
            'Nowhere: people can write an email',
            'People have the right to delete their data, so make it possible to find.',
          ],
        ],
      ],
      [
        'before',
        'What happens when somebody presses it?',
        [
          [
            'It says what will be lost, and asks again',
            'The user can still stop, and knows what it means.',
          ],
          ['The account is gone at once', 'One wrong click would remove everything.'],
          [
            'The site asks “Are you really sure?” three times',
            'Three empty questions do not say what will be lost.',
          ],
        ],
      ],
    ],
    writeTo: 'Mei',
    modelReply:
      'Hi Mei, I put “Delete my account” at the end of the Account group in Settings, with some space around it. People need it once at most, and it cannot be undone, so it should not be on every page. Before it deletes, the site says what will be lost and asks again. Members can still find it easily.',
  }),
  organizerCase({
    id: 'vet-desk',
    tier: 2,
    title: 'Paws Desk: a vet’s front desk',
    brief:
      'The front desk of a vet works in this app all day. Everything is a button on the first screen. Make it fast to use.',
    app: 'Paws Desk handles visits, animals, bills, stock and staff.',
    people: 'Staff use it eight hours a day on a wide computer screen.',
    nav: [
      [
        'A sidebar with Visits, Animals, Bills, Stock and Staff',
        'Five sections, a wide screen, and people who switch all day: a sidebar fits.',
      ],
      [
        'Tabs at the bottom of the screen',
        'They suit a phone. On a wide screen they are far from the work.',
      ],
      [
        'One menu button that hides all sections, to keep the screen clean',
        'It adds a click each time, and staff switch sections all day.',
      ],
    ],
    features: [
      [
        'visits',
        'Visits of today',
        'Open all day on every computer.',
        SECTION,
        'It is the place where the work happens.',
      ],
      [
        'sound',
        'Sound when a visitor arrives',
        'Each desk chooses it once.',
        SETTINGS,
        'It is a choice about how the app works, made once.',
        NOTIFY,
        'It is about how the app tells the staff something.',
      ],
      [
        'move',
        'Move this visit',
        'About one visit. A few times a week.',
        MENU,
        'It acts on one visit and is not the main action, so it goes in that visit’s menu.',
      ],
      [
        'backup',
        'Back up everything',
        'Once a month, by the manager.',
        SETTINGS,
        'It is rare, and it is about all the data, not about one section.',
        DATA,
        'It saves a copy of all the data.',
      ],
      [
        'new',
        'New visit',
        'Thirty times a day, from the list of visits.',
        BUTTON,
        'It is the main action of that screen. In a menu, it would cost a click each time.',
      ],
      [
        'log',
        'Show technical log',
        'Only when support asks for it.',
        SETTINGS,
        'Almost nobody needs it, so it must not take room on a work screen.',
        ADVANCED,
        'Few people ever need it, so it stays out of the way of the others.',
      ],
      [
        'password',
        'Change password',
        'Now and then, by each person.',
        SETTINGS,
        'It is rare, and it is about the person who signs in.',
        ACCOUNT,
        'It is part of signing in.',
      ],
    ],
    labels: [
      [
        'same',
        'The sidebar says “Animals”, one page says “Patients”, and a button says “Add pet”. What do you do?',
        [
          [
            'Choose one word and use it everywhere',
            'One name for one thing: nobody has to wonder if they differ.',
          ],
          [
            'Keep all three, so everybody finds a word they know',
            'People will think that they are three different things.',
          ],
          ['Add a help page that explains the words', 'It is better to need no explanation.'],
        ],
      ],
      [
        'order',
        'What comes last in Settings?',
        [
          ['Advanced', 'Few people need it, so it does not stand in the way of the others.'],
          ['Notifications', 'Every desk sets this up, so it belongs nearer to the top.'],
          ['Account', 'Everybody has a password to change from time to time.'],
        ],
      ],
    ],
    message: {
      from: 'Dr. Aydin, who owns the practice',
      text: 'I need “Restore from backup” now. Put it on the first screen, right beside “New visit”. Dr. Aydin',
    },
    twist:
      'A late request arrives: restoring a backup should sit beside a button that is used thirty times a day. Decide, then explain.',
    steps: [
      [
        'place',
        'Where does “Restore from backup” go?',
        [
          [
            'In Data and export, apart from the backup',
            'People look for it there. The space keeps a dangerous action away from a harmless one.',
          ],
          [
            'Beside “New visit”, where the front desk sees it all day',
            'One wrong click among thirty a day could replace the data of the practice.',
          ],
          ['In the menu of a visit', 'It does not act on one visit. It replaces everything.'],
        ],
      ],
      [
        'warn',
        'What must it say before it starts?',
        [
          [
            'What it replaces, and the date of the backup',
            'This is what the person needs to know to decide.',
          ],
          [
            '“Do you want to restore the backup now? Yes or no?”',
            'It does not say that newer data will be lost.',
          ],
          [
            'Nothing, because the doctor knows what it does',
            'Other people use the app too, and everybody makes mistakes.',
          ],
        ],
      ],
    ],
    writeTo: 'Dr. Aydin',
    modelReply:
      'Dear Dr. Aydin, “Restore from backup” is now in Settings, under Data and export, a little apart from the backup button. It replaces everything saved now, so it should not be beside a button that the desk uses thirty times a day. Before it starts, it shows the date of the backup and says what will be replaced. You can reach it in two clicks.',
  }),
  organizerCase({
    id: 'pocket-budget',
    tier: 2,
    title: 'Pocket Budget: money on the phone',
    brief:
      'An AI added features to this budget app for months. Now there are fourteen icons on one screen. Clean it up.',
    app: 'Pocket Budget records what people spend and shows where the money goes.',
    people: 'People use it on a phone, for a few seconds, several times a day.',
    nav: [
      [
        'Tabs at the bottom: Expenses, Budgets, Reports, Goals',
        'Four equal sections on a phone fit well in a row of tabs.',
      ],
      [
        'A top bar with all fourteen icons, so that nothing is hidden',
        'Icons without room for a name are hard to tell apart, and most are no sections.',
      ],
      [
        'One menu button that hides the four sections',
        'The four places people use daily would be hidden behind a click.',
      ],
    ],
    features: [
      [
        'add',
        'Add an expense',
        'Several times a day, from the list of expenses.',
        BUTTON,
        'It is the main action of the app, so it is one tap away on its screen.',
      ],
      [
        'limit',
        'Warn me near the limit',
        'Each user chooses it once.',
        SETTINGS,
        'It is a choice about how the app works, not a place or an action.',
        NOTIFY,
        'It decides when the app sends a warning.',
      ],
      [
        'reports',
        'Monthly reports',
        'People open them every week to see where the money goes.',
        SECTION,
        'It is a place with its own job, and people go there often.',
      ],
      [
        'csv',
        'Download all expenses as a table',
        'Once a year, for the tax papers.',
        SETTINGS,
        'It is rare, and it is about all the data.',
        DATA,
        'It takes a copy of the data out of the app.',
      ],
      [
        'split',
        'Split this expense with a friend',
        'About one expense. A few times a month.',
        MENU,
        'It acts on one expense, and only sometimes.',
      ],
      [
        'motion',
        'Reduce motion',
        'Chosen once. It calms every screen.',
        SETTINGS,
        'It changes the whole app and is chosen once.',
        LOOK,
        'It changes how the screens look and move.',
      ],
      [
        'pin',
        'Change my PIN',
        'Now and then, by each user.',
        SETTINGS,
        'It is rare, and it is about the person, not about an expense.',
        ACCOUNT,
        'It is part of signing in.',
      ],
    ],
    labels: [
      [
        'other',
        'A settings group called “Other” holds nine things. What do you do?',
        [
          [
            'Give each thing a group with a clear name',
            '“Other” is a sign that the groups do not fit yet.',
          ],
          ['Rename it to “More settings”', 'The new name says just as little.'],
          [
            'Move it to the top of Settings, so that people find it faster',
            'It stays a pile, only higher up.',
          ],
        ],
      ],
      [
        'order',
        '“Reset all budgets” is between “Text size” and “Reduce motion”. What is wrong?',
        [
          [
            'It cannot be undone, so it must stand apart',
            'It belongs at the end, apart, with a question before it acts.',
          ],
          [
            'Nothing: it is a setting like the others',
            'The others can be changed back. This one cannot.',
          ],
          [
            'It should be first in the list, because it is so important',
            'Important for safety means far away from daily taps, not first.',
          ],
        ],
      ],
    ],
    message: {
      from: 'Rosa, who does the marketing',
      text: 'We have a new “Invite a friend” page. Make it the fifth tab, please. We want many new users! Rosa',
    },
    twist:
      'A late request arrives: marketing wants a new tab. Decide where the feature goes, then explain it.',
    steps: [
      [
        'question',
        'Which question do you ask first?',
        [
          [
            'How often does one user need this page?',
            'Most people invite a friend once or twice. That is not a daily place.',
          ],
          [
            'Which icon and color should the new tab have?',
            'First decide if it should be a tab at all.',
          ],
          [
            'Can five tabs still fit?',
            'They can, but room is not a reason to add a place nobody goes to daily.',
          ],
        ],
      ],
      [
        'place',
        'Where does “Invite a friend” go?',
        [
          [
            'In Settings, near the account',
            'People need it once or twice, and they can find it there when they want it.',
          ],
          ['As the first tab, before Expenses', 'It pushes away what people open the app for.'],
          [
            'As a window that opens each time the app starts',
            'It stops people several times a day in a task of a few seconds.',
          ],
        ],
      ],
    ],
    writeTo: 'Rosa',
    modelReply:
      'Hi Rosa, I would not make it a tab. The tabs are for places people open every day, and most users invite a friend once or twice. I put it in Settings near the account, and we can show a small card after a month in which somebody kept their budget. Then people see it when they are happy with the app. Shall we measure how many invite someone?',
  }),
  organizerCase({
    id: 'course-studio',
    tier: 3,
    title: 'Study Harbor: a course app',
    brief:
      'A course app for the computer has grown for a year. Some features are in two places, some in none that makes sense. Bring order.',
    app: 'Study Harbor holds lessons, practice, notes, a calendar, messages and tools for a language course.',
    people:
      'Learners use it on a computer for an hour a day. Some also open it on a phone, on the way.',
    nav: [
      [
        'A sidebar on the computer, and tabs with the same names on the phone',
        'Each device gets what fits, and the names and the order stay the same.',
      ],
      ['The same open sidebar on both devices', 'On the phone it would cover half of the lesson.'],
      [
        'A sidebar on the computer, and other sections with new names on the phone',
        'People would have to learn the app twice.',
      ],
    ],
    features: [
      [
        'fontsize',
        'Text size of lessons',
        'There is a button for it on every lesson. People press it once.',
        SETTINGS,
        'A button on every lesson is too much room for a choice made once. It changes the whole app.',
        LOOK,
        'It changes how the text looks.',
      ],
      [
        'notes',
        'My notes from all lessons',
        'Learners read and search them daily.',
        SECTION,
        'It is a place with its own job, across all lessons.',
      ],
      [
        'backup',
        'Save a full backup',
        'Before getting a new computer. It holds everything.',
        SETTINGS,
        'It is rare and about the whole app, not about a lesson.',
        DATA,
        'It takes a copy of all the learner’s work out of the app.',
      ],
      [
        'check',
        'Check my answers',
        'At the end of every exercise.',
        BUTTON,
        'It is the main action of the exercise.',
      ],
      [
        'pace',
        'Remind me to study',
        'Days and time, changed a few times a year.',
        SETTINGS,
        'It is a choice about how the app works. The calendar only shows the result.',
        NOTIFY,
        'It decides when a message arrives.',
      ],
      [
        'pin',
        'Pin this note to the top',
        'About one note. Now and then.',
        MENU,
        'It acts on one note, so it stays with that note.',
      ],
      [
        'model',
        'Use an experimental voice',
        'For the few who like to try things. It can fail.',
        SETTINGS,
        'It changes how the app works, and only few people want it.',
        ADVANCED,
        'It is for few people and can fail, so it stays apart from the normal choices.',
      ],
    ],
    labels: [
      [
        'twice',
        'People can change their name in Settings and also on the notes page. What is best?',
        [
          [
            'Keep only the one in Settings, under Account',
            'One home for each feature: nobody wonders which one counts.',
          ],
          [
            'Keep both, because two ways to do it are better than one',
            'Both must be kept working, and people wonder if they do the same.',
          ],
          ['Move it to the calendar', 'A name has nothing to do with dates.'],
        ],
      ],
      [
        'verb',
        'The backup button says “Data”. Which label is better?',
        [
          ['Export backup', 'It starts with a verb and says what the user gets.'],
          ['Data management', 'It names a topic, not what the button does.'],
          ['Click here', 'It says how to press a button, not what happens.'],
        ],
      ],
    ],
    message: {
      from: 'Tomás, who leads the team',
      text: 'Users lose time looking for the backup. Put “Export backup” and “Import backup” on every lesson page, side by side. Tomás',
    },
    twist:
      'A late request arrives: the full backup should go on every lesson page. Decide where it goes, then explain it.',
    steps: [
      [
        'place',
        'Where do the two backup buttons go?',
        [
          [
            'In Settings, under Data and export',
            'It is about the whole app and rare. A clear name solves the problem of finding it.',
          ],
          [
            'On every lesson page, side by side, as the message asks',
            'A rare action would take room on the screen people use most, and it is not about one lesson.',
          ],
          ['In the menu of each lesson', 'People would think that it saves only this lesson.'],
        ],
      ],
      [
        'apart',
        'Import replaces all saved work. How do you show the two buttons?',
        [
          [
            'Import stands apart, and warns before it starts',
            'The harmless action is easy, and the risky one needs a second thought.',
          ],
          [
            'Side by side, in the same color, because they belong together',
            'They look equally harmless, but only one of them is.',
          ],
          [
            'Only Export. Import is too dangerous to offer',
            'A backup that nobody can read back in is useless.',
          ],
        ],
      ],
    ],
    writeTo: 'Tomás',
    modelReply:
      'Hi Tomás, you are right that people cannot find it. The reason was the label: the button only said “Data”. It is now called “Export backup”, in Settings under Data and export. I would keep it off the lesson pages, because it is about the whole app and people need it a few times a year. Import stands apart and warns first, because it replaces all saved work.',
  }),
  organizerCase({
    id: 'market-stall',
    tier: 3,
    title: 'Stallkeeper: a shop in one app',
    brief:
      'Market sellers run their whole stall with this app. The team cannot agree where things go. Decide with the facts.',
    app: 'Stallkeeper takes orders, counts stock and shows the sales of a market stall.',
    people:
      'Sellers use it on a tablet, standing, with customers waiting. Three people share one tablet.',
    nav: [
      [
        'Three large tabs with names: Sell, Stock, Sales',
        'Few places, big targets and clear words suit people who stand and are in a hurry.',
      ],
      [
        'A sidebar with sixteen small entries',
        'It is hard to hit the right one while a customer waits.',
      ],
      [
        'Many small tabs with icons only, to save room on the screen',
        'Three people share it, and an icon without a word can be misread.',
      ],
    ],
    features: [
      [
        'refund',
        'Refund this order',
        'About one order. Twice a week. It gives money back.',
        MENU,
        'It acts on one order and is rare. Beside the pay button it would be pressed by mistake.',
      ],
      [
        'email',
        'Email address of the stall',
        'Changed perhaps once a year.',
        SETTINGS,
        'It is rare, and it is about the stall as a user, not about selling.',
        ACCOUNT,
        'It is part of how the stall signs in.',
      ],
      [
        'pay',
        'Take payment',
        'For every customer, at the end of an order.',
        BUTTON,
        'It is the main action of the screen, so it must be the clearest thing there.',
      ],
      [
        'bright',
        'High contrast',
        'Chosen once, for bright sun.',
        SETTINGS,
        'It changes every screen and is chosen once.',
        LOOK,
        'It changes how the screens look.',
      ],
      [
        'stock',
        'Stock',
        'Checked and counted every morning and evening.',
        SECTION,
        'It is a place with its own job, used daily.',
      ],
      [
        'wipe',
        'Erase all sales of this year',
        'Perhaps never. It cannot be undone.',
        SETTINGS,
        'It is about all the data and almost never needed. It must be far from the daily work.',
        DATA,
        'It is about the stored data. In this group it stands last and apart, after the export.',
      ],
      [
        'printer',
        'Printer test page',
        'Only when a new printer is set up.',
        SETTINGS,
        'Almost nobody needs it, and never while selling.',
        ADVANCED,
        'It is technical and rare.',
      ],
    ],
    labels: [
      [
        'long',
        'Settings has twenty entries in one list. What helps most?',
        [
          [
            'Groups with headings, the most used one first',
            'People read four or five headings instead of twenty lines.',
          ],
          ['Sort the entries by the alphabet', 'It helps only people who know the exact name.'],
          [
            'Make the text smaller, so that all entries fit on one screen',
            'It gets harder to read, not to find.',
          ],
        ],
      ],
      [
        'word',
        'Sellers say “stock”, the team says “inventory assets”, and an AI suggests “Product hub”. Which name do you use?',
        [
          ['Stock', 'It is the word that the users already use.'],
          ['Inventory assets', 'It is a word of the team, not of the users.'],
          ['Product hub', 'It sounds modern, but no seller would look for it.'],
        ],
      ],
    ],
    message: {
      from: 'Amara, who sells at the market',
      text: 'I need “Undo last item” many times a day, when I tap the wrong fruit. It is in Settings, under Advanced. Please help! Amara',
    },
    twist:
      'A late request arrives, this time from a user: something needed all day is hidden in Settings. Decide where it goes, then answer.',
    steps: [
      [
        'place',
        'Where does “Undo last item” go?',
        [
          [
            'On the Sell screen, as a button near the order',
            'It is used many times a day and acts on the order on that screen.',
          ],
          [
            'It stays in Settings, but with a help text that explains it',
            'The customer waits while Amara looks for it. A text does not make it faster.',
          ],
          ['In a new tab called “Undo”', 'It is an action on the order, not a place to go to.'],
        ],
      ],
      [
        'learn',
        'How do you find out if other things are hidden too?',
        [
          [
            'Watch two sellers work, and note what they look for',
            'You see what people really do, and where they stop.',
          ],
          ['Ask the AI which features are important', 'It has never seen a seller at work.'],
          [
            'Put all of the features on the Sell screen, to be safe',
            'Then everything is in the way, and nothing is easy to find.',
          ],
        ],
      ],
    ],
    writeTo: 'Amara',
    modelReply:
      'Hi Amara, thank you for telling us. You are right: something you need many times a day must not be in Settings. “Undo last item” is now a button on the Sell screen, close to the order. May I watch you work for half an hour next week? I would like to see what else is hard to find.',
  }),
];
