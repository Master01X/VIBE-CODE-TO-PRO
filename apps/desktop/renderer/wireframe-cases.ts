import type { LabCase } from './lab-engine.js';

/** Whether a screen (or one state of it) is part of this flow. */
export type ScreenKind = 'needed' | 'out';

export const SCREEN_KINDS: readonly { id: ScreenKind; label: string; meaning: string }[] = [
  {
    id: 'needed',
    label: 'Needed for this flow',
    meaning: 'Without it the goal cannot be done, or a state would be left unhandled.',
  },
  {
    id: 'out',
    label: 'Out of scope',
    meaning: 'The MVP leaves it out, or no story needs it.',
  },
];

/** Whether a proposed block belongs on the wireframe of the screen being sketched. */
export type BlockKind = 'belongs' | 'out' | 'styling';

export const BLOCK_KINDS: readonly { id: BlockKind; label: string; meaning: string }[] = [
  {
    id: 'belongs',
    label: 'Belongs',
    meaning: 'A region, field, action or message this screen needs for the goal.',
  },
  {
    id: 'out',
    label: 'Out of scope',
    meaning: 'Serves a feature the MVP leaves out.',
  },
  {
    id: 'styling',
    label: 'Not for a wireframe',
    meaning: 'A visual design decision (colour, font, exact size): it belongs in a mockup.',
  },
];

export interface WireScreen {
  readonly id: string;
  /** The screen's name, as twist options refer to it. */
  readonly name: string;
  /** Which state of the screen: default, empty, error, confirmation… */
  readonly state: string;
  readonly kind: ScreenKind;
  readonly why: string;
}

export interface WireBlock {
  readonly id: string;
  readonly text: string;
  readonly kind: BlockKind;
  readonly why: string;
}

export interface WireframeCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly product: string };
  /** The one user goal the flow serves. */
  readonly goal: string;
  readonly stories: readonly string[];
  /** What the MVP leaves out, in the client's words. */
  readonly mvpExcludes: string;
  readonly screens: readonly WireScreen[];
  /** The screen the learner sketches in step 2: its id in `screens`, and the proposed blocks. */
  readonly sketch: { readonly screenId: string; readonly blocks: readonly WireBlock[] };
  /** Which screen or state to change after testing; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "screens", "blocks", a screen id or a block id: level 1 shown, level 2 counted. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<WireframeCase, 'answerKey' | 'screens' | 'sketch'> & {
  readonly screens: readonly (readonly [string, string, string, ScreenKind, string])[];
  readonly sketch: {
    readonly screenId: string;
    readonly blocks: readonly (readonly [string, BlockKind, string, string])[];
  };
};

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

/** How a screen and its state read on the board: "Order form (error: date too soon)". */
export const screenTitle = (screen: Pick<WireScreen, 'name' | 'state'>): string =>
  `${screen.name} (${screen.state})`;

