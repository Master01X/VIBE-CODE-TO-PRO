// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaymentSandbox, paymentPracticeProgress } from './PaymentSandbox.js';
import {
  PAYMENT_CASES,
  PAYMENT_OUTCOMES,
  PAYMENT_OWN_FIELDS,
  PLAN_VERDICTS,
  caseEvent,
  caseHandler,
  caseOrders,
  type PaymentCase,
} from './payment-cases.js';
import {
  PAYMENT_CHECK_ITEMS,
  PAYMENT_STAGES,
  paymentResult,
  simulatePayments,
  testRuns,
} from './payment-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PaymentSandbox
      projectName="Study Timer"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  vi.restoreAllMocks();
});

const item = PAYMENT_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));
const wrongAll = <V extends string>(
  rows: readonly { id: string; verdict: V }[],
  choices: readonly { id: V }[],
) =>
  JSON.stringify(
    Object.fromEntries(
      rows.map((row) => [row.id, choices.find((choice) => choice.id !== row.verdict)!.id]),
    ),
  );

type Upto = 'plan' | 'events' | 'choice' | 'twist';
/** A practice session with every step before `upTo` checked and right. */
const solvedUpTo = (c: PaymentCase, upTo: Upto): Record<string, string> => {
  const session: Record<string, string> = { labMode: 'practice', labCase: c.id };
  if (upTo === 'plan') return session;
  Object.assign(session, { practicePlan: answers(c.plan), practicePlanChecked: 'true' });
  if (upTo === 'events') return session;
  Object.assign(session, { practiceEvents: answers(c.events), practiceEventsChecked: 'true' });
  if (upTo === 'choice') return session;
  Object.assign(session, {
    practiceChoice: String(c.choiceAnswer),
    practiceChoiceChecked: 'true',
    [CASE_FIELDS.twist]: c.id,
  });
  return session;
};

const region = (name: string) => screen.queryByRole('region', { name });
const article = (name: string) => screen.getByRole('article', { name });
const click = (scope: HTMLElement, name: string) =>
  fireEvent.click(within(scope).getByRole('button', { name }));
const labelOf = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((choice) => choice.id === id)!.label;
const otherLabel = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((choice) => choice.id !== id)!.label;
const has = (element: HTMLElement, text: string) => element.textContent?.includes(text) ?? false;
const radio = (scope: HTMLElement, label: string) =>
  within(scope).getByRole('radio', { name: label });

const rail = () => within(screen.getByRole('list', { name: 'Payment stages' }));
const stage = (label: string) =>
  fireEvent.click(rail().getByRole('button', { name: new RegExp(`^${label}\\s?\\(`) }));
const activeStage = () =>
  rail()
    .getAllByRole('button')
    .find((button) => button.getAttribute('aria-current') === 'step')!;
const tester = () => screen.getByRole('region', { name: 'Test event sender' });

