import { placeAnswer, type LabCase } from './lab-engine.js';
import {
  paymentHandler,
  pendingOrder,
  type EventSource,
  type PaymentEvent,
  type PaymentHandler,
  type PaymentOrder,
  type PaymentOutcome,
} from './payment-own-checks.js';

/**
 * Payment Sandbox practice cases (Week 8 Day 5, "Payments Basics: Hosted Checkout, Webhooks,
 * and Test Mode"). Each case is a fictional app with an AI-drafted payment plan and webhook
 * handler. The learner judges each line of the plan, predicts what the handler as written does
 * with each event in a log (applied, skipped, fulfilled twice, rejected, ignored, or not proof),
 * answers one question about the log, then rules on a twist. Fictional orders and events only:
 * nothing is charged or sent, and no card numbers or keys appear anywhere.
 *
 * Pro extensions beyond the lesson, kept modest: price taken from the page counts as trusting the
 * browser; a 400 reply makes the provider resend; a refund should remove access.
 */

export type PlanVerdict =
  'safe' | 'card-data' | 'trusts-browser' | 'unverified' | 'not-idempotent' | 'secret-exposed';

export const PLAN_VERDICTS: readonly { id: PlanVerdict; label: string; meaning: string }[] = [
  {
    id: 'safe',
    label: 'Safe',
    meaning:
      'Card entry stays with the provider, and only verified server-side events change orders, once.',
  },
  {
    id: 'card-data',
    label: 'Handles card data',
    meaning: 'Raw card numbers or security codes touch the app, its staff, its logs or messages.',
  },
  {
    id: 'trusts-browser',
    label: 'Trusts the browser',
    meaning:
      'A return page, an address or a value from the page decides payment or price, instead of the server.',
  },
  {
    id: 'unverified',
    label: 'Unverified events',
    meaning: 'Acts on webhook events without checking that they really came from the provider.',
  },
  {
    id: 'not-idempotent',
    label: 'Unsafe on repeats',
    meaning:
      'A repeated or late event acts again: the order is delivered twice, or a settled order is undone.',
  },
  {
    id: 'secret-exposed',
    label: 'Exposes a secret',
    meaning:
      'A secret key or signing secret in front-end code, logs, chats or the repository, or shared between test and live.',
  },
];

export const PAYMENT_OUTCOMES: readonly { id: PaymentOutcome; label: string; meaning: string }[] = [
  {
    id: 'applied',
    label: 'Applied',
    meaning: 'The handler acts on it and the order changes. Reply 200.',
  },
  {
    id: 'skipped',
    label: 'Skipped safely',
    meaning: 'Already processed, or the order has already moved on: nothing changes. Reply 200.',
  },
  {
    id: 'twice',
    label: 'Delivered twice',
    meaning: 'A repeat got through and delivered the order a second time.',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    meaning: 'The signature does not match: reply 400 and change nothing.',
  },
  {
    id: 'ignored',
    label: 'Ignored',
    meaning: 'No rule handles this event type: reply 200 and change nothing.',
  },
  {
    id: 'not-proof',
    label: 'Not proof',
    meaning: 'A browser return, not a provider event: nothing changes.',
  },
];

export interface PlanRow {
  readonly id: string;
  /** A line of the AI's payment plan. */
  readonly text: string;
  readonly verdict: PlanVerdict;
  readonly why: string;
}

export interface EventRow {
  readonly id: string;
  readonly source: EventSource;
  /** The provider's event ID; '' for a browser return. */
  readonly eventId: string;
  /** '' for a browser return. */
  readonly type: string;
  readonly order: string;
  /** Whether the signature matches; false for a browser return. */
  readonly signed: boolean;
  /** What the handler does: the learner predicts it. Always what `simulatePayments` decides. */
  readonly verdict: PaymentOutcome;
  readonly why: string;
}

