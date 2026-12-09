// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PromptLibrary, libraryResult, promptLibraryPracticeProgress } from './PromptLibrary.js';
import { LIBRARY_CASES, SLOT_VERDICTS, TEMPLATE_TYPES } from './library-cases.js';
import { LIBRARY_TEMPLATES } from './library-own-checks.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PromptLibrary
      projectName="Habit tracker"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const editor = () => screen.getByLabelText('Selected prompt template') as HTMLTextAreaElement;
const labelOf = (id: string) => TEMPLATE_TYPES.find((type) => type.id === id)!.label;
const verdictLabel = (id: string) => SLOT_VERDICTS.find((verdict) => verdict.id === id)!.label;
const item = LIBRARY_CASES[0]!;
const rightTemplates = JSON.stringify(
  Object.fromEntries(item.requests.map((request) => [request.id, request.template])),
);
const rightSlots = JSON.stringify(
  Object.fromEntries(item.filled.slots.map((slot) => [slot.id, slot.verdict])),
);
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('Prompt Library, own project', () => {
  it('picks a template, keeps the title and moves through the flow', () => {
    render(<Harness initial={{ title: 'Bug report: streak counts twice' }} />);
    expect(screen.getByRole('list', { name: 'Library steps' })).toBeTruthy();
    const list = screen.getByLabelText('Prompt templates');
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(LIBRARY_TEMPLATES.map((template) => template.title));
    fireEvent.click(within(list).getByRole('button', { name: 'Security review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    expect(editor().value).toBe(LIBRARY_TEMPLATES[5]!.body);
    expect(saved.title).toBe('Bug report: streak counts twice');
    expect(saved.saved).toBeUndefined();
  });

  it('adapts the selected template and edits the title', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Bug report' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    fireEvent.change(editor(), {
      target: { value: LIBRARY_TEMPLATES[1]!.body.replace('Acceptance criteria:', '') },
    });
    expect(saved.selected).toBe(LIBRARY_TEMPLATES[1]!.body.replace('Acceptance criteria:', ''));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Name it' }));
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Bug report: wrong list' },
    });
    expect(saved.title).toBe('Bug report: wrong list');
  });

  it('warns about secrets but never blocks saving, and passes placeholders', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Bug report' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    fireEvent.change(editor(), { target: { value: `Context: app.js\nKey: ${fakeKey}` } });
    expect(screen.getByRole('alert').textContent).toContain('Remove keys, passwords');
    fireEvent.click(screen.getByRole('button', { name: 'Next: Name it' }));
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Bug report: wrong list' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next: Save and review' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));
    expect(JSON.parse(saved.saved!)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Adapt it' }));
    fireEvent.change(editor(), { target: { value: 'Context: app.js\nKey: <API_KEY>' } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(/They cannot spot every name or private detail/)).toBeTruthy();
  });

  it('sums up the library, marks prompts needing work, and exports saved prompts only', () => {
    render(<Harness />);
    expect(screen.getByText('Nothing saved yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bug report' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Name it' }));
    fireEvent.change(screen.getByLabelText('Prompt title'), { target: { value: 'Bug report' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next: Save and review' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pick a job' }));
    fireEvent.click(screen.getByRole('button', { name: 'Code review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Name it' }));
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Code review: before merging a change' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next: Save and review' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));
    expect(screen.getByText(/2 saved · covers/)).toBeTruthy();
    expect(screen.getByText(/At least two prompts saved/)).toBeTruthy();
    const savedList = screen.getByLabelText('Saved locally');
    expect(within(savedList).getAllByText(/Needs work/)).toHaveLength(2);
    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'Code review' } });
    expect(within(savedList).getByText('Code review: before merging a change')).toBeTruthy();
    // A draft never reaches the export.
    fireEvent.click(screen.getByRole('button', { name: 'Adapt it' }));
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'Draft only' },
    });
    expect(saved.result).toBe(libraryResult(JSON.parse(saved.saved!)));
    expect(saved.result).not.toContain('Draft only');
  });

  it('shows none of the own checks in Practice cases mode, and saves the mode', () => {
    render(<Harness initial={{ selected: 'Context: app.js' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Library steps' })).toBeNull();
    expect(screen.queryByText(/They cannot spot every name/)).toBeNull();
    expect(screen.queryByText('Output: Prompt library')).toBeNull();
  });

  it('wires the lab to keep the own library fields when a new practice case starts', () => {
    const lab = labFor('prompt-library')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(LIBRARY_CASES);
    for (const field of ['saved', 'search', 'selected', 'title', 'result'])
      expect(keepsField(lab, field), field).toBe(true);
    for (const field of ['practiceTemplates', 'practiceSlots', 'practiceTwist'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});

describe('Prompt Library, practice cases', () => {
  it('checks templates per row, reveals only after three tries of that step, blocks slots', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const request = item.requests[0]!;
    const row = screen.getByRole('article', { name: request.text });
    const wrong = TEMPLATE_TYPES.find((type) => type.id !== request.template)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    expect(within(row).getByText('Look again…')).toBeTruthy();
    expect(within(row).queryByText(request.why, { exact: false })).toBeNull();
    for (let tryNumber = 1; tryNumber < 3; tryNumber += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    expect(within(row).getByText(request.why, { exact: false })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('3');
    // Three tries at the templates reveal nothing about the slots: the step is still locked.
    expect(screen.queryByRole('region', { name: 'Check the filled template' })).toBeNull();
    for (const slot of item.filled.slots) expect(document.body.textContent).not.toContain(slot.why);
  });

  it('runs templates, slots and twist to a closed case with done states', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    // The lab's case bar shows the title and brief; the tool shows them nowhere else.
    expect(screen.queryByText(item.brief)).toBeNull();
    expect(screen.getByText(`Project: ${item.project}`)).toBeTruthy();
    for (const request of item.requests) {
      const row = screen.getByRole('article', { name: request.text });
      fireEvent.click(within(row).getByRole('button', { name: labelOf(request.template) }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    expect(screen.getByText('✓ Templates picked')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check templates' })).toBeNull();

    const slotsRegion = screen.getByRole('region', { name: 'Check the filled template' });
    // Checking wrong slots does not open the twist.
    fireEvent.click(screen.getByRole('button', { name: 'Check slots' }));
    expect(saved.labTwist).toBeUndefined();
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
    for (const slot of item.filled.slots) {
      const row = within(slotsRegion).getByRole('article', { name: `${slot.slot}: ${slot.text}` });
      fireEvent.click(within(row).getByRole('button', { name: verdictLabel(slot.verdict) }));
    }
    expect(saved.labTwist).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Check slots' }));
    expect(screen.getByText('✓ Template checked')).toBeTruthy();
    expect(saved.labTwist).toBe(item.id);

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
    expect(saved.practiceResult).toBe(promptLibraryPracticeProgress(saved, item).summary);
    expect(saved.practiceResult).toContain(`Slots: ${item.filled.slots.length}/`);
  });

  it('shows hints by tier: shown at tier 1, behind a counted button at tier 2, none at tier 3', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.getByText(`Hint: ${item.hints!.requests!}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    cleanup();

    const tierTwo = LIBRARY_CASES.find((c) => c.tier === 2 && c.hints?.requests)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierTwo.id }} />);
    expect(screen.queryByText(`Hint: ${tierTwo.hints!.requests!}`)).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(screen.getByText(`Hint: ${tierTwo.hints!.requests!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints!)).toEqual(['requests']);
    cleanup();

    const tierThree = LIBRARY_CASES.find((c) => c.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierThree.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('is safe with bad saved JSON, shows the debrief once closed, and starts over cleanly', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceTemplates: '{bad',
          practiceSlots: '[]',
          practiceAttempts: 'nope',
        }}
      />,
    );
    expect(promptLibraryPracticeProgress(saved, item).requestsCount).toBe(0);
    expect(promptLibraryPracticeProgress(saved, item).attempts).toBe(0);
    cleanup();

    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceTemplates: rightTemplates,
          practiceSlots: rightSlots,
          practiceStepTries: '{"requests":"1"}',
          labCaseLog: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-09T00:00:00.000Z' },
          ]),
          saved: '[{"title":"Own","body":"Own body"}]',
          result: '## Own\nOwn body',
        }}
      />,
    );
    const debrief = screen.getByRole('region', { name: 'Case debrief' });
    for (const slot of item.filled.slots)
      expect(within(debrief).getByText(slot.why, { exact: false })).toBeTruthy();
    expect(within(debrief).getByText(item.twistWhy)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceTemplates).toBe('');
    expect(saved.practiceStepTries).toBe('');
    expect(saved.saved).toBe('[{"title":"Own","body":"Own body"}]');
    expect(saved.result).toBe('## Own\nOwn body');
  });
});
