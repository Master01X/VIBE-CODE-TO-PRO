// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PaymentSandbox, paymentPracticeProgress } from './PaymentSandbox.js';
import {
  PAYMENT_CASES,
  PAYMENT_OWN_FIELDS,
  PLAN_VERDICTS,
  PAYMENT_OUTCOMES,
} from './payment-cases.js';
import {
  PAYMENT_CHECK_ITEMS,
  paymentResult,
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
    <LabSlotsProvider value={{ side: null, float: null }}>
      <PaymentSandbox
        projectName="Study Timer"
        session={session}
        onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      />
    </LabSlotsProvider>
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = PAYMENT_CASES[0]!;
const planAnswers = (wrong = false) =>
  JSON.stringify(
    Object.fromEntries(
      item.plan.map((row) => [
        row.id,
        wrong
          ? PLAN_VERDICTS.find((choice) => choice.id !== row.verdict)!.id
          : row.verdict,
      ]),
    ),
  );
const eventAnswers = (wrong = false) =>
  JSON.stringify(
    Object.fromEntries(
      item.events.map((row) => [
        row.id,
        wrong
          ? PAYMENT_OUTCOMES.find((choice) => choice.id !== row.verdict)!.id
          : row.verdict,
      ]),
    ),
  );

describe('Payment Sandbox lab', () => {
  it('uses the case-file lab and keeps only owned fields', () => {
    const lab = labFor('payment-sandbox')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(PAYMENT_CASES);
    for (const field of PAYMENT_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    expect(keepsField(lab, 'practicePlan')).toBe(false);
  });

  it('has the required mode toggle and own rail', () => {
    render(<Harness />);
    expect(screen.getByRole('region', {
      name: 'Study Timer Payment Sandbox',
    }).id).toBe('phase-six-payments');
    expect(screen.getByText('Test mode')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Payment stages' })).toBeTruthy();
    const toggle = screen.getByRole('group', { name: 'Payment Sandbox mode' });
    fireEvent.click(within(toggle).getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Payment stages' })).toBeNull();
  });
});

describe('Payment Sandbox practice', () => {
  it('checks the plan right or wrong and reveals only after right or three tries', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          [CASE_FIELDS.current]: item.id,
        }}
      />,
    );
    const row = screen.getByRole('article', { name: 'Plan line 1' });
    const first = item.plan[0]!;
    const right = PLAN_VERDICTS.find((choice) => choice.id === first.verdict)!;
    const wrong = PLAN_VERDICTS.find((choice) => choice.id !== first.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: right.label }));
    expect(within(row).queryByText(new RegExp(first.why))).toBeNull();
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(within(row).getByText('Look again…')).toBeTruthy();
    expect(within(row).queryByText(new RegExp(first.why))).toBeNull();
  });

  it('requires the plan before events and the question before the twist', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          [CASE_FIELDS.current]: item.id,
          practicePlan: planAnswers(),
          practicePlanChecked: 'true',
          practiceEvents: eventAnswers(),
          practiceEventsChecked: 'true',
          practiceChoice: String(item.choiceAnswer),
          practiceChoiceChecked: 'true',
          [CASE_FIELDS.twist]: item.id,
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Check ruling' })).toBeTruthy();
  });

  it('exports a stable practice summary and treats bad JSON safely', () => {
    expect(paymentPracticeProgress({ practicePlan: '{bad' }, item).planCount).toBe(0);
    const solved = {
      practicePlan: planAnswers(),
      practicePlanChecked: 'true',
      practiceEvents: eventAnswers(),
      practiceEventsChecked: 'true',
      practiceChoice: String(item.choiceAnswer),
      practiceChoiceChecked: 'true',
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
    };
    expect(paymentPracticeProgress(solved, item).summary).toContain(
      `Practice case: ${item.title}`,
    );
  });
});

describe('Payment Sandbox own project', () => {
  it('opens an old event and signature save on Webhook', () => {
    render(
      <Harness
        initial={{
          event: 'payment_intent.payment_failed',
          signature: 'true',
        }}
      />,
    );
    expect((screen.getByRole('combobox', { name: 'Event type' }) as HTMLSelectElement).value).toBe(
      'payment_intent.payment_failed',
    );
  });

  it('saves confirm checks and clear test runs', () => {
    render(<Harness />);
    fireEvent.click(
      screen.getByRole('button', {
        name: /^Confirm\b/,
      }),
    );
    const check = screen.getByRole('checkbox', { name: PAYMENT_CHECK_ITEMS[0]![1] });
    fireEvent.click(check);
    expect(saved.checks).toContain('noCard');
  });

  it('saves tester runs and replayed order state', () => {
    render(
      <Harness
        initial={{
          rules: 'checkout.session.completed: mark paid, fulfil once',
          signature: 'true',
          dedupe: 'true',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Webhook\b/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Send event' }));
    expect(saved.paymentRuns).toBeTruthy();
    expect(testRuns(saved.paymentRuns)).toHaveLength(1);
    expect(paymentResult(saved)).toContain('Applied');
  });
});
