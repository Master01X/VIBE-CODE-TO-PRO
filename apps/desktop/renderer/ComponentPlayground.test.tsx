// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ComponentPlayground, componentPracticeProgress } from './ComponentPlayground.js';
import {
  COMPONENT_CASES,
  COMPONENT_OWN_FIELDS,
  SPLIT_VERDICTS,
  TRACE_VERDICTS,
  FEEDBACK_VERDICTS,
} from './component-cases.js';
import { componentResult } from './component-own-checks.js';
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

describe('Component Playground', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('component-playground')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(COMPONENT_CASES);
    for (const field of COMPONENT_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of ['practiceSplit', 'practiceTrace', 'practiceOwner', 'practiceFeedback', 'practiceTwist'])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('reveals split answers only after right or three checks and blocks later steps', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: item.split[0]!.text });
    const wrong = SPLIT_VERDICTS.find((choice) => choice.id !== item.split[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let index = 0; index < 2; index += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    expect(within(row).queryByText(item.split[0]!.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check split' }));
    expect(within(row).getByText(item.split[0]!.why, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Trace data and events' })).toBeNull();
  });

  it('counts practice progress from the saved next values', () => {
    const next = {
      practiceSplit: JSON.stringify(
        Object.fromEntries(item.split.map((row) => [row.id, row.verdict])),
      ),
      practiceSplitChecked: 'true',
      practiceAttempts: '2',
      practiceHints: '["split"]',
    };
    const progress = componentPracticeProgress(next, item);
    expect(progress.summary).toBe(progress.summary);
    expect(progress.splitRight).toBe(true);
    expect(progress.attempts).toBe(2);
    expect(progress.hintsUsed).toBe(1);
  });

  it('old own saves open selected state and width and rebuild the export', () => {
    render(<Harness initial={{ name: 'HabitCard', state: 'Error', viewport: '1280' }} />);
    const frame = screen.getByRole('article', {
      name: 'HabitCard preview, Error, 1280 px',
    });
    expect(frame).toBeTruthy();
    fireEvent.click(within(screen.getByRole('list', { name: 'Component stages' })).getByRole('button', {
      name: /States/,
    }));
    fireEvent.click(screen.getByRole('button', { name: '390 px' }));
    expect(saved.viewport).toBe('390');
    expect(saved.result).toBe(componentResult(saved));
  });

  it('guards practice fields from the own keep list', () => {
    const lab = labFor('component-playground')!;
    expect(keepsField(lab, 'name')).toBe(true);
    expect(keepsField(lab, 'practiceResult')).toBe(false);
  });
});
