// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HandoffNotes, handoffPracticeProgress } from './HandoffNotes.js';
import {
  FACT_SECTIONS,
  HANDOFF_CASES,
  HANDOFF_OWN_FIELDS,
  SESSION_DECISIONS,
} from './handoff-cases.js';
import { handoffPrompt, handoffResult } from './handoff-own-checks.js';
import { CASE_FIELDS, REVEAL_AFTER_TRIES, countStepTry } from './lab-engine.js';
import { LAB_MODE_FIELD, keepsField, labFor } from './spec-pack-labs.js';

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
      loops: JSON.stringify([{ fields: { 'step-7': 'Commit the reading list' }, done: 8 }]),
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
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Handoff stages' })).getByRole('button', {
        name: /Do not touch/,
      }),
    );
    expect(screen.getAllByText(/looks like an API key/).length).toBeGreaterThan(0);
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

describe('Handoff Notes practice screen', () => {
  const item = HANDOFF_CASES[0]!;
  const rightFacts = JSON.stringify(Object.fromEntries(item.facts.map((r) => [r.id, r.section])));
  const rightDraft = JSON.stringify(Object.fromEntries(item.draft.map((r) => [r.id, r.verdict])));
  const practice = { labMode: 'practice', labCase: item.id };
  const sectionLabel = (id: string) => FACT_SECTIONS.find((s) => s.id === id)!.label;

  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('handoff-notes')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(HANDOFF_CASES);
    for (const field of HANDOFF_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of ['practiceFacts', 'practiceDraft', 'practiceDecision', 'practiceTwist'])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('shows the evidence as printed and reveals a fact only after right or three checks', () => {
    renderOwn(practice);
    expect(screen.queryByRole('list', { name: 'Handoff stages' })).toBeNull();
    expect(screen.getByText('$ git status --short').className).toContain('handoff-command');
    expect(screen.queryByText(item.title)).toBeNull(); // the lab's case bar shows it
    const row = screen.getByRole('article', { name: item.facts[0]!.text });
    const wrong = FACT_SECTIONS.find((s) => s.id !== item.facts[0]!.section)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let i = 0; i < REVEAL_AFTER_TRIES - 1; i += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check sorting' }));
    expect(within(row).queryByText(item.facts[0]!.why, { exact: false })).toBeNull();
    expect(within(row).getByText('Look again…')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check sorting' }));
    expect(within(row).getByText(item.facts[0]!.why, { exact: false })).toBeTruthy();
    // Three tries at the facts reveal nothing of the next step.
    expect(screen.queryByRole('region', { name: 'Review the drafted note' })).toBeNull();
    expect(screen.queryByText(item.decisionWhy, { exact: false })).toBeNull();
  });

  it('opens the draft only once the facts are right, and refuses a wrong decision alone', () => {
    renderOwn({ ...practice, practiceFacts: rightFacts, practiceDraft: rightDraft });
    expect(screen.queryByRole('region', { name: 'Review the drafted note' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check sorting' }));
    expect(screen.getByText('✓ Facts sorted')).toBeTruthy();
    const wrong = SESSION_DECISIONS.find((d) => d.id !== item.decision)!;
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(wrong.label) }));
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(screen.getByText('Look again at your decision')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Your next move' })).toBeNull();
    // Three checks of the draft step reveal the right decision and why.
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(screen.getByText(item.decisionWhy, { exact: false })).toBeTruthy();
  });

  it('gates the move and the twist, keeps the twist while ruling, and clears it on a change', () => {
    renderOwn({
      ...practice,
      practiceFacts: rightFacts,
      practiceFactsChecked: 'true',
      practiceDraft: rightDraft,
      practiceDecision: item.decision,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(screen.getByText('✓ Note reviewed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: item.messages[item.messageAnswer]! }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Check move' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    const twist = within(screen.getByRole('region', { name: 'Twist' }));
    fireEvent.click(twist.getByRole('button', { name: item.twistOptions[1]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    fireEvent.click(twist.getByRole('button', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toMatch(/Case complete/);
    expect(saved.practiceResult).toBe(handoffPracticeProgress(saved, item).summary);
    // Changing an earlier answer clears the twist.
    fireEvent.click(screen.getByRole('button', { name: item.messages[1]! }));
    expect(saved[CASE_FIELDS.twist]).toBe('');
  });

  it('gives hints by level and counts the ones asked for', () => {
    renderOwn(practice);
    expect(screen.getByText(`Hint: ${item.hints!.facts!}`)).toBeTruthy();
    cleanup();
    const second = HANDOFF_CASES.find((c) => c.tier === 2 && c.hints?.f4)!;
    renderOwn({ labMode: 'practice', labCase: second.id });
    const row = screen.getByRole('article', {
      name: second.facts.find((f) => f.id === 'f4')!.text,
    });
    expect(within(row).queryByText(`Hint: ${second.hints!.f4!}`)).toBeNull();
    fireEvent.click(within(row).getByRole('button', { name: 'Hint' }));
    expect(within(row).getByText(`Hint: ${second.hints!.f4!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints!)).toEqual(['f4']);
    cleanup();
    const third = HANDOFF_CASES.find((c) => c.tier === 3)!;
    renderOwn({ labMode: 'practice', labCase: third.id });
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('starts over clearing only practice fields, and survives bad saved data', () => {
    renderOwn({
      ...practice,
      done: 'Kept own work',
      practiceFacts: '{bad',
      practiceHints: 'nope',
      practiceAttempts: 'x',
      [CASE_FIELDS.twist]: item.id,
    });
    expect(screen.getByText('0 attempts')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    const confirm = screen.queryByRole('button', { name: /Yes|Confirm|Start over/ });
    if (confirm && confirm !== document.activeElement) fireEvent.click(confirm);
    expect(saved.practiceFacts).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.done).toBe('Kept own work');
  });

  it('debriefs a closed case with every answer and no check buttons', () => {
    renderOwn({
      ...practice,
      [CASE_FIELDS.log]: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-11T00:00:00.000Z' },
      ]),
    });
    const debrief = within(screen.getByRole('region', { name: 'Case debrief' }));
    expect(debrief.getByText(item.facts[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.draft[0]!.why, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.decisionWhy, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.messageWhy, { exact: false })).toBeTruthy();
    expect(debrief.getByText(item.twistWhy, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check sorting' })).toBeNull();
    expect(sectionLabel(item.facts[0]!.section)).toBeTruthy();
  });
});

describe('Handoff Notes own flow screen', () => {
  it('fills both empty sections from a finished loop in one export', () => {
    const loop = {
      loops: JSON.stringify([{ fields: { 'step-7': 'Add the reading list' }, done: 8 }]),
      note: 'Add the count check',
    };
    renderOwn({}, loop);
    fireEvent.click(screen.getByRole('button', { name: 'Fill from Build Loop' }));
    expect(saved.done).toBe('- Add the reading list');
    expect(saved.next).toBe('1. Add the count check');
    expect(saved.result).toBe(handoffResult(saved));
  });

  it('says when the loop has nothing, and switches stages from the sheet', () => {
    renderOwn();
    expect(screen.getByText('The Build Loop Tracker has no finished loop yet.')).toBeTruthy();
    const sheetButton = screen
      .getAllByRole('button', { name: /^Decisions/ })
      .find((button) => button.classList.contains('own-flow-sheet-section'))!;
    fireEvent.click(sheetButton);
    expect(screen.getByRole('textbox', { name: 'Decisions' })).toBeTruthy();
    expect(screen.getByText(/6 stages ready/)).toBeTruthy();
  });
});
