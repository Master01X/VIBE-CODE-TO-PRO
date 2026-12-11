// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HandoffNotes, handoffPracticeProgress } from './HandoffNotes.js';
import { HANDOFF_CASES, FACT_SECTIONS, HANDOFF_OWN_FIELDS } from './handoff-cases.js';
import {
  handoffFlow,
  handoffFromLoop,
  handoffPrompt,
  handoffResult,
} from './handoff-own-checks.js';
import { CASE_FIELDS, REVEAL_AFTER_TRIES, countStepTry } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { keepsField } from './spec-pack-labs.js';

afterEach(cleanup);

let saved: Record<string, string> = {};

/** Renders the tool with a session that updates like the real Spec Pack, and a spy. */
const renderOwn = (initial: Record<string, string> = {}, loop: Record<string, string> = {}) => {
  const onChangeField = vi.fn();
  const Harness = () => {
    const [session, setSession] = useState<Record<string, string>>(initial);
    saved = session;
    return (
      <HandoffNotes
        projectName="Focus Garden"
        session={session}
        loop={loop}
        onChangeField={(field, value) => {
          onChangeField(field, value);
          setSession((current) => ({ ...current, [field]: value }));
        }}
      />
    );
  };
  const view = render(<Harness />);
  return { ...view, onChangeField };
};

describe('HandoffNotes', () => {
  it('saves the mode toggle and hides the own rail in practice mode', () => {
    const { onChangeField } = renderOwn();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(onChangeField).toHaveBeenCalledWith(LAB_MODE_FIELD, 'practice');
    expect(screen.queryByRole('list', { name: 'Handoff stages' })).toBeNull();
    expect(screen.getByText(/Project:/)).toBeTruthy();
  });

  it('keeps own fields and exports an em dash for an old save without state', () => {
    expect(HANDOFF_OWN_FIELDS).toEqual(
      expect.arrayContaining([
        'done',
        'state',
        'decisions',
        'next',
        'issues',
        'doNotTouch',
        'result',
      ]),
    );
    expect(keepsField({ keepFields: HANDOFF_OWN_FIELDS }, 'done')).toBe(true);
    expect(keepsField({ keepFields: HANDOFF_OWN_FIELDS }, 'practiceFacts')).toBe(false);
    expect(handoffResult({ done: 'Done' })).toContain('## Current state\n—');
  });

  it('shows six stages and saves every stage plus the result', () => {
    const { onChangeField } = renderOwn();
    const rail = screen.getByRole('list', { name: 'Handoff stages' });
    expect(within(rail).getAllByRole('button')).toHaveLength(6);

    for (const [label, value, field] of [
      ['Completed work', 'Committed the list', 'done'],
      ['Current state', 'Tests pass; browser works', 'state'],
      ['Decisions', 'Keep one page, because it is simple', 'decisions'],
      ['Next steps', '1. Run npm test', 'next'],
      ['Known issues', 'The modal is slow on index.html', 'issues'],
      ['Do not touch', 'Leave src/core.js alone', 'doNotTouch'],
    ] as const) {
      const stage = within(rail).getByRole('button', { name: new RegExp(label) });
      fireEvent.click(stage);
      fireEvent.change(screen.getByRole('textbox', { name: label }), {
        target: { value },
      });
      expect(onChangeField).toHaveBeenCalledWith(field, value);
      expect(saved[field]).toBe(value);
      expect(saved.result).toBe(handoffResult(saved));
    }
  });

  it('fills from a loop without overwriting written fields', () => {
    const loop = {
      'step-1': 'Add the reading list',
      'step-7': 'Commit the reading list',
      note: 'Add the count test',
    };
    const { onChangeField } = renderOwn({ done: 'Already written', next: '' }, loop);
    fireEvent.click(screen.getByRole('button', { name: 'Fill from Build Loop' }));
    expect(onChangeField).not.toHaveBeenCalledWith('done', expect.anything());
    expect(onChangeField).toHaveBeenCalledWith('next', '1. Add the count test');
  });

  it('saves locally and copies the prompt', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const { onChangeField } = renderOwn({ done: 'Committed the list' });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft locally' }));
    expect(onChangeField).toHaveBeenCalledWith('savedLocally', 'true');
    expect(screen.getByText('Saved with this Spec Pack')).toBeTruthy();
    expect(saved.result).toBe(handoffResult(saved));

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await vi.waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(handoffPrompt({ done: 'Committed the list' })),
    );
    expect(await screen.findByText('Copied')).toBeTruthy();
  });

  it('reports clipboard failure and a secret-like key', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    renderOwn({ done: ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-') });
    expect(screen.getByRole('alert').textContent).toMatch(/Secret or personal data/);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByText('Copy failed: select the text instead')).toBeTruthy();
  });

  it('uses the reveal rule per step and never reveals the draft from three facts tries', () => {
    const item = HANDOFF_CASES[0]!;
    let next: Record<string, string> = {};
    for (let i = 0; i < REVEAL_AFTER_TRIES; i += 1)
      next = { ...next, ...countStepTry(next, 'facts') };
    expect(stepRevealedForTest(next, 'facts')).toBe(true);
    expect(next[CASE_FIELDS.twist]).toBeUndefined();
    expect(handoffPracticeProgress(next, item).draftCount).toBe(0);
  });

  it('gates the practice steps and computes one matching summary', () => {
    const item = HANDOFF_CASES[0]!;
    const facts = Object.fromEntries(item.facts.map((row) => [row.id, row.section]));
    let next: Record<string, string> = {
      practiceFacts: JSON.stringify(facts),
      practiceFactsChecked: 'true',
    };
    expect(handoffPracticeProgress(next, item).factsRight).toBe(true);

    const draft = Object.fromEntries(item.draft.map((row) => [row.id, row.verdict]));
    next = {
      ...next,
      practiceDraft: JSON.stringify(draft),
      practiceDecision: item.decision,
      practiceDraftChecked: 'true',
    };
    expect(handoffPracticeProgress(next, item).draftRight).toBe(true);

    next = {
      ...next,
      practiceMessage: String(item.messageAnswer),
      practiceMessageChecked: 'true',
    };
    expect(handoffPracticeProgress(next, item).messageRight).toBe(true);

    next = {
      ...next,
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
    };
    expect(handoffPracticeProgress(next, item).twistRight).toBe(true);
  });
});

const stepRevealedForTest = (session: Readonly<Record<string, string>>, step: string) => {
  const raw = session.practiceStepTries;
  try {
    const parsed = JSON.parse(raw ?? '{}') as Record<string, number>;
    return (parsed[step] ?? 0) >= REVEAL_AFTER_TRIES;
  } catch {
    return false;
  }
};