const makeCase = (spec: Spec): WireframeCase => {
  const screens = spec.screens.map(([id, name, state, kind, why]) => ({
    id,
    name,
    state,
    kind,
    why,
  }));
  const blocks = spec.sketch.blocks.map(([id, kind, text, why]) => ({ id, kind, text, why }));
  const sketched = screens.find((screen) => screen.id === spec.sketch.screenId);
  return {
    ...spec,
    screens,
    sketch: { screenId: spec.sketch.screenId, blocks },
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}, ${spec.client.product}`,
      `Goal: ${spec.goal}. MVP leaves out: ${spec.mvpExcludes}`,
      ...screens.map(
        (screen) =>
          `Screen ${screenTitle(screen)} is ${labelOf(SCREEN_KINDS, screen.kind)}: ${screen.why}`,
      ),
      `Sketch of ${sketched ? screenTitle(sketched) : spec.sketch.screenId}:`,
      ...blocks.map(
        (block) => `Block "${block.text}" is ${labelOf(BLOCK_KINDS, block.kind)}: ${block.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const WIREFRAME_CASES: readonly WireframeCase[] = [
  makeCase({
    id: 'cake-orders',
    tier: 1,
    title: 'Birthday cake orders',
    brief:
      'A home baker takes birthday cake orders. Decide which screens and states the flow needs, sketch the order form block by block, then fix what testing found.',
    client: { name: 'Rosa, home baker', product: 'birthday cake order requests' },
    goal: 'A customer requests a birthday cake for a date',
    stories: [
      'As a customer, I can see the cakes Rosa makes and their sizes.',
      'As a customer, I can request a cake for a date, with a message to pipe on it.',
      'As Rosa, I need a week’s notice for every order.',
    ],
    mvpExcludes: 'online payment (customers pay on collection) and delivery.',
    screens: [
      [
        's1',
        'Cake gallery',
        'default',
        'needed',
        'Customers must see the cakes before choosing one.',
      ],
      [
        's2',
        'Payment',
        'card details',
        'out',
        'Customers pay on collection; the MVP takes no payment.',
      ],
      ['s3', 'Order form', 'default', 'needed', 'The request itself is made here.'],
      [
        's4',
        'Order form',
        'error: date too soon',
        'needed',
        'The one-week rule must be shown when it is broken, or orders fail silently.',
      ],
      ['s5', 'Delivery tracker', 'map', 'out', 'There is no delivery in the MVP.'],
    ],
    sketch: {
      screenId: 's3',
      blocks: [
        [
          'b1',
          'belongs',
          'Cake size choice (small, medium, large)',
          'Sizes are in the first story.',
        ],
        [
          'b2',
          'styling',
          'Pastel pink background with rounded 12px corners',
          'Colour and corner sizes are mockup decisions.',
        ],
        ['b3', 'belongs', 'Date needed field', 'The order is for a date.'],
        [
          'b4',
          'out',
          'Card number field',
          'Online payment is left out; customers pay on collection.',
        ],
        ['b5', 'belongs', 'Message to pipe on the cake', 'Named in the second story.'],
        ['b6', 'belongs', 'Send request button', 'The action that completes the goal.'],
      ],
    },
    twist:
      'Testing: "I picked a date two days away and pressed Send. Nothing told me Rosa needs a week."',
    twistOptions: [
      'Order form: show the date-too-soon error under the date field, saying orders need a week, and keep what was typed',
      'Cake gallery: hide the cakes that take longest to bake',
      'Order form: remove the date field and let Rosa choose',
      'Payment: take a deposit so Rosa can call back',
    ],
    twistAnswer: 0,
    twistWhy:
      'The error state was on the list but not in the build. It belongs where the mistake happens, next to the date, without losing the rest of the form.',
    hints: {
      screens: 'Check each screen against what the MVP leaves out.',
      b2: 'Would this change if the brand colour changed?',
    },
  }),
  makeCase({
    id: 'lost-property',
    tier: 1,
    title: 'Leisure centre lost property',
    brief:
      'A leisure centre puts its lost property online. Decide which screens and states the flow needs, sketch the found-items list, then fix what testing found.',
    client: {
      name: 'Dev, leisure centre manager',
      product: 'searching and claiming lost property',
    },
    goal: 'A visitor finds a lost item and claims it',
    stories: [
      'As a visitor, I can search the found items by what I lost.',
      'As a visitor, I can see when and where an item was found.',
      'As a visitor, I can claim an item and collect it at reception.',
    ],
    mvpExcludes: 'posting items to people and anything about staff rotas.',
    screens: [
      ['s1', 'Found items', 'list of results', 'needed', 'Searching is the first story.'],
      [
        's2',
        'Staff rota',
        'week view',
        'out',
        'Rotas are out of scope and serve no visitor story.',
      ],
      [
        's3',
        'Found items',
        'empty: no matches',
        'needed',
        'A search can find nothing; the visitor needs to know what to do next.',
      ],
      ['s4', 'Claim form', 'default', 'needed', 'Claiming is the goal.'],
      [
        's5',
        'Postage',
        'address and price',
        'out',
        'Items are collected at reception, not posted.',
      ],
    ],
    sketch: {
      screenId: 's1',
      blocks: [
        ['b1', 'belongs', 'Search box: “What did you lose?”', 'The first story.'],
        ['b2', 'belongs', 'Item card: type, colour, date and place found', 'The second story.'],
        ['b3', 'out', '“Pay for postage” button', 'Posting is left out of the MVP.'],
        ['b4', 'belongs', '“Claim this” button on each card', 'The step towards the goal.'],
        [
          'b5',
          'styling',
          'Centre logo in full colour, 200px wide',
          'Exact size and colour are mockup decisions.',
        ],
        ['b6', 'belongs', 'Filter by date found', 'Helps find an item lost on a known day.'],
      ],
    },
    twist:
      'Testing: "I searched for my water bottle, got a blank page and left. Staff had not logged that day’s items yet."',
    twistOptions: [
      'Claim form: ask for more details about the item',
      'Found items: the empty state says items are added by 6pm each day, and offers “Ask at reception”',
      'Found items: show random items so the page is never blank',
      'Postage: offer to post the item when it turns up',
    ],
    twistAnswer: 1,
    twistWhy:
      'A blank page reads as a dead end. The empty state on the list explains why there is nothing yet and gives a next step.',
    hints: {
      s3: 'What does the list show when the search finds nothing?',
      blocks: 'Ask of each block: does a story need it, is it left out, or is it about looks?',
    },
  }),
  makeCase({
    id: 'beach-clean',
    tier: 2,
    title: 'Beach clean-up sign-ups',
    brief:
      'A beach clean-up group takes volunteer sign-ups. More screens and states to judge, a longer form to sketch, then fix what testing found.',
    client: { name: 'Ife, clean-up organiser', product: 'volunteer sign-ups for clean-up days' },
    goal: 'A volunteer signs up for a clean-up date',
    stories: [
      'As a volunteer, I can see upcoming clean-ups with the beach, date and meeting point.',
      'As a volunteer, I can sign up with my name and a phone number or email.',
      'As Ife, I know how many volunteers will bring their own gloves.',
      'As Ife, I can cap each clean-up at 30 people.',
    ],
    mvpExcludes: 'donations, leaderboards and photo galleries.',
    screens: [
      ['s1', 'Upcoming clean-ups', 'list', 'needed', 'Volunteers choose a date here.'],
      ['s2', 'Volunteer leaderboard', 'ranking', 'out', 'Leaderboards are left out of the MVP.'],
      ['s3', 'Sign-up form', 'default', 'needed', 'The goal happens here.'],
      [
        's4',
        'Upcoming clean-ups',
        'empty: none scheduled',
        'needed',
        'Between seasons there may be nothing; say so and when to check back.',
      ],
      ['s5', 'Donate', 'amount picker', 'out', 'Donations are left out of the MVP.'],
      [
        's6',
        'Sign-up form',
        'error: clean-up full',
        'needed',
        'The 30-person cap means a sign-up can be refused; the volunteer must be told.',
      ],
    ],
    sketch: {
      screenId: 's3',
      blocks: [
        [
          'b1',
          'belongs',
          'Clean-up summary: beach, date, meeting point',
          'The volunteer confirms what they are signing up for.',
        ],
        ['b2', 'belongs', 'Name field', 'The second story.'],
        ['b3', 'out', '“Donate £5” button', 'Donations are left out.'],
        ['b4', 'belongs', 'Phone or email field', 'The second story.'],
        [
          'b5',
          'styling',
          'Ocean-blue gradient header with a wave illustration',
          'Colour and artwork are mockup decisions.',
        ],
        ['b6', 'belongs', '“I’ll bring my own gloves” tick box', 'The third story.'],
        ['b7', 'out', 'Profile photo upload', 'No story needs it, and galleries are left out.'],
        ['b8', 'belongs', '“Sign me up” button', 'Completes the goal.'],
      ],
    },
    twist:
      'Testing: "Two of us went for the last place at the same moment. One of us got no message at all."',
    twistOptions: [
      'Upcoming clean-ups: hide how many places are left',
      'Volunteer leaderboard: rank whoever signed up first',
      'Sign-up form: the full error state says “This clean-up just filled up” and links to the next date',
      'Donate: offer the second person a way to help with money instead',
    ],
    twistAnswer: 2,
    twistWhy:
      'The cap makes refusal possible at any moment. The form’s error state must say what happened and offer the next step.',
    hints: {
      s6: 'What happens to the 31st person?',
      b7: 'Which story asks for this?',
    },
  }),
  makeCase({
    id: 'repair-requests',
    tier: 2,
    title: 'Housing co-op repairs',
    brief:
      'A housing co-op lets tenants report repairs. More screens and states to judge, a longer list to sketch, then fix what testing found.',
    client: { name: 'Sam, co-op housing officer', product: 'repair reports and their status' },
    goal: 'A tenant reports a repair and follows its progress',
    stories: [
      'As a tenant, I can report a repair with a description and an optional photo.',
      'As a tenant, I can see each repair I reported and its status.',
      'As Sam, I can mark a repair as booked or fixed.',
    ],
    mvpExcludes: 'booking contractor time slots, payments and live chat.',
    screens: [
      ['s1', 'Report a repair', 'form', 'needed', 'Reporting is the first half of the goal.'],
      ['s2', 'My repairs', 'list', 'needed', 'Following progress is the second half.'],
      ['s3', 'Contractor calendar', 'booking', 'out', 'Booking slots is left out of the MVP.'],
      [
        's4',
        'Report a repair',
        'error: no description',
        'needed',
        'A report with no description cannot be acted on; the form must say so.',
      ],
      ['s5', 'Office chat', 'messages', 'out', 'Live chat is left out of the MVP.'],
      [
        's6',
        'My repairs',
        'empty: nothing reported yet',
        'needed',
        'A new tenant’s list is empty; it should point to reporting one.',
      ],
    ],
    sketch: {
      screenId: 's2',
      blocks: [
        ['b1', 'belongs', 'Repair card: what is wrong and the date reported', 'The second story.'],
        [
          'b2',
          'styling',
          'Status colours as exact red, amber and green codes',
          'Exact colours are mockup decisions; the wireframe says “status label”.',
        ],
        [
          'b3',
          'belongs',
          'Status label: Reported, Booked or Fixed',
          'The second and third stories.',
        ],
        ['b4', 'out', '“Book a contractor time” button', 'Booking is left out.'],
        ['b5', 'belongs', 'Photo thumbnail when one was added', 'Photos are in the first story.'],
        ['b6', 'styling', 'Headings in 18px Poppins', 'Fonts and sizes are mockup decisions.'],
        ['b7', 'out', '“Chat with the office” button', 'Chat is left out.'],
        ['b8', 'belongs', '“Report another repair” button', 'Leads back into the flow.'],
      ],
    },
    twist:
      'Testing: "Tenants report the same leak twice, because nothing showed their first report had arrived."',
    twistOptions: [
      'My repairs: remove the status label to keep cards simple',
      'Office chat: add it so tenants can ask whether it arrived',
      'Contractor calendar: let tenants book the repair straight away',
      'Report a repair: add a confirmation state, “Repair reported”, with a link to My repairs',
    ],
    twistAnswer: 3,
    twistWhy:
      'The missing piece is a confirmation state after reporting. It reassures the tenant and points them to where progress shows, without adding left-out features.',
    hints: {
      screens: 'Every form can go wrong, and every list can be empty.',
      b2: 'Would a wireframe say “red”, or say what the label means?',
    },
  }),
  makeCase({
    id: 'pet-sitting',
    tier: 3,
    title: 'Neighbourhood pet sitting',
    brief:
      'Neighbours ask each other to feed pets while away. Seven screens and states to judge, a ten-block form to sketch, then fix what testing found. No hints at this level.',
    client: {
      name: 'Noor, street group organiser',
      product: 'asking a neighbour to look after a pet',
    },
    goal: 'An owner asks a neighbour to feed their pet while they are away',
    stories: [
      'As an owner, I can see neighbours within 1 km who are happy to pet-sit, and which pets they take.',
      'As an owner, I can ask a sitter for start and end dates, with my pet’s name and feeding notes.',
      'As an owner, I can say how the sitter gets my key.',
      'As a sitter, I can say yes or no to a request.',
    ],
    mvpExcludes: 'payments, ratings and reviews, live walk tracking and in-app chat.',
    screens: [
      ['s1', 'Sitters nearby', 'list', 'needed', 'The owner chooses a sitter here.'],
      ['s2', 'Sitter reviews', 'star ratings', 'out', 'Ratings are left out of the MVP.'],
      [
        's3',
        'Sitters nearby',
        'empty: nobody within 1 km',
        'needed',
        'Small streets may have no sitter; the owner needs to know and what to try.',
      ],
      ['s4', 'Request form', 'default', 'needed', 'The request is made here.'],
      [
        's5',
        'Request form',
        'error: end date before start date',
        'needed',
        'Dates can be entered the wrong way round; the form must catch it.',
      ],
      ['s6', 'Live walk map', 'map', 'out', 'Live tracking is left out of the MVP.'],
      [
        's7',
        'Request sent',
        'confirmation',
        'needed',
        'The owner must know the request went, and that the sitter still has to answer.',
      ],
    ],
    sketch: {
      screenId: 's4',
      blocks: [
        [
          'b1',
          'belongs',
          'Sitter summary: name, street, pets they take',
          'Confirms who is being asked.',
        ],
        ['b2', 'belongs', 'Start date', 'The second story.'],
        ['b3', 'out', '“Pay sitter” button', 'Payments are left out.'],
        ['b4', 'belongs', 'End date', 'The second story.'],
        ['b5', 'styling', 'Paw-print pattern background', 'Decoration is a mockup decision.'],
        ['b6', 'belongs', 'Pet name and feeding notes', 'The second story.'],
        ['b7', 'out', 'Star rating for this sitter', 'Ratings are left out.'],
        ['b8', 'belongs', 'How the sitter gets the key', 'The third story.'],
        [
          'b9',
          'styling',
          'Button exactly 48px tall in orange #FF7A00',
          'Exact size and colour are mockup decisions.',
        ],
        ['b10', 'belongs', '“Send request” button', 'Completes the goal.'],
      ],
    },
    twist: 'Testing: "After sending, owners didn’t know whether the sitter had said yes."',
    twistOptions: [
      'Request sent: say “Waiting for Ana to reply” and that an email comes when she answers',
      'Sitter reviews: show stars so owners trust the sitter will answer',
      'Sitters nearby: sort sitters by distance',
      'Request form: add a payment field to make the request feel confirmed',
    ],
    twistAnswer: 0,
    twistWhy:
      'The confirmation state must say what happens next, not only that the request went. A sitter still has to answer (the fourth story).',
  }),
  makeCase({
    id: 'quiz-night',
    tier: 3,
    title: 'Pub quiz registration',
    brief:
      'A pub lets team captains register for quiz nights. Seven screens and states to judge, a ten-block form to sketch, then fix what testing found. No hints at this level.',
    client: { name: 'Jo, pub quiz host', product: 'team registration for quiz nights' },
    goal: 'A team captain registers a team for a quiz night',
    stories: [
      'As a captain, I can see upcoming quiz nights, their theme and how many tables are left.',
      'As a captain, I can register a team name, my name and phone, and 2 to 6 players.',
      'As Jo, I can limit each night to 12 tables.',
      'As Jo, I can give each registered team a table number.',
    ],
    mvpExcludes: 'online payment (teams pay at the bar), live scoring and merchandise.',
    screens: [
      ['s1', 'Quiz nights', 'list', 'needed', 'The captain picks a night here.'],
      ['s2', 'Live scoreboard', 'scores', 'out', 'Live scoring is left out of the MVP.'],
      ['s3', 'Team registration', 'form', 'needed', 'The goal happens here.'],
      [
        's4',
        'Team registration',
        'error: more than 6 players',
        'needed',
        'The 2-to-6 rule must be shown when broken.',
      ],
      [
        's5',
        'Quiz nights',
        'full: no tables left',
        'needed',
        'With 12 tables a night fills up; captains need to see it before filling in a form.',
      ],
      ['s6', 'Merch shop', 'products', 'out', 'Merchandise is left out of the MVP.'],
      [
        's7',
        'Registered',
        'confirmation',
        'needed',
        'The captain needs proof of registration and what to do on the night.',
      ],
    ],
    sketch: {
      screenId: 's3',
      blocks: [
        ['b1', 'belongs', 'Quiz night summary: date, theme, tables left', 'Confirms which night.'],
        ['b2', 'styling', 'Chalkboard texture behind the form', 'Texture is a mockup decision.'],
        ['b3', 'belongs', 'Team name field', 'The second story.'],
        ['b4', 'out', '“Pay entry online” button', 'Teams pay at the bar.'],
        ['b5', 'belongs', 'Captain’s name', 'The second story.'],
        ['b6', 'belongs', 'Captain’s phone', 'The second story.'],
        ['b7', 'out', 'Live score widget', 'Live scoring is left out.'],
        ['b8', 'belongs', 'Number of players (2 to 6)', 'The second story and its rule.'],
        ['b9', 'styling', 'Team name in 24px bold serif', 'Font and size are mockup decisions.'],
        ['b10', 'belongs', '“Register team” button', 'Completes the goal.'],
      ],
    },
    twist: 'Testing: "On the night, captains kept asking Jo which table was theirs."',
    twistOptions: [
      'Quiz nights: list every registered team’s name',
      'Live scoreboard: colour each team’s row',
      'Merch shop: sell table signs',
      'Registered: the confirmation shows the team’s table number and the start time',
    ],
    twistAnswer: 3,
    twistWhy:
      'Jo already gives table numbers (the fourth story); the confirmation state is where the captain looks, so it must show it.',
  }),
];

/** The learner's own board: New case and practice never clear it (one blocks field per screen). */
export const WIREFRAME_OWN_FIELDS: readonly string[] = [
  'screens',
  'activeScreen',
  'blocks-*',
  'result',
];
