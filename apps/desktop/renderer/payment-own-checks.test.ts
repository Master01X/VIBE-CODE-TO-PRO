import { describe, expect, it } from 'vitest';
import { stagesReady } from './own-flows.js';
import {
  PAYMENT_EVENT_TYPES,
  PAYMENT_FIELDS,
  PAYMENT_STAGES,
  TEST_ORDER_ID,
  firstBadHandlerLine,
  parseHandlerRules,
  paymentFlow,
  paymentHandler,
  paymentResult,
  pendingOrder,
  recordRun,
  sendTestEvent,
  sessionHandler,
  simulatePayments,
  testRuns,
  type PaymentEvent,
  type PaymentRun,
} from './payment-own-checks.js';

const RUNS: PaymentRun[] = [
  {
    eventId: 'evt_demo_9001',
    source: 'provider',
    type: 'checkout.session.completed',
    signed: true,
    outcome: 'applied',
  },
  {
    eventId: 'evt_demo_9001',
    source: 'provider',
    type: 'checkout.session.completed',
    signed: true,
    outcome: 'skipped',
  },
  {
    eventId: 'evt_demo_9002',
    source: 'provider',
    type: 'checkout.session.completed',
    signed: false,
    outcome: 'rejected',
  },
];

const GOOD = {
  product:
    'Garden Pass for Focus Garden: a one-time pass for 12.00 USD. The price lives in our server’s price list; the page only sends which pass was chosen.',
  mode: 'Test mode only while we build. Test and live keys and settings are kept separate and labelled TEST and LIVE. No real accounts, credentials or network calls: fictional orders and placeholders only.',
  checkout: [
    '1. Maya picks the Garden Pass and clicks Pay',
    '2. The server creates order_demo_1042 for 12.00 USD, status pending, in test mode',
    '3. The app sends her to the provider’s hosted checkout; card details are entered only there',
    '4. She pays or cancels there',
    '5. The browser returns to the app, which shows “Payment processing”: the return is not proof of payment',
    '6. A verified webhook event confirms the payment, and the server marks the order paid and grants the pass once',
  ].join('\n'),
  rules: [
    'checkout.session.completed: mark paid, fulfil once',
    'payment_intent.payment_failed: mark failed, email customer',
    'checkout.session.expired: mark cancelled',
    'charge.refunded: mark refunded, remove access',
  ].join('\n'),
  signature: 'true',
  dedupe: 'true',
  paymentRuns: JSON.stringify(RUNS),
  delays:
    'If evt_demo_9001 arrives again, the server sees the event ID was already processed and skips it, so the pass is granted only once. If no verified event arrives yet, the order stays pending and Maya sees “Payment processing”; we do not mark it failed early.',
  failure:
    'If the payment fails or she cancels, the order is marked failed or cancelled, nothing is granted, and she can try again. If the payment is refunded, the order is marked refunded and access is removed.',
  keys: [
    'PAYMENT_SECRET_KEY=your_secret_key_here',
    'PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here',
    'Both stay on the server only, never in the browser or the repository, with separate TEST and LIVE values.',
    'We never log secrets, tokens or card details; logs keep only event IDs and statuses.',
  ].join('\n'),
  checks: JSON.stringify(['noCard', 'noSecretLogs', 'trusted', 'repeats', 'testMode', 'practice']),
  event: 'checkout.session.completed',
};

const warns = (session: Record<string, string>) =>
  paymentFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

const OLD_EXPORT = [
  'Payment Sandbox · local test mode',
  'Event: payment_intent.payment_failed',
  'Signature check: enabled',
  'No payment processor, card data, webhook, or network request is used.',
].join('\n');

