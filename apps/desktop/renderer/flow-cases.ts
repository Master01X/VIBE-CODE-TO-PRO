import type { LabCase } from './lab-engine.js';

/** What a screen map does for one user story. */
export type FlowGap =
  'supported' | 'missing-screen' | 'missing-link' | 'unreachable' | 'dead-end' | 'missing-state';

export const FLOW_GAPS: readonly { id: FlowGap; label: string; meaning: string }[] = [
  { id: 'supported', label: 'Supported', meaning: 'You can walk the whole story on this map.' },
  {
    id: 'missing-screen',
    label: 'Missing screen',
    meaning: 'The story needs a screen the map does not have.',
  },
  {
    id: 'missing-link',
    label: 'Missing link',
    meaning: 'Both screens exist, but no move leads from one to the other.',
  },
  {
    id: 'unreachable',
    label: 'Unreachable screen',
    meaning: 'The screen exists, but nothing leads to it from the start.',
  },
  {
    id: 'dead-end',
    label: 'Dead end',
    meaning: 'The story reaches a screen with no way on that is not marked as an end.',
  },
  {
    id: 'missing-state',
    label: 'Missing empty or error state',
    meaning: 'The happy path works, but nothing shows when there is nothing, or it fails.',
  },
];

/** One move on the map: from a screen, by an action, to a screen. */
export type FlowMove = readonly [from: string, action: string, to: string];

export interface FlowFix {
  /** Moves to add (a new screen appears by being named). */
  readonly add: readonly FlowMove[];
  /** Screens to mark as ends. */
  readonly ends?: readonly string[];
}

export interface FlowStory {
  readonly id: string;
  readonly text: string;
  readonly gap: FlowGap;
  readonly why: string;
  /** The walk this story needs, from the start screen (after the right fix, for a gap). */
  readonly path: readonly string[];
  /** Candidate fixes for a gap; exactly one is right. None for a supported story. */
  readonly fixes?: readonly FlowFix[];
  readonly fix?: number;
  readonly fixWhy?: string;
}

export interface FlowCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly product: string };
  readonly start: string;
  readonly screens: readonly string[];
  readonly ends: readonly string[];
  readonly moves: readonly FlowMove[];
  readonly stories: readonly FlowStory[];
  readonly twistStory: FlowStory;
  /** Hints by story id: level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** How a fix reads to the learner. */
export const describeFix = (fix: FlowFix): string => {
  const parts = [
    ...fix.add.map(([from, action, to]) => `${from} → ${action} → ${to}`),
    ...(fix.ends ?? []).map((screen) => `mark “${screen}” as an end screen`),
  ];
  return parts.length > 0 ? `Add: ${parts.join('; ')}` : 'Change nothing';
};

export interface FlowMap {
  readonly start: string;
  readonly screens: readonly string[];
  readonly ends: readonly string[];
  readonly moves: readonly FlowMove[];
}

/** The map with a fix applied. */
export const applyFix = (map: FlowMap, fix: FlowFix): FlowMap => {
  const moves = [...map.moves, ...fix.add];
  return {
    start: map.start,
    screens: [...new Set([...map.screens, ...moves.flatMap(([from, , to]) => [from, to])])],
    ends: [...new Set([...map.ends, ...(fix.ends ?? [])])],
    moves,
  };
};

/** The moves out of a screen, in map order. */
export const movesFrom = (map: FlowMap, screen: string): FlowMove[] =>
  map.moves.filter(([from]) => from === screen);

/** A screen with no way on that is not an end. */
export const isDeadEnd = (map: FlowMap, screen: string): boolean =>
  !map.ends.includes(screen) && movesFrom(map, screen).length === 0;

/** Can this walk be done on the map, and does it stop somewhere sensible? */
export const canWalk = (map: FlowMap, path: readonly string[]): boolean =>
  path.length > 0 &&
  path[0] === map.start &&
  path.every((screen) => map.screens.includes(screen)) &&
  path.slice(1).every((to, index) => map.moves.some(([f, , t]) => f === path[index] && t === to)) &&
  !isDeadEnd(map, path[path.length - 1]!);

/** Screens you can reach from the start. */
export const reachable = (map: FlowMap): Set<string> => {
  const seen = new Set<string>();
  const queue = [map.start];
  while (queue.length > 0) {
    const screen = queue.shift()!;
    if (seen.has(screen)) continue;
    seen.add(screen);
    queue.push(...movesFrom(map, screen).map(([, , to]) => to));
  }
  return seen;
};

