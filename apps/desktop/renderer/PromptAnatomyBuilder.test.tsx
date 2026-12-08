// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PromptAnatomyBuilder,
  buildImprovedPrompt,
  makeAnatomyResult,
  promptAnatomyPracticeProgress,
} from './PromptAnatomyBuilder.js';
import { ANATOMY_CASES, FRAGMENT_KINDS, PROMPT_PARTS } from './anatomy-cases.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PromptAnatomyBuilder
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

describe('Prompt Anatomy Builder', () => {
  it('keeps own mode and builds the seven-part result', () => {
    render(<Harness initial={{ role: 'Act carefully.', task: 'Add a counter.' }} />);
    expect(screen.getByRole('textbox', { name: 'Role and goal' })).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Context' }), {
      target: { value: 'Plain HTML and JavaScript.' },
    });
    expect(saved.role).toBe('Act carefully.');
    expect(saved.context).toBe('Plain HTML and JavaScript.');
    expect(saved.result).toBe(makeAnatomyResult(saved));
    expect(saved.result).toContain('CONTEXT\nPlain HTML and JavaScript.');
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('maps the parts in plain words once the prompt is dissected', () => {
    const item = ANATOMY_CASES[0]!;
    const right = Object.fromEntries(item.fragments.map((f) => [f.id, f.kind]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceFragments: JSON.stringify(right),
          practiceFragmentsChecked: 'true',
        }}
      />,
    );
    const map = screen.getByLabelText('Prompt parts map');
    for (const part of PROMPT_PARTS) {
      const present = item.fragments.some((f) => f.kind === part.id);
      expect(within(map).getByText(part.label).parentElement!.textContent).toBe(
        `${part.label}: ${present ? 'present' : 'missing'}`,
      );
    }
    // This case leaves the role (only filler) and the examples out.
    expect(within(map).getByText('Role and goal').parentElement!.textContent).toMatch(/missing/);
    expect(within(map).getByText('Examples').parentElement!.textContent).toMatch(/missing/);
  });

  it('checks fragments, reveals by step tries, and blocks fixes', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = ANATOMY_CASES[0]!;
    const fragment = item.fragments[0]!;
    const row = screen.getByRole('article', { name: fragment.text });
    const wrong = FRAGMENT_KINDS.find((kind) => kind.id !== fragment.kind)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check parts' }));
    }
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(fragment.why, { exact: false })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('3');
    expect(screen.queryByRole('region', { name: 'Fix the weak parts' })).toBeNull();
  });

  it('fixes right after parts, uses the best options, and runs the twist', () => {
    const item = ANATOMY_CASES[0]!;
    const fragments = Object.fromEntries(
      item.fragments.map((fragment) => [fragment.id, fragment.kind]),
    );
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceFragments: JSON.stringify(fragments),
          practiceFragmentsChecked: 'true',
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Fix the weak parts' })).toBeTruthy();
    for (const fix of item.fixes) {
      const row = screen
        .getAllByRole('article')
        .find((article) => article.textContent?.includes(fix.options[fix.answer]!));
      if (!row) {
        const label = `Fix for ${fix.part}`;
        const fixRegion = screen.getByRole('radiogroup', { name: label });
        fireEvent.click(within(fixRegion).getByRole('radio', { name: fix.options[fix.answer]! }));
      } else {
        fireEvent.click(within(row).getByRole('radio', { name: fix.options[fix.answer]! }));
      }
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check fixes' }));
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByText('✓ Prompt fixed')).toBeTruthy();
    const improved = buildImprovedPrompt(item);
    expect(screen.getByLabelText('Improved prompt').querySelector('pre')?.textContent).toBe(
      improved,
    );
    expect(improved).not.toContain('You are the world');

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('handles bad JSON, tiered hints, summary, debrief, and start over', () => {
    const item = ANATOMY_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceFragments: '{bad',
          practiceFixes: '[]',
          practiceAttempts: 'nope',
          role: 'Own role',
          result: 'Own result',
        }}
      />,
    );
    expect(promptAnatomyPracticeProgress(saved, item).partsCount).toBe(0);
    expect(promptAnatomyPracticeProgress(saved, item).attempts).toBe(0);
    expect(screen.getByText(`Hint: ${item.hints!.parts}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();

    cleanup();
    const closed = {
      labMode: 'practice',
      labCase: item.id,
      labCaseLog: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-08T00:00:00.000Z' },
      ]),
      role: 'Own role',
      result: 'Own result',
    };
    render(<Harness initial={closed} />);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    // Each best option reads as one sentence, never with a doubled full stop.
    expect(screen.getAllByText(/Best option/).length).toBe(item.fixes.length);
    expect(document.body.textContent).not.toMatch(/\.\. /);

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceFragments).toBe('');
    expect(saved.practiceStepTries).toBe('');
    expect(saved.role).toBe('Own role');
    expect(saved.result).toBe('Own result');
  });
});