describe('Payment Sandbox own flow', () => {
  it('has eight stages, each with a saved field', () => {
    expect(PAYMENT_STAGES.map((stage) => stage.id)).toEqual([
      'product',
      'mode',
      'checkout',
      'webhook',
      'delays',
      'failure',
      'keys',
      'confirm',
    ]);
    for (const stage of PAYMENT_STAGES) expect(PAYMENT_FIELDS[stage.id]).toBeTruthy();
  });

  it('starts with every check to do', () => {
    const flow = paymentFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies every stage for a full, careful plan', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(paymentFlow(GOOD))).toBe(8);
  });

  it('opens an old save (event and signature only) without warnings, and exports it unchanged', () => {
    const old = { event: 'payment_intent.payment_failed', signature: 'true', result: OLD_EXPORT };
    expect(warns(old)).toEqual([]);
    expect(paymentFlow(old).checks.every((check) => check.state === 'todo')).toBe(true);
    expect(paymentResult(old)).toBe(OLD_EXPORT);
    expect(paymentResult({})).toBe(
      [
        'Payment Sandbox · local test mode',
        'Event: checkout.session.completed',
        'Signature check: skipped',
        'No payment processor, card data, webhook, or network request is used.',
      ].join('\n'),
    );
    expect(paymentResult({ signature: 'false', dedupe: 'true' })).toContain(
      'Signature check: skipped\nNo payment processor',
    );
  });

  it('never warns about the sample event being viewed', () => {
    for (const { id } of PAYMENT_EVENT_TYPES) expect(warns({ ...GOOD, event: id })).toEqual([]);
    expect(warns({ ...GOOD, event: 'anything' })).toEqual([]);
  });

  it('wants a product with an amount, and the price set on the server', () => {
    expect(warns({ ...GOOD, product: 'Garden Pass' })).toContain('product-named');
    expect(
      warns({
        ...GOOD,
        product: 'Garden Pass for Focus Garden: 12.00 USD, with the price sent from the browser.',
      }),
    ).toContain('product-server-price');
  });

  it('wants test mode, test and live apart, and nothing real', () => {
    expect(
      warns({
        ...GOOD,
        mode: 'Live and practice settings are kept separate and labelled. Fictional orders only.',
      }),
    ).toContain('mode-test');
    expect(
      warns({ ...GOOD, mode: 'Test mode only. Fictional orders and placeholders only.' }),
    ).toContain('mode-separate');
    expect(warns({ ...GOOD, mode: 'Test mode first; test and live are kept separate.' })).toContain(
      'mode-no-real',
    );
  });

  it('wants five checkout steps, a pending order, hosted checkout, no card data and return not proof', () => {
    expect(
      warns({
        ...GOOD,
        checkout:
          'Pay on hosted checkout; the order starts pending as order_demo_1042. The return is not proof.',
      }),
    ).toContain('checkout-steps');
    expect(
      warns({ ...GOOD, checkout: GOOD.checkout.replace('order_demo_1042', 'an order') }),
    ).toContain('checkout-order');
    expect(
      warns({
        ...GOOD,
        checkout: GOOD.checkout.replace('the provider’s hosted checkout', 'our own payment page'),
      }),
    ).toContain('checkout-hosted');
    const savesCard = `${GOOD.checkout}\n7. The server saves the card number for faster repeat purchases`;
    expect(warns({ ...GOOD, checkout: savesCard })).toContain('checkout-no-card');
    expect(
      paymentFlow({ ...GOOD, checkout: savesCard }).checks.find(
        (check) => check.id === 'checkout-no-card',
      )?.hint,
    ).toContain('“The server saves the card number');
    expect(
      warns({
        ...GOOD,
        checkout: `${GOOD.checkout}\n7. The app never stores card details`,
      }),
    ).not.toContain('checkout-no-card');
    expect(
      warns({
        ...GOOD,
        checkout: GOOD.checkout.replace(': the return is not proof of payment', ''),
      }),
    ).toContain('checkout-return');
  });

  it('wants rules that read, a success rule, signature checks and repeats handled', () => {
    expect(
      warns({ ...GOOD, rules: `${GOOD.rules}\ncheckout.session.completed: celebrate` }),
    ).toContain('webhook-rules');
    expect(
      paymentFlow({ ...GOOD, rules: 'checkout.session.completed: celebrate' }).checks.find(
        (check) => check.id === 'webhook-rules',
      )?.hint,
    ).toContain('“checkout.session.completed: celebrate”');
    expect(warns({ ...GOOD, rules: 'payment_intent.payment_failed: mark failed' })).toContain(
      'webhook-success',
    );
    expect(warns({ ...GOOD, signature: 'false' })).toContain('webhook-verify');
    const plain = GOOD.rules.replace('fulfil once', 'fulfil');
    expect(warns({ ...GOOD, dedupe: 'false', rules: plain })).toContain('webhook-repeats');
    // “Fulfil once” guards by order state, so skipping event IDs is not the only way.
    expect(warns({ ...GOOD, dedupe: 'false' })).not.toContain('webhook-repeats');
    expect(warns({ ...GOOD, rules: plain })).not.toContain('webhook-repeats');
  });

  it('wants applied, skipped and rejected tests, and nothing delivered twice', () => {
    expect(warns({ ...GOOD, paymentRuns: JSON.stringify([RUNS[0]]) })).toContain('webhook-tested');
    expect(
      warns({ ...GOOD, paymentRuns: JSON.stringify([...RUNS, { ...RUNS[0]!, outcome: 'twice' }]) }),
    ).toEqual(['webhook-no-twice']);
    const untested = paymentFlow({ ...GOOD, paymentRuns: '[]' }).checks;
    expect(untested.find((check) => check.id === 'webhook-tested')?.state).toBe('todo');
    expect(untested.find((check) => check.id === 'webhook-no-twice')?.state).toBe('todo');
  });

  it('wants a duplicate rule, a pending delay and what the customer sees', () => {
    expect(
      warns({
        ...GOOD,
        delays:
          'If no verified event arrives yet, the order stays pending and Maya sees “Payment processing”.',
      }),
    ).toContain('delays-duplicate');
    expect(
      warns({
        ...GOOD,
        delays:
          'If evt_demo_9001 arrives again, the server sees the event ID was already processed and skips it. If no verified event arrives, we mark it failed straight away and tell Maya.',
      }),
    ).toContain('delays-pending');
    expect(
      warns({
        ...GOOD,
        delays: GOOD.delays.replace(
          'we do not mark it failed early',
          'after a minute we mark it failed immediately',
        ),
      }),
    ).toContain('delays-pending');
    expect(
      warns({
        ...GOOD,
        delays:
          'If evt_demo_9001 arrives again, the event ID was already processed, so it is skipped. If no verified event arrives yet, the order stays pending; we do not mark it failed early.',
      }),
    ).toContain('delays-message');
  });

  it('wants failures handled, nothing delivered without payment, and refunds removing access', () => {
    expect(
      warns({
        ...GOOD,
        failure:
          'Nothing is granted until a verified success event arrives. Refunds remove access.',
      }),
    ).toContain('failure-handled');
    expect(
      warns({
        ...GOOD,
        failure:
          'If the payment fails, we grant the pass anyway and chase the money later. A refund removes access.',
      }),
    ).toContain('failure-no-fulfil');
    expect(
      warns({
        ...GOOD,
        failure: 'If the payment fails or she cancels, nothing is granted and she can try again.',
      }),
    ).toContain('failure-refund');
  });

  it('wants placeholder settings kept on the server and never logged', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, keys: GOOD.keys.replace('your_secret_key_here', key) })).toEqual(
      expect.arrayContaining(['keys-placeholders', 'confirm-safe']),
    );
    expect(
      warns({ ...GOOD, keys: 'Secrets stay on the server only. We never log secrets.' }),
    ).toContain('keys-placeholders');
    expect(
      warns({
        ...GOOD,
        keys: GOOD.keys.replace(
          'Both stay on the server only, never in the browser or the repository, with separate TEST and LIVE values.',
          'Both go in the app’s front-end settings.',
        ),
      }),
    ).toContain('keys-server');
    expect(
      warns({
        ...GOOD,
        keys: GOOD.keys.replace(
          'We never log secrets, tokens or card details; logs keep only event IDs and statuses.',
          'We log every webhook request in full.',
        ),
      }),
    ).toContain('keys-no-log');
  });

  it('warns when a ticked safety point is not backed by the plan', () => {
    expect(
      warns({
        ...GOOD,
        checkout: `${GOOD.checkout}\n7. The server saves the card number for faster repeat purchases`,
      }),
    ).toContain('confirm-noCard');
    expect(
      warns({
        ...GOOD,
        keys: GOOD.keys.replace(
          'We never log secrets, tokens or card details; logs keep only event IDs and statuses.',
          'We log every webhook request in full.',
        ),
      }),
    ).toContain('confirm-noSecretLogs');
    expect(warns({ ...GOOD, signature: 'false' })).toContain('confirm-trusted');
    expect(
      warns({ ...GOOD, dedupe: 'false', rules: GOOD.rules.replace('fulfil once', 'fulfil') }),
    ).toContain('confirm-repeats');
    expect(
      warns({ ...GOOD, mode: 'Test mode only. Fictional orders and placeholders only.' }),
    ).toContain('confirm-testMode');
    expect(warns({ ...GOOD, mode: 'Test mode first; test and live are kept separate.' })).toContain(
      'confirm-practice',
    );
    // Not ticked is not ready yet, but not a warning either.
    const unticked = paymentFlow({ ...GOOD, checks: '[]' });
    expect(unticked.checks.filter((check) => check.state === 'warn')).toEqual([]);
    expect(stagesReady(unticked)).toBe(7);
  });

  it('flags a key or a card number anywhere, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, delays: `${GOOD.delays} Our key is ${key}.` })).toContain(
      'confirm-safe',
    );
    const card = ['4242', '4242', '4242', '4242'].join(' ');
    expect(warns({ ...GOOD, failure: `${GOOD.failure} Test with ${card}.` })).toContain(
      'confirm-safe',
    );
  });

  it('exports the plan by section once any of it is written', () => {
    const result = paymentResult(GOOD);
    expect(result).toMatch(/^Payment plan · Garden Pass for Focus Garden/);
    for (const heading of [
      'What is sold',
      'Test and live',
      'Checkout flow',
      'Webhook handler',
      'Event tests',
      'Repeats and delays',
      'Failures and refunds',
      'Keys and settings',
      'Confirmed',
    ])
      expect(result).toContain(`\n\n${heading}\n`);
    expect(result).toContain('Signature check: enabled\nRepeated event IDs: skipped');
    expect(result).toContain(
      'evt_demo_9002 checkout.session.completed (bad signature) → rejected (400)',
    );
    expect(result).toContain('[x] Handle duplicate and delayed events safely');
    expect(result).toContain(
      'Simulation only: no payment processor, card data, webhook, or network request is used.',
    );
    expect(paymentResult({ rules: 'charge.refunded: mark refunded' })).toMatch(
      /^Payment plan · product not named yet/,
    );
  });
});

