// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BuildLoopTracker, buildLoopPracticeProgress } from './BuildLoopTracker.js';
import { buildLoopResult } from './build-loop-own-checks.js';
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
const rightPlan = JSON.stringify(Object.fromEntries(item.plan.map((row) => [row.id, row.verdict])));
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
    const evidence = within(screen.getByRole('region', { name: 'Judge the evidence' }));
    const note = evidence.getByText('How to read this').closest('details')!;
    expect(note.open).toBe(false);
    expect(within(note).getByText('$ npm run dev')).toBeTruthy();
    const evidenceRow = item.evidence[0]!;
    const row = screen.getByRole('article', { name: evidenceRow.text });
    const right = EVIDENCE_VERDICTS.find((verdict) => verdict.id === evidenceRow.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: right.label }));
    for (const evidence of item.evidence.slice(1)) {
      const evidenceArticle = screen.getByRole('article', { name: evidence.text });
      const verdict = EVIDENCE_VERDICTS.find((candidate) => candidate.id === evidence.verdict)!;
      fireEvent.click(within(evidenceArticle).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(
      screen.getByRole('radio', {
        name: new RegExp(LOOP_MOVES.find((move) => move.id !== item.move)!.label),
      }),
    );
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
    const pre = [...document.querySelectorAll<HTMLElement>('.build-loop-evidence-pre')].find(
      (element) => element.textContent?.includes('diff --git'),
    );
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
    expect(saved.result).toBe(buildLoopResult(saved));
    expect(saved.result).toContain('Loop log:\nRun it: $ npm test');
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

  const evidenceDone = {
    labMode: 'practice',
    labCase: item.id,
    practicePlan: rightPlan,
    practicePlanChecked: 'true',
    practiceEvidence: rightEvidence,
    practiceMove: item.move,
  };

  it('starts the twist only when every row and the move are right, and keeps it while ruling', () => {
    render(
      <Harness
        initial={{ ...evidenceDone, practiceMove: LOOP_MOVES.find((m) => m.id !== item.move)!.id }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check evidence' }));
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
    expect(screen.queryByText(item.moveWhy)).toBeNull();
    fireEvent.click(
      screen.getByRole('radio', {
        name: new RegExp(LOOP_MOVES.find((m) => m.id === item.move)!.label),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check evidence' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByText('✓ Evidence judged')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check evidence' })).toBeNull();
    expect(screen.getByText(item.moveWhy, { exact: false })).toBeTruthy();
    // The twist text belongs to the lab frame's banner, not the tool.
    expect(screen.queryByText(item.twist)).toBeNull();

    const wrong = item.twistOptions.findIndex((_, index) => index !== item.twistAnswer);
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[wrong]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.queryByText(item.twistWhy, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
    expect(screen.getByText(item.twistWhy, { exact: false })).toBeTruthy();
  });

  it('three tries at the plan reveal no evidence answer', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check plan' }));
    for (const row of item.evidence)
      expect(screen.queryByText(row.why, { exact: false })).toBeNull();
    expect(screen.queryByText(item.moveWhy, { exact: false })).toBeNull();
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
  });

  it('shows hints by level and survives damaged saved data', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practicePlan: '{bad',
          practiceEvidence: '[',
          practiceHints: 'nope',
          practiceAttempts: 'x',
        }}
      />,
    );
    expect(screen.getByText(`Hint: ${item.hints!.plan!}`)).toBeTruthy();
    expect(buildLoopPracticeProgress(saved, item).attempts).toBe(0);
    cleanup();

    const tierTwo = BUILD_LOOP_CASES.find((c) => c.tier === 2 && c.hints?.plan)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierTwo.id }} />);
    expect(screen.queryByText(`Hint: ${tierTwo.hints!.plan!}`)).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(saved.practiceHints).toBe(JSON.stringify(['plan']));
    expect(screen.getByText(`Hint: ${tierTwo.hints!.plan!}`)).toBeTruthy();
    cleanup();

    const tierThree = BUILD_LOOP_CASES.find((c) => c.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierThree.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('debriefs a closed case with the evidence lines, and Start over clears only practice', () => {
    render(
      <Harness
        initial={{
          ...evidenceDone,
          practiceEvidenceChecked: 'true',
          practiceTwist: String(item.twistAnswer),
          practiceTwistChecked: 'true',
          [CASE_FIELDS.twist]: item.id,
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-10T00:00:00.000Z' },
          ]),
          'step-1': 'Own slice',
          result: 'Own result',
        }}
      />,
    );
    const debrief = screen.getByRole('region', { name: 'Case debrief' });
    expect(within(debrief).getByText(item.twistWhy)).toBeTruthy();
    expect(within(debrief).getByText(item.moveWhy)).toBeTruthy();
    const diffRow = item.evidence.find((row) => row.kind === 'diff')!;
    expect(debrief.textContent).toContain(diffRow.detail[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    for (const field of [
      'practicePlan',
      'practiceEvidence',
      'practiceMove',
      'practiceTwist',
      'practiceStepTries',
    ])
      expect(saved[field], field).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved['step-1']).toBe('Own slice');
    expect(saved.result).toBe('Own result');
  });

  it('ticks steps, warns when out of order, edits the note and guards keys', () => {
    render(<Harness />);
    const rail = within(screen.getByRole('list', { name: 'Loop steps' }));
    fireEvent.click(rail.getByRole('button', { name: /Commit/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'I have done this step' }));
    expect(saved.completed).toBe('[6]');
    expect(saved.result).toBe(buildLoopResult(saved));
    expect(screen.getByText(/An earlier step is not ticked/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /7 Commit/ }).textContent).toContain('Done');

    fireEvent.click(rail.getByRole('button', { name: /Repeat/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Repeat notes' }), {
      target: { value: 'Next: sort snacks by name.' },
    });
    expect(saved.note).toBe('Next: sort snacks by name.');

    fireEvent.click(rail.getByRole('button', { name: /Run it/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Run it notes' }), {
      target: { value: `Expected 200 with ${['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-')}` },
    });
    expect(screen.getByText(/Replace it with a placeholder/)).toBeTruthy();
    expect(saved['step-4']).toContain('Expected 200');
  });

  it('keeps Finish disabled until Commit is done, then shows the next loop and what was planned', () => {
    render(
      <Harness
        initial={{
          'step-7': 'Add empty-state message',
          completed: '[0,1]',
          note: 'Sort snacks by name.\nMore.',
        }}
      />,
    );
    const rail = within(screen.getByRole('list', { name: 'Loop steps' }));
    fireEvent.click(rail.getByRole('button', { name: /Commit/ }));
    expect(
      (screen.getByRole('button', { name: 'Finish this loop' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText('Tick Commit and write your checkpoint message first.')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'I have done this step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish this loop' }));
    expect(screen.getByText('Loop 2')).toBeTruthy();
    expect(screen.getByText(/1\. Add empty-state message/)).toBeTruthy();
    expect(screen.getByText('Planned next: Sort snacks by name.')).toBeTruthy();
    expect(saved.note).toBe('');
  });

  it('does not repeat case brief text and summarizes the screen state', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByText(item.brief)).toBeNull();
    expect(screen.queryByText(item.title)).toBeNull();
    expect(
      buildLoopPracticeProgress({ practicePlan: '{}', practiceAttempts: '2' }, item).summary,
    ).toContain('Attempts: 2');
  });
});
