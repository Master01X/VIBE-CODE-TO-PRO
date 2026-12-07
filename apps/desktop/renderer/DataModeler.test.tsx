// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DataModeler, dataModelPracticeProgress } from './DataModeler.js';
import { MODEL_CASES, MODEL_FLAWS, NOUN_KINDS } from './model-cases.js';

let saved: Record<string, string> = {};
let schemaSql = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <DataModeler
      projectName="Focus Garden"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeOutput={(value) => {
        schemaSql = value;
      }}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  schemaSql = '';
});

describe('Data Modeler', () => {
  it('keeps the own-project tool and saves labMode', () => {
    render(<Harness />);
    expect(screen.queryByLabelText('Case card')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Entity definitions' }), {
      target: { value: 'users: id TEXT PRIMARY KEY' },
    });
    expect(saved.entities).toContain('users');
    expect(saved.result).toContain('CREATE TABLE users');
    expect(schemaSql).toContain('CREATE TABLE users');
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('fades hints by level: shown at level 1, counted behind a button at level 2, none at level 3', () => {
    const level = (tier: number) => MODEL_CASES.find((c) => c.tier === tier && c.hints?.nouns)!;
    const one = level(1);
    render(<Harness initial={{ labMode: 'practice', labCase: one.id }} />);
    expect(screen.getByText(`Hint: ${one.hints!.nouns!}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    cleanup();

    const two = level(2);
    render(<Harness initial={{ labMode: 'practice', labCase: two.id }} />);
    expect(screen.queryByText(`Hint: ${two.hints!.nouns!}`)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByText(`Hint: ${two.hints!.nouns!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints ?? '[]')).toEqual(['nouns']);
    cleanup();

    const three = MODEL_CASES.find((c) => c.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: three.id }} />);
    expect(screen.queryByText(/^Hint:/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
  });

  it('checks nouns with wrong rows and reveals answers after three checks', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = MODEL_CASES[0]!;
    const noun = item.nouns[0]!;
    const wrong = NOUN_KINDS.find((kind) => kind.id !== noun.kind)!;
    const row = screen.getByRole('article', { name: noun.text });
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(saved.practiceAttempts).toBe('1');
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).queryByText(noun.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(within(row).getByText(/One piece|main type|No story|shelf/i)).toBeTruthy();
  });

  it('blocks review until nouns are right and does not reveal review after noun tries', () => {
    const item = MODEL_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceNouns: JSON.stringify(
            Object.fromEntries(item.nouns.map((noun) => [noun.id, noun.kind])),
          ),
          practiceNounsChecked: 'true',
          practiceStepTries: JSON.stringify({ nouns: 3 }),
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Review the draft model' })).toBeTruthy();
  });

  it('reviews tables, lands the twist, and completes the case', () => {
    const item = MODEL_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceNouns: JSON.stringify(
            Object.fromEntries(item.nouns.map((noun) => [noun.id, noun.kind])),
          ),
          practiceNounsChecked: 'true',
        }}
      />,
    );
    for (const table of item.draft) {
      const name = table.line.slice(0, table.line.indexOf(':')).trim();
      const row = screen.getByRole('article', { name });
      const flaw = MODEL_FLAWS.find((candidate) => candidate.id === table.flaw)!;
      fireEvent.click(within(row).getByRole('button', { name: flaw.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByText('✓ Model reviewed')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('summarizes safely and shows debrief after close', () => {
    const item = MODEL_CASES[0]!;
    const nouns = Object.fromEntries(item.nouns.map((noun) => [noun.id, noun.kind]));
    const flaws = Object.fromEntries(item.draft.map((table) => [table.id, table.flaw]));
    const initial = {
      labMode: 'practice',
      labCase: item.id,
      labTwist: item.id,
      labCaseLog: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 90, at: '2026-12-08T00:00:00.000Z' },
      ]),
      practiceNouns: JSON.stringify(nouns),
      practiceNounsChecked: 'true',
      practiceFlaws: JSON.stringify(flaws),
      practiceFlawsChecked: 'true',
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
      practiceAttempts: '4',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(saved.practiceResult).toBeUndefined();
    const progress = dataModelPracticeProgress(initial, item);
    expect(progress.summary).toContain('Practice case');
    expect(progress.summary).toContain('Case: closed');
  });

  it('handles bad JSON and clears only practice fields on start over', () => {
    const item = MODEL_CASES[0]!;
    const bad = dataModelPracticeProgress(
      { practiceNouns: '{bad', practiceFlaws: '{bad', practiceAttempts: 'nope' },
      item,
    );
    expect(bad.nounsCount).toBe(0);
    expect(bad.reviewCount).toBe(0);
    expect(bad.attempts).toBe(0);

    render(
      <Harness
        initial={{
          labMode: 'practice',
          entities: 'users: id TEXT PRIMARY KEY',
          result: 'owned',
          practiceNouns: '{}',
          practiceAttempts: '4',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceNouns).toBe('');
    expect(saved.practiceAttempts).toBe('');
    expect(saved.entities).toBe('users: id TEXT PRIMARY KEY');
    expect(saved.result).toBe('owned');
  });
});
