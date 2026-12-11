import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Component Playground practice cases (Week 7 Day 1, "Front-end component thinking"). Each
 * case is one screen of a fictional project, as a sketch and its user-visible behaviour. The
 * learner judges a proposed component split, traces data in and events out (and spots
 * implementation guesses stated as facts), decides who owns the shared data, judges what each
 * state shows the user, then rules on a twist. Sample data only.
 */

export type SplitVerdict = 'keep' | 'merge' | 'split' | 'reuse';

export const SPLIT_VERDICTS: readonly { id: SplitVerdict; label: string; meaning: string }[] = [
  { id: 'keep', label: 'Keep it', meaning: 'One clear job: a good component.' },
  {
    id: 'merge',
    label: 'Too small: fold it in',
    meaning: 'No job of its own. Splitting it out only adds files.',
  },
  {
    id: 'split',
    label: 'Too big: split it',
    meaning: 'Several jobs in one part: hard to read and to change.',
  },
  {
    id: 'reuse',
    label: 'One repeated part',
    meaning: 'The same layout with different data: one component, used many times.',
  },
];

export type TraceVerdict = 'prop' | 'state' | 'event' | 'guess';

export const TRACE_VERDICTS: readonly { id: TraceVerdict; label: string; meaning: string }[] = [
  { id: 'prop', label: 'Data in (prop)', meaning: 'Given to the part so it can show itself.' },
  {
    id: 'state',
    label: 'State',
    meaning: 'Data that changes while the user interacts.',
  },
  {
    id: 'event',
    label: 'Event out',
    meaning: 'The part tells its owner that something happened.',
  },
  {
    id: 'guess',
    label: 'Unconfirmed guess',
    meaning: 'A library, hook, file or request stated as fact before anyone checked the project.',
  },
];

export type FeedbackVerdict = 'ok' | 'vague' | 'unsafe' | 'wrong';

export const FEEDBACK_VERDICTS: readonly {
  id: FeedbackVerdict;
  label: string;
  meaning: string;
}[] = [
  { id: 'ok', label: 'Clear and safe', meaning: 'Says what happened and what to do next.' },
  {
    id: 'vague',
    label: 'Unhelpful',
    meaning: 'The user cannot tell what happened or how to recover.',
  },
  {
    id: 'unsafe',
    label: 'Leaks something',
    meaning: 'Internal details, a stack trace, a key or personal data the user should never see.',
  },
  {
    id: 'wrong',
    label: 'Wrong for this state',
    meaning: 'What shows does not match what actually happened.',
  },
];

export interface SplitRow {
  readonly id: string;
  readonly text: string;
  readonly verdict: SplitVerdict;
  readonly why: string;
}

export interface TraceRow {
  readonly id: string;
  readonly text: string;
  readonly verdict: TraceVerdict;
  readonly why: string;
}

export interface FeedbackRow {
  readonly id: string;
  /** The state, such as Loading, Empty, Error, Invalid input or Success. */
  readonly state: string;
  /** What the screen shows in that state. */
  readonly text: string;
  readonly verdict: FeedbackVerdict;
  readonly why: string;
}