export interface PaymentCase extends LabCase {
  readonly twist: string;
  readonly app: string;
  /** What is sold, for how much, in test mode. */
  readonly product: string;
  /** The AI's webhook handler: rules in the simulator's grammar, and its two settings. */
  readonly handler: {
    readonly rules: readonly string[];
    readonly verify: boolean;
    readonly dedupe: boolean;
  };
  /** The orders in play; each starts pending. */
  readonly orders: readonly string[];
  readonly plan: readonly PlanRow[];
  readonly events: readonly EventRow[];
  readonly choiceQuestion: string;
  readonly choiceOptions: readonly string[];
  readonly choiceAnswer: number;
  readonly choiceWhy: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "plan", "events", "choice", "twist", or a row id. */
  readonly hints?: Readonly<Record<string, string>>;
}

/** The handler a case describes, ready for `simulatePayments`. */
export const caseHandler = (item: PaymentCase): PaymentHandler =>
  paymentHandler(item.handler.rules.join('\n'), item.handler.verify, item.handler.dedupe);

/** The case's orders as they stand before the first event. */
export const caseOrders = (item: PaymentCase): PaymentOrder[] => item.orders.map(pendingOrder);

/** The event an event row stands for. */
export const caseEvent = (row: EventRow): PaymentEvent => ({
  id: row.eventId,
  source: row.source,
  type: row.type,
  order: row.order,
  signed: row.signed,
});

/** How an event row reads in the log and the grading key. */
export const eventLine = (row: EventRow): string =>
  row.source === 'browser'
    ? `Browser returns to the app for ${row.order}`
    : `${row.eventId} ${row.type} for ${row.order}${row.signed ? '' : ' (signature does not match)'}`;

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

type Spec = Omit<PaymentCase, 'answerKey' | 'plan' | 'events'> & {
  readonly plan: readonly (readonly [string, PlanVerdict, string, string])[];
  readonly events: readonly (readonly [
    string,
    PaymentOutcome,
    EventSource,
    string,
    string,
    string,
    boolean,
    string,
  ])[];
};

