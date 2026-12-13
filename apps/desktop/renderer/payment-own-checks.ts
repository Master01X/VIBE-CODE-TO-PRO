import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The Payment Sandbox's shared logic and guided Own project flow (Week 8 Day 5, "Payments
 * Basics: Hosted Checkout, Webhooks, and Test Mode").
 *
 * - A webhook handler simulator: rules such as `checkout.session.completed: mark paid, fulfil once`,
 *   two settings (check signatures, skip event IDs already processed) and an event log give one
 *   outcome per event: applied, skipped, fulfilled twice, rejected (400), ignored, or not proof (a
 *   browser return). Signatures are checked first, then repeats, then the rule.
 * - The own flow follows the lesson's exercise and notes template: what is sold, test mode,
 *   checkout, webhook, repeats and delays, failures, keys, confirm. Local and pure: nothing is
 *   charged, sent or received, and it never blocks saving.
 *
 * Event names follow the earlier tool's sample events (`checkout.session.completed`,
 * `payment_intent.payment_failed`); all orders and events are fictional.
 *
 * Pro extensions beyond the lesson, kept modest: the price is looked up on the server, not sent
 * by the page; an event with no rule is acknowledged with 200 (a 400 makes the provider resend
 * it); a late event cannot undo an order that has moved on (a failure cannot unpay a paid order);
 * a refund marks the order refunded and removes access.
 *
 * Saved fields: `event` and `signature` keep their names and values from the earlier tool
 * (`event` is the sample event type, now the tester's chosen type; `signature` is `'true'` when
 * signature checks are on, now the handler's setting). New: `product`, `mode`, `checkout`, `rules`,
 * `dedupe` (`'true'` skips event IDs already processed), `paymentRuns` (JSON log of tester runs),
 * `delays`, `failure`, `keys` and `checks` (JSON list of confirmed safety points). `result` is
 * always `paymentResult(session)`.
 */

// ---------------------------------------------------------------- Webhook handler simulator

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
type StatusAction = Exclude<OrderStatus, 'pending'>;
export type HandlerAction = StatusAction | 'fulfil' | 'fulfil-once' | 'revoke' | 'email';
export type EventSource = 'provider' | 'browser';
export type PaymentOutcome = 'applied' | 'skipped' | 'twice' | 'rejected' | 'ignored' | 'not-proof';

/** The provider event types the tester offers, with what each one reports. */
export const PAYMENT_EVENT_TYPES: readonly { id: string; meaning: string }[] = [
  { id: 'checkout.session.completed', meaning: 'The customer finished checkout and paid.' },
  { id: 'payment_intent.payment_failed', meaning: 'A payment attempt failed, such as a decline.' },
  { id: 'checkout.session.expired', meaning: 'The customer left checkout without paying.' },
  { id: 'charge.refunded', meaning: 'The payment was refunded.' },
];

const SOURCES: readonly EventSource[] = ['provider', 'browser'];
const OUTCOME_IDS: readonly PaymentOutcome[] = [
  'applied',
  'skipped',
  'twice',
  'rejected',
  'ignored',
  'not-proof',
];
const STATUS_ACTIONS: readonly StatusAction[] = ['paid', 'failed', 'cancelled', 'refunded'];

/** Which statuses each `mark` may move from. Anything else is a late event: nothing changes. */
const MOVES_FROM: Readonly<Record<StatusAction, readonly OrderStatus[]>> = {
  paid: ['pending', 'failed'],
  failed: ['pending'],
  cancelled: ['pending', 'failed'],
  refunded: ['paid'],
};

export interface HandlerRule {
  /** In lower case, such as `checkout.session.completed`. */
  readonly type: string;
  readonly actions: readonly HandlerAction[];
  /** The line as written, without its bullet. */
  readonly line: string;
}

export interface PaymentHandler {
  readonly rules: readonly HandlerRule[];
  /** Reject (400) any event whose signature does not match. */
  readonly verifySignature: boolean;
  /** Skip an event ID already processed. */
  readonly skipRepeats: boolean;
}

export interface PaymentOrder {
  readonly id: string;
  readonly status: OrderStatus;
  readonly access: boolean;
  /** How many times it was delivered; more than 1 is double fulfilment. */
  readonly fulfilled: number;
  readonly emails: number;
}

export interface PaymentEvent {
  /** The provider's event ID, such as `evt_demo_9001`; '' for a browser return. */
  readonly id: string;
  readonly source: EventSource;
  /** '' for a browser return. */
  readonly type: string;
  readonly order: string;
  /** Whether the signature matches. A browser return has none. */
  readonly signed: boolean;
}

export interface PaymentStep {
  readonly outcome: PaymentOutcome;
  /** The reply to the provider, or what the page does for a browser return. */
  readonly response: string;
  /** One plain sentence: why. */
  readonly reason: string;
  /** The order after this event; null when there is no such order. */
  readonly order: PaymentOrder | null;
}

/** One item per line, bullets and numbers removed. */
const cleanLine = (line: string): string => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim();

const lines = (text: string): string[] => text.split('\n').map(cleanLine).filter(Boolean);

const RULE_LINE = /^([a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+)\s*:\s*(.+)$/i;
const ACTION_SPLIT = /\s*(?:,|;|\band\b|\bthen\b)\s*/i;
const COMMENT = /^(#|\/\/)/;

const ACTIONS: readonly (readonly [RegExp, HandlerAction])[] = [
  [/^mark (?:it |the order )?(?:as )?paid$/, 'paid'],
  [/^mark (?:it |the order )?(?:as )?failed$/, 'failed'],
  [/^mark (?:it |the order )?(?:as )?cancell?ed$/, 'cancelled'],
  [/^mark (?:it |the order )?(?:as )?refunded$/, 'refunded'],
  [/^(?:fulfil|fulfill|grant access|deliver)(?: it)? once$/, 'fulfil-once'],
  [/^(?:fulfil|fulfill|grant access|deliver)(?: it)?$/, 'fulfil'],
  [/^(?:remove|revoke) access$/, 'revoke'],
  [/^(?:email|tell|notify) (?:the )?customer$/, 'email'],
];

const parseAction = (text: string): HandlerAction | null => {
  const words = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return ACTIONS.find(([pattern]) => pattern.test(words))?.[1] ?? null;
};

/**
 * One rule line in the grammar `<event type>: <action>, <action>`. Actions: mark paid, mark
 * failed, mark cancelled, mark refunded, fulfil (or grant access), fulfil once, remove access,
 * email customer.
 */
export const parseHandlerRule = (line: string): HandlerRule | null => {
  const text = cleanLine(line);
  const match = RULE_LINE.exec(text);
  if (!match) return null;
  const parts = match[2]!
    .replace(/\.\s*$/, '')
    .split(ACTION_SPLIT)
    .map((part) => part.trim())
    .filter(Boolean);
  const actions = parts.map(parseAction).filter((action): action is HandlerAction => !!action);
  if (!parts.length || actions.length !== parts.length) return null;
  return { type: match[1]!.toLowerCase(), actions, line: text };
};

const ruleLines = (text: string): string[] => lines(text).filter((line) => !COMMENT.test(line));

/** Every rule that reads correctly, in order. Lines that do not are skipped. */
export const parseHandlerRules = (text: string): HandlerRule[] =>
  ruleLines(text)
    .map(parseHandlerRule)
    .filter((rule): rule is HandlerRule => rule !== null);

/** The first rule line that does not read correctly, or null. Blank and `#` lines are skipped. */
export const firstBadHandlerLine = (text: string): string | null =>
  ruleLines(text).find((line) => !parseHandlerRule(line)) ?? null;

export const paymentHandler = (
  rules: string,
  verifySignature: boolean,
  skipRepeats: boolean,
): PaymentHandler => ({ rules: parseHandlerRules(rules), verifySignature, skipRepeats });

/** A new order, as the server records it before checkout. */
export const pendingOrder = (id: string): PaymentOrder => ({
  id,
  status: 'pending',
  access: false,
  fulfilled: 0,
  emails: 0,
});

const RESPONSES: Readonly<Record<PaymentOutcome, string>> = {
  applied: '200 OK',
  skipped: '200 OK',
  twice: '200 OK',
  ignored: '200 OK',
  rejected: '400 Bad Request',
  'not-proof': 'No webhook: the page shows “Payment processing”',
};

const isStatusAction = (action: HandlerAction): action is StatusAction =>
  STATUS_ACTIONS.some((status) => status === action);

interface Applied {
  readonly order: PaymentOrder;
  readonly changed: boolean;
  readonly twice: boolean;
  readonly done: readonly string[];
}

const applyActions = (start: PaymentOrder, actions: readonly HandlerAction[]): Applied => {
  let order = start;
  let twice = false;
  const done: string[] = [];
  for (const action of actions) {
    if (action === 'fulfil' || action === 'fulfil-once') {
      if (action === 'fulfil-once' && order.fulfilled > 0) continue;
      if (order.fulfilled > 0) twice = true;
      order = { ...order, fulfilled: order.fulfilled + 1, access: true };
      done.push(order.fulfilled > 1 ? `delivered again (${order.fulfilled} times)` : 'delivered');
    } else if (action === 'revoke') {
      if (!order.access) continue;
      order = { ...order, access: false };
      done.push('access removed');
    } else if (action === 'email') {
      order = { ...order, emails: order.emails + 1 };
      done.push('customer emailed');
    } else {
      if (order.status === action || !MOVES_FROM[action].includes(order.status)) continue;
      order = { ...order, status: action };
      done.push(`marked ${action}`);
    }
  }
  return { order, changed: done.length > 0, twice, done };
};

export interface PaymentSimulation {
  readonly steps: readonly PaymentStep[];
  /** Every order after the last event. */
  readonly orders: readonly PaymentOrder[];
}

/**
 * What the handler does with each event, in order. A browser return is never proof. Then:
 * signature (when checked), repeat (when skipped), a rule for the type, the order, and a late
 * event that cannot move the order; otherwise the rule's actions run.
 */
export const simulatePayments = (
  handler: PaymentHandler,
  orders: readonly PaymentOrder[],
  events: readonly PaymentEvent[],
): PaymentSimulation => {
  const byId = new Map(orders.map((order) => [order.id, order] as const));
  const seen = new Set<string>();
  const step = (outcome: PaymentOutcome, reason: string, order: PaymentOrder | null) => ({
    outcome,
    response: RESPONSES[outcome],
    reason,
    order,
  });
  const steps = events.map((event): PaymentStep => {
    const current = byId.get(event.order.trim()) ?? null;
    if (event.source === 'browser')
      return step(
        'not-proof',
        `A browser return is not proof of payment, so nothing changes${current ? `: ${current.id} stays ${current.status}` : ''}.`,
        current,
      );
    if (handler.verifySignature && !event.signed)
      return step(
        'rejected',
        `The signature does not match, so ${event.id} cannot be trusted: reply 400 and change nothing.`,
        current,
      );
    if (handler.skipRepeats && seen.has(event.id))
      return step(
        'skipped',
        `${event.id} was already processed, so it is skipped: reply 200 and change nothing.`,
        current,
      );
    seen.add(event.id);
    const type = event.type.trim().toLowerCase();
    const rule = handler.rules.find((item) => item.type === type);
    if (!rule)
      return step(
        'ignored',
        `No rule handles ${type || 'this event'}: reply 200 so the provider stops resending it, and change nothing.`,
        current,
      );
    if (!current)
      return step('ignored', `No order ${event.order}: reply 200, change nothing.`, null);
    const forged = event.signed
      ? ''
      : ' Nobody checked the signature, so a forged event could do this too.';
    const mark = rule.actions.find(isStatusAction);
    if (mark && current.status !== mark && !MOVES_FROM[mark].includes(current.status))
      return step(
        'skipped',
        `${current.id} is already ${current.status}, so a late ${type} changes nothing: reply 200.`,
        current,
      );
    const result = applyActions(current, rule.actions);
    byId.set(current.id, result.order);
    if (!result.changed)
      return step(
        'skipped',
        `${current.id} is already ${current.status}${current.fulfilled ? ' and delivered' : ''}, so this event changes nothing: reply 200.`,
        result.order,
      );
    if (result.twice)
      return step(
        'twice',
        `${current.id} was already delivered, and the rule delivers again: ${result.order.fulfilled} times for one payment.${forged}`,
        result.order,
      );
    return step('applied', `${current.id}: ${result.done.join(', ')}.${forged}`, result.order);
  });
  return { steps, orders: [...byId.values()] };
};

// ---------------------------------------------------------------- Tester runs

/** The own tester uses one fictional order, which starts pending. */
export const TEST_ORDER_ID = 'order_demo_test';

export interface PaymentRun {
  /** '' for a browser return. */
  readonly eventId: string;
  readonly source: EventSource;
  /** '' for a browser return. */
  readonly type: string;
  readonly signed: boolean;
  readonly outcome: PaymentOutcome;
}

export type TestEvent = Omit<PaymentRun, 'outcome'>;

const MAX_RUNS = 20;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The saved tester runs, oldest first. Damaged data reads as none. */
export const testRuns = (raw: string | undefined): PaymentRun[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item: unknown): PaymentRun[] => {
    if (!isObject(item)) return [];
    const { eventId, source, type, signed, outcome } = item;
    const knownSource = SOURCES.find((value) => value === source);
    const knownOutcome = OUTCOME_IDS.find((value) => value === outcome);
    return typeof eventId === 'string' &&
      typeof type === 'string' &&
      typeof signed === 'boolean' &&
      knownSource !== undefined &&
      knownOutcome !== undefined
      ? [{ eventId, source: knownSource, type, signed, outcome: knownOutcome }]
      : [];
  });
};

/** `paymentRuns` with this run added, keeping the latest 20. */
export const recordRun = (raw: string | undefined, run: PaymentRun): string =>
  JSON.stringify([...testRuns(raw), run].slice(-MAX_RUNS));

const testEvent = (run: TestEvent): PaymentEvent => ({
  id: run.eventId,
  source: run.source,
  type: run.type,
  order: TEST_ORDER_ID,
  signed: run.signed,
});

/**
 * What the handler does with the next test event, after replaying the earlier runs on a fresh
 * test order, so repeats and late events behave as they would in order.
 */
export const sendTestEvent = (
  handler: PaymentHandler,
  runs: readonly TestEvent[],
  next: TestEvent,
): PaymentStep => {
  const { steps } = simulatePayments(
    handler,
    [pendingOrder(TEST_ORDER_ID)],
    [...runs, next].map(testEvent),
  );
  return steps[steps.length - 1]!;
};

// ---------------------------------------------------------------- The flow

export const PAYMENT_STAGES: readonly FlowStage[] = [
  {
    id: 'product',
    label: 'What you sell',
    question: 'What are you selling, for how much, and where does the price come from?',
    help: 'A fictional product, its amount and currency, and the server setting the price, not the page.',
  },
  {
    id: 'mode',
    label: 'Test mode',
    question: 'How do you keep practice apart from real money?',
    help: 'Test mode first, test and live clearly separated and labelled, and no real accounts, credentials or network calls.',
  },
  {
    id: 'checkout',
    label: 'Checkout',
    question: 'What happens between “Pay” and a confirmed order?',
    help: 'Five steps or more: the order starts pending, hosted checkout takes the card details, the browser return is not proof, and a verified event confirms it.',
  },
  {
    id: 'webhook',
    label: 'Webhook',
    question:
      'Which provider events does your server handle, and how? Write the rules, then test them.',
    help: 'One per line: “checkout.session.completed: mark paid, fulfil once”. Turn signature checks on, then send test events until you see applied, skipped and rejected.',
  },
  {
    id: 'delays',
    label: 'Repeats and delays',
    question: 'What happens if an event arrives twice, or late?',
    help: 'A duplicate rule (the event ID was already processed, or the order is fulfilled only once) and a delay rule (it stays pending, and the customer sees “Payment processing”).',
  },
  {
    id: 'failure',
    label: 'Failures',
    question: 'What happens when a payment fails, is cancelled or is refunded?',
    help: 'Nothing is delivered for a failed or cancelled payment and the customer can try again; a refund removes access.',
  },
  {
    id: 'keys',
    label: 'Keys',
    question: 'Which settings does the server need, and how are they kept safe?',
    help: 'Placeholders only, such as PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here. Secrets stay on the server and are never logged.',
  },
  {
    id: 'confirm',
    label: 'Confirm',
    question: 'Which safety points does your plan really cover?',
    help: 'Tick only what your plan shows. Then check that it holds no real keys, card numbers or personal data.',
  },
];

/** The saved field each stage edits. Webhook also edits `signature`, `dedupe` and `paymentRuns`. */
export const PAYMENT_FIELDS: Readonly<Record<string, string>> = {
  product: 'product',
  mode: 'mode',
  checkout: 'checkout',
  webhook: 'rules',
  delays: 'delays',
  failure: 'failure',
  keys: 'keys',
  confirm: 'checks',
};

/** The lesson's payment-safety checklist, in its order. */
export const PAYMENT_CHECK_ITEMS = [
  ['noCard', 'Never collect or handle raw card numbers or security codes'],
  ['noSecretLogs', 'Never log payment secrets (API keys, webhook or signing secrets, tokens)'],
  ['trusted', 'Verify payment status from trusted server-side provider events'],
  ['repeats', 'Handle duplicate and delayed events safely'],
  ['testMode', 'Use test mode before any real launch and separate test from live'],
  ['practice', 'No real providers, accounts, credentials or network calls in practice'],
] as const;

export type PaymentCheckItem = (typeof PAYMENT_CHECK_ITEMS)[number][0];

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** The ticked checklist items. Bad data reads as none. */
export const tickedChecks = (session: Session): string[] => {
  try {
    const parsed: unknown = JSON.parse(session.checks ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

/** The handler the learner's rules and settings describe, for the tester. */
export const sessionHandler = (session: Session): PaymentHandler =>
  paymentHandler(session.rules ?? '', session.signature === 'true', session.dedupe === 'true');

const NEW_FIELDS = ['product', 'mode', 'checkout', 'rules', 'delays', 'failure', 'keys'] as const;

/** Whether the learner has written anything in the guided flow (not just the old settings). */
const hasPlan = (session: Session): boolean =>
  NEW_FIELDS.some((name) => field(session, name)) || testRuns(session.paymentRuns).length > 0;

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

const NEGATION =
  /\b(no|not|never|don[’']t|do not|won[’']t|will not|instead of|rather than|avoid|without|nobody)\b/i;

/** Whether `pattern` matches in a clause with no “not”, “never” and the like before it. */
const affirmed = (text: string, pattern: RegExp): boolean =>
  text.split(/[\n.;!?]+/).some((clause) => {
    const match = pattern.exec(clause);
    return match !== null && !NEGATION.test(clause.slice(0, match.index));
  });

const AMOUNT = /\b\d+(?:\.\d{2})?\s?(?:USD|GBP|EUR)\b|[£$€]\s?\d/i;
const SERVER_PRICE = /\bserver\b|\bprice list\b|\bour (?:database|records|catalogue)\b/i;
const BROWSER_PRICE =
  /\b(?:price|amount)\b[^.\n]{0,30}\b(?:from|sent by|set by|in) (?:the )?(?:browser|page|client|front[- ]end|url|button)\b|\b(?:browser|page|client|front[- ]end)\b[^.\n]{0,20}\bsends? (?:the )?(?:price|amount)\b/i;
const TEST_MODE = /\btest mode\b|\bsandbox\b/i;
const SEPARATE = /\b(separate\w*|apart|label(?:s|led|ed)?|never mix\w*|kept distinct)\b/i;
const LIVE = /\blive\b/i;
const NO_REAL = /\bno real\b|\bfictional\b|\bplaceholders?\b|\bno network\b|\boffline\b/i;
const ORDER_ID = /\border[_ -]?(?:[a-z]+[_-])*#?\d+\b/i;
const PENDING = /\bpending\b/i;
const HOSTED =
  /\bhosted (?:checkout|payment (?:page|form)|page)\b|\bprovider[’']?s? (?:checkout|payment) (?:page|form)\b|\bprovider-hosted\b/i;
const CARD = /\b(?:card numbers?|card details|cvc|cvv|security codes?)\b/i;
const PROVIDER_PLACE = /\b(?:hosted|provider[’']?s?)\b/i;
const RETURN = /\b(?:return\w*|redirect\w*|thank[- ]you|success page|comes? back)\b/i;
const NOT_PROOF =
  /\bnot (?:\w+ )?proof\b|\bisn[’']t proof\b|\bnever proof\b|\binformational\b|\bnot (?:enough|sufficient)\b/i;
const DUP_RULE =
  /\bevent id\b|\balready (?:processed|fulfilled|handled|paid|seen)\b|\bonly once\b|\bonce per order\b|\bfulfill? once\b|\bidempoten\w*|\border(?:[’']s)? (?:state|status)\b/i;
const PROCESSING = /\b(?:pending|processing)\b/i;
const FAIL_EARLY =
  /\bmark(?:s|ed|ing)? (?:it |the order )?(?:as )?failed (?:early|straight away|immediately|at once|right away|too soon)\b/i;
const MESSAGE = /\b(?:sees?|shows?|showing|tells?|told|message|display\w*|understands?)\b/i;
const FAILURE = /\b(?:fail\w*|declined|cancel\w*|expired|abandon\w*)\b/i;
const NO_FULFIL =
  /\bno access\b|\bnot (?:fulfil|fulfill|deliver|grant|unlock)\w*|\bnothing (?:is )?(?:delivered|granted|unlocked|fulfill?ed)\b|\bstays? (?:pending|unpaid|locked)\b|\bwithout access\b|\btry again\b|\bretry\b/i;
const REFUND = /\brefund\w*/i;
const REMOVE = /\b(?:remov\w*|revok\w*|ends?|ended|take\w* away|withdraw\w*)\b/i;
const ENV_LINE = /^([A-Z][A-Z0-9_]{2,})\s*=\s*(.*)$/;
const PLACEHOLDER_VALUE = /\byour[_ ]\w+|_here\b|<[^>]+>|\[[^\]]+\]/i;
const SERVER_ONLY =
  /\b(?:only|stays?|kept|keep|lives?)\b[^.\n]{0,30}\bserver\b|\bserver[- ]side\b|\bserver only\b/i;
const NO_LOG = /\b(?:never|not|no|don[’']t|do not)\b[^.\n]{0,15}\blog(?:s|ged|ging)?\b/i;
const CARD_NUMBER = /\b(?:\d[ -]?){12,18}\d\b/;

/** The first sentence that has the app, not the provider, touch card details. */
const cardInApp = (text: string): string | null => {
  for (const line of lines(text))
    for (const sentence of line.split(/[.!?]+/)) {
      const match = CARD.exec(sentence);
      if (match && !NEGATION.test(sentence.slice(0, match.index)) && !PROVIDER_PLACE.test(sentence))
        return sentence.trim();
    }
  return null;
};

const OUTCOME_WORDS: Readonly<Record<PaymentOutcome, string>> = {
  applied: 'applied',
  skipped: 'skipped',
  twice: 'fulfilled twice',
  rejected: 'rejected (400)',
  ignored: 'ignored',
  'not-proof': 'not proof',
};

const NEEDED_OUTCOMES: readonly PaymentOutcome[] = ['applied', 'skipped', 'rejected'];

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const paymentFlow = (session: Session): OwnFlow => {
  const product = field(session, 'product');
  const mode = field(session, 'mode');
  const checkout = field(session, 'checkout');
  const rules = field(session, 'rules');
  const delays = field(session, 'delays');
  const failure = field(session, 'failure');
  const keys = field(session, 'keys');
  const verify = session.signature === 'true';
  const dedupe = session.dedupe === 'true';
  const parsedRules = parseHandlerRules(rules);
  const badRule = firstBadHandlerLine(rules);
  const successRule = parsedRules.some(
    (rule) =>
      rule.actions.includes('paid') &&
      (rule.actions.includes('fulfil') || rule.actions.includes('fulfil-once')),
  );
  const plainFulfil = parsedRules.some((rule) => rule.actions.includes('fulfil'));
  const repeatsSafe = parsedRules.length > 0 && (dedupe || !plainFulfil);
  const runs = testRuns(session.paymentRuns);
  const outcomes = new Set(runs.map((run) => run.outcome));
  const missingOutcomes = NEEDED_OUTCOMES.filter((outcome) => !outcomes.has(outcome));
  const checkoutLines = lines(checkout);
  const hosted = HOSTED.test(checkout);
  const cardLine = cardInApp(checkout);
  const returnNotProof = RETURN.test(checkout) && NOT_PROOF.test(checkout);
  const testMode = TEST_MODE.test(mode);
  const separate = SEPARATE.test(mode) && LIVE.test(mode);
  const noReal = NO_REAL.test(mode);
  const delaysPending = PROCESSING.test(delays) && !affirmed(delays, FAIL_EARLY);
  const envLines = lines(keys).flatMap((line) => {
    const match = ENV_LINE.exec(line);
    return match ? [{ name: match[1]!, value: match[2]!.trim() }] : [];
  });
  const realValue = envLines.find((line) => !PLACEHOLDER_VALUE.test(line.value));
  const noLog = NO_LOG.test(keys);
  const ticked = tickedChecks(session);
  const plan = hasPlan(session);
  const all = [
    product,
    mode,
    checkout,
    rules,
    delays,
    failure,
    keys,
    ...runs.map((run) => `${run.eventId} ${run.type}`),
  ];
  const leak = all.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ?? null;
  const cardNumber = all.some((text) => CARD_NUMBER.test(text));
  const unsafe = leak ?? (cardNumber ? 'holds what looks like a card number' : null);

  const backed: Record<PaymentCheckItem, boolean> = {
    noCard: hosted && !cardLine,
    noSecretLogs: noLog,
    trusted: verify && returnNotProof && successRule,
    repeats: repeatsSafe && delaysPending,
    testMode: testMode && separate,
    practice: noReal,
  };
  const backing: Record<PaymentCheckItem, string> = {
    noCard:
      'Your checkout does not show hosted checkout taking the card details, with the app never touching them. Fix it in the Checkout stage.',
    noSecretLogs:
      'Your plan does not say secrets are never logged. Say so in the Keys stage: “We never log secrets, tokens or card details.”',
    trusted:
      'Your plan does not show verified provider events deciding payment yet: a success rule, signature checks on, and the browser return marked as not proof.',
    repeats:
      'Your plan does not handle repeats and delays yet: skip processed event IDs (or fulfil once), and keep a delayed order pending.',
    testMode:
      'Your plan does not show test mode, with test and live separated. Say so in the Test mode stage.',
    practice:
      'Your plan does not say it uses no real accounts, credentials or network calls. Say so in the Test mode stage.',
  };
  const confirmChecks = PAYMENT_CHECK_ITEMS.map(([id, label]): FlowCheck => ({
    id: `confirm-${id}`,
    stage: 'confirm',
    label,
    state: !ticked.includes(id) ? 'todo' : backed[id] ? 'ok' : plan ? 'warn' : 'todo',
    hint: ticked.includes(id)
      ? backing[id]
      : backed[id]
        ? 'Your plan shows this. Tick it to confirm.'
        : `${backing[id]} Then tick it.`,
  }));

  const checks: FlowCheck[] = [
    {
      id: 'product-named',
      stage: 'product',
      label: 'Product, amount and currency',
      state: state(product, AMOUNT.test(product) && /[a-z]{3,}/i.test(product)),
      hint: 'Name what you sell and its price with a currency: “Garden Pass: 12.00 USD, one-time.”',
    },
    {
      id: 'product-server-price',
      stage: 'product',
      label: 'The server sets the price',
      state: state(product, SERVER_PRICE.test(product) && !affirmed(product, BROWSER_PRICE)),
      hint: 'The page can be edited in the browser. Say the server looks up the price; the page only says which product was chosen.',
    },
    {
      id: 'mode-test',
      stage: 'mode',
      label: 'Test mode first',
      state: state(mode, testMode),
      hint: 'Say you practise in the provider’s test mode before any real launch.',
    },
    {
      id: 'mode-separate',
      stage: 'mode',
      label: 'Test and live kept apart',
      state: state(mode, separate),
      hint: 'Say how test and live stay separate, such as different settings labelled TEST and LIVE.',
    },
    {
      id: 'mode-no-real',
      stage: 'mode',
      label: 'Nothing real in practice',
      state: state(mode, noReal),
      hint: 'Say the practice uses fictional orders and placeholders: no real accounts, credentials or network calls.',
    },
    {
      id: 'checkout-steps',
      stage: 'checkout',
      label: 'Five steps or more',
      state: state(checkout, checkoutLines.length >= 5),
      hint: `${checkoutLines.length} so far. One step per line, from “Pay” to the order being confirmed.`,
    },
    {
      id: 'checkout-order',
      stage: 'checkout',
      label: 'An order ID that starts pending',
      state: state(checkout, ORDER_ID.test(checkout) && PENDING.test(checkout)),
      hint: 'Say the server creates a fictional order, such as order_demo_1042, with status pending before checkout.',
    },
    {
      id: 'checkout-hosted',
      stage: 'checkout',
      label: 'Hosted checkout takes the payment',
      state: state(checkout, hosted),
      hint: 'Send the customer to the provider’s hosted checkout, where card details are entered.',
    },
    {
      id: 'checkout-no-card',
      stage: 'checkout',
      label: 'The app never touches card details',
      state: state(checkout, !cardLine),
      hint: `${quote(cardLine ?? '')}: card numbers and security codes are entered only on hosted checkout, never in your app, logs or messages.`,
    },
    {
      id: 'checkout-return',
      stage: 'checkout',
      label: 'Browser return is not proof',
      state: state(checkout, returnNotProof),
      hint: 'Add the browser return as a step and say it is not proof of payment: the page shows “Payment processing” until a verified event arrives.',
    },
    {
      id: 'webhook-rules',
      stage: 'webhook',
      label: 'Rules read correctly',
      state: state(rules, !badRule && parsedRules.length > 0),
      hint: `${quote(badRule ?? '')}: write it as “checkout.session.completed: mark paid, fulfil once”. Actions: mark paid, mark failed, mark cancelled, mark refunded, fulfil, fulfil once, remove access, email customer.`,
    },
    {
      id: 'webhook-success',
      stage: 'webhook',
      label: 'Success marks paid and delivers',
      state: state(rules, successRule),
      hint: 'Add a rule for the success event that marks the order paid and delivers it: “checkout.session.completed: mark paid, fulfil once”.',
    },
    {
      id: 'webhook-verify',
      stage: 'webhook',
      label: 'Signatures checked',
      state: state(rules, verify),
      hint: 'Turn on signature checks, so an event that did not come from the provider is rejected with 400.',
    },
    {
      id: 'webhook-repeats',
      stage: 'webhook',
      label: 'A repeat cannot deliver twice',
      state: state(rules, repeatsSafe),
      hint: 'A plain “fulfil” runs again on a repeated event. Skip event IDs already processed, or use “fulfil once”.',
    },
    {
      id: 'webhook-tested',
      stage: 'webhook',
      label: 'Tested: applied, skipped and rejected',
      state: !runs.length ? 'todo' : missingOutcomes.length ? 'warn' : 'ok',
      hint: runs.length
        ? `No ${missingOutcomes.map((outcome) => OUTCOME_WORDS[outcome]).join(' or ')} result yet. Send the same event twice, and one with a bad signature.`
        : 'Not tested yet. Send a success event, the same event again, and one with a bad signature.',
    },
    {
      id: 'webhook-no-twice',
      stage: 'webhook',
      label: 'No order delivered twice',
      state: !runs.length ? 'todo' : outcomes.has('twice') ? 'warn' : 'ok',
      hint: 'A test delivered the order twice. Skip processed event IDs or use “fulfil once”, then test again.',
    },
    {
      id: 'delays-duplicate',
      stage: 'delays',
      label: 'A rule for duplicate events',
      state: state(delays, DUP_RULE.test(delays)),
      hint: 'Say how a repeat is caught: “the event ID was already processed, so it is skipped” or “the order is fulfilled only once”.',
    },
    {
      id: 'delays-pending',
      stage: 'delays',
      label: 'A delayed order stays pending',
      state: state(delays, delaysPending),
      hint: 'Until a verified event arrives, the order stays pending; do not mark it failed early.',
    },
    {
      id: 'delays-message',
      stage: 'delays',
      label: 'Says what the customer sees',
      state: state(delays, MESSAGE.test(delays)),
      hint: 'Say what the customer sees while waiting, such as “Payment processing”.',
    },
    {
      id: 'failure-handled',
      stage: 'failure',
      label: 'Failed and cancelled payments',
      state: state(failure, FAILURE.test(failure)),
      hint: 'Say what happens when a payment fails or the customer cancels at checkout.',
    },
    {
      id: 'failure-no-fulfil',
      stage: 'failure',
      label: 'Nothing delivered without payment',
      state: state(failure, NO_FULFIL.test(failure)),
      hint: 'Say nothing is delivered for a failed or cancelled payment, and the customer can try again.',
    },
    {
      id: 'failure-refund',
      stage: 'failure',
      label: 'A refund removes access',
      state: state(failure, REFUND.test(failure) && REMOVE.test(failure)),
      hint: 'Say what a verified refund does: “the order is marked refunded and access is removed”.',
    },
    {
      id: 'keys-placeholders',
      stage: 'keys',
      label: 'Settings as placeholders',
      state: state(keys, envLines.length > 0 && !realValue),
      hint: realValue
        ? `${realValue.name} holds a value. Use a placeholder: ${realValue.name}=your_value_here.`
        : 'List the settings the server needs as placeholders, one per line: PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here.',
    },
    {
      id: 'keys-server',
      stage: 'keys',
      label: 'Secrets stay on the server',
      state: state(keys, SERVER_ONLY.test(keys)),
      hint: 'Say secrets stay on the server only, never in the browser, the front-end code or the repository.',
    },
    {
      id: 'keys-no-log',
      stage: 'keys',
      label: 'Secrets never logged',
      state: state(keys, noLog),
      hint: 'Say secrets, tokens and card details are never logged; logs keep event IDs and statuses only.',
    },
    ...confirmChecks,
    {
      id: 'confirm-safe',
      stage: 'confirm',
      label: 'No keys, card numbers or personal data',
      state: plan ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your plan ${unsafe ?? 'holds something sensitive'}. Use fictional orders and placeholders; never real keys or card numbers.`,
    },
  ];
  return { stages: PAYMENT_STAGES, checks };
};

const section = (heading: string, text: string): string => (text ? `${heading}\n${text}` : '');

/** The earlier tool's export, unchanged. */
const oldResult = (session: Session): string =>
  [
    'Payment Sandbox · local test mode',
    `Event: ${session.event ?? 'checkout.session.completed'}`,
    `Signature check: ${session.signature === 'true' ? 'enabled' : 'skipped'}`,
    'No payment processor, card data, webhook, or network request is used.',
  ].join('\n');

const runLine = (run: PaymentRun): string =>
  `${run.source === 'browser' ? 'Browser return' : `${run.eventId} ${run.type}${run.signed ? '' : ' (bad signature)'}`} → ${OUTCOME_WORDS[run.outcome]}`;

/**
 * What the Payment Sandbox exports: the plan by section once any of it is written; otherwise
 * exactly what the earlier tool exported.
 */
export const paymentResult = (session: Session): string => {
  if (!hasPlan(session)) return oldResult(session);
  const ticked = tickedChecks(session);
  const handlerText = [
    field(session, 'rules'),
    `Signature check: ${session.signature === 'true' ? 'enabled' : 'skipped'}`,
    `Repeated event IDs: ${session.dedupe === 'true' ? 'skipped' : 'not checked'}`,
  ]
    .filter(Boolean)
    .join('\n');
  return [
    `Payment plan · ${field(session, 'product').split('\n')[0] || 'product not named yet'}`,
    section('What is sold', field(session, 'product')),
    section('Test and live', field(session, 'mode')),
    section('Checkout flow', field(session, 'checkout')),
    section('Webhook handler', handlerText),
    section('Event tests', testRuns(session.paymentRuns).map(runLine).join('\n')),
    section('Repeats and delays', field(session, 'delays')),
    section('Failures and refunds', field(session, 'failure')),
    section('Keys and settings', field(session, 'keys')),
    `Confirmed\n${PAYMENT_CHECK_ITEMS.map(([id, label]) => `${ticked.includes(id) ? '[x]' : '[ ]'} ${label}`).join('\n')}`,
    'Simulation only: no payment processor, card data, webhook, or network request is used.',
  ]
    .filter(Boolean)
    .join('\n\n');
};
