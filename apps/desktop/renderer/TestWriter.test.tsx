// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TestWriter, testWriterPracticeProgress } from './TestWriter.js';
import {
  TEST_WRITER_CASES,
  TEST_WRITER_OWN_FIELDS,
  TEST_VERDICTS,
  TEST_DECISIONS,
} from './test-writer-cases.js';
import { testWriterResult, testWriterPrompt } from './test-writer-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <TestWriter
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

const item = TEST_WRITER_CASES[0]!;
const rightTests = JSON.stringify(
  Object.fromEntries(item.tests.map((row) => [row.id, row.verdict])),
);

describe('Test Writer lab and own mode', () => {
  it('uses the case-file lab and keeps only own fields', () => {
    const lab = labFor('test-writer')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(TEST_WRITER_CASES);
    for (const field of TEST_WRITER_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceTests',
      'practiceGap',
      'practiceRun',
      'practiceDecision',
      'practiceTwist',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('reveals test answers only after right or three checks', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: item.tests[0]!.text });
    const wrong = TEST_VERDICTS.find((choice) => choice.id !== item.tests[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tries = 0; tries < 2; tries += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check tests' }));
    expect(within(row).queryByText(item.tests[0]!.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check tests' }));
    expect(within(row).getByText(item.tests[0]!.why, { exact: false })).toBeTruthy();
  });

  it('blocks the gap, run and twist until the prior step is right', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByRole('region', { name: 'Find the missing check' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check tests' }));
    expect(screen.queryByRole('region', { name: 'Find the missing check' })).toBeNull();
    cleanup();

    render(
      <Harness initial={{ labMode: 'practice', labCase: item.id, practiceTests: rightTests }} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check tests' }));
    fireEvent.click(screen.getByRole('radio', { name: item.gaps[item.gapAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check gap' }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(screen.getByRole('region', { name: 'Read the test run' })).toBeTruthy();
  });

  it('keeps the run wrong on a wrong decision and gates the twist', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceTests: rightTests,
          practiceTestsChecked: 'true',
          practiceGap: String(item.gapAnswer),
          practiceGapChecked: 'true',
          practiceRun: JSON.stringify(
            Object.fromEntries(item.run.map((row) => [row.id, row.verdict])),
          ),
        }}
      />,
    );
    const wrong = TEST_DECISIONS.find((choice) => choice.id !== item.decision)!;
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(wrong.label) }));
    fireEvent.click(screen.getByRole('button', { name: 'Check run' }));
    expect(screen.getByText('Look again at your decision')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();

    fireEvent.click(
      screen.getByRole('radio', {
        name: new RegExp(TEST_DECISIONS.find((choice) => choice.id === item.decision)!.label),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check run' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
  });

  it('updates the own stages, kinds, remove and tick indexes', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Feature' }), {
      target: { value: 'The task list shows remaining items.' },
    });
    expect(saved.result).toBe(testWriterResult(saved));

    const rail = screen.getByRole('list', { name: 'Test stages' });
    fireEvent.click(within(rail).getByRole('button', { name: /Edge cases/ }));
    const edge = 'With no tasks, the page shows “No tasks yet”.';
    fireEvent.change(screen.getByRole('textbox', { name: 'New Edge cases check' }), {
      target: { value: edge },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add check' }));
    expect(
      JSON.parse(saved.tests!).some(
        (test: { text: string; kind: string }) => test.text === edge && test.kind === 'edge',
      ),
    ).toBe(true);
    expect(saved.draft).toBe('');

    fireEvent.click(
      within(screen.getByRole('list', { name: 'Test stages' })).getByRole('button', {
        name: /Run them/,
      }),
    );
    fireEvent.click(screen.getByRole('checkbox', { name: `Passes: ${edge}` }));
    expect(screen.getAllByText(/1 of 1 passing/)).toHaveLength(2); // the Run stage and the sheet
  });

  it('opens old saves as normal checks and exports the old format correctly', () => {
    render(
      <Harness
        initial={{
          feature: 'A task list',
          tests: JSON.stringify([{ text: 'With one task, the list shows one item.', done: true }]),
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Test stages' })).getByRole('button', {
        name: /Normal case/,
      }),
    );
    expect(screen.getByText('With one task, the list shows one item.')).toBeTruthy();
    expect(testWriterResult(saved)).toContain('[x] With one task, the list shows one item.');
  });

  it('renders run detail lines and guards malformed saved JSON', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceTests: '{bad',
          practiceGap: 'x',
          practiceRun: '{bad',
          practiceAttempts: 'x',
        }}
      />,
    );
    expect(
      testWriterPracticeProgress({ practiceTests: '{bad', practiceAttempts: 'x' }, item).attempts,
    ).toBe(0);
    expect(screen.getByRole('article', { name: item.tests[0]!.text })).toBeTruthy();
  });

  it('copies the prompt and reports clipboard failure', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(
      <Harness
        initial={{
          feature: 'A task list',
          tests: JSON.stringify([
            { text: 'With no tasks, the page shows “No tasks yet”.', done: false, kind: 'edge' },
          ]),
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Test stages' })).getByRole('button', {
        name: /Run them/,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(testWriterPrompt(saved));
    expect((await screen.findByRole('status')).textContent).toContain('Copied');

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByText('Copy failed: select the text instead')).toBeTruthy();
  });
});

describe('Test Writer practice screen, more rules', () => {
  const opened = (c: (typeof TEST_WRITER_CASES)[number]) => ({
    labMode: 'practice',
    labCase: c.id,
    practiceTests: JSON.stringify(Object.fromEntries(c.tests.map((r) => [r.id, r.verdict]))),
    practiceTestsChecked: 'true',
    practiceGap: String(c.gapAnswer),
    practiceGapChecked: 'true',
  });

  it('gives hints by level: shown at level 1, on request at level 2, none at level 3', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.getByText(`Hint: ${item.hints!.tests!}`)).toBeTruthy();
    cleanup();

    const second = TEST_WRITER_CASES.find((c) => c.tier === 2 && c.hints?.run)!;
    render(<Harness initial={opened(second)} />);
    const run = within(screen.getByRole('region', { name: 'Read the test run' }));
    expect(run.queryByText(`Hint: ${second.hints!.run!}`)).toBeNull();
    fireEvent.click(run.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(run.getByText(`Hint: ${second.hints!.run!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints!)).toEqual(['run']);
    expect(screen.getByText('1 hints used')).toBeTruthy();
    cleanup();

    const third = TEST_WRITER_CASES.find((c) => c.tier === 3 && c.hints)!;
    render(<Harness initial={opened(third)} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('reveals the right decision only after three run checks', () => {
    render(<Harness initial={opened(item)} />);
    const wrong = TEST_DECISIONS.find((choice) => choice.id !== item.decision)!;
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(wrong.label) }));
    fireEvent.click(screen.getByRole('button', { name: 'Check run' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check run' }));
    expect(screen.queryByText(item.decisionWhy, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check run' }));
    expect(screen.getByText(item.decisionWhy, { exact: false })).toBeTruthy();
  });

  it('clears the twist when an earlier answer changes', () => {
    render(<Harness initial={{ ...opened(item), [CASE_FIELDS.twist]: item.id }} />);
    fireEvent.click(
      screen.getByRole('radio', { name: item.gaps[(item.gapAnswer + 1) % item.gaps.length]! }),
    );
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.practiceGapChecked).toBe('');
  });

  it('starts over clearing only practice fields', () => {
    render(
      <Harness
        initial={{ ...opened(item), feature: 'Kept own work', [CASE_FIELDS.twist]: item.id }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    const confirm = screen.queryByRole('button', { name: /Yes|Confirm|Start over/ });
    if (confirm) fireEvent.click(confirm);
    expect(saved.practiceTests).toBe('');
    expect(saved.practiceGap).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.feature).toBe('Kept own work');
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
    expect(debrief.getByText(item.tests[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.gapWhy)).toBeTruthy();
    expect(debrief.getByText(item.decisionWhy)).toBeTruthy();
    expect(debrief.getByText(item.twistWhy)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check tests' })).toBeNull();
  });
});
