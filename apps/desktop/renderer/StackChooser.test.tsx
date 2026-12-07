// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StackChooser, stackChooserPracticeProgress } from './StackChooser.js';
import {
  CHOOSER_CASES,
  CHOOSER_CATEGORIES,
  NOTE_LABELS,
  CHOICE_VERDICTS,
} from './chooser-cases.js';

let saved: Record<string, string> = {};
let architecture = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <StackChooser
      projectName="Focus Garden"
      productSummary="A plant care product."
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeOutput={(value) => {
        architecture = value;
      }}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  architecture = '';
});

describe('Stack Chooser', () => {
  it('keeps own mode, saves labMode, and builds architecture', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Frontend choice' }), {
      target: { value: 'React' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Why Frontend' }), {
      target: { value: 'Reusable screens.' },
    });
    expect(saved['choice-frontend']).toBe('React');
    expect(saved.result).toContain('React');
    expect(architecture).toContain('Reusable screens.');
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('checks notes, keeps wrong rows visible, and reveals answers only after right or three checks', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = CHOOSER_CASES[0]!;
    const note = item.notes[0]!;
    const wrong = NOTE_LABELS.find((label) => label.id !== note.label)!;
    const row = screen.getByRole('article', { name: note.text });
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    }
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(note.why, { exact: false })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('3');
  });

  it('blocks and completes review after notes are right', () => {
    const item = CHOOSER_CASES[0]!;
    const notes = Object.fromEntries(item.notes.map((note) => [note.id, note.label]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceNotes: JSON.stringify(notes),
          practiceNotesChecked: 'true',
          practiceStepTries: JSON.stringify({ notes: 1 }),
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Review the drafted stack' })).toBeTruthy();
    for (const line of item.draft) {
      const category = CHOOSER_CATEGORIES.find((candidate) => candidate.id === line.category)!;
      const row = screen.getByRole('article', { name: category.label });
      const verdict = CHOICE_VERDICTS.find((candidate) => candidate.id === line.verdict)!;
      fireEvent.click(within(row).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByText('✓ Stack reviewed')).toBeTruthy();
  });

  it('runs the twist only after review and completes it', () => {
    const item = CHOOSER_CASES[0]!;
    const notes = Object.fromEntries(item.notes.map((note) => [note.id, note.label]));
    const verdicts = Object.fromEntries(item.draft.map((line) => [line.category, line.verdict]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          labTwist: item.id,
          practiceNotes: JSON.stringify(notes),
          practiceNotesChecked: 'true',
          practiceVerdicts: JSON.stringify(verdicts),
          practiceVerdictsChecked: 'true',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('fades hints by tier', () => {
    const levelOne = CHOOSER_CASES.find(
      (caseItem) => caseItem.tier === 1 && caseItem.hints?.notes,
    )!;
    render(<Harness initial={{ labMode: 'practice', labCase: levelOne!.id }} />);
    expect(screen.getByText(`Hint: ${levelOne!.hints!.notes}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    cleanup();

    const levelTwo = CHOOSER_CASES.find(
      (caseItem) => caseItem.tier === 2 && caseItem.hints?.notes,
    )!;
    render(<Harness initial={{ labMode: 'practice', labCase: levelTwo!.id }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByText(`Hint: ${levelTwo!.hints!.notes}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints ?? '[]')).toEqual(['notes']);
    cleanup();

    const levelThree = CHOOSER_CASES.find((caseItem) => caseItem.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: levelThree!.id }} />);
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('summarizes safely, shows debrief after close, and clears only practice fields', () => {
    const item = CHOOSER_CASES[0]!;
    const notes = Object.fromEntries(item.notes.map((note) => [note.id, note.label]));
    const verdicts = Object.fromEntries(item.draft.map((line) => [line.category, line.verdict]));
    const initial = {
      labMode: 'practice',
      labCase: item.id,
      labTwist: item.id,
      labCaseLog: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-08T00:00:00.000Z' },
      ]),
      practiceNotes: JSON.stringify(notes),
      practiceNotesChecked: 'true',
      practiceVerdicts: JSON.stringify(verdicts),
      practiceVerdictsChecked: 'true',
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
      practiceAttempts: '4',
      'choice-frontend': 'React',
      result: 'owned',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(stackChooserPracticeProgress(initial, item).summary).toContain('Case: closed');

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceNotes).toBe('');
    expect(saved.practiceAttempts).toBe('');
    expect(saved['choice-frontend']).toBe('React');
    expect(saved.result).toBe('owned');

    const bad = stackChooserPracticeProgress(
      { practiceNotes: '{bad', practiceVerdicts: '[]', practiceAttempts: 'nope' },
      item,
    );
    expect(bad.notesCount).toBe(0);
    expect(bad.reviewCount).toBe(0);
    expect(bad.attempts).toBe(0);
  });
});
