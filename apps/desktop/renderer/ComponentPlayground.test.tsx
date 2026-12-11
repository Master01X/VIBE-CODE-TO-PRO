// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ComponentPlayground, componentPracticeProgress } from './ComponentPlayground.js';
import {
  COMPONENT_CASES,
  COMPONENT_OWN_FIELDS,
  FEEDBACK_VERDICTS,
  SPLIT_VERDICTS,
  TRACE_VERDICTS,
  type ComponentCase,
} from './component-cases.js';
import { COMPONENT_STAGES, componentResult, stateLine } from './component-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <ComponentPlayground
      projectName="Study Timer"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = COMPONENT_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));
/** A practice session with every step before `upTo` already right. */
const solvedUpTo = (c: ComponentCase, upTo: 'trace' | 'owner' | 'feedback' | 'twist') => {
  const session: Record<string, string> = {
    labMode: 'practice',
    labCase: c.id,
    practiceSplit: answers(c.split),
    practiceSplitChecked: 'true',
  };
  if (upTo === 'trace') return session;
  Object.assign(session, { practiceTrace: answers(c.trace), practiceTraceChecked: 'true' });
  if (upTo === 'owner') return session;
  Object.assign(session, { practiceOwner: String(c.ownerAnswer), practiceOwnerChecked: 'true' });
  if (upTo === 'feedback') return session;
  return {
    ...session,
    practiceFeedback: answers(c.feedback),
    practiceFeedbackChecked: 'true',
    [CASE_FIELDS.twist]: c.id,
  };
};
const stage = (label: RegExp) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Component stages' })).getByRole('button', {
      name: label,
    }),
  );

