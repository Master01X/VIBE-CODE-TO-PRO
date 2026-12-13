import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  PAYMENT_CASES,
  PAYMENT_OWN_FIELDS,
  PLAN_VERDICTS,
  PAYMENT_OUTCOMES,
  caseHandler,
  caseOrders,
  caseEvent,
  eventLine,
  type PaymentCase,
  type PlanVerdict,
} from './payment-cases.js';
import {
  PAYMENT_CHECK_ITEMS,
  PAYMENT_FIELDS,
  PAYMENT_STAGES,
  PAYMENT_EVENT_TYPES,
  TEST_ORDER_ID,
  firstBadHandlerLine,
  parseHandlerRules,
  paymentFlow,
  paymentResult,
  recordRun,
  sendTestEvent,
  sessionHandler,
  simulatePayments,
  testRuns,
  tickedChecks,
  type HandlerAction,
  type PaymentOutcome,
  type PaymentRun,
  type PaymentStep,
  type TestEvent,
} from './payment-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './payment-sandbox.css';

const readObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === 'string'))
      : {};
  } catch {
    return {};
  }
};

const readHints = (raw: string | undefined): string[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export interface PaymentPracticeProgress {
  readonly planRight: boolean;
  readonly planCount: number;
  readonly planTotal: number;
  readonly eventsRight: boolean;
  readonly eventsCount: number;
  readonly eventsTotal: number;
  readonly choiceRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const paymentPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: PaymentCase = PAYMENT_CASES[0]!,
): PaymentPracticeProgress => {
  const plan = readObject(next.practicePlan);
  const events = readObject(next.practiceEvents);
  const planCount = item.plan.filter((row) => plan[row.id] === row.verdict).length;
  const eventsCount = item.events.filter((row) => events[row.id] === row.verdict).length;
  const planRight =
    next.practicePlanChecked === 'true' && item.plan.every((row) => plan[row.id] === row.verdict);
  const eventsRight =
    planRight &&
    next.practiceEventsChecked === 'true' &&
    item.events.every((row) => events[row.id] === row.verdict);
  const choiceIndex = Number.parseInt(next.practiceChoice ?? '', 10);
  const choiceRight =
    eventsRight &&
    next.practiceChoiceChecked === 'true' &&
    Number.isInteger(choiceIndex) &&
    choiceIndex === item.choiceAnswer;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    choiceRight &&
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readHints(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Plan: ${planCount}/${item.plan.length}${planRight ? ' (right)' : ''}`,
    `Events: ${eventsCount}/${item.events.length}${eventsRight ? ' (right)' : ''}`,
    `Question: ${choiceRight ? 'right' : 'not right yet'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    planRight,
    planCount,
    planTotal: item.plan.length,
    eventsRight,
    eventsCount,
    eventsTotal: item.events.length,
    choiceRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

/** How a parsed action reads back to the learner, in the rule grammar's own words. */
const ACTION_LABELS: Readonly<Record<HandlerAction, string>> = {
  paid: 'mark paid',
  failed: 'mark failed',
  cancelled: 'mark cancelled',
  refunded: 'mark refunded',
  fulfil: 'fulfil',
  'fulfil-once': 'fulfil once',
  revoke: 'remove access',
  email: 'email customer',
};

const outcomeLabel = (outcome: PaymentOutcome): string =>
  PAYMENT_OUTCOMES.find((choice) => choice.id === outcome)?.label ?? outcome;

const outcomeTag = (outcome: PaymentOutcome): 'ok' | 'wa' | 'er' =>
  outcome === 'applied' || outcome === 'skipped' || outcome === 'ignored'
    ? 'ok'
    : outcome === 'not-proof'
      ? 'wa'
      : 'er';

export interface PaymentSandboxProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const PaymentSandbox = ({ projectName, session, onChangeField }: PaymentSandboxProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: PAYMENT_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(() => {
    const planFields = [
      'product',
      'mode',
      'checkout',
      'rules',
      'delays',
      'failure',
      'keys',
      'checks',
    ];
    const oldOnly =
      !planFields.some((field) => session?.[field]?.trim()) &&
      Boolean(session?.event || session?.signature);
    return oldOnly ? 'webhook' : PAYMENT_STAGES[0]!.id;
  });
  const [eventId, setEventId] = useState('evt_test_1');
  const [signatureMatches, setSignatureMatches] = useState(true);
  const [testerResponse, setTesterResponse] = useState<PaymentStep | null>(null);

  const item =
    PAYMENT_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    PAYMENT_CASES[0]!;
  const planChoices = readObject(session?.practicePlan);
  const eventChoices = readObject(session?.practiceEvents);
  const hints = readHints(session?.practiceHints);
  const progress = paymentPracticeProgress(session ?? {}, item);
  const simulation = simulatePayments(
    caseHandler(item),
    caseOrders(item),
    item.events.map(caseEvent),
  );

  const planChecked = session?.practicePlanChecked === 'true';
  const eventsChecked = session?.practiceEventsChecked === 'true';
  const choiceChecked = session?.practiceChoiceChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const planRevealed = planChecked && stepRevealed(session ?? {}, 'plan');
  const eventsRevealed = eventsChecked && stepRevealed(session ?? {}, 'events');
  const choiceRevealed = choiceChecked && stepRevealed(session ?? {}, 'choice');
  const twistRevealed = twistChecked && stepRevealed(session ?? {}, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', paymentPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="pay-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="pay-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });

  const choosePlan = (id: string, verdict: PlanVerdict) =>
    clearTwist({
      practicePlan: JSON.stringify({ ...planChoices, [id]: verdict }),
      practicePlanChecked: '',
    });
  const checkPlan = () =>
    savePractice({
      practicePlanChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'plan'),
    });

  const chooseEvent = (id: string, verdict: PaymentOutcome) =>
    clearTwist({
      practiceEvents: JSON.stringify({ ...eventChoices, [id]: verdict }),
      practiceEventsChecked: '',
    });
  const checkEvents = () =>
    savePractice({
      practiceEventsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'events'),
    });

  const chooseChoice = (index: number) =>
    clearTwist({
      practiceChoice: String(index),
      practiceChoiceChecked: '',
    });
  const checkChoice = () => {
    const fields: Record<string, string> = {
      practiceChoiceChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'choice'),
    };
    const next = {
      ...(session ?? {}),
      practiceChoiceChecked: 'true',
      practiceChoice: session?.practiceChoice ?? '',
    };
    if (paymentPracticeProgress(next, item).choiceRight) fields[CASE_FIELDS.twist] = item.id;
    savePractice(fields);
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'twist'),
    });

  const practiceSide = (
    <aside className="pay-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.planRight ? 'Plan judged' : 'Plan not judged yet'}</p>
        {progress.planRight && (
          <p>{progress.eventsRight ? 'Events predicted' : 'Events not predicted yet'}</p>
        )}
        {progress.eventsRight && (
          <p>{progress.choiceRight ? 'Question answered' : 'Question not answered yet'}</p>
        )}
        {session?.labTwist === item.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <StartOver
          what="this practice"
          onConfirm={() => {
            for (const field of [
              'practicePlan',
              'practicePlanChecked',
              'practiceEvents',
              'practiceEventsChecked',
              'practiceChoice',
              'practiceChoiceChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceStepTries',
              'practiceResult',
              CASE_FIELDS.twist,
            ])
              onChangeField(field, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className={`pay-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="pay-practice-main">
        {progress.closed ? (
          <section className="pay-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.plan.map((row, index) => (
              <article
                className="pay-debrief-row"
                key={row.id}
                aria-label={`Plan line ${index + 1} debrief`}
              >
                <p>
                  <strong>{row.text}</strong>
                </p>
                <p>
                  Your verdict:{' '}
                  {PLAN_VERDICTS.find((choice) => choice.id === planChoices[row.id])?.label ??
                    'Not chosen'}
                </p>
                <p>
                  Right verdict: {PLAN_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                  {row.why}
                </p>
              </article>
            ))}
            {item.events.map((row, index) => (
              <article
                className="pay-debrief-row"
                key={row.id}
                aria-label={`Event ${index + 1} debrief`}
              >
                <p>
                  <strong>{eventLine(row)}</strong>
                </p>
                <p>
                  Your outcome:{' '}
                  {PAYMENT_OUTCOMES.find((choice) => choice.id === eventChoices[row.id])?.label ??
                    'Not chosen'}
                </p>
                <p>
                  Right outcome:{' '}
                  {PAYMENT_OUTCOMES.find((choice) => choice.id === row.verdict)?.label}. {row.why}
                </p>
                <p>Decided by: {simulation.steps[index]?.reason}</p>
              </article>
            ))}
            <article className="pay-debrief-row" aria-label="Question debrief">
              <p>
                <strong>{item.choiceQuestion}</strong>
              </p>
              <p>
                Your answer:{' '}
                {item.choiceOptions[Number.parseInt(session?.practiceChoice ?? '', 10)] ??
                  'Not chosen'}
              </p>
              <p>
                Right answer: {item.choiceOptions[item.choiceAnswer]}. {item.choiceWhy}
              </p>
            </article>
            <article className="pay-debrief-row" aria-label="Twist debrief">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="pay-practice-card" aria-label="Case card">
              <p>
                <strong>App: {item.app}</strong>
              </p>
              <p>
                <strong>What is sold: {item.product}</strong>
              </p>
              <p>
                <strong>The AI’s webhook handler</strong>
              </p>
              <pre className="pay-pre">{item.handler.rules.join('\n')}</pre>
              <p>Signature checks: {item.handler.verify ? 'on' : 'off'}</p>
              <p>Repeated event IDs: {item.handler.dedupe ? 'skipped' : 'not checked'}</p>
              <p>
                <strong>Orders</strong>
              </p>
              {item.orders.map((order) => (
                <p className="pay-mono" key={order}>
                  {order}: pending
                </p>
              ))}
            </section>

            <section className="pay-step" aria-label="Judge the AI’s payment plan">
              <h3>1. Judge the AI’s payment plan.</h3>
              {hint('plan')}
              {item.plan.map((row, index) => {
                const chosen = planChoices[row.id];
                const right = chosen === row.verdict;
                return (
                  <article className="pay-row" aria-label={`Plan line ${index + 1}`} key={row.id}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div
                      className="pay-verdict-buttons"
                      role="group"
                      aria-label={`Plan verdict for line ${index + 1}`}
                    >
                      {PLAN_VERDICTS.map((choice) => (
                        <button
                          type="button"
                          className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                          title={choice.meaning}
                          aria-pressed={chosen === choice.id}
                          key={choice.id}
                          onClick={() => choosePlan(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {planChecked && chosen && (
                      <p className={`pay-verdict ${right ? 'ok' : 'wrong'}`}>
                        {right ? 'Right' : 'Look again…'}
                      </p>
                    )}
                    {(right && planChecked) || planRevealed ? (
                      <p className="pay-practice-reason">
                        Right verdict:{' '}
                        {PLAN_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                        {row.why}
                      </p>
                    ) : null}
                  </article>
                );
              })}
              {progress.planRight ? (
                <span className="pay-verdict ok">✓ Plan judged</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkPlan}>
                  Check plan
                </button>
              )}
            </section>

            {progress.planRight && (
              <section className="pay-step" aria-label="Predict each event">
                <h3>2. Predict each event</h3>
                {hint('events')}
                {item.events.map((row, index) => {
                  const chosen = eventChoices[row.id];
                  const right = chosen === row.verdict;
                  const step = simulation.steps[index];
                  return (
                    <article className="pay-row" aria-label={`Event ${index + 1}`} key={row.id}>
                      <span className="tag">
                        {row.source === 'browser' ? 'Browser' : 'Provider'}
                      </span>
                      <pre className="pay-pre">{eventLine(row)}</pre>
                      {hint(row.id)}
                      <div
                        className="pay-verdict-buttons"
                        role="group"
                        aria-label={`Event outcome for event ${index + 1}`}
                      >
                        {PAYMENT_OUTCOMES.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseEvent(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {eventsChecked && chosen && (
                        <p className={`pay-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {(right && eventsChecked) || eventsRevealed ? (
                        <>
                          <p className="pay-practice-reason">
                            Right outcome:{' '}
                            {PAYMENT_OUTCOMES.find((choice) => choice.id === row.verdict)?.label}.{' '}
                            {row.why}
                          </p>
                          {step && (
                            <>
                              <p>Decided by: {step.reason}</p>
                              <p>Reply: {step.response}</p>
                            </>
                          )}
                        </>
                      ) : null}
                    </article>
                  );
                })}
                {progress.eventsRight ? (
                  <>
                    <span className="pay-verdict ok">✓ Events predicted</span>
                    {simulation.orders.map((order) => (
                      <p className="pay-mono" key={order.id}>
                        {order.id}: {order.status}, access {order.access ? 'yes' : 'no'}, delivered{' '}
                        {order.fulfilled}×
                      </p>
                    ))}
                  </>
                ) : (
                  <button type="button" className="bt pr" onClick={checkEvents}>
                    Check events
                  </button>
                )}
              </section>
            )}

            {progress.eventsRight && (
              <section className="pay-step" aria-label="The question">
                <h3>3. The question</h3>
                {hint('choice')}
                <p>{item.choiceQuestion}</p>
                <fieldset className="pay-radio-options">
                  {item.choiceOptions.map((option, index) => (
                    <label className="pay-radio" key={option}>
                      <input
                        type="radio"
                        name={`pay-choice-${item.id}`}
                        checked={session?.practiceChoice === String(index)}
                        onChange={() => chooseChoice(index)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
                {progress.choiceRight ? (
                  <span className="pay-verdict ok">✓ Answered</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkChoice}>
                    Check answer
                  </button>
                )}
                {choiceChecked && !progress.choiceRight && (
                  <p className="pay-verdict wrong">Look again…</p>
                )}
                {(progress.choiceRight || choiceRevealed) && (
                  <p className="pay-practice-reason">{item.choiceWhy}</p>
                )}
              </section>
            )}

            {progress.choiceRight && session?.labTwist === item.id && (
              <section className="pay-step" aria-label="Twist">
                <h3>4. Twist</h3>
                {hint('twist')}
                <fieldset className="pay-radio-options">
                  {item.twistOptions.map((option, index) => (
                    <label className="pay-radio" key={option}>
                      <input
                        type="radio"
                        name={`pay-twist-${item.id}`}
                        checked={session?.practiceTwist === String(index)}
                        onChange={() => chooseTwist(index)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
                {progress.twistRight ? (
                  <div role="status" className="pay-case-status">
                    Case complete — File my verdict
                  </div>
                ) : (
                  <button type="button" className="bt pr" onClick={checkTwist}>
                    Check ruling
                  </button>
                )}
                {twistChecked && !progress.twistRight && (
                  <p className="pay-verdict wrong">Look again…</p>
                )}
                {(progress.twistRight || twistRevealed) && (
                  <p className="pay-practice-reason">{item.twistWhy}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const flow = paymentFlow(session ?? {});
  const saveOwn = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('result', paymentResult(next));
  };
  const save = (field: string, value: string) => saveOwn({ [field]: value });

  const runs = testRuns(session?.paymentRuns);
  const providerEvent: TestEvent = {
    eventId,
    source: 'provider',
    type: session?.event ?? 'checkout.session.completed',
    signed: signatureMatches,
  };
  const sendProvider = () => {
    if (!eventId.trim()) return;
    const step = sendTestEvent(sessionHandler(session ?? {}), runs, providerEvent);
    setTesterResponse(step);
    const run: PaymentRun = { ...providerEvent, outcome: step.outcome };
    saveOwn({ paymentRuns: recordRun(session?.paymentRuns, run) });
    const match = /^evt_test_(\d+)$/.exec(eventId);
    if (match) setEventId(`evt_test_${Number.parseInt(match[1]!, 10) + 1}`);
  };
  const sendBrowser = () => {
    const next: TestEvent = {
      eventId: '',
      source: 'browser',
      type: '',
      signed: false,
    };
    const step = sendTestEvent(sessionHandler(session ?? {}), runs, next);
    setTesterResponse(step);
    saveOwn({
      paymentRuns: recordRun(session?.paymentRuns, { ...next, outcome: step.outcome }),
    });
  };

  const replayEvents = runs.map((run) => ({
    id: run.eventId,
    source: run.source,
    type: run.type,
    order: TEST_ORDER_ID,
    signed: run.signed,
  }));
  const replay = simulatePayments(
    sessionHandler(session ?? {}),
    [{ id: TEST_ORDER_ID, status: 'pending', access: false, fulfilled: 0, emails: 0 }],
    replayEvents,
  );
  const replayOrder = replay.orders[0];

  let editor;
  if (
    active === 'product' ||
    active === 'mode' ||
    active === 'checkout' ||
    active === 'delays' ||
    active === 'failure' ||
    active === 'keys'
  ) {
    const stage = PAYMENT_STAGES.find((itemStage) => itemStage.id === active)!;
    editor = (
      <div className="pay-own-editor">
        <label>
          <span>{stage.label}</span>
          <textarea
            className="in own-flow-area"
            aria-label={stage.label}
            value={session?.[PAYMENT_FIELDS[active]!] ?? ''}
            placeholder={
              active === 'checkout'
                ? '1. Create the order as pending.\n2. Open the hosted checkout.'
                : stage.help
            }
            onChange={(event) => save(PAYMENT_FIELDS[active]!, event.target.value)}
          />
        </label>
      </div>
    );
  } else if (active === 'webhook') {
    const rules = session?.rules ?? '';
    const badLine = firstBadHandlerLine(rules);
    const parsedRules = parseHandlerRules(rules);
    editor = (
      <div className="pay-own-editor">
        <label>
          <span>Webhook rules</span>
          <textarea
            className="in own-flow-area pay-mono"
            aria-label="Webhook rules"
            value={rules}
            placeholder="checkout.session.completed: mark paid, fulfil once"
            onChange={(event) => save('rules', event.target.value)}
          />
        </label>
        {parsedRules.length > 0 && (
          <table className="pay-rules-table">
            <thead>
              <tr>
                <th>Event type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {parsedRules.map((rule, index) => (
                <tr key={`${index}-${rule.line}`}>
                  <td>{rule.type}</td>
                  <td>{rule.actions.map((action) => ACTION_LABELS[action]).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {badLine && <p className="pay-error">Bad rule line: {badLine}</p>}
        <label>
          <input
            type="checkbox"
            aria-label="Check signatures (reject with 400 when they do not match)"
            checked={session?.signature === 'true'}
            onChange={(event) => save('signature', event.target.checked ? 'true' : 'false')}
          />
          <span>Check signatures (reject with 400 when they do not match)</span>
        </label>
        <label>
          <input
            type="checkbox"
            aria-label="Skip event IDs already processed"
            checked={session?.dedupe === 'true'}
            onChange={(event) => save('dedupe', event.target.checked ? 'true' : 'false')}
          />
          <span>Skip event IDs already processed</span>
        </label>

        <section className="pay-tester" aria-label="Test event sender">
          <h4>Send a test event to order_demo_test</h4>
          <label>
            <span>Event type</span>
            <select
              className="in"
              value={session?.event ?? 'checkout.session.completed'}
              onChange={(event) => save('event', event.target.value)}
            >
              {PAYMENT_EVENT_TYPES.map((option) => (
                <option key={option.id} value={option.id} title={option.meaning}>
                  {option.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Event ID</span>
            <input
              className="in pay-mono"
              value={eventId}
              onChange={(event) => setEventId(event.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={signatureMatches}
              onChange={(event) => setSignatureMatches(event.target.checked)}
            />
            <span>Signature matches</span>
          </label>
          <div className="pay-quick-fills">
            <button
              type="button"
              className="bt sm"
              disabled={!eventId.trim()}
              onClick={sendProvider}
            >
              Send event
            </button>
            <button type="button" className="bt sm" onClick={sendBrowser}>
              Browser return
            </button>
          </div>
          <div className="pay-quick-fills" aria-label="Test event quick fills">
            <button
              type="button"
              className="bt sm"
              onClick={() => {
                const last = runs.filter((run) => run.source === 'provider').at(-1);
                if (last) setEventId(last.eventId);
              }}
            >
              Same event again
            </button>
            <button type="button" className="bt sm" onClick={() => setSignatureMatches(false)}>
              Forged event
            </button>
            <button
              type="button"
              className="bt sm"
              onClick={() => save('event', 'payment_intent.payment_failed')}
            >
              Payment failed
            </button>
            <button
              type="button"
              className="bt sm"
              onClick={() => save('event', 'charge.refunded')}
            >
              Refund
            </button>
          </div>
          {testerResponse && (
            <div className="pay-tester-response" role="status">
              <span className={`tag ${outcomeTag(testerResponse.outcome)}`}>
                {outcomeLabel(testerResponse.outcome)}
              </span>
              <p>{testerResponse.response}</p>
              <p>{testerResponse.reason}</p>
            </div>
          )}
          {replayOrder && (
            <p className="pay-mono">
              {replayOrder.id}: {replayOrder.status}, access {replayOrder.access ? 'yes' : 'no'},{' '}
              delivered {replayOrder.fulfilled}×
            </p>
          )}
          <div className="pay-run-log" aria-label="Test run log">
            {[...runs].reverse().map((run, index) => (
              <p key={`${run.eventId}-${index}`}>
                {run.eventId || 'Browser return'} · {run.type || 'Browser return'} ·{' '}
                {run.signed ? 'signed' : 'not signed'} → {outcomeLabel(run.outcome)}
              </p>
            ))}
          </div>
          <button
            type="button"
            className="bt sm"
            onClick={() => {
              setTesterResponse(null);
              saveOwn({ paymentRuns: '[]' });
            }}
          >
            Clear test runs
          </button>
          <p className="sm mu">
            A local simulation of your handler: no payment, provider, webhook or network request is
            used.
          </p>
        </section>
      </div>
    );
  } else if (active === 'confirm') {
    const ticked = tickedChecks(session ?? {});
    editor = (
      <div className="pay-own-editor">
        {PAYMENT_CHECK_ITEMS.map(([id, label]) => (
          <label key={id}>
            <input
              type="checkbox"
              aria-label={label}
              checked={ticked.includes(id)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...ticked, id]
                  : ticked.filter((itemId) => itemId !== id);
                save(
                  'checks',
                  JSON.stringify(
                    PAYMENT_CHECK_ITEMS.map(([checkId]) => checkId).filter((checkId) =>
                      next.includes(checkId),
                    ),
                  ),
                );
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    );
  } else {
    editor = <div className="pay-own-editor" />;
  }

  const sheet = (
    <section className="own-flow-sheet-list" aria-label="Payment plan">
      <div className="own-flow-sheet-title">
        <strong>Payment plan</strong>
      </div>
      {PAYMENT_STAGES.map((stage) => {
        const field = PAYMENT_FIELDS[stage.id];
        const value = field ? session?.[field]?.trim() : '';
        let text = value ? value.split('\n')[0]! : 'Not written yet';
        if (stage.id === 'webhook')
          text = `${parseHandlerRules(rulesOf(session)).length} rules · ${testRuns(session?.paymentRuns).length} test runs`;
        if (stage.id === 'confirm') text = `${tickedChecks(session ?? {}).length} of 6 ticked`;
        return (
          <button
            type="button"
            className={`own-flow-sheet-section${active === stage.id ? ' on' : ''}`}
            aria-current={active === stage.id ? 'true' : undefined}
            key={stage.id}
            onClick={() => setActive(stage.id)}
          >
            <span className="own-flow-sheet-h">{stage.label}</span>
            <span
              className={
                value || stage.id === 'webhook' || stage.id === 'confirm'
                  ? 'own-flow-sheet-body'
                  : 'own-flow-sheet-empty'
              }
            >
              {text}
            </span>
          </button>
        );
      })}
      <p className="sm mu">
        These checks read your text. They cannot see your project: open it, and ask the Guide.
      </p>
    </section>
  );

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Payment stages"
      checksLabel="Payment checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="pn pay-sandbox-panel"
      id="phase-six-payments"
      aria-label={`${projectName || 'My project'} Payment Sandbox`}
    >
      <header className="ph">
        <h2>Payment Sandbox</h2>
        <div className="pay-mode-toggle" role="group" aria-label="Payment Sandbox mode">
          <button
            type="button"
            className={`bt sm${mode === 'own' ? ' pr' : ''}`}
            aria-pressed={mode === 'own'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={`bt sm${mode === 'practice' ? ' pr' : ''}`}
            aria-pressed={mode === 'practice'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'practice')}
          >
            Practice cases
          </button>
        </div>
        <div className="pay-own-tags">
          <span className="tag">Test mode</span>
          {mode === 'own' && (
            <>
              <span className="tag">Output: Payment plan</span>
              <span className="tag">{stagesReady(flow)} of 8 stages ready</span>
            </>
          )}
        </div>
      </header>
      {mode === 'practice' ? practice : own}
    </section>
  );
};

const rulesOf = (session: Record<string, string> | undefined): string => session?.rules ?? '';