describe('Payment Sandbox lab', () => {
  it('uses the case-file lab; own fields survive New case and practice fields do not', () => {
    const lab = labFor('payment-sandbox')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(PAYMENT_CASES);
    for (const field of PAYMENT_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practicePlan',
      'practicePlanChecked',
      'practiceEvents',
      'practiceChoice',
      'practiceTwist',
      'practiceHints',
      'practiceAttempts',
      'practiceStepTries',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('the toggle saves labMode; Practice cases shows no rail; own shows its tags', () => {
    render(<Harness />);
    expect(screen.getByRole('region', { name: 'Study Timer Payment Sandbox' }).id).toBe(
      'phase-six-payments',
    );
    const toggle = screen.getByRole('group', { name: 'Payment Sandbox mode' });
    expect(within(toggle).getByRole('button', { name: 'Own project' })).toHaveProperty(
      'ariaPressed',
      'true',
    );
    expect(within(toggle).getByRole('button', { name: 'Own project' }).className).toBe('bt sm pr');
    expect(within(toggle).getByRole('button', { name: 'Practice cases' }).className).toBe('bt sm');
    expect(screen.getByText('Output: Payment plan')).toBeTruthy();
    expect(screen.getByText('0 of 8 stages ready')).toBeTruthy();
    click(toggle, 'Practice cases');
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Payment stages' })).toBeNull();
    expect(screen.queryByText('Output: Payment plan')).toBeNull();
    click(toggle, 'Own project');
    expect(saved.labMode).toBe('own');
  });
});

describe('Payment Sandbox practice', () => {
  it('shows the case card with the handler as written, without repeating the case title or twist', () => {
    render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const card = screen.getByRole('region', { name: 'Case card' });
    expect(has(card, `App: ${item.app}`)).toBe(true);
    expect(has(card, `What is sold: ${item.product}`)).toBe(true);
    expect(card.querySelector('pre')!.textContent).toBe(item.handler.rules.join('\n'));
    expect(has(card, `Signature checks: ${item.handler.verify ? 'on' : 'off'}`)).toBe(true);
    for (const order of item.orders) expect(has(card, `${order}: pending`)).toBe(true);
    expect(screen.queryByText(item.title, { exact: false })).toBeNull();
    expect(screen.queryByText(item.twist, { exact: false })).toBeNull();
  });

  it('marks plan lines right or wrong; why stays hidden until checked right or three checks of that step', () => {
    render(<Harness initial={solvedUpTo(item, 'plan')} />);
    const first = item.plan[0]!;
    const row = () => article('Plan line 1');
    click(row(), labelOf(PLAN_VERDICTS, first.verdict));
    // A right choice that has not been checked reveals nothing.
    expect(has(row(), first.why)).toBe(false);
    expect(saved.practicePlan).toContain(first.verdict);
    click(row(), otherLabel(PLAN_VERDICTS, first.verdict));
    const check = () => fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    check();
    expect(within(row()).getByText('Look again…')).toBeTruthy();
    expect(has(row(), first.why)).toBe(false);
    check();
    expect(has(row(), first.why)).toBe(false);
    check();
    expect(has(row(), first.why)).toBe(true);
    expect(has(row(), `Right verdict: ${labelOf(PLAN_VERDICTS, first.verdict)}`)).toBe(true);
    expect(saved.practiceAttempts).toBe('3');
  });

  it('a right line shows its why once the plan is checked', () => {
    render(<Harness initial={solvedUpTo(item, 'plan')} />);
    const first = item.plan[0]!;
    click(article('Plan line 1'), labelOf(PLAN_VERDICTS, first.verdict));
    fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(within(article('Plan line 1')).getByText('Right')).toBeTruthy();
    expect(has(article('Plan line 1'), first.why)).toBe(true);
    expect(has(article('Plan line 2'), item.plan[1]!.why)).toBe(false);
  });

  it('three checks of other steps reveal nothing in this step', () => {
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'events'),
          practiceEvents: wrongAll(item.events, PAYMENT_OUTCOMES),
          practiceStepTries: JSON.stringify({ plan: 3, choice: 3, twist: 3 }),
        }}
      />,
    );
    const first = item.events[0]!;
    fireEvent.click(screen.getByRole('button', { name: 'Check events' }));
    expect(has(article('Event 1'), first.why)).toBe(false);
    expect(has(article('Event 1'), 'Decided by')).toBe(false);
  });

  it('blocks each later step until the one before is right', () => {
    const { unmount } = render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'plan'),
          practicePlan: answers(item.plan),
          practicePlanChecked: '',
        }}
      />,
    );
    expect(region('Predict each event')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(screen.getByText('✓ Plan judged')).toBeTruthy();
    expect(region('Predict each event')).not.toBeNull();
    expect(region('The question')).toBeNull();
    unmount();
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'events'),
          practiceEvents: wrongAll(item.events, PAYMENT_OUTCOMES),
          practiceEventsChecked: 'true',
        }}
      />,
    );
    expect(region('The question')).toBeNull();
    expect(region('Twist')).toBeNull();
  });

  it('shows an event’s why, “Decided by” and the reply only once checked right or revealed', () => {
    const steps = simulatePayments(
      caseHandler(item),
      caseOrders(item),
      item.events.map(caseEvent),
    ).steps;
    render(<Harness initial={solvedUpTo(item, 'events')} />);
    item.events.forEach((row, index) => {
      const event = article(`Event ${index + 1}`);
      expect(has(event, row.source === 'browser' ? 'Browser' : 'Provider')).toBe(true);
      click(event, labelOf(PAYMENT_OUTCOMES, row.verdict));
    });
    // Every choice is right but unchecked: nothing shows yet.
    expect(has(article('Event 1'), 'Decided by')).toBe(false);
    expect(has(article('Event 1'), item.events[0]!.why)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Check events' }));
    item.events.forEach((row, index) => {
      const event = article(`Event ${index + 1}`);
      expect(has(event, row.why)).toBe(true);
      expect(has(event, `Decided by: ${steps[index]!.reason}`)).toBe(true);
      expect(has(event, `Reply: ${steps[index]!.response}`)).toBe(true);
    });
    expect(screen.getByText('✓ Events predicted')).toBeTruthy();
  });

  it('shows the final order states only once the events step is right', () => {
    const orders = simulatePayments(
      caseHandler(item),
      caseOrders(item),
      item.events.map(caseEvent),
    ).orders;
    const line = (order: (typeof orders)[number]) =>
      `${order.id}: ${order.status}, access ${order.access ? 'yes' : 'no'}, delivered ${order.fulfilled}×`;
    const { unmount } = render(
      <Harness initial={{ ...solvedUpTo(item, 'events'), practiceEvents: answers(item.events) }} />,
    );
    const step = () => region('Predict each event')!;
    for (const order of orders) expect(has(step(), line(order))).toBe(false);
    unmount();
    render(<Harness initial={solvedUpTo(item, 'choice')} />);
    for (const order of orders) expect(has(step(), line(order))).toBe(true);
  });

  it('the question check sets labTwist only when right, and the twist then shows', () => {
    render(<Harness initial={solvedUpTo(item, 'choice')} />);
    const question = region('The question')!;
    const wrong = item.choiceOptions.findIndex((_, index) => index !== item.choiceAnswer);
    fireEvent.click(radio(question, item.choiceOptions[wrong]!));
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
    expect(within(region('The question')!).getByText('Look again…')).toBeTruthy();
    expect(screen.queryByText(item.choiceWhy)).toBeNull();
    expect(region('Twist')).toBeNull();
    fireEvent.click(radio(region('The question')!, item.choiceOptions[item.choiceAnswer]!));
    expect(screen.queryByText(item.choiceWhy)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByText('✓ Answered')).toBeTruthy();
    expect(screen.getByText(item.choiceWhy)).toBeTruthy();
    expect(region('Twist')).not.toBeNull();
  });

  it('shows the twist only when labTwist is this case and the question is right', () => {
    const solved = solvedUpTo(item, 'twist');
    for (const [session, shown] of [
      [solved, true],
      [{ ...solved, [CASE_FIELDS.twist]: '' }, false],
      [{ ...solved, [CASE_FIELDS.twist]: PAYMENT_CASES[1]!.id }, false],
      [{ ...solved, practiceChoiceChecked: '' }, false],
    ] as const) {
      const { unmount } = render(<Harness initial={session} />);
      expect(region('Twist') !== null).toBe(shown);
      unmount();
    }
  });

  it('changing any earlier choice clears labTwist; choosing a twist option keeps it', () => {
    const solved = solvedUpTo(item, 'twist');
    const { unmount } = render(<Harness initial={solved} />);
    fireEvent.click(radio(region('Twist')!, item.twistOptions[0]!));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(saved.practiceTwist).toBe('0');
    unmount();
    for (const change of [
      () => click(article('Plan line 1'), otherLabel(PLAN_VERDICTS, item.plan[0]!.verdict)),
      () => click(article('Event 1'), otherLabel(PAYMENT_OUTCOMES, item.events[0]!.verdict)),
      () =>
        fireEvent.click(
          radio(region('The question')!, item.choiceOptions[item.choiceAnswer === 0 ? 1 : 0]!),
        ),
    ]) {
      const view = render(<Harness initial={solved} />);
      change();
      expect(saved[CASE_FIELDS.twist]).toBe('');
      expect(region('Twist')).toBeNull();
      view.unmount();
    }
  });

  it('walks the twist to its done state and the “Case complete” status', () => {
    render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const twist = () => region('Twist')!;
    const wrong = item.twistOptions.findIndex((_, index) => index !== item.twistAnswer);
    fireEvent.click(radio(twist(), item.twistOptions[wrong]!));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(within(twist()).getByText('Look again…')).toBeTruthy();
    expect(screen.queryByText(item.twistWhy)).toBeNull();
    fireEvent.click(radio(twist(), item.twistOptions[item.twistAnswer]!));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toBe('Case complete — File my verdict');
    expect(screen.getByText(item.twistWhy)).toBeTruthy();
    expect(saved.practiceResult).toContain('Twist: right');
  });

  it('hints by tier: shown at tier 1, behind a counted Hint button at tier 2, none at tier 3', () => {
    const rowHint = (c: PaymentCase) => c.events.findIndex((row) => c.hints?.[row.id]);
    const tierOne = PAYMENT_CASES.find((c) => c.tier === 1 && c.hints?.events && rowHint(c) >= 0)!;
    const tierTwo = PAYMENT_CASES.find((c) => c.tier === 2 && rowHint(c) >= 0)!;
    const tierThree = PAYMENT_CASES.find((c) => c.tier === 3 && rowHint(c) >= 0)!;

    const one = render(<Harness initial={solvedUpTo(tierOne, 'events')} />);
    const oneRow = rowHint(tierOne);
    expect(
      within(region('Predict each event')!).getByText(`Hint: ${tierOne.hints!.events!}`),
    ).toBeTruthy();
    expect(
      within(article(`Event ${oneRow + 1}`)).getByText(
        `Hint: ${tierOne.hints![tierOne.events[oneRow]!.id]!}`,
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    one.unmount();

    const two = render(<Harness initial={solvedUpTo(tierTwo, 'events')} />);
    const rowIndex = rowHint(tierTwo);
    const rowId = tierTwo.events[rowIndex]!.id;
    const text = `Hint: ${tierTwo.hints![rowId]!}`;
    const row = () => article(`Event ${rowIndex + 1}`);
    expect(within(row()).queryByText(text)).toBeNull();
    expect(screen.getByText('0 hints used')).toBeTruthy();
    click(row(), 'Hint');
    expect(within(row()).getByText(text)).toBeTruthy();
    expect(within(row()).queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(saved.practiceHints).toBe(JSON.stringify([rowId]));
    expect(screen.getByText('1 hints used')).toBeTruthy();
    expect(saved.practiceResult).toBe(paymentPracticeProgress(saved, tierTwo).summary);
    two.unmount();

    render(<Harness initial={solvedUpTo(tierThree, 'twist')} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('debriefs a closed case with every answer and no check buttons', () => {
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'plan'),
          practicePlan: wrongAll(item.plan, PLAN_VERDICTS),
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-14T00:00:00.000Z' },
          ]),
        }}
      />,
    );
    const steps = simulatePayments(
      caseHandler(item),
      caseOrders(item),
      item.events.map(caseEvent),
    ).steps;
    const debrief = screen.getByRole('region', { name: 'Case debrief' });
    item.plan.forEach((row, index) => {
      const entry = within(debrief).getByRole('article', {
        name: `Plan line ${index + 1} debrief`,
      });
      expect(has(entry, row.text)).toBe(true);
      expect(has(entry, `Your verdict: ${otherLabel(PLAN_VERDICTS, row.verdict)}`)).toBe(true);
      expect(has(entry, `Right verdict: ${labelOf(PLAN_VERDICTS, row.verdict)}`)).toBe(true);
      expect(has(entry, row.why)).toBe(true);
    });
    item.events.forEach((row, index) => {
      const entry = within(debrief).getByRole('article', { name: `Event ${index + 1} debrief` });
      expect(has(entry, 'Your outcome: Not chosen')).toBe(true);
      expect(has(entry, `Right outcome: ${labelOf(PAYMENT_OUTCOMES, row.verdict)}`)).toBe(true);
      expect(has(entry, row.why)).toBe(true);
      expect(has(entry, `Decided by: ${steps[index]!.reason}`)).toBe(true);
    });
    const question = within(debrief).getByRole('article', { name: 'Question debrief' });
    expect(has(question, item.choiceQuestion)).toBe(true);
    expect(has(question, item.choiceWhy)).toBe(true);
    expect(
      has(within(debrief).getByRole('article', { name: 'Twist debrief' }), item.twistWhy),
    ).toBe(true);
    expect(screen.queryByRole('button', { name: /^Check / })).toBeNull();
    expect(region('Case card')).toBeNull();
    expect(screen.getByText('Closed')).toBeTruthy();
  });

  it('every practice save rebuilds practiceResult from the next values', () => {
    const other = PAYMENT_CASES[2]!;
    render(<Harness initial={solvedUpTo(other, 'plan')} />);
    click(article('Plan line 1'), labelOf(PLAN_VERDICTS, other.plan[0]!.verdict));
    expect(saved.practiceResult).toBe(paymentPracticeProgress(saved, other).summary);
    fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(saved.practiceResult).toBe(paymentPracticeProgress(saved, other).summary);
    expect(saved.practiceResult).toContain(`Practice case: ${other.title}`);
    expect(saved.practiceResult).toContain('Attempts: 1');
  });

  it('bad saved JSON is safe', () => {
    const bad = {
      labMode: 'practice',
      labCase: item.id,
      practicePlan: '{bad',
      practiceEvents: '[1,2]',
      practiceHints: 'nope',
      practiceAttempts: 'x',
      practiceStepTries: '[',
      [CASE_FIELDS.log]: '{',
    };
    const progress = paymentPracticeProgress(bad, item);
    expect(progress.planCount).toBe(0);
    expect(progress.eventsCount).toBe(0);
    expect(progress.hintsUsed).toBe(0);
    expect(progress.attempts).toBe(0);
    expect(progress.closed).toBe(false);
    render(<Harness initial={bad} />);
    expect(screen.getByRole('button', { name: 'Check plan' })).toBeTruthy();
    expect(screen.getByText('0 attempts')).toBeTruthy();
    cleanup();
    render(<Harness initial={{ paymentRuns: '{', checks: 'x', rules: 'x' }} />);
    stage('Confirm');
    for (const [, label] of PAYMENT_CHECK_ITEMS)
      expect(screen.getByRole('checkbox', { name: label })).toHaveProperty('checked', false);
  });

  it('Start over clears only practice fields, practiceStepTries and labTwist', () => {
    const initial: Record<string, string> = {
      ...solvedUpTo(item, 'twist'),
      practiceTwist: '1',
      practiceTwistChecked: 'true',
      practiceHints: JSON.stringify(['plan']),
      practiceAttempts: '7',
      practiceStepTries: JSON.stringify({ plan: 2, choice: 3 }),
      practiceResult: 'old',
      product: 'Kept own work',
      rules: 'checkout.session.completed: mark paid',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByText('7 attempts')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    for (const field of Object.keys(initial).filter((key) => key.startsWith('practice')))
      expect(saved[field]).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.labMode).toBe('practice');
    expect(saved.labCase).toBe(item.id);
    expect(saved.product).toBe('Kept own work');
    expect(saved.rules).toBe('checkout.session.completed: mark paid');
    expect(screen.getByText('0 attempts')).toBeTruthy();
    expect(region('Predict each event')).toBeNull();
  });

  it('renders the progress pane through LabSide when the lab has a side slot', () => {
    const slot = document.createElement('div');
    document.body.append(slot);
    render(
      <LabSlotsProvider value={{ side: slot, float: null }}>
        <Harness initial={solvedUpTo(item, 'plan')} />
      </LabSlotsProvider>,
    );
    expect(slot.querySelector('[aria-label="Practice progress"]')).not.toBeNull();
    expect(
      document.querySelector('.pay-practice-main [aria-label="Practice progress"]'),
    ).toBeNull();
    slot.remove();
  });

  it('gives every article a unique name and logs no React key warnings', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const names = screen.getAllByRole('article').map((node) => node.getAttribute('aria-label'));
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
    unmount();
    render(
      <Harness
        initial={{
          rules: 'checkout.session.completed: mark paid\ncheckout.session.completed: mark paid',
        }}
      />,
    );
    stage('Webhook');
    expect(error).not.toHaveBeenCalled();
  });
});