describe('Payment Sandbox handler rules', () => {
  it('reads each rule line, and quotes the first one that does not read', () => {
    const rules = parseHandlerRules(
      [
        '- checkout.session.completed: mark paid, grant access',
        '2. payment_intent.payment_failed: mark as failed and email the customer.',
        '# a comment',
        'checkout.session.expired: mark canceled',
        'charge.refunded: mark refunded then remove access',
        'checkout.session.completed: deliver it once',
      ].join('\n'),
    );
    expect(rules.map((rule) => [rule.type, rule.actions])).toEqual([
      ['checkout.session.completed', ['paid', 'fulfil']],
      ['payment_intent.payment_failed', ['failed', 'email']],
      ['checkout.session.expired', ['cancelled']],
      ['charge.refunded', ['refunded', 'revoke']],
      ['checkout.session.completed', ['fulfil-once']],
    ]);
    expect(
      firstBadHandlerLine('checkout.session.completed: mark paid\npaid: mark paid\nnope'),
    ).toBe('paid: mark paid');
    expect(firstBadHandlerLine('checkout.session.completed: mark paid, party')).toBe(
      'checkout.session.completed: mark paid, party',
    );
    expect(firstBadHandlerLine('charge.refunded: mark refunded\n\n# note')).toBeNull();
    expect(parseHandlerRules('verify signature: yes')).toEqual([]);
  });
});

