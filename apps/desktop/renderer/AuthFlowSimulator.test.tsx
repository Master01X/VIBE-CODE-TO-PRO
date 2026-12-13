// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthFlowSimulator, authPracticeProgress } from './AuthFlowSimulator.js';
import { AUTH_CASES, AUTH_OWN_FIELDS, FIELD_VERDICTS } from './auth-cases.js';
import { authResult } from './auth-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <LabSlotsProvider value={{ side: null, float: null }}>
      <AuthFlowSimulator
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

const item = AUTH_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));

describe('Auth Flow Simulator lab', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('auth-flow-simulator')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(AUTH_CASES);
    for (const field of AUTH_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceFields',
      'practiceFlow',
      'practiceAccess',
      'practiceKind',
      'practiceTwist',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('saves the mode and practice fields reveal per step', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Auth stages' })).toBeNull();

    const row = screen.getByRole('article', { name: 'Field 1' });
    const wrong = FIELD_VERDICTS.find((choice) => choice.id !== item.fields[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(within(row).getByText('Look again…')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(within(row).queryByText((text) => text.includes(item.fields[0]!.why))).toBeTruthy();
  });

  it('opens later steps only after the previous step is right', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceFields: answers(item.fields),
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check fields' }));
    expect(screen.getByText('✓ Fields judged')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Judge the flow steps' })).toBeTruthy();
  });

  it('twist stays only for this case and kind right; earlier choices clear it', () => {
    const initial = {
      labMode: 'practice',
      labCase: item.id,
      practiceFields: answers(item.fields),
      practiceFieldsChecked: 'true',
      practiceFlow: answers(item.flow),
      practiceFlowChecked: 'true',
      practiceAccess: answers(item.access),
      practiceAccessChecked: 'true',
      practiceKind: String(item.kindAnswer),
      practiceKindChecked: 'true',
      [CASE_FIELDS.twist]: item.id,
    };
    render(<Harness initial={initial} />);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    const row = screen.getByRole('article', { name: 'Field 1' });
    const other = FIELD_VERDICTS.find((choice) => choice.id !== item.fields[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: other.label }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
  });

  it('own editor saves fields and result, and confirm supports old saves', () => {
    render(<Harness />);
    const app = screen.getByRole('textbox', { name: 'App and purpose' });
    fireEvent.change(app, { target: { value: 'Study Timer: plan a reading list' } });
    expect(saved.app).toBe('Study Timer: plan a reading list');
    expect(saved.result).toBe(authResult(saved));

    cleanup();
    render(<Harness initial={{ flow: 'Login', checks: '["provider","isolation"]' }} />);
    expect(screen.getByRole('list', { name: 'Auth stages' })).toBeTruthy();
  });

  it('exports the practice summary from NEXT saved values', () => {
    const savedValues = {
      practiceFields: answers(item.fields),
      practiceFieldsChecked: 'true',
      practiceFlow: answers(item.flow),
      practiceFlowChecked: 'true',
    };
    expect(authPracticeProgress(savedValues, item).summary).toContain('Practice case');
  });
});