describe('Payment Sandbox own project', () => {
  it('has a rail of 8 stages, opening on the first', () => {
    render(<Harness />);
    expect(rail().getAllByRole('listitem')).toHaveLength(8);
    expect(activeStage().textContent).toContain(PAYMENT_STAGES[0]!.label);
  });

  it('each text stage saves its field and result === paymentResult(saved)', () => {
    render(<Harness />);
    for (const [label, field] of [
      ['What you sell', 'product'],
      ['Test mode', 'mode'],
      ['Checkout', 'checkout'],
      ['Repeats and delays', 'delays'],
      ['Failures', 'failure'],
      ['Keys', 'keys'],
    ] as const) {
      stage(label);
      fireEvent.change(screen.getByRole('textbox', { name: label }), {
        target: { value: `My ${field} notes` },
      });
      expect(saved[field]).toBe(`My ${field} notes`);
      expect(saved.result).toBe(paymentResult(saved));
    }
  });

  it('parses the rules, shows the bad line, and saves the two handler settings', () => {
    render(<Harness />);
    stage('Webhook');
    fireEvent.change(screen.getByRole('textbox', { name: 'Webhook rules' }), {
      target: { value: 'checkout.session.completed: mark paid, fulfil once\nnonsense here' },
    });
    expect(saved.rules).toContain('fulfil once');
    expect(saved.result).toBe(paymentResult(saved));
    expect(screen.getByRole('cell', { name: 'checkout.session.completed' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'mark paid, fulfil once' })).toBeTruthy();
    expect(screen.getByText('Bad rule line: nonsense here')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Check signatures (reject with 400 when they do not match)',
      }),
    );
    expect(saved.signature).toBe('true');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Skip event IDs already processed' }));
    expect(saved.dedupe).toBe('true');
    expect(saved.result).toBe(paymentResult(saved));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Skip event IDs already processed' }));
    expect(saved.dedupe).toBe('false');
  });

  it('the tester decides, saves each run and result, updates the order and logs newest first', () => {
    render(
      <Harness
        initial={{
          rules: 'checkout.session.completed: mark paid, fulfil once',
          signature: 'true',
          dedupe: 'true',
        }}
      />,
    );
    stage('Webhook');
    const response = () => within(tester()).getByRole('status');
    const send = () => click(tester(), 'Send event');

    send();
    expect(response().querySelector('.tag')!.textContent).toBe('Applied');
    expect(response().querySelector('.tag')!.className).toContain('ok');
    expect(testRuns(saved.paymentRuns).map((run) => run.outcome)).toEqual(['applied']);
    expect(saved.result).toBe(paymentResult(saved));
    expect(has(tester(), 'order_demo_test: paid, access yes, delivered 1×')).toBe(true);
    expect(within(tester()).getByRole('textbox', { name: 'Event ID' })).toHaveProperty(
      'value',
      'evt_test_2',
    );

    click(tester(), 'Same event again');
    expect(within(tester()).getByRole('textbox', { name: 'Event ID' })).toHaveProperty(
      'value',
      'evt_test_1',
    );
    send();
    expect(response().querySelector('.tag')!.textContent).toBe('Skipped safely');
    expect(response().querySelector('.tag')!.className).toContain('ok');

    click(tester(), 'Forged event');
    fireEvent.change(within(tester()).getByRole('textbox', { name: 'Event ID' }), {
      target: { value: 'evt_forged' },
    });
    send();
    expect(response().querySelector('.tag')!.textContent).toBe('Rejected');
    expect(response().querySelector('.tag')!.className).toContain('er');
    expect(has(response(), '400 Bad Request')).toBe(true);

    click(tester(), 'Browser return');
    expect(response().querySelector('.tag')!.textContent).toBe('Not proof');
    expect(response().querySelector('.tag')!.className).toContain('wa');

    expect(testRuns(saved.paymentRuns).map((run) => run.outcome)).toEqual([
      'applied',
      'skipped',
      'rejected',
      'not-proof',
    ]);
    expect(saved.result).toBe(paymentResult(saved));
    const log = within(within(tester()).getByLabelText('Test run log')).getAllByText(/→/);
    expect(log.map((line) => line.textContent)).toEqual([
      'Browser return · Browser return · not signed → Not proof',
      'evt_forged · checkout.session.completed · not signed → Rejected',
      'evt_test_1 · checkout.session.completed · signed → Skipped safely',
      'evt_test_1 · checkout.session.completed · signed → Applied',
    ]);

    click(tester(), 'Clear test runs');
    expect(saved.paymentRuns).toBe('[]');
    expect(saved.result).toBe(paymentResult(saved));
    expect(within(tester()).queryByRole('status')).toBeNull();
    expect(has(tester(), 'order_demo_test: pending')).toBe(true);
  });

  it('delivers twice when repeats are not skipped and the rule fulfils every time', () => {
    render(
      <Harness
        initial={{ rules: 'checkout.session.completed: mark paid, fulfil', signature: 'true' }}
      />,
    );
    stage('Webhook');
    click(tester(), 'Send event');
    click(tester(), 'Same event again');
    click(tester(), 'Send event');
    expect(within(tester()).getByRole('status').querySelector('.tag')!.textContent).toBe(
      'Delivered twice',
    );
  });

  it('the event select and quick fills save the old event field', () => {
    render(<Harness />);
    stage('Webhook');
    const select = () => screen.getByRole('combobox', { name: 'Event type' });
    expect(select()).toHaveProperty('value', 'checkout.session.completed');
    fireEvent.change(select(), { target: { value: 'checkout.session.expired' } });
    expect(saved.event).toBe('checkout.session.expired');
    expect(saved.result).toBe(paymentResult(saved));
    click(tester(), 'Payment failed');
    expect(saved.event).toBe('payment_intent.payment_failed');
    click(tester(), 'Refund');
    expect(saved.event).toBe('charge.refunded');
  });

  it('confirm checkboxes save checks as a JSON array of ids, in checklist order', () => {
    render(<Harness />);
    stage('Confirm');
    const box = (index: number) =>
      screen.getByRole('checkbox', { name: PAYMENT_CHECK_ITEMS[index]![1] });
    fireEvent.click(box(2));
    fireEvent.click(box(0));
    expect(saved.checks).toBe(
      JSON.stringify([PAYMENT_CHECK_ITEMS[0]![0], PAYMENT_CHECK_ITEMS[2]![0]]),
    );
    expect(saved.result).toBe(paymentResult(saved));
    fireEvent.click(box(0));
    expect(saved.checks).toBe(JSON.stringify([PAYMENT_CHECK_ITEMS[2]![0]]));
  });

  it('an old save opens on webhook with its settings and no warnings, export unchanged', () => {
    const { container } = render(
      <Harness initial={{ event: 'payment_intent.payment_failed', signature: 'true' }} />,
    );
    expect(activeStage().textContent).toContain('Webhook');
    expect(screen.getByRole('combobox', { name: 'Event type' })).toHaveProperty(
      'value',
      'payment_intent.payment_failed',
    );
    expect(
      screen.getByRole('checkbox', {
        name: 'Check signatures (reject with 400 when they do not match)',
      }),
    ).toHaveProperty('checked', true);
    expect(container.querySelectorAll('.warn')).toHaveLength(0);
    expect(saved.result).toBeUndefined();
  });

  it('a fake key in keys shows OwnStageFlow’s warning', () => {
    render(<Harness initial={{ keys: ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-') }} />);
    stage('Confirm');
    expect(screen.getAllByText(/looks like an API key/).length).toBeGreaterThan(0);
  });

  it('the sheet shows each stage and its sections switch stages', () => {
    render(
      <Harness
        initial={{
          product: 'A study pass for 5 GBP\nmore',
          rules: 'checkout.session.completed: mark paid\ncharge.refunded: mark refunded',
          paymentRuns: JSON.stringify([
            { eventId: 'evt_1', source: 'provider', type: 'x', signed: true, outcome: 'ignored' },
          ]),
          checks: '["noCard","trusted"]',
        }}
      />,
    );
    const sheet = screen.getByRole('region', { name: 'Payment plan' });
    const section = (label: string) =>
      within(sheet).getByRole('button', { name: new RegExp(`^${label}`) });
    expect(within(sheet).getAllByRole('button')).toHaveLength(8);
    expect(has(section('What you sell'), 'A study pass for 5 GBP')).toBe(true);
    expect(has(section('What you sell'), 'more')).toBe(false);
    expect(has(section('Checkout'), 'Not written yet')).toBe(true);
    expect(has(section('Webhook'), '2 rules · 1 test runs')).toBe(true);
    expect(has(section('Confirm'), '2 of 6 ticked')).toBe(true);
    fireEvent.click(section('Failures'));
    expect(activeStage().textContent).toContain('Failures');
    expect(section('Failures').getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('textbox', { name: 'Failures' })).toBeTruthy();
  });
});
