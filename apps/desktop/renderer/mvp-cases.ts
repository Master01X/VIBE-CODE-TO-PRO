import type { LabCase } from './lab-engine.js';

/** Where a wished-for feature belongs, in the three groups the MVP lesson teaches. */
export type MvpBucket = 'essential' | 'later' | 'out';

export const MVP_BUCKETS: readonly { id: MvpBucket; label: string; meaning: string }[] = [
  {
    id: 'essential',
    label: 'Essential',
    meaning: 'Without it the first version cannot test the key assumption or show the core value.',
  },
  {
    id: 'later',
    label: 'Nice-to-have',
    meaning:
      'Better with it, but the first version still produces its evidence without it (often it can be done by hand for now).',
  },
  {
    id: 'out',
    label: 'Out of scope',
    meaning:
      'Distracts from the learning goal, adds major complexity, or belongs to another product or stage.',
  },
];

export interface MvpFeature {
  readonly id: string;
  readonly text: string;
  readonly bucket: MvpBucket;
  /** Why: shown once the row is right (or revealed) and given to the Scorer. */
  readonly why: string;
}

export interface MvpCase extends LabCase {
  readonly twist: string;
  /** Who wants the product, and what it is. */
  readonly client: { readonly name: string; readonly product: string };
  readonly coreUser: string;
  readonly coreProblem: string;
  /** Candidate key assumptions; exactly one is the belief the first version must test. */
  readonly assumptions: readonly string[];
  readonly assumptionAnswer: number;
  readonly assumptionWhy: string;
  /** The client's wishlist. Essentials are never more than half of it. */
  readonly features: readonly MvpFeature[];
  /** What the learner should do with the late news; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by feature id (and "assumption"): level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<MvpCase, 'answerKey' | 'features'> & {
  readonly features: readonly (readonly [string, MvpBucket, string, string])[];
};

const LABEL: Record<MvpBucket, string> = {
  essential: 'Essential',
  later: 'Nice-to-have',
  out: 'Out of scope',
};

const makeCase = (spec: Spec): MvpCase => {
  const features = spec.features.map(([id, bucket, text, why]) => ({ id, bucket, text, why }));
  return {
    ...spec,
    features,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}, ${spec.client.product}`,
      `Key assumption: ${spec.assumptions[spec.assumptionAnswer]} (${spec.assumptionWhy})`,
      ...features.map((feature) => `"${feature.text}" is ${LABEL[feature.bucket]}: ${feature.why}`),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const MVP_CASES: readonly MvpCase[] = [
  makeCase({
    id: 'plant-swap',
    tier: 1,
    title: 'Plant swap evenings',
    brief:
      'Ana runs a monthly plant swap and wants an app. Find the belief the first version must test, sort her wishlist, then rule on what the first evening showed.',
    client: {
      name: 'Ana, plant swap organiser',
      product: 'a page where neighbours list cuttings before each swap evening',
    },
    coreUser: 'Neighbours who come to the monthly swap',
    coreProblem: 'People arrive with the same cuttings and leave without what they hoped for.',
    assumptions: [
      'People like plants.',
      'A phone app would work better than a website.',
      'Neighbours will list their cuttings before the evening if asked.',
    ],
    assumptionAnswer: 2,
    assumptionWhy:
      'The whole idea depends on people listing ahead. Liking plants is already proven (they come every month), and app versus website is a build choice, not the belief that makes or breaks the idea.',
    features: [
      [
        'f4',
        'later',
        'Accounts with passwords',
        'For twenty neighbours a name on each listing is enough to learn whether people list.',
      ],
      [
        'f1',
        'essential',
        'List a cutting with its name and a photo',
        'Listing is the behaviour being tested: without it there is nothing to learn.',
      ],
      [
        'f7',
        'out',
        'Chat between neighbours',
        'Adds moderation and complexity, and the group chat already exists.',
      ],
      [
        'f2',
        'essential',
        'See every cutting listed for the next swap',
        'Listing only helps if others can see it; this is the core value.',
      ],
      [
        'f5',
        'later',
        'A reminder message three days before',
        'Useful, but Ana can post the reminder in the group chat by hand for the first evenings.',
      ],
      [
        'f8',
        'out',
        'A plant care encyclopedia',
        'A different product; it does not help anyone bring the right cuttings.',
      ],
      [
        'f3',
        'essential',
        'One link Ana can share in the existing group chat',
        'Neighbours must be able to reach the page; a shared link is the smallest way.',
      ],
      [
        'f6',
        'later',
        'Reserve a cutting before the evening',
        'Nice, but the first question is whether people list at all.',
      ],
    ],
    twist:
      'After the first evening Ana reports: "Fourteen people listed cuttings! But a third of the listed cuttings never turned up."',
    twistOptions: [
      'Build reservations and accounts now so people feel committed',
      'Drop the idea: listing failed',
      'Count the assumption as holding; test a by-hand "still bringing it?" message next month before building anything',
      'Make the plant encyclopedia essential to keep people interested',
    ],
    twistAnswer: 2,
    twistWhy:
      'People did list, so the key assumption held. Follow-through is a new question: test the cheapest fix by hand first, and build only once it shows it works.',
    hints: {
      assumption: 'Which belief, if false, would make the whole page pointless?',
      f3: 'How does a neighbour even find the page?',
      f5: 'Could Ana do this herself, by hand, for the first few months?',
    },
  }),
  makeCase({
    id: 'repair-cafe',
    tier: 1,
    title: 'Repair café bookings',
    brief:
      'A repair café wants people to book a repair slot instead of queueing. Find the key assumption, sort the wishlist, then rule on a volunteer’s news.',
    client: {
      name: 'Tom, repair café coordinator',
      product: 'online booking of repair slots for the monthly repair café',
    },
    coreUser: 'Locals who bring broken items to the monthly repair café',
    coreProblem:
      'People queue for an hour, and volunteers do not know what is coming, so some items wait for the wrong fixer.',
    assumptions: [
      'Locals will book a slot ahead instead of just turning up.',
      'Volunteers enjoy repairing things.',
      'People want to pay for repairs online.',
    ],
    assumptionAnswer: 0,
    assumptionWhy:
      'Booking only helps if people actually book ahead. Volunteers enjoying repairs is already known, and payment is not part of this idea at all.',
    features: [
      [
        'f5',
        'later',
        'Text-message reminders',
        'The confirmation is enough to start; reminders can be sent by hand if no-shows appear.',
      ],
      [
        'f2',
        'essential',
        'A list of the day’s bookings for the volunteers',
        'Volunteers knowing what is coming is the core value.',
      ],
      [
        'f8',
        'out',
        'A public map of every repair café in the country',
        'A different product for a different audience.',
      ],
      [
        'f1',
        'essential',
        'Book a slot and describe the broken item',
        'This is the booking behaviour the café needs to test.',
      ],
      [
        'f6',
        'later',
        'A repair history for each item',
        'Interesting later, but not needed to learn whether people book.',
      ],
      [
        'f3',
        'essential',
        'A confirmation showing the slot and what to bring',
        'Without it a booker cannot tell the booking worked, so they queue anyway.',
      ],
      [
        'f7',
        'out',
        'Online donations and payments',
        'Not part of the idea, and adds money handling with no learning gained.',
      ],
      [
        'f4',
        'later',
        'Match each booking to a volunteer by skill',
        'Tom can sort the day’s list by hand the evening before.',
      ],
    ],
    twist:
      'A volunteer says: "The two bike fixers can only come on alternate months, so some bike bookings will have nobody."',
    twistOptions: [
      'Make skill matching essential and rebuild the booking form',
      'Keep it by hand: Tom checks bike bookings against the rota on the day list and contacts the few affected people',
      'Out of scope: tell bike owners to try another café',
      'Build a separate booking app just for bikes',
    ],
    twistAnswer: 1,
    twistWhy:
      'It affects a few bookings a month. Handling it by hand keeps the first version small while the café learns whether booking works at all.',
    hints: {
      assumption: 'What do locals have to do differently for this to work?',
      f3: 'After booking, how does the person know it worked?',
      f4: 'Could Tom do this matching himself the night before?',
    },
  }),
  makeCase({
    id: 'allergy-kits',
    tier: 2,
    title: 'Allergy-safe dinner kits',
    brief:
      'A small kitchen wants weekly dinner kits built around a family’s allergies. Find the belief the business stands on, sort the wishlist, then rule on a customer’s question.',
    client: {
      name: 'Priya, chef and kitchen owner',
      product: 'weekly dinner kits that leave out the family’s allergens',
    },
    coreUser: 'Families where one member has a food allergy',
    coreProblem:
      'Normal meal kits contain their allergens, so they pick ingredients out or cancel the kit.',
    assumptions: [
      'Families with an allergy will pay more for a kit built around it.',
      'Customers want fifty recipes to choose from each week.',
      'Priya can buy allergen-free ingredients.',
    ],
    assumptionAnswer: 0,
    assumptionWhy:
      'The business only works if these families pay a premium. Ingredient supply can be checked with a few phone calls before building anything, and fifty recipes is a feature wish, not a belief.',
    features: [
      [
        'f7',
        'out',
        'A phone app for iOS and Android',
        'A website works on phones; two apps add major work and no learning.',
      ],
      [
        'f1',
        'essential',
        'An allergy form at sign-up',
        'The kit is built around the allergy, so the kitchen must know it.',
      ],
      [
        'f4',
        'later',
        'Automatic recipe filtering by allergen',
        'Priya picking three recipes by hand gives the same value to the first customers.',
      ],
      [
        'f5',
        'later',
        'Live delivery tracking',
        'Pleasant, but says nothing about whether families will pay.',
      ],
      [
        'f2',
        'essential',
        'Three safe recipes a week per allergy, picked by Priya',
        'This is the core value, done by hand: a chef choosing safe recipes.',
      ],
      [
        'f8',
        'out',
        'A supplier management dashboard',
        'Priya manages three suppliers by phone; this is a back-office product for a much later stage.',
      ],
      [
        'f6',
        'later',
        'A referral discount',
        'Growth comes after you know the first families pay and stay.',
      ],
      [
        'f3',
        'essential',
        'Pay for the weekly kit through a hosted payment page',
        'Paying is the evidence for the key assumption; a hosted payment page is the smallest way.',
      ],
    ],
    twist:
      'A parent of a child with a severe nut allergy asks: "How will I know the kit that arrives is safe?"',
    twistOptions: [
      'Essential: a clear allergen label on every kit and a packing check Priya signs, as part of the kit itself',
      'Nice-to-have: add labels after launch',
      'Out of scope: safety is the customer’s job',
      'Answer it with a page of general allergy advice',
    ],
    twistAnswer: 0,
    twistWhy:
      'Trusting the kit is safe is the core value for this customer, so it belongs in the first version. It can still be small: a label and a signed check, no new software.',
    hints: {
      assumption:
        'Which belief could be checked with a few phone calls, and which needs real customers?',
      f3: 'What would show that families value this enough?',
      f4: 'Is there a by-hand way to give the same value at first?',
    },
  }),
  makeCase({
    id: 'watering-rota',
    tier: 2,
    title: 'Allotment watering rota',
    brief:
      'An allotment committee wants a rota so plots are watered while gardeners are away. Find the key assumption, sort the wishlist, then rule on the first week’s results.',
    client: {
      name: 'Grace, allotment committee secretary',
      product: 'a shared watering rota for holiday weeks',
    },
    coreUser: 'Gardeners at one allotment site who go away in summer',
    coreProblem: 'Plots dry out and crops die while their gardeners are on holiday.',
    assumptions: [
      'Plots dry out in summer.',
      'Gardeners will water a neighbour’s plot when the rota asks them to.',
      'Gardeners have smartphones.',
    ],
    assumptionAnswer: 1,
    assumptionWhy:
      'Everything rests on neighbours doing the watering. Dry plots are the known problem, and phone ownership can be checked by asking at the next meeting.',
    features: [
      [
        'f2',
        'essential',
        'Sign up to water a plot on a date',
        'This is the behaviour the first version must test.',
      ],
      [
        'f6',
        'later',
        'Thank-you points for helpers',
        'A thank-you at the next meeting does the same for now.',
      ],
      [
        'f1',
        'essential',
        'Post the dates you will be away',
        'The rota needs to know which plots need help, and when.',
      ],
      [
        'f8',
        'out',
        'Connection to the water meters',
        'Major hardware work with nothing to learn about the rota.',
      ],
      [
        'f4',
        'later',
        'Automatic alerts during heatwaves',
        'Grace can send a message by hand on the few hot days.',
      ],
      [
        'f7',
        'out',
        'A tool-lending library',
        'A different product; it does not get plots watered.',
      ],
      [
        'f3',
        'essential',
        'See who is watering your plot while you are away',
        'The away gardener’s peace of mind is the core value.',
      ],
      [
        'f5',
        'later',
        'A site map with photos of each plot',
        'Helpful for newcomers, but gardeners already know the site.',
      ],
    ],
    twist:
      'After the first week: most plots were covered, but nobody signed up for the two plots at the far end of the site.',
    twistOptions: [
      'Build automatic assignment so every plot is given a helper',
      'Make helper points essential to reward the long walk',
      'Drop the rota: it did not work',
      'Treat it as evidence: Grace asks those plots’ neighbours by hand and notes why; no new feature yet',
    ],
    twistAnswer: 3,
    twistWhy:
      'The rota mostly works, so the assumption is holding. The gap is small and its cause is unknown, so learn why by hand before building anything.',
    hints: {
      assumption: 'Which of these is already known, and which could be checked by asking?',
      f3: 'What does the gardener who is away need to feel?',
    },
  }),
  makeCase({
    id: 'invoice-chaser',
    tier: 3,
    title: 'Invoice reminders for freelancers',
    brief:
      'A founder wants a tool that chases overdue invoices for freelancers. Find the riskiest belief, sort a longer wishlist, then rule on what the pilot showed.',
    client: {
      name: 'Leon, founder',
      product: 'a tool that sends polite reminders about overdue invoices for freelancers',
    },
    coreUser: 'Freelance designers with five to fifteen clients',
    coreProblem:
      'Chasing late payments feels awkward, so they put it off and wait weeks to be paid.',
    assumptions: [
      'Late payment is a common problem for freelancers.',
      'Freelancers will let a tool send reminders to their clients in their name.',
      'Freelancers will connect their accounting software.',
    ],
    assumptionAnswer: 1,
    assumptionWhy:
      'Freelancers handing a tool their client relationships is the risky belief. Late payment is already well known, and accounting sync only matters once the first belief holds (invoices can be typed in by hand).',
    features: [
      [
        'f5',
        'later',
        'Sync invoices from accounting software',
        'Typing a handful of invoices by hand produces the same evidence.',
      ],
      [
        'f1',
        'essential',
        'Add an overdue invoice by hand: client, amount, due date',
        'Five to fifteen clients is easy to type; the tool needs invoices to remind about.',
      ],
      [
        'f9',
        'out',
        'Hand unpaid invoices to a debt collector',
        'A different, legally heavy service that would scare away the trust being tested.',
      ],
      [
        'f2',
        'essential',
        'Reminders go out under the freelancer’s own name and email address',
        'Sending in their name is exactly what the key assumption is about.',
      ],
      [
        'f6',
        'later',
        'A late-fee calculator',
        'Useful, but says nothing about trust in reminders.',
      ],
      [
        'f3',
        'essential',
        'Preview and approve each reminder before it is sent',
        'Approving or cancelling is the trust decision you want to watch.',
      ],
      ['f10', 'out', 'Team accounts for agencies', 'A different core user with different needs.'],
      [
        'f7',
        'later',
        'Charts of payment trends',
        'Worth it once there is enough history; the first weeks will not have it.',
      ],
      [
        'f4',
        'essential',
        'A count of reminders approved and cancelled',
        'This is how you see whether the assumption holds (the observable success measure).',
      ],
      ['f8', 'later', 'A phone app', 'The web tool works on phones; an app can wait for evidence.'],
    ],
    twist:
      'Three of the five pilot freelancers cancel every reminder: "It does not sound like me."',
    twistOptions: [
      'Drop the product: freelancers do not want reminders',
      'Make accounting sync essential so the tool feels more professional',
      'Let each freelancer write or edit the reminder wording, keep counting approvals, and look again in two weeks',
      'Add the late-fee calculator to make reminders firmer',
    ],
    twistAnswer: 2,
    twistWhy:
      'The cancellations say the wording breaks trust, which is the key assumption. Change the essential part that tests it (the voice of the message) and keep measuring, rather than adding unrelated features or giving up after one round.',
  }),
  makeCase({
    id: 'school-run',
    tier: 3,
    title: 'Shared school runs',
    brief:
      'Parents at one school want to share pickups. Find the belief everything rests on, sort a longer wishlist, then rule on the head teacher’s condition.',
    client: {
      name: 'Nadia, parent and organiser',
      product: 'a way for parents at one school to cover each other’s pickups',
    },
    coreUser: 'Working parents at one primary school',
    coreProblem: 'Last-minute work changes leave nobody to collect a child at the school gate.',
    assumptions: [
      'Parents’ schedules overlap enough to share pickups.',
      'Parents will hand their child to another parent arranged through the tool.',
      'Parents want to see the other car live on a map.',
    ],
    assumptionAnswer: 1,
    assumptionWhy:
      'If parents will not hand over their children this way, nothing else matters. Schedule overlap can be checked with a quick paper survey of one class, and a live map is a feature wish.',
    features: [
      ['f6', 'later', 'Split fuel costs', 'Parents can settle this between themselves for now.'],
      [
        'f2',
        'essential',
        'Offer to cover a posted pickup',
        'Covering a pickup is the behaviour being tested.',
      ],
      [
        'f9',
        'out',
        'Live GPS tracking of the car',
        'Heavy on privacy and build effort, and not needed to test trust.',
      ],
      [
        'f1',
        'essential',
        'Post a pickup you need covered: day, time, gate',
        'The need has to be visible for anyone to help.',
      ],
      ['f7', 'later', 'In-app chat', 'The confirmation can include phone numbers; chat can wait.'],
      [
        'f3',
        'essential',
        'Only parents the school office has confirmed can join',
        'Trust is the core value; without it no parent will hand over a child.',
      ],
      [
        'f10',
        'out',
        'Star ratings for parents',
        'Rating other parents in a school community would damage the trust the idea needs.',
      ],
      [
        'f4',
        'essential',
        'A confirmation naming who collects, sent to both parents',
        'Both families must know exactly who is collecting.',
      ],
      [
        'f8',
        'later',
        'Sync with phone calendars',
        'Convenient, but not needed to learn whether parents trust the arrangement.',
      ],
      [
        'f5',
        'later',
        'Repeating weekly rotas',
        'One-off cover proves the idea first; rotas build on it.',
      ],
    ],
    twist:
      'The head teacher says: "We only release a child to an adult on the parent’s written list."',
    twistOptions: [
      'Out of scope: the school’s rule is not the tool’s problem',
      'Fold it into the confirmation: it also goes to the school office, and the collector must already be on the parent’s list',
      'Add GPS tracking so the school can see who is coming',
      'Nice-to-have: deal with it once the tool is popular',
    ],
    twistAnswer: 1,
    twistWhy:
      'Without the school releasing the child, no pickup works, so the rule belongs in the first version. It fits into an existing essential (the confirmation) instead of adding a new feature.',
  }),
];

/** The learner's own-project fields: New case and practice never clear them, and they are scored only in Own project mode. */
export const MVP_OWN_FIELDS: readonly string[] = ['features', 'result'];