describe('Payment Sandbox handler simulator', () => {
  const RULES = [
    'checkout.session.completed: mark paid, fulfil',
    'payment_intent.payment_failed: mark failed, email customer',
    'checkout.session.expired: mark cancelled',
    'charge.refunded: mark refunded, remove access',
  ].join('\n');
  const careful = paymentHandler(RULES, true, true);
  const ev = (id: string, type: string, signed = true, order = 'order_demo_1'): PaymentEvent => ({
    id,
    source: 'provider',
    type,
    order,
    signed,
  });
  const browser: PaymentEvent = {
    id: '',
    source: 'browser',
    type: '',
    order: 'order_demo_1',
    signed: false,
  };
  const run = (handler = careful, ...events: PaymentEvent[]) =>
    simulatePayments(handler, [pendingOrder('order_demo_1')], events);
  const outcomes = (handler = careful, ...events: PaymentEvent[]) =>
    run(handler, ...events).steps.map((step) => step.outcome);

  it('never treats a browser return as proof', () => {
    const { steps } = run(careful, browser);
    expect(steps[0]!.outcome).toBe('not-proof');
    expect(steps[0]!.reason).toMatch(/order_demo_1 stays pending/);
    expect(steps[0]!.order?.status).toBe('pending');
  });

  it('applies a verified success once: paid and delivered', () => {
    const { steps, orders } = run(careful, ev('evt_1', 'checkout.session.completed'));
    expect(steps[0]!.outcome).toBe('applied');
    expect(steps[0]!.response).toBe('200 OK');
    expect(orders[0]).toEqual({
      id: 'order_demo_1',
      status: 'paid',
      access: true,
      fulfilled: 1,
      emails: 0,
    });
  });

  it('skips a duplicate event ID when repeats are skipped', () => {
    const success = ev('evt_1', 'checkout.session.completed');
    const { steps, orders } = run(careful, success, success);
    expect(steps.map((step) => step.outcome)).toEqual(['applied', 'skipped']);
    expect(steps[1]!.reason).toMatch(/evt_1 was already processed/);
    expect(orders[0]!.fulfilled).toBe(1);
  });

  it('delivers twice when repeats are not skipped, unless the rule fulfils once', () => {
    const success = ev('evt_1', 'checkout.session.completed');
    const loose = paymentHandler(RULES, true, false);
    const { steps, orders } = run(loose, success, success);
    expect(steps.map((step) => step.outcome)).toEqual(['applied', 'twice']);
    expect(orders[0]!.fulfilled).toBe(2);
    // Two different event IDs for one payment get past event-ID checks too.
    expect(outcomes(careful, success, ev('evt_2', 'checkout.session.completed'))).toEqual([
      'applied',
      'twice',
    ]);
    const once = paymentHandler(RULES.replace('fulfil', 'fulfil once'), true, false);
    expect(outcomes(once, success, success)).toEqual(['applied', 'skipped']);
  });

  it('rejects a bad signature with 400, and lets a valid retry of the same ID through', () => {
    const { steps, orders } = run(
      careful,
      ev('evt_1', 'checkout.session.completed', false),
      ev('evt_1', 'checkout.session.completed'),
    );
    expect(steps[0]!.outcome).toBe('rejected');
    expect(steps[0]!.response).toBe('400 Bad Request');
    expect(steps[1]!.outcome).toBe('applied');
    expect(orders[0]!.status).toBe('paid');
  });

  it('applies a forged event when signatures are not checked', () => {
    const trusting = paymentHandler(RULES, false, true);
    const { steps } = run(trusting, ev('evt_1', 'checkout.session.completed', false));
    expect(steps[0]!.outcome).toBe('applied');
    expect(steps[0]!.reason).toMatch(/Nobody checked the signature/);
  });

  it('acknowledges an event with no rule, or no order, and changes nothing', () => {
    const { steps, orders } = run(
      careful,
      ev('evt_1', 'customer.updated'),
      ev('evt_2', 'checkout.session.completed', true, 'order_demo_9'),
    );
    expect(steps.map((step) => step.outcome)).toEqual(['ignored', 'ignored']);
    expect(steps[0]!.response).toBe('200 OK');
    expect(steps[0]!.reason).toMatch(/No rule handles customer\.updated/);
    expect(steps[1]!.reason).toMatch(/No order order_demo_9/);
    expect(orders[0]!.status).toBe('pending');
  });

  it('lets a retry after a failure succeed, but a late failure cannot undo a payment', () => {
    const { steps, orders } = run(
      careful,
      ev('evt_1', 'payment_intent.payment_failed'),
      ev('evt_2', 'checkout.session.completed'),
      ev('evt_3', 'payment_intent.payment_failed'),
    );
    expect(steps.map((step) => step.outcome)).toEqual(['applied', 'applied', 'skipped']);
    expect(steps[2]!.reason).toMatch(/already paid, so a late payment_intent\.payment_failed/);
    expect(orders[0]).toMatchObject({ status: 'paid', access: true, emails: 1 });
  });

  it('removes access on a verified refund', () => {
    const { steps, orders } = run(
      careful,
      ev('evt_1', 'checkout.session.completed'),
      ev('evt_2', 'charge.refunded'),
    );
    expect(steps[1]!.outcome).toBe('applied');
    expect(orders[0]).toMatchObject({ status: 'refunded', access: false });
  });

  it('cancels an abandoned checkout, and a refund of an unpaid order changes nothing', () => {
    expect(
      outcomes(careful, ev('evt_1', 'checkout.session.expired'), ev('evt_2', 'charge.refunded')),
    ).toEqual(['applied', 'skipped']);
  });
});

