// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BuildLoopTracker,
  buildLoopPracticeProgress,
} from './BuildLoopTracker.js';
import {
  BUILD_LOOP_CASES,
  BUILD_LOOP_OWN_FIELDS,
  PLAN_VERDICTS,
  EVIDENCE_VERDICTS,
  LOOP_MOVES,
} from './build-loop-cases.js';
import { CASE_FIELDS } from './lab-engine.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <BuildLoopTracker
      projectName="Snack Shelf"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = BUILD_LOOP_CASES[0]!;
const rightPlan = JSON.stringify(
  Object.fromEntries(item.plan.map((row) => [row.id, row.verdict])),
);
const rightEvidence = JSON.stringify(
  Object.fromEntries(item.evidence.map((row) => [row.id, row.verdict])),
);

describe('Build Loop Tracker lab and own mode', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('build-loop-tracker')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(BUILD_LOOP_CASES);
    for (const field of BUILD_LOOP_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of ['practicePlan', 'practiceEvidence', 'practiceMove', 'practiceTwist'])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('saves mode and hides the own rail in practice mode', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Loop steps' })).toBeNull();
  });

  it('reveals plan answers only after right or three plan checks', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const plan = item.plan[0]!;
    const row = screen.getByRole('article', { name: plan.text });
    const wrong = PLAN_VERDICTS.find((verdict) => verdict.id !== plan.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 2; tryNumber += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(within(row).queryByText(plan.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    expect(within(row).getByText(plan.why, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Judge the evidence' })).toBeNull();
  });

  it('gates evidence behind the plan and checks the move with the evidence', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practicePlan: rightPlan,
          practicePlanChecked: 'true',
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Judge the evidence' })).toBeTruthy();
    const evidenceRow = item.evidence[0]!;
    const row = screen.getByRole('article', { name: evidenceRow.text });
    const right = EVIDENCE_VERDICTS.find((verdict) => verdict.id === evidenceRow.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: right.label }));
    for (const evidence of item.evidence.slice(1)) {
      const evidenceArticle = screen.getByRole('article', { name: evidence.text });
      const verdict = EVIDENCE_VERDICTS.find((candidate) => candidate.id === evidence.verdict)!;
      fireEvent.click(within(evidenceArticle).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(LOOP_MOVES.find((move) => move.id !== item.move)!.label) }));
    fireEvent.click(screen.getByRole('button', { name: 'Check evidence' }));
    expect(screen.getByText('Look again at your move')).toBeTruthy();
  });

  it('clears the twist when choices change and shows evidence output safely', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practicePlan: rightPlan,
          practicePlanChecked: 'true',
          practiceEvidence: rightEvidence,
          practiceEvidenceChecked: 'true',
          practiceMove: item.move,
          labTwist: item.id,
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    const pre = [...document.querySelectorAll<HTMLElement>('.build-loop-evidence-pre')]
      .find((element) => element.textContent?.includes('diff --git'));
    expect(pre?.textContent).toContain('diff --git');
    expect(pre?.textContent).toContain('+');
    const plan = item.plan[0]!;
    const wrong = PLAN_VERDICTS.find((verdict) => verdict.id !== plan.verdict)!;
    fireEvent.click(
      within(screen.getByRole('article', { name: plan.text })).getByRole('button', {
        name: wrong.label,
      }),
    );
    expect(saved.labTwist).toBe('');
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
  });

  it('runs the own rail, saves run text and switches stages', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Loop steps' });
    expect(within(rail).getByRole('button', { name: /Run it/ })).toBeTruthy();
    fireEvent.click(within(rail).getByRole('button', { name: /Run it/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Run it notes' }), {
      target: { value: '$ npm test\n(browser) the empty state showed' },
    });
    expect(saved['step-4']).toContain('$ npm test');
  });

  it('keeps a finished loop in history and clears current steps', () => {
    const commit = 'Add empty-state message to the snack list';
    render(
      <Harness
        initial={{
          labMode: 'own',
          'step-1': 'Show an empty-state message.',
          'step-7': commit,
          completed: '[0,1,2,3,4,5,6]',
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Loop steps' })).getByRole('button', {
        name: /Commit/,
      }),
    );
    const finish = screen.getByRole('button', { name: 'Finish this loop' });
    expect((finish as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(finish);
    expect(saved.completed).toBe('[]');
    expect(JSON.parse(saved.loops ?? '[]').length).toBe(1);
    expect(saved.result).toContain('Earlier loops:');
  });

  it('does not repeat case brief text and summarizes the screen state', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByText(item.brief)).toBeNull();
    expect(screen.queryByText(item.title)).toBeNull();
    expect(buildLoopPracticeProgress({ practicePlan: '{}', practiceAttempts: '2' }, item).summary)
      .toContain('Attempts: 2');
  });
});