const makeCase = (written: Spec): PaymentCase => {
  const choice = placeAnswer(
    written.choiceOptions,
    written.choiceAnswer,
    written.id,
    'payment-choice',
  );
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'payment-twist');
  const spec: Spec = {
    ...written,
    choiceOptions: choice.options,
    choiceAnswer: choice.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const plan = spec.plan.map(([id, verdict, text, why]) => ({ id, verdict, text, why }));
  const events = spec.events.map(
    ([id, verdict, source, eventId, type, order, signed, why]): EventRow => ({
      id,
      verdict,
      source,
      eventId,
      type,
      order,
      signed,
      why,
    }),
  );
  return {
    ...spec,
    plan,
    events,
    answerKey: [
      `Case: ${spec.title}. App: ${spec.app}. Product: ${spec.product}.`,
      `Handler rules: ${spec.handler.rules.join('; ')}. Signature check: ${spec.handler.verify ? 'on' : 'off'}. Repeated event IDs: ${spec.handler.dedupe ? 'skipped' : 'not checked'}.`,
      `Orders: ${spec.orders.join(', ')} (each starts pending)`,
      ...plan.map((p) => `Plan line "${p.text}" is ${labelOf(PLAN_VERDICTS, p.verdict)}: ${p.why}`),
      ...events.map((e) => `${eventLine(e)}: ${labelOf(PAYMENT_OUTCOMES, e.verdict)}. ${e.why}`),
      `${spec.choiceQuestion} ${spec.choiceOptions[spec.choiceAnswer]} (${spec.choiceWhy})`,
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'An AI drafted the payment plan and the webhook handler for this app. Judge each line of the plan, predict what the handler as written does with each event in the log, answer the question, then rule on what comes up. Fictional orders and events only: nothing is charged or sent.';

export const PAYMENT_CASES: readonly PaymentCase[] = [
  makeCase({
    id: 'sticker-shop-pack',
    tier: 1,
    title: 'Sticker Shop: a digital sticker pack',
    brief: BRIEF,
    app: 'Sticker Shop, which sells downloadable sticker packs',
    product: 'Sticker pack: 5.00 USD, one-time, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, fulfil',
        'payment_intent.payment_failed: mark failed',
      ],
      verify: true,
      dedupe: true,
    },
    orders: ['order_demo_2041'],
    plan: [
      [
        'p1',
        'safe',
        'When Alex clicks Pay, the server creates order_demo_2041 for 5.00 USD with status pending.',
        'The server sets the amount and records the order before checkout, so there is something to confirm later.',
      ],
      [
        'p2',
        'card-data',
        'Add card number and security code boxes to our own checkout form, then pass them on to the provider.',
        'Raw card details would pass through Sticker Shop’s pages and server. The provider’s hosted checkout collects them instead.',
      ],
      [
        'p3',
        'trusts-browser',
        'When the browser reaches the thank-you page, unlock the download.',
        'A thank-you page is a browser signal: it can be opened by hand, or never load. Unlock only on a verified provider event.',
      ],
      [
        'p4',
        'not-idempotent',
        'Each time a “payment succeeded” event arrives, add another download credit.',
        'Providers can send the same event twice. Record the event ID, or the order’s state, so it counts once.',
      ],
      [
        'p5',
        'unverified',
        'Accept any request to the webhook address that says “payment succeeded”.',
        'Anyone who finds the address can send that. Check that the event really came from the provider first.',
      ],
      [
        'p6',
        'secret-exposed',
        'Write the webhook signing secret to the server log at start-up, to check that it loaded.',
        'Logs are read by many people and tools. Log that the setting loaded, never its value.',
      ],
    ],
    events: [
      [
        'e1',
        'not-proof',
        'browser',
        '',
        '',
        'order_demo_2041',
        false,
        'Alex’s browser came back, but that is not proof of payment: the order stays pending.',
      ],
      [
        'e2',
        'applied',
        'provider',
        'evt_demo_7104',
        'checkout.session.completed',
        'order_demo_2041',
        true,
        'A verified success event: the order is marked paid and the pack is delivered.',
      ],
      [
        'e3',
        'skipped',
        'provider',
        'evt_demo_7104',
        'checkout.session.completed',
        'order_demo_2041',
        true,
        'The same event ID again. The handler skips IDs it has processed, so nothing is delivered twice.',
      ],
      [
        'e4',
        'rejected',
        'provider',
        'evt_demo_7105',
        'checkout.session.completed',
        'order_demo_2041',
        false,
        'The signature does not match, so the event cannot be trusted: reply 400.',
      ],
      [
        'e5',
        'ignored',
        'provider',
        'evt_demo_7106',
        'customer.updated',
        'order_demo_2041',
        true,
        'No rule handles this event type: reply 200 and change nothing.',
      ],
    ],
    choiceQuestion:
      'Alex closed the tab straight after paying, before the thank-you page loaded. What decides whether the order is paid?',
    choiceOptions: [
      'The verified provider event that reaches the server',
      'Whether the thank-you page loaded',
      'Whether Alex clicks “I’ve paid” in an email',
      'A message from Alex to support with a screenshot of the receipt',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'Webhooks go from server to server, so they arrive even when the browser is closed. The others are not trusted signals.',
    twist:
      'The AI says: “To make testing easier, let’s switch to live mode now and make a small real payment.”',
    twistOptions: [
      'No: practise in test mode with test values, keep test and live separate, and leave live checks for a proper launch review.',
      'Agree: a small real payment is harmless.',
      'Agree, and refund it straight away.',
      'Use live mode, but label it TEST.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Test mode exists so you can practise without real money. Mixing the two is how real charges happen by accident.',
    hints: {
      events:
        'Work down the log in order. For each event ask: is it from the browser? Does the signature match? Has this ID been processed? Is there a rule?',
      e5: 'Look for a rule for customer.updated.',
    },
  }),
  makeCase({
    id: 'study-sprint-pass',
    tier: 1,
    title: 'Study Sprint: a one-month pass',
    brief: BRIEF,
    app: 'Study Sprint, a focus timer with a paid one-month pass',
    product: 'One-month pass: 9.00 USD, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, grant access',
        'payment_intent.payment_failed: mark failed, email customer',
        'checkout.session.expired: mark cancelled',
      ],
      verify: true,
      dedupe: true,
    },
    orders: ['order_demo_3310', 'order_demo_3311'],
    plan: [
      [
        'p1',
        'safe',
        'Show “Payment processing” on the return page until the server confirms the order.',
        'Honest while waiting: the return page claims neither success nor failure.',
      ],
      [
        'p2',
        'trusts-browser',
        'Read ?paid=true from the return address and switch the pass on.',
        'Anyone can type that into the address bar. Only a verified provider event switches the pass on.',
      ],
      [
        'p3',
        'secret-exposed',
        'Put the provider’s secret key in the front-end code so the page can start checkout by itself.',
        'Front-end code reaches every visitor. The secret key stays on the server.',
      ],
      [
        'p4',
        'not-idempotent',
        'Add 30 days to the pass every time a success event arrives.',
        'A repeated event would add another 30 days. Skip event IDs already processed.',
      ],
      [
        'p5',
        'card-data',
        'If checkout fails, ask students to email a photo of their card so we can help.',
        'Card details must never travel by email or sit in an inbox. Send them back to hosted checkout.',
      ],
      [
        'p6',
        'unverified',
        'Skip the signature check in test mode, because test events are not real money.',
        'Test mode is where you practise the real checks. A handler that skips them in test ships without them.',
      ],
    ],
    events: [
      [
        'e1',
        'applied',
        'provider',
        'evt_demo_5201',
        'payment_intent.payment_failed',
        'order_demo_3310',
        true,
        'A verified failure for a pending order: marked failed, and the student is emailed so they can try again.',
      ],
      [
        'e2',
        'not-proof',
        'browser',
        '',
        '',
        'order_demo_3311',
        false,
        'A browser return only: order_demo_3311 stays pending.',
      ],
      [
        'e3',
        'applied',
        'provider',
        'evt_demo_5202',
        'checkout.session.completed',
        'order_demo_3310',
        true,
        'The retry succeeded: a failed order can still become paid, and the pass is switched on.',
      ],
      [
        'e4',
        'applied',
        'provider',
        'evt_demo_5203',
        'checkout.session.expired',
        'order_demo_3311',
        true,
        'The student left checkout without paying: the order is cancelled.',
      ],
      [
        'e5',
        'skipped',
        'provider',
        'evt_demo_5202',
        'checkout.session.completed',
        'order_demo_3310',
        true,
        'Already processed: skipped, so there is no second month.',
      ],
      [
        'e6',
        'rejected',
        'provider',
        'evt_demo_5204',
        'checkout.session.completed',
        'order_demo_3311',
        false,
        'The signature does not match: rejected with 400, and order_demo_3311 stays cancelled.',
      ],
    ],
    choiceQuestion:
      'A student’s success event has not arrived ten minutes after checkout. What should the order show?',
    choiceOptions: [
      'Still pending: the page says “Payment processing” until a verified event arrives',
      'Failed: ten minutes is too long',
      'Paid: the student probably paid',
      'Deleted, so the student can start again',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'Events can be delayed. Marking the order failed or paid early is a guess; pending is the truth.',
    twist:
      'A student writes to support: “Checkout keeps failing, so here’s my card number. Please charge it by hand.”',
    twistOptions: [
      'Do not use or keep it: delete the message, and ask them to pay through hosted checkout again.',
      'Charge the card by hand this once.',
      'Save it in the support notes for next time.',
      'Reply asking for the security code too.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Card details never go through your app, inbox or notes. Hosted checkout is the only place they are entered.',
    hints: {
      e3: 'Which statuses can become paid? A retry after a failure is normal.',
      choice: 'What does the lesson say about delayed events and pending states?',
    },
  }),
  makeCase({
    id: 'focus-garden-pass',
    tier: 2,
    title: 'Focus Garden: the Garden Pass',
    brief: BRIEF,
    app: 'Focus Garden, a habit app with a one-time Garden Pass',
    product: 'Garden Pass: 12.00 USD, one-time, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, fulfil',
        'payment_intent.payment_failed: mark failed',
      ],
      verify: true,
      dedupe: false,
    },
    orders: ['order_demo_1042'],
    plan: [
      [
        'p1',
        'safe',
        'Mark the order paid only when a verified checkout.session.completed event arrives.',
        'A trusted, server-side event confirms the payment.',
      ],
      [
        'p2',
        'not-idempotent',
        'No need to track which events were handled: the provider sends each event only once.',
        'Providers resend events when they do not hear back in time. Record each event ID and skip repeats.',
      ],
      [
        'p3',
        'trusts-browser',
        'Take the price from the button the customer clicked, so sale prices work.',
        'The page can be edited in the browser. The server looks up the price of the pass.',
      ],
      [
        'p4',
        'safe',
        'Keep test and live settings in separate places, labelled TEST and LIVE.',
        'Clear separation stops test values reaching real customers, and real charges during practice.',
      ],
      [
        'p5',
        'unverified',
        'Trust any event that carries a real order ID.',
        'Order IDs appear in addresses and emails. Only the provider’s signature shows where an event came from.',
      ],
      [
        'p6',
        'card-data',
        'Save the last card number used, so returning customers can pay in one click.',
        'Storing card numbers is exactly what hosted checkout avoids. The provider can remember cards instead.',
      ],
    ],
    events: [
      [
        'e1',
        'not-proof',
        'browser',
        '',
        '',
        'order_demo_1042',
        false,
        'The browser return is not proof: order_demo_1042 stays pending.',
      ],
      [
        'e2',
        'applied',
        'provider',
        'evt_demo_9001',
        'checkout.session.completed',
        'order_demo_1042',
        true,
        'A verified success: marked paid, and the Garden Pass is delivered.',
      ],
      [
        'e3',
        'twice',
        'provider',
        'evt_demo_9001',
        'checkout.session.completed',
        'order_demo_1042',
        true,
        'The same event again, and this handler does not skip repeats: the plain “fulfil” runs again and delivers a second pass.',
      ],
      [
        'e4',
        'skipped',
        'provider',
        'evt_demo_9002',
        'payment_intent.payment_failed',
        'order_demo_1042',
        true,
        'A late failure from an earlier attempt: the order is already paid, so it changes nothing.',
      ],
      [
        'e5',
        'rejected',
        'provider',
        'evt_demo_9003',
        'checkout.session.completed',
        'order_demo_1042',
        false,
        'The signature does not match: rejected with 400.',
      ],
    ],
    choiceQuestion: 'Which single change stops evt_demo_9001 from delivering a second pass?',
    choiceOptions: [
      'Skip event IDs already processed, or fulfil only once per order',
      'Check the signature a second time',
      'Reply 400 to the second copy',
      'Ask the provider to stop resending events',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'Idempotent handling: the same event, or the same order outcome, takes effect once. A 400 only makes the provider resend it.',
    twist:
      'The AI says: “If the success event hasn’t arrived within a minute, mark the order failed so the customer can try again.”',
    twistOptions: [
      'No: keep it pending and show “Payment processing”; only a verified event decides paid or failed.',
      'Agree: a minute is plenty.',
      'Mark it paid after a minute instead.',
      'Delete the order after a minute.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Events can be delayed. Failing early could make the customer pay twice when the success event finally lands.',
    hints: {
      e3: 'Does this handler skip event IDs it has seen? What does a plain “fulfil” do the second time?',
      e4: 'Which statuses can become failed? This order is already paid.',
    },
  }),
  makeCase({
    id: 'clay-corner-classes',
    tier: 2,
    title: 'Clay Corner: booking a pottery class',
    brief: BRIEF,
    app: 'Clay Corner, a pottery studio that sells places on its classes',
    product: 'One class place: 25.00 GBP, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, fulfil once',
        'checkout.session.expired: mark cancelled',
      ],
      verify: false,
      dedupe: true,
    },
    orders: ['order_demo_4500', 'order_demo_4501'],
    plan: [
      [
        'p1',
        'unverified',
        'Turn signature checks off for now; we can add them before launch.',
        'Without them, anyone who finds the webhook address can book free places. Checks belong in from the start, in test mode.',
      ],
      [
        'p2',
        'safe',
        'Book the place once per order: if the order is already paid, a second success event changes nothing.',
        'Order-state idempotency: the order moves from pending to paid only once.',
      ],
      [
        'p3',
        'secret-exposed',
        'Paste the live secret key into the AI chat so it can debug the webhook.',
        'Never paste real credentials into a chat. Describe the set-up with placeholders.',
      ],
      [
        'p4',
        'trusts-browser',
        'Mark the class booked when the return address says status=success.',
        'The return address is a browser signal anyone can type. Only a verified provider event books it.',
      ],
      [
        'p5',
        'card-data',
        'Keep each student’s card security code on the class register, in case a payment needs retrying.',
        'Security codes must never be kept anywhere. Retries go through hosted checkout.',
      ],
      [
        'p6',
        'not-idempotent',
        'When a success event arrives, book a new place, even if this order already has one.',
        'A repeat would book two places for one payment. Book once per order.',
      ],
    ],
    events: [
      [
        'e1',
        'not-proof',
        'browser',
        '',
        '',
        'order_demo_4500',
        false,
        'A browser return only: order_demo_4500 stays pending.',
      ],
      [
        'e2',
        'applied',
        'provider',
        'evt_demo_6100',
        'checkout.session.completed',
        'order_demo_4500',
        true,
        'A verified success: marked paid, and the place is booked.',
      ],
      [
        'e3',
        'applied',
        'provider',
        'evt_demo_6101',
        'checkout.session.completed',
        'order_demo_4501',
        false,
        'The signature does not match, but this handler does not check signatures, so a possibly forged event books a free place.',
      ],
      [
        'e4',
        'skipped',
        'provider',
        'evt_demo_6100',
        'checkout.session.completed',
        'order_demo_4500',
        true,
        'Already processed: skipped.',
      ],
      [
        'e5',
        'ignored',
        'provider',
        'evt_demo_6102',
        'charge.refunded',
        'order_demo_4500',
        true,
        'No rule handles refunds, so the refunded student keeps the place: reply 200 and nothing changes.',
      ],
    ],
    choiceQuestion: 'Which event in the log shows why signature checks matter?',
    choiceOptions: [
      'evt_demo_6101: it booked a place although its signature did not match',
      'evt_demo_6100: it arrived twice',
      'evt_demo_6102: no rule handles it',
      'The browser return for order_demo_4500',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'With checks off, an event nobody can vouch for changed an order. With checks on, it would have been rejected with 400.',
    twist:
      'The AI suggests: “Reply 400 to any event we don’t have a rule for, so the provider knows we didn’t use it.”',
    twistOptions: [
      'No: reply 200 to events you choose not to handle and change nothing; a 400 makes the provider keep resending them.',
      'Agree: 400 is more honest.',
      'Reply 500 instead.',
      'Do not reply at all.',
    ],
    twistAnswer: 0,
    twistWhy:
      'A reply that is not 2xx tells the provider to try again. Unknown events are acknowledged and ignored.',
    hints: {
      e3: 'Is the signature checked at all in this handler?',
      e5: 'Look for a rule for charge.refunded.',
    },
  }),
  makeCase({
    id: 'harbour-bakery-preorders',
    tier: 3,
    title: 'Harbour Bakery: cake preorders',
    brief: BRIEF,
    app: 'Harbour Bakery, which takes paid preorders for celebration cakes',
    product: 'Celebration cake preorder: 32.00 GBP, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, fulfil',
        'payment_intent.succeeded: mark paid, fulfil',
        'payment_intent.payment_failed: mark failed, email customer',
      ],
      verify: true,
      dedupe: true,
    },
    orders: ['order_demo_8801'],
    plan: [
      [
        'p1',
        'safe',
        'Log only the event ID, its type and the order status, never the request body or headers.',
        'Enough to trace an event, with nothing secret or personal in the log.',
      ],
      [
        'p2',
        'not-idempotent',
        'Handle both checkout.session.completed and payment_intent.succeeded with “mark paid, fulfil”.',
        'Two different events report the same payment, so the cake is ordered twice. Fulfil only once per order.',
      ],
      [
        'p3',
        'trusts-browser',
        'If the success page loads but no event comes, bake the cake anyway: the customer clearly paid.',
        'A success page is not proof. Keep the order pending until a verified event arrives.',
      ],
      [
        'p4',
        'secret-exposed',
        'Use the same secret key for test and live, so there is one setting fewer.',
        'Test and live must stay separate; one shared key blurs practice and real money. Keep separate placeholders.',
      ],
      [
        'p5',
        'safe',
        'Card details are entered only on the provider’s hosted checkout; the bakery never sees them.',
        'The sensitive input stays with the provider.',
      ],
      [
        'p6',
        'unverified',
        'Check signatures only on success events; failure events can skip the check.',
        'A forged failure could cancel real orders. Verify every event.',
      ],
    ],
    events: [
      [
        'e1',
        'applied',
        'provider',
        'evt_demo_3301',
        'payment_intent.payment_failed',
        'order_demo_8801',
        true,
        'A verified failure: marked failed, and the customer is emailed to try again.',
      ],
      [
        'e2',
        'not-proof',
        'browser',
        '',
        '',
        'order_demo_8801',
        false,
        'The customer retried and came back, but a return is not proof: the order stays failed until an event arrives.',
      ],
      [
        'e3',
        'applied',
        'provider',
        'evt_demo_3302',
        'checkout.session.completed',
        'order_demo_8801',
        true,
        'The retry succeeded: a failed order can still become paid, and the cake is ordered.',
      ],
      [
        'e4',
        'twice',
        'provider',
        'evt_demo_3303',
        'payment_intent.succeeded',
        'order_demo_8801',
        true,
        'A different event ID for the same payment. Skipping repeated IDs does not catch it, and the plain “fulfil” orders a second cake.',
      ],
      [
        'e5',
        'skipped',
        'provider',
        'evt_demo_3302',
        'checkout.session.completed',
        'order_demo_8801',
        true,
        'The same ID again: skipped.',
      ],
      [
        'e6',
        'rejected',
        'provider',
        'evt_demo_3304',
        'checkout.session.completed',
        'order_demo_8801',
        false,
        'The signature does not match: rejected with 400.',
      ],
    ],
    choiceQuestion: 'Which rule change stops the second cake?',
    choiceOptions: [
      'Change “fulfil” to “fulfil once”, so each order is delivered once, whichever event reports it',
      'Skip repeated event IDs (it already does)',
      'Turn off signature checks for payment_intent.succeeded',
      'Delete the payment_intent.payment_failed rule',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'Event-ID checks catch the same event twice; order-state checks catch two events about the same outcome.',
    twist:
      'The AI says: “Let’s log the whole webhook request, headers and all, so we can replay events while debugging.”',
    twistOptions: [
      'No: log the event ID, type and outcome only; headers and bodies can hold signatures and personal data.',
      'Agree, and delete the logs weekly.',
      'Agree, in test mode only.',
      'Log it, but in a separate file.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Never log payment secrets or whole requests. IDs and statuses are enough to trace an event.',
    hints: {
      e4: 'Is evt_demo_3303 a repeat of an ID already seen? What does a plain “fulfil” do on an order already delivered?',
      plan: 'For each line ask: who sees card details, what decides payment, and what happens if an event comes twice?',
    },
  }),
  makeCase({
    id: 'tunetrail-lesson-pass',
    tier: 3,
    title: 'TuneTrail: a 30-day lesson pass with refunds',
    brief: BRIEF,
    app: 'TuneTrail, an online music lesson app that sells 30-day passes',
    product: '30-day lesson pass: 15.00 EUR, in test mode',
    handler: {
      rules: [
        'checkout.session.completed: mark paid, fulfil once',
        'payment_intent.payment_failed: mark failed, email customer',
        'checkout.session.expired: mark cancelled',
        'charge.refunded: mark refunded, remove access',
      ],
      verify: true,
      dedupe: true,
    },
    orders: ['order_demo_6020', 'order_demo_6021'],
    plan: [
      [
        'p1',
        'safe',
        'On charge.refunded, mark the order refunded and remove access to the lessons.',
        'Access follows the trusted state: refunded means the pass ends.',
      ],
      [
        'p2',
        'trusts-browser',
        'Unlock the lessons as soon as the checkout page tells the app it succeeded.',
        'The page is in the customer’s browser and can be faked. Wait for the verified event.',
      ],
      [
        'p3',
        'not-idempotent',
        'On every payment_intent.payment_failed, cancel the pass, even if the order is already paid.',
        'A late failure from an earlier attempt would cancel a pass that was paid. Act on the order’s current state.',
      ],
      [
        'p4',
        'card-data',
        'Let support staff take card details over the phone and type them into the admin page.',
        'The app and its staff must never handle raw card numbers. Send the customer a new hosted checkout link.',
      ],
      [
        'p5',
        'secret-exposed',
        'Commit the .env file with the webhook signing secret so the whole team has it.',
        'Secrets in the repository spread to every copy. Commit placeholders and keep real values out of git.',
      ],
      [
        'p6',
        'unverified',
        'If the signature check fails, process the event anyway and log a warning.',
        'A failed check means the event may be forged. Reply 400 and change nothing.',
      ],
    ],
    events: [
      [
        'e1',
        'applied',
        'provider',
        'evt_demo_4401',
        'checkout.session.completed',
        'order_demo_6020',
        true,
        'A verified success: marked paid, and the lessons are unlocked.',
      ],
      [
        'e2',
        'skipped',
        'provider',
        'evt_demo_4402',
        'checkout.session.completed',
        'order_demo_6020',
        true,
        'A new ID, but the order is already paid and delivered, and “fulfil once” does nothing more.',
      ],
      [
        'e3',
        'applied',
        'provider',
        'evt_demo_4403',
        'checkout.session.expired',
        'order_demo_6021',
        true,
        'The customer left checkout: order_demo_6021 is cancelled.',
      ],
      [
        'e4',
        'skipped',
        'provider',
        'evt_demo_4404',
        'payment_intent.payment_failed',
        'order_demo_6020',
        true,
        'A late failure from an earlier attempt: the order is already paid, so it changes nothing.',
      ],
      [
        'e5',
        'rejected',
        'provider',
        'evt_demo_4405',
        'charge.refunded',
        'order_demo_6020',
        false,
        'The signature does not match: rejected, so a forged refund cannot remove access.',
      ],
      [
        'e6',
        'applied',
        'provider',
        'evt_demo_4406',
        'charge.refunded',
        'order_demo_6020',
        true,
        'A verified refund: marked refunded, and access is removed.',
      ],
      [
        'e7',
        'ignored',
        'provider',
        'evt_demo_4407',
        'invoice.created',
        'order_demo_6021',
        true,
        'No rule handles it: reply 200 and change nothing.',
      ],
    ],
    choiceQuestion: 'After evt_demo_4406, what is true of order_demo_6020?',
    choiceOptions: [
      'Refunded, with no access to the lessons',
      'Paid, with access',
      'Failed, with access',
      'Cancelled, with no access',
    ],
    choiceAnswer: 0,
    choiceWhy:
      'The verified refund moved it from paid to refunded and removed access. The late failure (evt_demo_4404) changed nothing.',
    twist: 'The AI says: “Refunds are rare. Let’s skip the refund rule and remove access by hand.”',
    twistOptions: [
      'Keep the rule: a verified charge.refunded marks the order refunded and removes access, the same way every time.',
      'Agree: do it by hand.',
      'Remove access only if the customer complains.',
      'Keep access: they were a paying customer once.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Steps done by hand get forgotten. The trusted event already says what happened; let the handler act on it.',
    hints: {
      e2: 'The ID is new. What does “fulfil once” do when the order is already delivered?',
      e4: 'Which statuses can become failed?',
      choice: 'Follow order_demo_6020 down the log, skipping the events that changed nothing.',
    },
  }),
];

/** Own-project fields of the Payment Sandbox, kept when starting a new case. */
export const PAYMENT_OWN_FIELDS = [
  'product',
  'mode',
  'checkout',
  'rules',
  'signature',
  'dedupe',
  'paymentRuns',
  'delays',
  'failure',
  'keys',
  'checks',
  'event',
  'result',
];