type StorySpec = Omit<FlowStory, 'path'> & { readonly path: string };

const story = (spec: StorySpec): FlowStory => ({
  ...spec,
  path: spec.path.split(' > ').map((screen) => screen.trim()),
});

type CaseSpec = Omit<FlowCase, 'answerKey' | 'screens'>;

const makeCase = (spec: CaseSpec): FlowCase => {
  const screens = [
    ...new Set([spec.start, ...spec.ends, ...spec.moves.flatMap(([from, , to]) => [from, to])]),
  ];
  const lines = (item: FlowStory) => [
    `Story "${item.text}" is ${item.gap}: ${item.why}`,
    ...(item.fixes && item.fix !== undefined
      ? [`Right fix: ${describeFix(item.fixes[item.fix]!)} (${item.fixWhy ?? ''})`]
      : []),
  ];
  return {
    ...spec,
    screens,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}: ${spec.client.product}`,
      `Start: ${spec.start}. End screens: ${spec.ends.join(', ')}.`,
      `Moves: ${spec.moves.map(([f, a, t]) => `${f} -> ${a} -> ${t}`).join('; ')}`,
      ...spec.stories.flatMap(lines),
      ...lines(spec.twistStory).map((line) => `Twist: ${line}`),
    ].join('\n'),
  };
};

export const FLOW_CASES: readonly FlowCase[] = [
  makeCase({
    id: 'dog-walks',
    tier: 1,
    title: 'Dog walk bookings',
    brief:
      'A dog-walking service mapped its screens. Walk each story on the map, rule what is wrong, then pick the fix.',
    client: { name: 'Sam, dog-walking service', product: 'Owners book a walker online.' },
    start: 'Home',
    ends: ['Booked', 'Cancelled'],
    moves: [
      ['Home', 'browse walkers', 'Walker list'],
      ['Walker list', 'open walker', 'Walker profile'],
      ['Walker profile', 'book a walk', 'Pick time'],
      ['Pick time', 'choose slot', 'Confirm booking'],
      ['Confirm booking', 'pay and confirm', 'Booked'],
      ['Confirm booking', 'card declined', 'Payment failed'],
      ['Home', 'my bookings', 'My bookings'],
      ['My bookings', 'open booking', 'Booking detail'],
      ['Booking detail', 'back', 'My bookings'],
    ],
    stories: [
      story({
        id: 's1',
        text: 'As an owner, I can book a walker for a time so that my dog is walked while I work.',
        gap: 'supported',
        why: 'Home, walker list, profile, time, confirm, booked: every move exists.',
        path: 'Home > Walker list > Walker profile > Pick time > Confirm booking > Booked',
      }),
      story({
        id: 's2',
        text: 'As an owner, I can cancel a booking so that I am not charged when plans change.',
        gap: 'unreachable',
        why: 'A Cancelled screen exists, but nothing on the map leads to it.',
        path: 'Home > My bookings > Booking detail > Cancelled',
        fixes: [
          { add: [['Cancelled', 'back', 'Home']] },
          { add: [['Booking detail', 'cancel booking', 'Cancelled']] },
          { add: [['Home', 'cancel', 'Booked']] },
        ],
        fix: 1,
        fixWhy: 'You cancel a booking from that booking; the screen just needed a way in.',
      }),
      story({
        id: 's3',
        text: 'As an owner, I can read a walker’s reviews so that I trust who walks my dog.',
        gap: 'missing-screen',
        why: 'There is no reviews screen anywhere on the map.',
        path: 'Home > Walker list > Walker profile > Walker reviews',
        fixes: [
          {
            add: [
              ['Walker profile', 'see reviews', 'Walker reviews'],
              ['Walker reviews', 'back', 'Walker profile'],
            ],
          },
          { add: [['Walker list', 'sort by rating', 'Walker list']] },
          { add: [['Booked', 'leave a review', 'Booked']] },
        ],
        fix: 0,
        fixWhy: 'Reviews belong next to the walker you are judging, before you book.',
      }),
      story({
        id: 's4',
        text: 'As an owner, I can try another card when payment fails so that I still get the walk.',
        gap: 'dead-end',
        why: 'Payment failed has no way on and is not an end: the owner is stuck.',
        path: 'Home > Walker list > Walker profile > Pick time > Confirm booking > Payment failed > Confirm booking > Booked',
        fixes: [
          { add: [], ends: ['Payment failed'] },
          { add: [['Home', 'pay', 'Booked']] },
          { add: [['Payment failed', 'try another card', 'Confirm booking']] },
        ],
        fix: 2,
        fixWhy: 'Send the owner back to confirm with the same booking, not to the start.',
      }),
      story({
        id: 's5',
        text: 'As an owner, I can see my upcoming bookings so that I know when walks are.',
        gap: 'supported',
        why: 'Home leads straight to My bookings.',
        path: 'Home > My bookings',
      }),
      story({
        id: 's6',
        text: 'As an owner, I can see a clear message when no walker is free at my time so that I pick another time.',
        gap: 'missing-state',
        why: 'Pick time only has the happy path; nothing shows when no slot is free.',
        path: 'Home > Walker list > Walker profile > Pick time > No free slots > Pick time',
        fixes: [
          { add: [['Pick time', 'choose slot', 'Booked']] },
          {
            add: [
              ['Pick time', 'no free slots', 'No free slots'],
              ['No free slots', 'pick another time', 'Pick time'],
            ],
          },
          { add: [] },
        ],
        fix: 1,
        fixWhy: 'An empty state needs its own screen and a way back to try again.',
      }),
    ],
    twist: 'Sam adds: “Some owners have two dogs; they should choose which dogs go.”',
    twistStory: story({
      id: 'tw',
      text: 'As an owner with two dogs, I can choose which dogs go on a walk so that both get walked.',
      gap: 'missing-screen',
      why: 'Nothing on the map lets the owner pick dogs.',
      path: 'Home > Walker list > Walker profile > Pick time > Choose dogs > Confirm booking > Booked',
      fixes: [
        { add: [['Choose dogs', 'continue', 'Confirm booking']] },
        {
          add: [
            ['Pick time', 'next', 'Choose dogs'],
            ['Choose dogs', 'continue', 'Confirm booking'],
          ],
        },
        { add: [['Booked', 'add a dog', 'Booked']] },
      ],
      fix: 1,
      fixWhy: 'A new screen needs a way in and a way on; on its own it would be unreachable.',
    }),
    hints: {
      s2: 'Find the Cancelled screen. What leads to it?',
      s4: 'Walk to Payment failed. Where can the owner go next?',
      s6: 'What does Pick time show when every slot is taken?',
    },
  }),
  makeCase({
    id: 'library-holds',
    tier: 1,
    title: 'Library holds',
    brief:
      'A town library mapped its book-hold screens. Walk each story, rule what is wrong, then pick the fix.',
    client: { name: 'Priya, town library', product: 'Members reserve books online.' },
    start: 'Search',
    ends: ['Hold placed'],
    moves: [
      ['Search', 'search title', 'Results'],
      ['Results', 'open book', 'Book page'],
      ['Book page', 'place hold', 'Hold placed'],
      ['Book page', 'read a sample', 'Sample'],
      ['Search', 'open account', 'My account'],
      ['My account', 'view holds', 'Holds list'],
      ['Holds list', 'open hold', 'Hold detail'],
      ['Hold detail', 'back', 'Holds list'],
      ['Sign in', 'signed in', 'Hold placed'],
    ],
    stories: [
      story({
        id: 'l1',
        text: 'As a member, I can place a hold on a book so that it is kept for me.',
        gap: 'supported',
        why: 'Search, results, book page, hold placed: every move exists.',
        path: 'Search > Results > Book page > Hold placed',
      }),
      story({
        id: 'l2',
        text: 'As a member, I can read a sample and then place a hold so that I only reserve books I like.',
        gap: 'dead-end',
        why: 'Sample has no way on and is not an end.',
        path: 'Search > Results > Book page > Sample > Hold placed',
        fixes: [
          { add: [['Sample', 'place hold', 'Hold placed']] },
          { add: [], ends: ['Sample'] },
          { add: [['Search', 'sample', 'Sample']] },
        ],
        fix: 0,
        fixWhy: 'The story goes on from the sample to a hold; marking it an end would stop it.',
      }),
      story({
        id: 'l3',
        text: 'As a member, I can see my holds so that I know what is coming.',
        gap: 'supported',
        why: 'Search, account, holds list: every move exists.',
        path: 'Search > My account > Holds list',
      }),
      story({
        id: 'l4',
        text: 'As a member, I can see a clear message when my search finds nothing so that I try other words.',
        gap: 'missing-state',
        why: 'Results only shows books; nothing shows when there are none.',
        path: 'Search > Results > No results > Search',
        fixes: [
          { add: [] },
          {
            add: [
              ['Results', 'nothing found', 'No results'],
              ['No results', 'search again', 'Search'],
            ],
          },
          { add: [['Results', 'open book', 'Book page']] },
        ],
        fix: 1,
        fixWhy: 'An empty result needs its own state and a way back to search.',
      }),
      story({
        id: 'l5',
        text: 'As a member, I can sign in before placing a hold so that the hold is under my name.',
        gap: 'unreachable',
        why: 'Sign in exists and leads on, but nothing leads to it.',
        path: 'Search > Results > Book page > Sign in > Hold placed',
        fixes: [
          { add: [['Search', 'sign in', 'My account']] },
          { add: [['Sign in', 'cancel', 'Search']] },
          { add: [['Book page', 'sign in to hold', 'Sign in']] },
        ],
        fix: 2,
        fixWhy: 'Ask for sign-in at the moment it is needed: when placing the hold.',
      }),
      story({
        id: 'l6',
        text: 'As a member, I can cancel a hold so that someone else can borrow the book.',
        gap: 'missing-screen',
        why: 'No screen confirms a cancelled hold, and no move cancels one.',
        path: 'Search > My account > Holds list > Hold detail > Hold cancelled',
        fixes: [
          { add: [['Hold placed', 'cancel', 'Search']] },
          {
            add: [['Hold detail', 'cancel hold', 'Hold cancelled']],
            ends: ['Hold cancelled'],
          },
          { add: [['Hold detail', 'back', 'Holds list']] },
        ],
        fix: 1,
        fixWhy: 'Cancel from the hold itself, and end on a screen that says it is done.',
      }),
    ],
    twist: 'Priya adds: “Members must see when a hold is ready to collect.”',
    twistStory: story({
      id: 'tw',
      text: 'As a member, I can see when a hold is ready to collect so that I go in at the right time.',
      gap: 'missing-screen',
      why: 'No screen shows a hold that is ready.',
      path: 'Search > My account > Holds list > Ready to collect',
      fixes: [
        { add: [['Ready to collect', 'back', 'Holds list']] },
        { add: [] },
        {
          add: [
            ['Holds list', 'open ready hold', 'Ready to collect'],
            ['Ready to collect', 'back', 'Holds list'],
          ],
        },
      ],
      fix: 2,
      fixWhy: 'The ready screen needs a way in from the holds list, not only a way out.',
    }),
    hints: {
      l2: 'Walk to Sample. Where can you go next?',
      l5: 'Find Sign in. What leads to it?',
      l6: 'Is there a screen for a cancelled hold?',
    },
  }),
  makeCase({
    id: 'repair-requests',
    tier: 2,
    title: 'Building repair requests',
    brief:
      'A building manager mapped how tenants report repairs. Walk each story, rule what is wrong, then pick the fix.',
    client: { name: 'Omar, building manager', product: 'Tenants report repairs on their phone.' },
    start: 'Home',
    ends: ['Request sent'],
    moves: [
      ['Home', 'report a problem', 'New request'],
      ['New request', 'add photos', 'Add photos'],
      ['Add photos', 'continue', 'Review request'],
      ['Review request', 'send', 'Request sent'],
      ['Home', 'see my requests', 'My requests'],
      ['My requests', 'open request', 'Request detail'],
      ['Request detail', 'see visit time', 'Engineer visit'],
      ['Request detail', 'back', 'My requests'],
      ['Rate repair', 'send rating', 'Request detail'],
    ],
    stories: [
      story({
        id: 'r1',
        text: 'As a tenant, I can report a problem with photos so that the engineer brings the right parts.',
        gap: 'supported',
        why: 'Every move from Home to Request sent exists.',
        path: 'Home > New request > Add photos > Review request > Request sent',
      }),
      story({
        id: 'r2',
        text: 'As a tenant, I can report a problem without photos so that I can still report at night.',
        gap: 'missing-link',
        why: 'New request and Review request both exist, but you must go through photos.',
        path: 'Home > New request > Review request > Request sent',
        fixes: [
          { add: [['Add photos', 'continue', 'Review request']] },
          { add: [['New request', 'skip photos', 'Review request']] },
          { add: [['Review request', 'back', 'New request']] },
        ],
        fix: 1,
        fixWhy: 'One move links the two screens that already exist.',
      }),
      story({
        id: 'r3',
        text: 'As a tenant, I can see my engineer’s visit time and change it so that I am home.',
        gap: 'dead-end',
        why: 'Engineer visit shows the time but has no way on and is not an end.',
        path: 'Home > My requests > Request detail > Engineer visit > Pick new time > Visit changed',
        fixes: [
          { add: [], ends: ['Engineer visit'] },
          {
            add: [
              ['Engineer visit', 'change time', 'Pick new time'],
              ['Pick new time', 'confirm', 'Visit changed'],
            ],
            ends: ['Visit changed'],
          },
          {
            add: [
              ['Home', 'change visit', 'Pick new time'],
              ['Pick new time', 'confirm', 'Visit changed'],
            ],
            ends: ['Visit changed'],
          },
        ],
        fix: 1,
        fixWhy:
          'Change the time where the tenant sees it; marking it an end would leave them unable to change it.',
      }),
      story({
        id: 'r4',
        text: 'As a tenant, I can rate a finished repair so that bad work gets noticed.',
        gap: 'unreachable',
        why: 'Rate repair exists, but nothing leads to it.',
        path: 'Home > My requests > Request detail > Rate repair',
        fixes: [
          { add: [['Request sent', 'rate', 'Rate repair']] },
          { add: [['Request detail', 'rate repair', 'Rate repair']] },
          { add: [['Rate repair', 'done', 'Home']] },
        ],
        fix: 1,
        fixWhy:
          'You rate a repair from that repair, once it is done; right after sending, nothing has been repaired.',
      }),
      story({
        id: 'r5',
        text: 'As a tenant, I can see what happens when sending fails so that my report is not lost.',
        gap: 'missing-state',
        why: 'Review request only has the happy path; a failed send shows nothing.',
        path: 'Home > New request > Add photos > Review request > Not sent > Review request',
        fixes: [
          { add: [['Not sent', 'try again', 'Review request']] },
          { add: [] },
          {
            add: [
              ['Review request', 'send fails', 'Not sent'],
              ['Not sent', 'try again', 'Review request'],
            ],
          },
        ],
        fix: 2,
        fixWhy: 'The error state needs a way in from sending and a way back to retry.',
      }),
      story({
        id: 'r6',
        text: 'As a tenant, I can see my open requests so that I know what is still waiting.',
        gap: 'supported',
        why: 'Home leads to My requests.',
        path: 'Home > My requests',
      }),
    ],
    twist: 'Omar adds: “A burst pipe cannot wait for a form. Tenants need the on-call number now.”',
    twistStory: story({
      id: 'tw',
      text: 'As a tenant with an emergency, I can reach the on-call number from the home screen so that a burst pipe is dealt with now.',
      gap: 'missing-screen',
      why: 'The only route is the full repair form.',
      path: 'Home > Emergency call',
      fixes: [
        { add: [['New request', 'mark urgent', 'Review request']] },
        { add: [['Home', 'emergency', 'Emergency call']], ends: ['Emergency call'] },
        { add: [['Request sent', 'emergency', 'Emergency call']], ends: ['Emergency call'] },
      ],
      fix: 1,
      fixWhy: 'An emergency skips the form: one move from Home, ending on the number.',
    }),
    hints: {
      r2: 'Both screens exist. Is there a move between them?',
      r4: 'What leads to Rate repair?',
    },
  }),
  makeCase({
    id: 'theatre-tickets',
    tier: 2,
    title: 'Theatre tickets',
    brief:
      'A community theatre mapped its ticket screens. Walk each story, rule what is wrong, then pick the fix.',
    client: { name: 'Lena, community theatre', product: 'People buy seats for a show online.' },
    start: 'Shows',
    ends: ['Ticket', 'Refund requested'],
    moves: [
      ['Shows', 'open show', 'Show page'],
      ['Show page', 'buy tickets', 'Pick seats'],
      ['Pick seats', 'continue', 'Checkout'],
      ['Checkout', 'pay', 'Ticket'],
      ['Checkout', 'payment declined', 'Payment problem'],
      ['Shows', 'my tickets', 'My tickets'],
      ['My tickets', 'open ticket', 'Ticket detail'],
      ['Ticket detail', 'back', 'My tickets'],
    ],
    stories: [
      story({
        id: 't1',
        text: 'As a theatre-goer, I can choose my seats and pay so that I have a ticket.',
        gap: 'supported',
        why: 'Every move from Shows to Ticket exists.',
        path: 'Shows > Show page > Pick seats > Checkout > Ticket',
      }),
      story({
        id: 't2',
        text: 'As a theatre-goer, I can fix a declined payment so that I keep my seats.',
        gap: 'dead-end',
        why: 'Payment problem has no way on and is not an end.',
        path: 'Shows > Show page > Pick seats > Checkout > Payment problem > Checkout > Ticket',
        fixes: [
          { add: [['Payment problem', 'start over', 'Shows']] },
          { add: [['Payment problem', 'try again', 'Checkout']] },
          { add: [], ends: ['Payment problem'] },
        ],
        fix: 1,
        fixWhy: 'Back to checkout keeps the chosen seats; starting over loses them.',
      }),
      story({
        id: 't3',
        text: 'As a theatre-goer, I can see that a show is sold out so that I pick another night.',
        gap: 'missing-state',
        why: 'Show page always leads to seat picking; nothing shows a sold-out night.',
        path: 'Shows > Show page > Sold out > Shows',
        fixes: [
          {
            add: [
              ['Show page', 'sold out', 'Sold out'],
              ['Sold out', 'other nights', 'Shows'],
            ],
          },
          { add: [['Pick seats', 'no seats', 'Pick seats']] },
          { add: [] },
        ],
        fix: 0,
        fixWhy: 'Say it before the seat map, with a way to other nights.',
      }),
      story({
        id: 't4',
        text: 'As a theatre-goer, I can ask for a refund so that I get my money back if I cannot go.',
        gap: 'unreachable',
        why: 'Refund requested exists and is an end, but nothing leads to it.',
        path: 'Shows > My tickets > Ticket detail > Refund requested',
        fixes: [
          { add: [['Ticket', 'refund', 'Refund requested']] },
          { add: [['Refund requested', 'back', 'My tickets']] },
          { add: [['Ticket detail', 'request refund', 'Refund requested']] },
        ],
        fix: 2,
        fixWhy:
          'People ask for refunds later, from the ticket they hold, not straight after buying.',
      }),
      story({
        id: 't5',
        text: 'As a theatre-goer, I can go back from checkout to change my seats so that I sit with friends.',
        gap: 'missing-link',
        why: 'Both screens exist, but checkout only goes forward.',
        path: 'Shows > Show page > Pick seats > Checkout > Pick seats',
        fixes: [
          { add: [['Checkout', 'cancel', 'Shows']] },
          { add: [['Pick seats', 'continue', 'Checkout']] },
          { add: [['Checkout', 'change seats', 'Pick seats']] },
        ],
        fix: 2,
        fixWhy: 'One move back to the seat map.',
      }),
      story({
        id: 't6',
        text: 'As a theatre-goer, I can open a ticket I bought so that I can show it at the door.',
        gap: 'supported',
        why: 'Shows, My tickets, Ticket detail: every move exists.',
        path: 'Shows > My tickets > Ticket detail',
      }),
    ],
    twist: 'Lena adds: “Theatre club members get a discount code.”',
    twistStory: story({
      id: 'tw',
      text: 'As a club member, I can enter a discount code at checkout so that I pay the member price.',
      gap: 'supported',
      why: 'A code is a field on the checkout screen. Not every new story needs a new screen or move.',
      path: 'Shows > Show page > Pick seats > Checkout',
    }),
    hints: { t2: 'Where do you keep your seats?', t4: 'What leads to Refund requested?' },
  }),
  makeCase({
    id: 'clinic-checkin',
    tier: 3,
    title: 'Clinic check-in kiosk',
    brief:
      'A GP practice mapped its check-in kiosk. Walk each story, rule what is wrong, then pick the fix.',
    client: { name: 'Dr Ade, GP practice', product: 'Patients check in at a screen in reception.' },
    start: 'Welcome',
    ends: ['Checked in', 'Call reception'],
    moves: [
      ['Welcome', 'start check-in', 'Enter details'],
      ['Enter details', 'continue', 'Find appointment'],
      ['Find appointment', 'appointment found', 'Confirm arrival'],
      ['Confirm arrival', 'confirm', 'Checked in'],
      ['Find appointment', 'no appointment today', 'Wrong day'],
      ['Confirm arrival', 'address changed', 'Update address'],
      ['Update address', 'save', 'Confirm arrival'],
    ],
    stories: [
      story({
        id: 'c1',
        text: 'As a patient, I can check in at the screen so that reception knows I have arrived.',
        gap: 'supported',
        why: 'Every move from Welcome to Checked in exists.',
        path: 'Welcome > Enter details > Find appointment > Confirm arrival > Checked in',
      }),
      story({
        id: 'c2',
        text: 'As a patient, I can update my address while checking in so that letters reach me.',
        gap: 'supported',
        why: 'Confirm arrival leads to Update address and back.',
        path: 'Welcome > Enter details > Find appointment > Confirm arrival > Update address > Confirm arrival > Checked in',
      }),
      story({
        id: 'c3',
        text: 'As a patient who came on the wrong day, I can see my real appointment and leave so that I come back then.',
        gap: 'dead-end',
        why: 'Wrong day has no way on and is not marked as an end.',
        path: 'Welcome > Enter details > Find appointment > Wrong day',
        fixes: [
          { add: [['Wrong day', 'try again', 'Find appointment']] },
          { add: [], ends: ['Wrong day'] },
          { add: [['Welcome', 'wrong day', 'Wrong day']] },
        ],
        fix: 1,
        fixWhy:
          'Here the journey really ends: the patient reads the date and leaves. It was only unmarked. Trying again would loop on the same details.',
      }),
      story({
        id: 'c4',
        text: 'As a patient the kiosk cannot find, I can be sent to reception so that a person sorts it out.',
        gap: 'unreachable',
        why: 'Call reception exists and is an end, but nothing leads to it.',
        path: 'Welcome > Enter details > Find appointment > Call reception',
        fixes: [
          { add: [['Call reception', 'back', 'Welcome']] },
          { add: [['Checked in', 'help', 'Call reception']] },
          { add: [['Find appointment', 'cannot find me', 'Call reception']] },
        ],
        fix: 2,
        fixWhy: 'Send people to a person at the point the kiosk fails them.',
      }),
      story({
        id: 'c5',
        text: 'As a patient whose details do not match, I can see what to do so that I am not stuck at the screen.',
        gap: 'missing-state',
        why: 'Enter details always goes on as if the details matched.',
        path: 'Welcome > Enter details > Details not found > Enter details',
        fixes: [
          {
            add: [
              ['Enter details', 'details not recognised', 'Details not found'],
              ['Details not found', 'try again', 'Enter details'],
            ],
          },
          { add: [['Enter details', 'continue', 'Find appointment']] },
          { add: [] },
        ],
        fix: 0,
        fixWhy: 'An error state with a way back to correct the details.',
      }),
      story({
        id: 'c6',
        text: 'As a patient, I can go back from confirming to fix my details so that a typo does not check in the wrong person.',
        gap: 'missing-link',
        why: 'Both screens exist, but Confirm arrival only goes forward or to the address.',
        path: 'Welcome > Enter details > Find appointment > Confirm arrival > Enter details',
        fixes: [
          { add: [['Enter details', 'back', 'Welcome']] },
          { add: [['Confirm arrival', 'not me', 'Enter details']] },
          { add: [['Confirm arrival', 'confirm', 'Checked in']] },
        ],
        fix: 1,
        fixWhy: 'One move back from the confirmation to the details.',
      }),
    ],
    twist: 'Dr Ade adds: “Patients with a cough must be told to wait in the side room.”',
    twistStory: story({
      id: 'tw',
      text: 'As a patient with a cough, I can be told where to wait when I check in so that I do not sit with others.',
      gap: 'missing-screen',
      why: 'No screen tells anyone where to wait.',
      path: 'Welcome > Enter details > Find appointment > Confirm arrival > Side room notice',
      fixes: [
        { add: [['Welcome', 'cough', 'Side room notice']], ends: ['Side room notice'] },
        { add: [['Checked in', 'done', 'Welcome']] },
        {
          add: [['Confirm arrival', 'confirm with a cough', 'Side room notice']],
          ends: ['Side room notice'],
        },
      ],
      fix: 2,
      fixWhy:
        'The notice comes as they check in; from Welcome they would never be checked in at all.',
    }),
  }),
  makeCase({
    id: 'car-club',
    tier: 3,
    title: 'Neighbourhood car club',
    brief:
      'A car club mapped how members book and drive. Walk each story, rule what is wrong, then pick the fix.',
    client: { name: 'Mia, car club', product: 'Members book, unlock and return shared cars.' },
    start: 'Map',
    ends: ['Booking confirmed', 'Trip summary'],
    moves: [
      ['Map', 'pick car', 'Car page'],
      ['Car page', 'book', 'Book car'],
      ['Book car', 'confirm', 'Booking confirmed'],
      ['Booking confirmed', 'at the car', 'Unlock car'],
      ['Unlock car', 'unlocked', 'Trip running'],
      ['Trip running', 'park and end', 'End trip'],
      ['End trip', 'lock car', 'Trip summary'],
      ['Map', 'my trips', 'My trips'],
      ['Report damage', 'continue', 'Trip running'],
    ],
    stories: [
      story({
        id: 'm1',
        text: 'As a member, I can book a car, unlock it and end my trip so that I pay only for the time I used.',
        gap: 'supported',
        why: 'Every move from Map to Trip summary exists.',
        path: 'Map > Car page > Book car > Booking confirmed > Unlock car > Trip running > End trip > Trip summary',
      }),
      story({
        id: 'm2',
        text: 'As a member, I can report damage before I drive so that I am not blamed for it.',
        gap: 'unreachable',
        why: 'Report damage exists and leads on, but nothing leads to it.',
        path: 'Map > Car page > Book car > Booking confirmed > Unlock car > Report damage > Trip running',
        fixes: [
          { add: [['End trip', 'report damage', 'Report damage']] },
          { add: [['Unlock car', 'report damage', 'Report damage']] },
          { add: [['Report damage', 'done', 'Map']] },
        ],
        fix: 1,
        fixWhy:
          'Before driving means at the car, between unlocking and the trip; after the trip is too late.',
      }),
      story({
        id: 'm3',
        text: 'As a member, I can open a past trip so that I can check what I was charged.',
        gap: 'dead-end',
        why: 'My trips has no way on and is not an end.',
        path: 'Map > My trips > Trip summary',
        fixes: [
          { add: [], ends: ['My trips'] },
          { add: [['Trip summary', 'back', 'My trips']] },
          { add: [['My trips', 'open trip', 'Trip summary']] },
        ],
        fix: 2,
        fixWhy:
          'The charges are on the trip summary, so the list must lead there; marking the list an end hides them.',
      }),
      story({
        id: 'm4',
        text: 'As a member, I can see what to do when the car will not unlock so that I am not stranded.',
        gap: 'missing-state',
        why: 'Unlock car only has the happy path.',
        path: 'Map > Car page > Book car > Booking confirmed > Unlock car > Unlock problem > Support call',
        fixes: [
          { add: [['Unlock car', 'unlocked', 'Trip running']] },
          {
            add: [
              ['Unlock car', 'unlock fails', 'Unlock problem'],
              ['Unlock problem', 'call support', 'Support call'],
            ],
            ends: ['Support call'],
          },
          { add: [] },
        ],
        fix: 1,
        fixWhy: 'A failure state with a way to a person who can open the car.',
      }),
      story({
        id: 'm5',
        text: 'As a member, I can extend my trip while driving so that I am not fined for being late.',
        gap: 'missing-screen',
        why: 'Nothing on the map extends a running trip.',
        path: 'Map > Car page > Book car > Booking confirmed > Unlock car > Trip running > Extend trip > Trip running',
        fixes: [
          { add: [] },
          {
            add: [
              ['Book car', 'extend', 'Extend trip'],
              ['Extend trip', 'confirm', 'Book car'],
            ],
          },
          {
            add: [
              ['Trip running', 'extend', 'Extend trip'],
              ['Extend trip', 'confirm', 'Trip running'],
            ],
          },
        ],
        fix: 2,
        fixWhy:
          'Extend from the running trip and return to it; ending and rebooking risks losing the car.',
      }),
      story({
        id: 'm6',
        text: 'As a member, I can book the same car again from my trip summary so that my regular car is quick to book.',
        gap: 'missing-link',
        why: 'Both screens exist, but the summary leads nowhere.',
        path: 'Map > Car page > Book car > Booking confirmed > Unlock car > Trip running > End trip > Trip summary > Book car',
        fixes: [
          { add: [['Trip summary', 'book again', 'Book car']] },
          { add: [['Map', 'pick car', 'Car page']] },
          { add: [['Trip summary', 'done', 'Map']] },
        ],
        fix: 0,
        fixWhy: 'One move from the summary straight to booking that car.',
      }),
    ],
    twist:
      'Mia adds: “Insurance says members must confirm their licence before their first booking.”',
    twistStory: story({
      id: 'tw',
      text: 'As a new member, I can confirm my licence before my first booking so that the club is insured.',
      gap: 'missing-screen',
      why: 'No screen asks for a licence.',
      path: 'Map > Car page > Licence check > Book car',
      fixes: [
        { add: [['Licence check', 'confirmed', 'Book car']] },
        {
          add: [
            ['Car page', 'book (first time)', 'Licence check'],
            ['Licence check', 'confirmed', 'Book car'],
          ],
        },
        { add: [['Trip summary', 'add licence', 'Licence check']] },
      ],
      fix: 1,
      fixWhy:
        'The check sits before booking, with a way in and a way on; after the trip is too late.',
    }),
  }),
];

/** The learner's own-project fields: New case and practice never clear them. */
export const FLOW_OWN_FIELDS: readonly string[] = ['story', 'flow', 'terminalScreens', 'result'];
