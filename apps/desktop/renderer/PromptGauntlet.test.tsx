// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PromptGauntlet,
  gauntletResult,
  promptGauntletPracticeProgress,
} from './PromptGauntlet.js';
import { GAUNTLET_CASES, GAUNTLET_LEVELS, OUTPUT_ISSUES } from './gauntlet-cases.js';
import { labFor, keepsField } from './spec-pack-labs.js';
import { recordCaseScore } from './lab-engine.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PromptGauntlet
      projectName="Reading log"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

describe('Prompt Gauntlet', () => {
  it('saves the mode and keeps own fields through New case', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByLabelText('Prompt level checks')).toBeNull();
    const lab = labFor('prompt-gauntlet')!;
    for (const field of ['prompt-1', 'prompt-5', 'result'])
      expect(keepsField(lab, field)).toBe(true);
  });

  it('checks levels with step-local reveal and wrong-row feedback', () => {
    const item = GAUNTLET_CASES[0]!;
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const prompt = item.prompts[0]!;
    const row = screen.getByRole('article', { name: prompt.text });
    const wrong = GAUNTLET_LEVELS.find((level) => level.id !== prompt.level)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tries = 0; tries < 3; tries += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check levels' }));
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(prompt.why, { exact: false })).toBeTruthy();
    expect(saved.practiceStepTries).toContain('"levels":3');
    expect(screen.queryByRole('region', { name: 'Judge the sample outputs' })).toBeNull();

    const right = GAUNTLET_LEVELS.find((level) => level.id === prompt.level)!;
    fireEvent.click(within(row).getByRole('button', { name: right.label }));
    expect(saved.practiceLevelsChecked).toBe('');
  });

  it('reveals each step only after its own three checks', () => {
    const item = GAUNTLET_CASES[0]!;
    const rightLevels = JSON.stringify(
      Object.fromEntries(item.prompts.map((p) => [p.id, String(p.level)])),
    );
    const rightOutputs = JSON.stringify(
      Object.fromEntries(item.outputs.map((o) => [o.id, o.issue])),
    );
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const prompt = item.prompts[0]!;
    const row = screen.getByRole('article', { name: prompt.text });
    fireEvent.click(
      within(row).getByRole('button', {
        name: GAUNTLET_LEVELS.find((level) => level.id !== prompt.level)!.label,
      }),
    );
    for (let tries = 1; tries <= 2; tries += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check levels' }));
      expect(within(row).queryByText(prompt.why, { exact: false }), `try ${tries}`).toBeNull();
    }
    cleanup();

    // Three tries at the levels never reveal an output's answer; outputs count their own tries.
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceLevels: rightLevels,
          practiceLevelsChecked: 'true',
          practiceStepTries: JSON.stringify({ levels: 3 }),
        }}
      />,
    );
    const output = item.outputs[0]!;
    const outputRow = screen.getByRole('article', { name: output.text });
    fireEvent.click(
      within(outputRow).getByRole('button', {
        name: OUTPUT_ISSUES.find((issue) => issue.id !== output.issue)!.label,
      }),
    );
    for (let tries = 1; tries <= 3; tries += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check outputs' }));
      if (tries < 3) expect(within(outputRow).queryByText(output.why, { exact: false })).toBeNull();
    }
    expect(within(outputRow).getByText(output.why, { exact: false })).toBeTruthy();
    cleanup();

    // The twist ruling's reason stays hidden for two wrong checks and shows after the third.
    const wrongTwist = item.twistOptions.findIndex((_, index) => index !== item.twistAnswer);
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceLevels: rightLevels,
          practiceLevelsChecked: 'true',
          practiceOutputs: rightOutputs,
          practiceOutputsChecked: 'true',
          labTwist: item.id,
        }}
      />,
    );
    fireEvent.click(screen.getAllByRole('radio')[wrongTwist]!);
    for (let tries = 1; tries <= 3; tries += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
      if (tries < 3) expect(screen.queryByText(item.twistWhy, { exact: false })).toBeNull();
    }
    expect(screen.getByText(item.twistWhy, { exact: false })).toBeTruthy();

    // Changing an output, then a level, clears the twist banner.
    fireEvent.click(
      within(screen.getByRole('article', { name: output.text })).getByRole('button', {
        name: OUTPUT_ISSUES.find((issue) => issue.id !== output.issue)!.label,
      }),
    );
    expect(saved.labTwist).toBe('');
    cleanup();
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceLevels: rightLevels,
          practiceLevelsChecked: 'true',
          labTwist: item.id,
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('article', { name: prompt.text })).getByRole('button', {
        name: GAUNTLET_LEVELS.find((level) => level.id !== prompt.level)!.label,
      }),
    );
    expect(saved.labTwist).toBe('');
    cleanup();
    render(<Harness initial={{ labMode: 'practice', labCase: item.id, labTwist: item.id }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.labTwist).toBe('');
  });

  it('shows each own level only the active textarea and what is missing', () => {
    const l3 =
      'In Page Turner (plain HTML/CSS/JS; app.js; entries in localStorage key pageTurner), show a “Read today ✓” label at the top when today has an entry. No libraries; change only app.js and index.html.';
    render(
      <Harness
        initial={{ 'prompt-2': 'In my reading log, show a tick when I have read today.' }}
      />,
    );
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    const rail = screen.getByRole('list', { name: 'Prompt levels' });
    fireEvent.click(within(rail).getByRole('button', { name: /L5 Excellent/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'L5 Excellent' }), {
      target: { value: l3 },
    });
    const notes = screen.getByRole('list', { name: 'Notes on this stage' });
    expect(within(notes).getByText(/Ask for a reply format/)).toBeTruthy();
    expect(within(notes).getByText(/Ask it to list its assumptions/)).toBeTruthy();
    expect(within(notes).getByText(/Say you will review/)).toBeTruthy();
  });

  it('unlocks outputs only after levels are right and sets twist only after outputs are right', () => {
    const item = GAUNTLET_CASES[0]!;
    const rightLevels = Object.fromEntries(
      item.prompts.map((prompt) => [prompt.id, String(prompt.level)]),
    );
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceLevels: JSON.stringify(rightLevels),
          practiceLevelsChecked: 'true',
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Judge the sample outputs' })).toBeTruthy();
    for (const output of item.outputs) {
      const row = screen.getByRole('article', { name: output.text });
      const wrong = OUTPUT_ISSUES.find((issue) => issue.id !== output.issue)!;
      fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check outputs' }));
    expect(screen.queryByRole('radiogroup', { name: 'Twist ruling' })).toBeNull();
    expect(saved.labTwist).not.toBe(item.id);

    for (const output of item.outputs) {
      const row = screen.getByRole('article', { name: output.text });
      fireEvent.click(
        within(row).getByRole('button', {
          name: OUTPUT_ISSUES.find((issue) => issue.id === output.issue)!.label,
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check outputs' }));
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByRole('radiogroup', { name: 'Twist ruling' })).toBeTruthy();
  });

  it('runs the twist, replaces buttons with done states, and shows a debrief after close', () => {
    const item = GAUNTLET_CASES[0]!;
    const rightLevels = Object.fromEntries(
      item.prompts.map((prompt) => [prompt.id, String(prompt.level)]),
    );
    const rightOutputs = Object.fromEntries(
      item.outputs.map((output) => [output.id, output.issue]),
    );
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          labTwist: item.id,
          practiceLevels: JSON.stringify(rightLevels),
          practiceLevelsChecked: 'true',
          practiceOutputs: JSON.stringify(rightOutputs),
          practiceOutputsChecked: 'true',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
    expect(screen.queryByRole('button', { name: 'Check ruling' })).toBeNull();

    cleanup();
    const log = recordCaseScore([], item, 100, '2026-12-10');
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          labCaseLog: JSON.stringify(log),
          practiceLevels: JSON.stringify(rightLevels),
          practiceOutputs: JSON.stringify(rightOutputs),
          practiceTwist: String(item.twistAnswer),
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
  });

  it('uses tiered hints, bad-JSON fallbacks, summary, and practice-only Start over', () => {
    const item = GAUNTLET_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceLevels: '{bad',
          practiceOutputs: '[]',
          practiceAttempts: 'nope',
          'prompt-1': 'Own prompt',
          result: 'Own result',
        }}
      />,
    );
    expect(promptGauntletPracticeProgress(saved, item).levelsCount).toBe(0);
    expect(promptGauntletPracticeProgress(saved, item).attempts).toBe(0);
    if (item.tier === 1) {
      expect(screen.getByText(`Hint: ${item.hints!.levels}`)).toBeTruthy();
    } else if (item.tier === 2) {
      fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
      expect(saved.practiceHints).toContain('levels');
    }

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved['prompt-1']).toBe('Own prompt');
    expect(saved.result).toBe('Own result');
    expect(saved.practiceLevels).toBe('');
    expect(saved.practiceStepTries).toBe('');
  });

  it('runs own checks and preserves the old exact result builder', () => {
    const lesson = [
      'Add a read-today thing.',
      'In my reading log, show a tick when I have read today.',
      'In Page Turner (plain HTML/CSS/JS; app.js; entries in localStorage key pageTurner), show a “Read today ✓” label at the top when today has an entry. No libraries; change only app.js and index.html.',
      'The L3 prompt, plus: “today” means the device’s local date. Acceptance: logging pages shows the label at once; it is gone the next day; it survives a reload.',
      'Everything in the L4 prompt, plus: reply with a short plan, the changes by file, your assumptions (time zones, old entries) and how I can check it by hand. Do not invent files. I will review it before using it.',
    ];
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Prompt levels' });
    fireEvent.click(within(rail).getByRole('button', { name: /L3 Scoped/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'L3 Scoped' }), {
      target: { value: lesson[2]! },
    });
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    fireEvent.click(within(rail).getByRole('button', { name: /L5 Excellent/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'L5 Excellent' }), {
      target: { value: lesson[3]! },
    });
    const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    fireEvent.click(within(rail).getByRole('button', { name: /L3 Scoped/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'L3 Scoped' }), {
      target: { value: fakeKey },
    });
    expect(screen.getByRole('alert').textContent).toContain('Remove keys');
    expect(saved['prompt-3']).toBe(fakeKey);
    expect(saved.result).toBe(gauntletResult(['', '', fakeKey, '', lesson[3]!]));

    fireEvent.change(screen.getByRole('textbox', { name: 'L3 Scoped' }), {
      target: { value: '<API_KEY>' },
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('marks the sheet block of the active stage as current', () => {
    render(<Harness />);
    const current = () =>
      document.querySelector('.own-flow-sheet-section[aria-current="true"]')?.textContent ?? '';
    expect(current()).toMatch(/^L1 Lazy/);
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Prompt levels' })).getByRole('button', {
        name: /L3 Scoped/,
      }),
    );
    expect(current()).toMatch(/^L3 Scoped/);
    expect(document.querySelectorAll('.own-flow-sheet-section[aria-current="true"]')).toHaveLength(
      1,
    );
  });
});