describe('Component Playground lab', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('component-playground')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(COMPONENT_CASES);
    for (const field of COMPONENT_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceSplit',
      'practiceTrace',
      'practiceOwner',
      'practiceFeedback',
      'practiceTwist',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('saves the mode toggle, and practice shows no stage rail', () => {
    render(<Harness />);
    expect(screen.getByRole('list', { name: 'Component stages' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Component stages' })).toBeNull();
  });
});

describe('Component Playground practice', () => {
  it('shows the case once: no repeated title or brief, the sketch in a pre', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByText(item.title, { exact: false })).toBeNull();
    expect(screen.queryByText(item.brief)).toBeNull();
    expect(screen.queryByText(item.twist)).toBeNull();
    const card = screen.getByRole('region', { name: 'Case card' });
    expect(card.querySelector('pre')!.textContent).toBe(item.sketch.join('\n'));
  });

  it('reveals a split answer after right or three checks, and never a later step', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: item.split[0]!.text });
    const wrong = SPLIT_VERDICTS.find((choice) => choice.id !== item.split[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    expect(within(row).getByText('Look again…')).toBeTruthy();
    expect(within(row).queryByText(item.split[0]!.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    expect(within(row).getByText(item.split[0]!.why, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Trace data and events' })).toBeNull();
    expect(screen.queryByText(item.trace[0]!.why, { exact: false })).toBeNull();
    expect(screen.queryByText(item.ownerWhy, { exact: false })).toBeNull();
  });

  it('opens each step only when the one before is right', () => {
    render(
      <Harness
        initial={{ labMode: 'practice', labCase: item.id, practiceSplit: answers(item.split) }}
      />,
    );
    expect(screen.queryByRole('region', { name: 'Trace data and events' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    expect(screen.getByText('✓ Screen split')).toBeTruthy();

    for (const row of item.trace) {
      const article = screen.getByRole('article', { name: row.text });
      const right = TRACE_VERDICTS.find((choice) => choice.id === row.verdict)!;
      fireEvent.click(within(article).getByRole('button', { name: right.label }));
    }
    expect(screen.queryByRole('region', { name: 'Who owns the data' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check trace' }));
    expect(screen.getByText('✓ Data traced')).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: item.owners[item.ownerAnswer]! }));
    expect(screen.queryByRole('region', { name: 'Judge what each state shows' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check owner' }));
    expect(screen.getByText(item.ownerWhy)).toBeTruthy();

    const states = screen.getByRole('region', { name: 'Judge what each state shows' });
    const rows = within(states).getAllByRole('article');
    item.feedback.forEach((row, index) => {
      const right = FEEDBACK_VERDICTS.find((choice) => choice.id === row.verdict)!;
      fireEvent.click(within(rows[index]!).getByRole('button', { name: right.label }));
    });
    expect(saved[CASE_FIELDS.twist]).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Check states' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    expect(saved.practiceResult).toBe(componentPracticeProgress(saved, item).summary);
  });

  it('keeps the owner step wrong and its reason hidden until three checks', () => {
    const wrong = (item.ownerAnswer + 1) % item.owners.length;
    render(<Harness initial={{ ...solvedUpTo(item, 'owner'), practiceOwner: String(wrong) }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check owner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check owner' }));
    expect(screen.queryByText(item.ownerWhy)).toBeNull();
    expect(screen.queryByRole('region', { name: 'Judge what each state shows' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check owner' }));
    expect(screen.getByText(item.ownerWhy)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Judge what each state shows' })).toBeNull();
  });

  it('does not open the twist from a stale marker while the states are not right', () => {
    render(<Harness initial={{ ...solvedUpTo(item, 'feedback'), [CASE_FIELDS.twist]: item.id }} />);
    expect(screen.getByRole('region', { name: 'Judge what each state shows' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
  });

  it('keeps the twist while ruling, completes the case, and clears it on an earlier change', () => {
    render(<Harness initial={solvedUpTo(item, 'twist')} />);
    const twist = within(screen.getByRole('region', { name: 'Twist' }));
    const wrong = (item.twistAnswer + 1) % item.twistOptions.length;
    fireEvent.click(twist.getByRole('radio', { name: item.twistOptions[wrong]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(twist.getByText('Look again…')).toBeTruthy();
    expect(twist.queryByText(item.twistWhy)).toBeNull();
    fireEvent.click(twist.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toMatch(/Case complete/);
    expect(screen.queryByRole('button', { name: 'Check ruling' })).toBeNull();

    const row = screen.getByRole('article', { name: item.split[0]!.text });
    const other = SPLIT_VERDICTS.find((choice) => choice.id !== item.split[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: other.label }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.practiceSplitChecked).toBe('');
  });

  it('gives hints by level: shown at 1, on request and counted at 2, none at 3', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.getByText(`Hint: ${item.hints!.split!}`)).toBeTruthy();
    cleanup();

    const second = COMPONENT_CASES.find((c) => c.tier === 2 && c.hints?.split)!;
    render(<Harness initial={{ labMode: 'practice', labCase: second.id }} />);
    const split = within(screen.getByRole('region', { name: 'Split the screen' }));
    expect(split.queryByText(`Hint: ${second.hints!.split!}`)).toBeNull();
    fireEvent.click(split.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(split.getByText(`Hint: ${second.hints!.split!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints!)).toEqual(['split']);
    expect(screen.getByText('1 hints used')).toBeTruthy();
    cleanup();

    const third = COMPONENT_CASES.find((c) => c.tier === 3 && c.hints?.owner)!;
    render(<Harness initial={solvedUpTo(third, 'owner')} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('starts over clearing only practice fields, and survives bad saved data', () => {
    render(
      <Harness
        initial={{
          ...solvedUpTo(item, 'twist'),
          screen: 'Kept own work',
          practiceHints: 'nope',
          practiceAttempts: 'x',
        }}
      />,
    );
    expect(screen.getByText('0 attempts')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    const confirm = screen.queryAllByRole('button', { name: /Yes|Confirm|Start over/ }).at(-1);
    if (confirm) fireEvent.click(confirm);
    expect(saved.practiceSplit).toBe('');
    expect(saved.practiceFeedback).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.screen).toBe('Kept own work');
    expect(componentPracticeProgress({ practiceSplit: '{bad' }, item).splitCount).toBe(0);
  });

  it('puts the progress pane in the lab side slot when there is one', () => {
    const slot = document.createElement('div');
    document.body.append(slot);
    render(
      <LabSlotsProvider value={{ side: slot, float: null }}>
        <Harness initial={{ labMode: 'practice', labCase: item.id }} />
      </LabSlotsProvider>,
    );
    expect(slot.querySelector('[aria-label="Practice progress"]')).not.toBeNull();
    slot.remove();
  });

  it('debriefs a closed case with every answer and no check buttons', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-11T00:00:00.000Z' },
          ]),
        }}
      />,
    );
    const debrief = within(screen.getByRole('region', { name: 'Case debrief' }));
    expect(debrief.getByText(item.split[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.trace[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.ownerWhy)).toBeTruthy();
    expect(debrief.getByText(item.feedback[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.twistWhy)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check split' })).toBeNull();
  });
});

describe('Component Playground own plan', () => {
  it('has seven stages; each saves its field and rebuilds the export', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Component stages' });
    expect(within(rail).getAllByRole('button')).toHaveLength(7);
    for (const item of COMPONENT_STAGES) {
      stage(new RegExp(item.label));
      fireEvent.change(screen.getByRole('textbox', { name: item.label }), {
        target: { value: `${item.label} line` },
      });
      expect(saved[item.id === 'states' ? 'stateNotes' : item.id]).toBe(`${item.label} line`);
      expect(saved.result).toBe(componentResult(saved));
    }
  });

  it('previews the learner’s own line for each state and width, and counts pairs', () => {
    render(
      <Harness
        initial={{
          components: 'RecipeList: the list\nRecipeCard: one recipe (repeated)',
          stateNotes: 'Loaded: three recipe cards\nError: Could not load recipes. Try again.',
        }}
      />,
    );
    stage(/States/);
    fireEvent.click(screen.getByRole('button', { name: 'RecipeCard' }));
    expect(saved.name).toBe('RecipeCard');
    expect(
      within(screen.getByRole('article', { name: 'RecipeCard preview, Loaded, 390 px' })).getByText(
        'three recipe cards',
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Error' }));
    fireEvent.click(screen.getByRole('button', { name: '1280 px' }));
    const frame = screen.getByRole('article', { name: 'RecipeCard preview, Error, 1280 px' });
    expect(within(frame).getByText(stateLine(saved, 'Error'))).toBeTruthy();
    expect(JSON.parse(saved.previewed!)).toEqual(['Error@390', 'Error@1280']);
    expect(saved.result).toBe(componentResult(saved));
    expect(screen.getByText('Previewed 2 of 8')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Empty' }));
    expect(screen.getByText('Write what Empty shows above')).toBeTruthy();
  });

  it('opens a save from the earlier tool on its States stage and rebuilds the export', () => {
    render(<Harness initial={{ name: 'HabitCard', state: 'Error', viewport: '1280' }} />);
    expect(screen.getByRole('article', { name: 'HabitCard preview, Error, 1280 px' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Error' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '390 px' }));
    expect(saved.viewport).toBe('390');
    expect(saved.result).toBe(componentResult(saved));
  });

  it('warns about a secret-like key once, and switches stages from the sheet', () => {
    render(<Harness initial={{ form: ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-') }} />);
    stage(/Read first/);
    expect(screen.getAllByText(/looks like an API key/).length).toBeGreaterThan(0);
    const sheetButton = screen
      .getAllByRole('button', { name: /^Data and events/ })
      .find((button) => button.classList.contains('own-flow-sheet-section'))!;
    fireEvent.click(sheetButton);
    expect(screen.getByRole('textbox', { name: 'Data and events' })).toBeTruthy();
  });
});