describe('Payment Sandbox tester runs', () => {
  it('replays earlier runs, so repeats behave as they would in order', () => {
    const handler = sessionHandler(GOOD);
    const done: PaymentRun[] = [];
    for (const run of RUNS) {
      const step = sendTestEvent(handler, done, run);
      expect(step.outcome, run.eventId).toBe(run.outcome);
      done.push({ ...run, outcome: step.outcome });
    }
    expect(
      sendTestEvent(handler, done, { eventId: '', source: 'browser', type: '', signed: false })
        .reason,
    ).toContain(`${TEST_ORDER_ID} stays paid`);
    expect(sendTestEvent(sessionHandler({}), [], RUNS[0]!).outcome).toBe('ignored');
  });

  it('keeps the latest twenty, and reads damaged data as none', () => {
    let raw = '';
    for (let index = 0; index < 25; index += 1)
      raw = recordRun(raw, { ...RUNS[0]!, eventId: `evt_demo_${index}` });
    const runs = testRuns(raw);
    expect(runs).toHaveLength(20);
    expect(runs[0]!.eventId).toBe('evt_demo_5');
    expect(testRuns('{bad')).toEqual([]);
    expect(testRuns('{"eventId":"evt_demo_1"}')).toEqual([]);
    expect(
      testRuns(
        JSON.stringify([
          RUNS[0],
          { ...RUNS[0], outcome: 'maybe' },
          { ...RUNS[0], signed: 'yes' },
          3,
          null,
        ]),
      ),
    ).toEqual([RUNS[0]]);
    expect(testRuns(undefined)).toEqual([]);
  });
});