export interface ComponentCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** The screen's name and job. */
  readonly screen: string;
  /** A text sketch of the screen, one line each, for a monospace block. */
  readonly sketch: readonly string[];
  /** What a user can see and do: the confirmed behaviour. */
  readonly behaviour: readonly string[];
  readonly split: readonly SplitRow[];
  readonly trace: readonly TraceRow[];
  /** “Who owns the shared data?” */
  readonly ownerQuestion: string;
  readonly owners: readonly string[];
  readonly ownerAnswer: number;
  readonly ownerWhy: string;
  readonly feedback: readonly FeedbackRow[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "split", "trace", "owner", "feedback", or a row id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<ComponentCase, 'answerKey' | 'split' | 'trace' | 'feedback'> & {
  readonly split: readonly (readonly [string, SplitVerdict, string, string])[];
  readonly trace: readonly (readonly [string, TraceVerdict, string, string])[];
  readonly feedback: readonly (readonly [string, FeedbackVerdict, string, string, string])[];
};

const makeCase = (written: Spec): ComponentCase => {
  const owner = placeAnswer(written.owners, written.ownerAnswer, written.id, 'owner');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'twist');
  const spec: Spec = {
    ...written,
    owners: owner.options,
    ownerAnswer: owner.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const split = spec.split.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const trace = spec.trace.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const feedback = spec.feedback.map(([id, verdict, state, text, why]) => ({
    id,
    verdict,
    state,
    text,
    why,
  }));
  return {
    ...spec,
    split,
    trace,
    feedback,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Screen: ${spec.screen}`,
      `Behaviour: ${spec.behaviour.join(' ')}`,
      ...split.map(
        (s) => `Proposed part "${s.text}" is ${labelOf(SPLIT_VERDICTS, s.verdict)}: ${s.why}`,
      ),
      ...trace.map((t) => `Trace "${t.text}" is ${labelOf(TRACE_VERDICTS, t.verdict)}: ${t.why}`),
      `${spec.ownerQuestion} ${spec.owners[spec.ownerAnswer]} (${spec.ownerWhy})`,
      ...feedback.map(
        (f) =>
          `${f.state} showing "${f.text}" is ${labelOf(FEEDBACK_VERDICTS, f.verdict)}: ${f.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'An AI proposed how to build this screen. Judge its component split, trace data in and events out, decide who owns the shared data, judge what each state shows the user, then rule on what comes up.';

export const COMPONENT_CASES: readonly ComponentCase[] = [
  makeCase({
    id: 'recipe-box-list',
    tier: 1,
    title: 'Recipe Box: the recipe list',
    brief: BRIEF,
    project: 'Recipe Box, a local app that saves recipes with tags',
    screen: 'Recipes: browse your saved recipes and open one.',
    sketch: [
      'Recipes                      [+ New recipe]',
      '[ Search recipes…            ]',
      '+-------------+  +-------------+',
      '| Pancakes    |  | Lentil soup |',
      '| 20 min quick|  | 45 min vegan|',
      '+-------------+  +-------------+',
    ],
    behaviour: [
      'Typing in the search box shows only recipes whose title matches.',
      'Each card shows the title, cooking time and tags; clicking it opens the recipe.',
      '“+ New recipe” opens the new-recipe screen.',
      'With no recipes saved, “No recipes yet. Add your first one.” shows.',
    ],
    split: [
      [
        's1',
        'keep',
        'RecipeCard: shows one recipe’s title, time and tags; used once per recipe.',
        'One job, repeated for every recipe: the classic component.',
      ],
      [
        's2',
        'keep',
        'SearchBar: the search box and its label.',
        'One clear job: take the search text.',
      ],
      [
        's3',
        'merge',
        'RecipeTime: the “20 min” text inside a card.',
        'One line of text with no behaviour: leave it inside RecipeCard.',
      ],
      [
        's4',
        'split',
        'RecipeListAndSearch: filters the recipes and also draws every card.',
        'Two jobs in one part. Searching and listing change for different reasons.',
      ],
      [
        's5',
        'reuse',
        'PancakeCard and SoupCard: one card for each kind of recipe.',
        'Same layout, different data: one RecipeCard with props.',
      ],
    ],
    trace: [
      [
        't1',
        'prop',
        'RecipeCard gets the title, minutes and tags from the list.',
        'Data handed down so the card can show itself.',
      ],
      [
        't2',
        'state',
        'The search text changes as the user types.',
        'It changes during use: state.',
      ],
      [
        't3',
        'event',
        'RecipeCard tells the page “this recipe was clicked”.',
        'A signal up; the page decides to open the recipe.',
      ],
      [
        't4',
        'guess',
        'The search text is stored in Redux.',
        'Nobody checked. Read package.json and a similar screen before naming a library.',
      ],
    ],
    ownerQuestion: 'Which part should own the search text?',
    owners: [
      'The page (RecipesPage): it passes the text to SearchBar and filters the list with it.',
      'SearchBar alone.',
      'Each RecipeCard.',
      'A global store, to be safe.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'SearchBar shows the text and the list filters by it, so the closest part above both owns it: data down, events up. A global store for one screen is overengineering.',
    feedback: [
      [
        'f1',
        'ok',
        'Empty',
        '“No recipes yet. Add your first one.” with a New recipe button',
        'Says what is going on and what to do.',
      ],
      [
        'f2',
        'wrong',
        'Loading',
        '“No recipes yet.”',
        'While loading, the recipes may well exist: saying there are none is false. Show a loading placeholder.',
      ],
      [
        'f3',
        'vague',
        'Error',
        '“Error.”',
        'What failed, and what can the user do? “Could not load your recipes. Try again.” with a Retry button.',
      ],
      [
        'f4',
        'unsafe',
        'Error',
        '“TypeError: Cannot read properties of undefined (reading ’map’) at RecipeList.jsx:14”',
        'Internal details are for developers: log them, and show the user a plain message.',
      ],
    ],
    twist: 'The AI suggests: “I’ll add React Router and a Zustand store for the search.”',
    twistOptions: [
      'First read package.json and a similar screen, and use the routing and state pattern the project already has.',
      'Accept: they are popular libraries.',
      'Accept the store only.',
      'Ask the AI which is better and do what it says.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Inventing new patterns is a classic mistake. The project may already route and hold state another way: read before adding.',
    hints: {
      split: 'For each part ask: what is its one job? Is it really just another copy of a part?',
      trace: 'Given to the part, changing while used, signalled up, or stated without checking?',
    },
  }),
  makeCase({
    id: 'study-timer-settings',
    tier: 1,
    title: 'Study Timer: the settings screen',
    brief: BRIEF,
    project: 'Study Timer, a local page that counts down study blocks',
    screen: 'Settings: change the block length and the bell sound.',
    sketch: [
      '< Back                       Settings',
      'Block length   [ 25 ] minutes',
      'Bell sound     [ Bell 2  v]  [Play]',
      '                             [Save]',
    ],
    behaviour: [
      'Block length takes 5 to 60 minutes; otherwise “Choose 5 to 60 minutes” shows under the field.',
      'The bell menu lists three sounds; Play previews the chosen one.',
      'Save stores the settings and shows “Saved”; Back returns to the timer.',
    ],
    split: [
      [
        's1',
        'keep',
        'SettingsForm: the length field, the bell menu and Save, with its messages.',
        'One job: edit and save the settings.',
      ],
      ['s2', 'merge', 'SaveButtonLabel: the word “Save”.', 'A word is not a component.'],
      [
        's3',
        'keep',
        'BellPicker: the bell menu and its Play button.',
        'A clear job of its own, with its own behaviour (preview).',
      ],
      [
        's4',
        'split',
        'TimerAndSettings: runs the countdown and also edits the settings.',
        'Two screens’ jobs in one part.',
      ],
    ],
    trace: [
      ['t1', 'state', 'The length field’s value changes as the user types.', 'Changes during use.'],
      [
        't2',
        'event',
        'SettingsForm reports “saved with 25 minutes and Bell 2”.',
        'A signal up with the values; the owner stores them.',
      ],
      [
        't3',
        'prop',
        'BellPicker receives the list of three sounds and the chosen one.',
        'Data in so it can show itself.',
      ],
      [
        't4',
        'guess',
        'The form uses react-hook-form with controlled inputs.',
        'A library choice stated as fact. Check package.json and an existing form first.',
      ],
    ],
    ownerQuestion: 'Where should the “Choose 5 to 60 minutes” check happen first?',
    owners: [
      'In the form, before saving, with the message next to the field.',
      'Only after saving, on the timer screen.',
      'Nowhere: the user will notice.',
      'In BellPicker.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'Feedback belongs next to the input it is about, before anything is saved. The code that stores the value should still check it again.',
    feedback: [
      [
        'f1',
        'ok',
        'Invalid input',
        '“Choose 5 to 60 minutes” under the length field',
        'Says what is wrong and how to fix it, where the user is looking.',
      ],
      ['f2', 'vague', 'Invalid input', '“Invalid value.”', 'Which value, and what would be valid?'],
      [
        'f3',
        'ok',
        'Success',
        '“Saved” next to the button',
        'Confirms what happened, where it happened.',
      ],
      [
        'f4',
        'wrong',
        'Success',
        '“Saved” already showing when the screen opens',
        'Nothing was saved yet: a success message before the action is false.',
      ],
    ],
    twist: 'A tester types “-5” and then “abc” into Block length and presses Save.',
    twistOptions: [
      'Both show “Choose 5 to 60 minutes” and nothing is saved: input is untrusted, check it before saving.',
      'Save them: the timer will cope.',
      'Hide the field so nobody can type in it.',
      'Show “Error” and save anyway.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Every input is untrusted. Check it, say how to fix it, and never store a value the rest of the app cannot handle.',
    hints: {
      trace: 'Which lines name a library the project has not been checked for?',
      owner: 'Where is the user looking when they type a wrong value?',
    },
  }),
  makeCase({
    id: 'snack-shelf-add',
    tier: 2,
    title: 'Snack Shelf: search and add',
    brief: BRIEF,
    project: 'Snack Shelf, a local list of snacks you have at home',
    screen: 'Snack Shelf: search the list and add a snack.',
    sketch: [
      'Snack Shelf',
      '[ Search…            ]',
      '  Apple slices       3',
      '  Crackers           1',
      'Name [          ]  Amount [ 1 ]  [Add]',
    ],
    behaviour: [
      'Search filters the list as you type; when nothing matches, “No snacks match” shows.',
      'Add a snack: a name (required, up to 40 characters) and an amount.',
      'After adding, the snack appears in A to Z order and the form clears.',
    ],
    split: [
      [
        's1',
        'keep',
        'SnackList: shows the snacks in A to Z order, or “No snacks match”.',
        'One job: show the list.',
      ],
      [
        's2',
        'reuse',
        'SnackRow and SearchResultRow: one row for the full list, one for search results.',
        'The same row either way: one SnackRow.',
      ],
      [
        's3',
        'keep',
        'AddSnackForm: name, amount, Add, and its messages.',
        'One job: collect and submit a new snack.',
      ],
      ['s4', 'merge', 'AmountLabel: the word “Amount” above the field.', 'A label, not a part.'],
      [
        's5',
        'split',
        'SnackManager: searches, adds, sorts, saves to storage and draws the page.',
        'Five jobs in one part: the whole screen in disguise.',
      ],
    ],
    trace: [
      [
        't1',
        'prop',
        'SnackList receives the snacks that match the search, already sorted.',
        'Data in.',
      ],
      [
        't2',
        'event',
        'AddSnackForm reports “add Crackers, 2” when submitted.',
        'A signal up with the values.',
      ],
      ['t3', 'state', 'The list of snacks changes when one is added.', 'Changes during use.'],
      [
        't4',
        'guess',
        'Snacks are saved by a useSnacks hook in src/hooks.',
        'A file and hook named before anyone looked. It may exist: check first.',
      ],
      ['t5', 'state', 'The name field shows what the user types.', 'Changes as the user types.'],
    ],
    ownerQuestion: 'Who should own the list of snacks?',
    owners: [
      'The page: it gives SnackList the filtered list and handles AddSnackForm’s “add” event.',
      'AddSnackForm, since it adds snacks.',
      'SnackList and AddSnackForm each keep their own copy.',
      'The search box.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'Two copies drift apart: you add a snack and the list does not show it. One owner above both, data down, events up.',
    feedback: [
      [
        'f1',
        'ok',
        'Empty search',
        '“No snacks match “zzz”.” with a Clear search button',
        'Says why the list is empty and how to get it back.',
      ],
      [
        'f2',
        'unsafe',
        'Invalid input',
        '“Name failed regex /^[\\w ]{1,40}$/ in validateSnack()”',
        'Internal code shown to users. Say what to type instead.',
      ],
      [
        'f3',
        'ok',
        'Invalid input',
        '“Give the snack a name (up to 40 characters)” under the name field',
        'What is wrong and how to fix it, next to the field.',
      ],
      [
        'f4',
        'wrong',
        'Success',
        'The form clears, but the new snack only appears after a reload',
        'The screen says “done” by clearing, yet shows the old list: the copies have drifted.',
      ],
    ],
    twist:
      'The AI wants to add a SnackContext provider, a reducer and three new folders for this one screen.',
    twistOptions: [
      'Too much: keep the list in the page with the pattern the project already uses, and extract only when a second screen needs it.',
      'Accept: it will scale later.',
      'Accept the folders only.',
      'Move everything into one file instead.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Overengineering before the job is clear makes the code harder, not safer. Split when there is a reason.',
    hints: {
      split: 'Two parts that look the same with different data are one component.',
      f4: 'What does clearing the form tell the user? What does the list say?',
    },
  }),
  makeCase({
    id: 'habit-streak-today',
    tier: 2,
    title: 'Habit Streak: the Today screen',
    brief: BRIEF,
    project: 'Habit Streak, a page that counts how many days in a row you ticked a habit',
    screen: 'Today: tick today’s habits and see each streak.',
    sketch: [
      'Today                    2 of 4 done today',
      '[x] Read 20 pages            streak 6',
      '[ ] Walk 30 minutes          streak 2',
      '[ ] Drink water              Start today',
    ],
    behaviour: [
      'Each habit row shows its name, a tick box and its streak.',
      'Ticking a habit updates its streak and the “2 of 4 done today” summary at once.',
      'A habit with no ticks yet shows “Start today”.',
      'If saving a tick fails, the tick is undone and “Could not save. Try again.” shows on that row.',
    ],
    split: [
      [
        's1',
        'keep',
        'HabitRow: name, tick box and streak for one habit; one per habit.',
        'One job, repeated.',
      ],
      ['s2', 'keep', 'TodaySummary: “2 of 4 done today”.', 'One clear job.'],
      [
        's3',
        'merge',
        'TickBoxWrapper: a box around the tick box, with no behaviour of its own.',
        'A wrapper with no job: keep it inside HabitRow.',
      ],
      [
        's4',
        'split',
        'HabitRowAndSummary: draws a habit and also recounts the whole day.',
        'A row should not know about every other row.',
      ],
    ],
    trace: [
      [
        't1',
        'prop',
        'HabitRow receives the habit’s name, whether it is ticked today, and its streak.',
        'Data in.',
      ],
      ['t2', 'event', 'HabitRow reports “Read 20 pages ticked”.', 'A signal up.'],
      [
        't3',
        'state',
        'Which habits are ticked today changes as the user ticks.',
        'Changes during use.',
      ],
      [
        't4',
        'guess',
        'Ticks are sent to the server with POST /ticks.',
        'A request stated as fact: the app may save locally. Check first.',
      ],
      ['t5', 'prop', 'TodaySummary receives the done count and the total.', 'Data in.'],
    ],
    ownerQuestion:
      'TodaySummary must change when a HabitRow is ticked. Where should the ticks live?',
    owners: [
      'In the page above both: HabitRow reports the tick, the page updates it, and both get the new values.',
      'In each HabitRow; TodaySummary counts the ticked boxes on the screen.',
      'In TodaySummary.',
      'Reload them from storage every second.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'Two parts need the same data, so it lives above both. Reading the screen to count, or polling storage, is fragile and slow.',
    feedback: [
      [
        'f1',
        'ok',
        'Empty',
        '“Start today” on a habit with no ticks',
        'Friendly, and says what to do.',
      ],
      [
        'f2',
        'ok',
        'Error',
        '“Could not save. Try again.” on the row, and the tick is undone',
        'Honest about what failed, where, and how to recover.',
      ],
      [
        'f3',
        'wrong',
        'Error',
        'The tick stays done even though saving failed',
        'The screen shows success for something that did not happen.',
      ],
      [
        'f4',
        'vague',
        'Loading',
        'A blank white page for three seconds',
        'The user cannot tell whether it is loading or broken. Show placeholders.',
      ],
    ],
    twist: 'On a phone (390 px) the streak text overlaps the tick box.',
    twistOptions: [
      'Check HabitRow at 390 and 1280 px and let the row wrap; fixing the one HabitRow fixes every row.',
      'Fix the overlap on the first row only.',
      'Hide the streak on phones.',
      'Make the page 1280 px wide on phones too.',
    ],
    twistAnswer: 0,
    twistWhy:
      'This is what a repeated component buys you: one fix, every row. Always check both widths.',
    hints: {
      owner: 'Which parts need to know about a tick?',
    },
  }),
  makeCase({
    id: 'pet-clinic-booking',
    tier: 3,
    title: 'Pet Clinic Booking: book a visit',
    brief: BRIEF,
    project: 'Pet Clinic Booking, a small booking page (sample data only)',
    screen: 'Book a visit: choose a pet, a day and a free slot, then confirm.',
    sketch: [
      'Book a visit             step 1 of 2',
      'Pet   [ Biscuit  v]   Day [ Tue 14 v]',
      '[09:30] [10:00] [11:30]',
      'Phone [            ]           [Next]',
    ],
    behaviour: [
      'Choosing a day lists its free slots; taken slots are not shown.',
      '“Next” goes to a confirm view with the pet, day and time; “Back” keeps the choices.',
      'The phone number needs 7 to 15 digits; otherwise “Enter a phone number with 7 to 15 digits” shows.',
      'Confirming shows “Booked: Tuesday 10:00 for Biscuit”.',
    ],
    split: [
      [
        's1',
        'keep',
        'SlotPicker: shows the free slots for the chosen day and reports the chosen one.',
        'One job.',
      ],
      ['s2', 'keep', 'ConfirmView: shows the choices and the Confirm button.', 'One job.'],
      [
        's3',
        'reuse',
        'MondaySlots, TuesdaySlots and so on: one slot list per weekday.',
        'Same list, different day: one SlotPicker given the day.',
      ],
      [
        's4',
        'split',
        'BookingWizard: holds the form, checks the phone, calls the server, moves between steps and draws every field.',
        'The whole feature in one part.',
      ],
      ['s5', 'merge', 'PhoneLabelText: the words “Phone number”.', 'Text, not a component.'],
    ],
    trace: [
      ['t1', 'prop', 'SlotPicker receives the chosen day and its free slots.', 'Data in.'],
      ['t2', 'event', 'SlotPicker reports “10:00 chosen”.', 'A signal up.'],
      [
        't3',
        'state',
        'The chosen pet, day and slot must survive going to the confirm view and back.',
        'Changes during use and is shared across views.',
      ],
      [
        't4',
        'guess',
        'The confirm view is the route /book/confirm in React Router.',
        'It could be a route or a step on the same page. Read the router setup first.',
      ],
      [
        't5',
        'event',
        'ConfirmView reports “confirm pressed”; the owning code books the slot.',
        'A signal up; the owner does the booking.',
      ],
    ],
    ownerQuestion: '“Back” must keep the choices. Where should they live?',
    owners: [
      'Above both views (the booking page or the route parent), so both steps read the same values.',
      'In SlotPicker only.',
      'In the address bar, including the phone number and pet name.',
      'Nowhere: ask the user again.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'Data two views share lives above them. Personal data such as a phone number never goes in a URL: it ends up in history and logs.',
    feedback: [
      [
        'f1',
        'ok',
        'Invalid input',
        '“Enter a phone number with 7 to 15 digits” under the phone field',
        'Specific and next to the field.',
      ],
      [
        'f2',
        'unsafe',
        'Success',
        'The address becomes /book/confirm?phone=07700900123&pet=Biscuit',
        'A phone number in the URL is saved in history, shared links and server logs.',
      ],
      [
        'f3',
        'vague',
        'Empty',
        'A day with no free slots shows nothing at all under the day',
        'Say so: “No free slots on Tuesday. Try Wednesday.”',
      ],
      [
        'f4',
        'ok',
        'Success',
        '“Booked: Tuesday 10:00 for Biscuit”',
        'Confirms exactly what happened.',
      ],
    ],
    twist:
      'The AI puts the clinic’s booking-service key into BookingWizard so the page can call the service directly.',
    twistOptions: [
      'Remove it: anything in front-end code is visible to every visitor. The page calls your server, which keeps the key.',
      'Keep it: the code is minified.',
      'Move it to an environment variable that the front-end build reads.',
      'Encode it in Base64 first.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Minified, encoded or injected at build time, a front-end key still ships to every browser. Secrets stay on the server.',
    hints: {
      owner: 'Which choices do both views need? And which of them is personal?',
      twist: 'Where does a front-end build’s environment variable end up?',
    },
  }),
  makeCase({
    id: 'lost-found-board',
    tier: 3,
    title: 'Lost and Found: the board',
    brief: BRIEF,
    project: 'Lost and Found, a neighbourhood board of found items',
    screen: 'Board: browse found items by area, and report one with a photo.',
    sketch: [
      'Lost and Found        [All][Park][Station][Library]',
      '+-----------+ +-----------+',
      '| (photo)   | | (photo)   |',
      '| Blue scarf| | Keys      |',
      '| Park 3 May| | Station   |',
      '+-----------+ +-----------+',
      '[Report an item]',
    ],
    behaviour: [
      'Each card shows a photo, title, area and the date found.',
      'The area buttons narrow the cards; the choice stays in the address (?area=park) so a filtered link can be shared.',
      'Report an item: title (required), area, and a photo (JPEG or PNG, up to 5 MB).',
      'While the photo uploads, “Uploading… 40%” shows and Submit is disabled.',
    ],
    split: [
      ['s1', 'keep', 'ItemCard: one item’s photo, title, area and date.', 'One job, repeated.'],
      ['s2', 'keep', 'AreaFilter: the four area buttons; reports the chosen area.', 'One job.'],
      [
        's3',
        'split',
        'BoardPage: filters, draws the cards, uploads photos and checks the form, all in one file.',
        'Four jobs: the report form and the board change for different reasons.',
      ],
      ['s4', 'merge', 'CardDateText: the date line in a card.', 'A line of text inside ItemCard.'],
      [
        's5',
        'reuse',
        'ParkItemCard and StationItemCard: a card for each area.',
        'Same card, different data.',
      ],
    ],
    trace: [
      ['t1', 'prop', 'ItemCard receives the photo address, title, area and date.', 'Data in.'],
      [
        't2',
        'state',
        'The chosen area, kept in the address as ?area=park.',
        'It changes during use; the address is where it lives, so links can be shared.',
      ],
      [
        't3',
        'event',
        'AreaFilter reports “Park chosen”; the owner updates the address.',
        'A signal up.',
      ],
      ['t4', 'state', 'Upload progress goes from 0% to 100%.', 'Changes while the user waits.'],
      [
        't5',
        'guess',
        'Photos are stored in an S3 bucket.',
        'Where photos go is a back-end choice nobody has checked.',
      ],
    ],
    ownerQuestion: 'Which part owns the chosen area?',
    owners: [
      'The address (?area=park): the page reads it and passes it to AreaFilter and the list.',
      'AreaFilter’s own state.',
      'Each ItemCard decides whether to show itself.',
      'Local storage.',
    ],
    ownerAnswer: 0,
    ownerWhy:
      'The behaviour says a filtered link can be shared, so the address must own it. Anything else loses the filter when the link is opened.',
    feedback: [
      [
        'f1',
        'ok',
        'Loading',
        '“Uploading… 40%” with Submit disabled',
        'Shows progress and prevents a double submit.',
      ],
      [
        'f2',
        'vague',
        'Error',
        '“Something went wrong.” after choosing a 9 MB photo',
        'Say the rule: “Photos must be JPEG or PNG, up to 5 MB.”',
      ],
      [
        'f3',
        'unsafe',
        'Error',
        '“Upload failed: AccessDenied on bucket lost-found-prod, request 7F3A9C”',
        'Storage names and request details help attackers, not users.',
      ],
      [
        'f4',
        'wrong',
        'Success',
        '“Item reported!” while the photo is still at 60%',
        'It is not reported yet: the upload can still fail.',
      ],
    ],
    twist: 'A tester picks a 4 MB file named photo.jpg.exe.',
    twistOptions: [
      'Reject it with “Photos must be JPEG or PNG, up to 5 MB”, and check type and size on the server too: the front-end check helps the user, it does not protect the app.',
      'Accept it: it is under 5 MB.',
      'Check that the name contains “.jpg”.',
      'Check it in the front end only; that is enough.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Names lie and front-end checks can be skipped. Check the real type on the server as well.',
    hints: {
      owner: 'Read the behaviour line about sharing a link.',
    },
  }),
];

/** Own-project fields of the Component Playground, kept when starting a new case. */
export const COMPONENT_OWN_FIELDS = [
  'screen',
  'regions',
  'components',
  'trace',
  'name',
  'state',
  'viewport',
  'stateNotes',
  'previewed',
  'form',
  'confirm',
  'result',
];
