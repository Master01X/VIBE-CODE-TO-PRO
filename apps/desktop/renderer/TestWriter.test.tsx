// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TestWriter, testWriterPracticeProgress } from './TestWriter.js';
import {
  TEST_WRITER_CASES,
  TEST_WRITER_OWN_FIELDS,
  TEST_VERDICTS,
  RUN_VERDICTS,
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
