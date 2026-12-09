// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RulesFileEditor, rulesFilePracticeProgress, rulesFileResult } from './RulesFileEditor.js';
import {
  RULES_CASES,
  RULE_SECTIONS,
  RULE_VERDICTS,
  RULES_OWN_FIELDS,
  missingSections,
} from './rules-cases.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <RulesFileEditor
      projectName="Campus Club"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = RULES_CASES[0]!;
const rightRules = JSON.stringify(
  Object.fromEntries(item.rules.map((rule) => [rule.id, rule.verdict])),
);
const rightSections = JSON.stringify(missingSections(item));
const lessonFile = `# Campus Club Planner — Project Rules

## Project overview and goals
- Build a simple club meeting app.

## Stack and structure
- Plain HTML, CSS and JavaScript.

## Conventions
- Keep logic in app.js and styles in styles.css.

## Constraints
- No new dependencies or network calls.

## Review and testing expectations
- Manually test empty and valid submissions.
- Check the browser console for errors.

## Safety and collaboration
- Use placeholders for names and emails.

## Working agreement
- Make small changes and state assumptions.`;

describe('Rules File Editor, own project', () => {
  it('shows the guided rail and edits a section without changing other lines', () => {
    render(<Harness initial={{ text: lessonFile, result: lessonFile }} />);
    expect(screen.getByRole('list', { name: 'Rules file sections' })).toBeTruthy();
    const rail = screen.getByRole('list', { name: 'Rules file sections' });
    for (const section of RULE_SECTIONS)
      expect(within(rail).getByRole('button', { name: new RegExp(section.label) })).toBeTruthy();
    fireEvent.click(within(rail).getByRole('button', { name: /^Stack/ }));
    const stack = screen.getByRole('textbox', {
      name: 'Stack and structure rules',
    }) as HTMLTextAreaElement;
    expect(stack.value).toBe('- Plain HTML, CSS and JavaScript.');
    fireEvent.change(stack, { target: { value: '- React and TypeScript.' } });
    expect(saved.text).toContain('- Keep logic in app.js and styles in styles.css.');
    expect(saved.text).toContain('- React and TypeScript.');
    expect(saved.text).not.toContain('- Plain HTML, CSS and JavaScript.');
    expect(saved.result).toBe(saved.text);
  });

  it('lists vague and unsafe lint findings without blocking the saved fields', () => {
    render(<Harness />);
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Rules file sections' })).getByRole('button', {
        name: /^Whole file/,
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Rules file contents' }), {
      target: { value: '- Keep it clean.' },
    });
    expect(document.body.textContent).toContain('! ');
    expect(document.body.textContent).toContain('Line 1');
    expect(saved.text).toBe('- Keep it clean.');
    expect(saved.result).toBe(rulesFileResult(saved.text ?? ''));

    const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    fireEvent.change(screen.getByRole('textbox', { name: 'Rules file contents' }), {
      target: { value: fakeKey },
    });
    expect(screen.getByRole('alert').textContent).toContain('Remove keys, passwords');
    expect(saved.text).toBe(fakeKey);
    fireEvent.change(screen.getByRole('textbox', { name: 'Rules file contents' }), {
      target: { value: '<API_KEY>' },
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('saves labMode and hides own checks in practice mode', () => {
    render(<Harness initial={{ text: 'Own text', result: 'Own text' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Rules file sections' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Output: Rules file')).toBeNull();
  });

  it('keeps only the own fields when practice is started', () => {
    const lab = labFor('rules-file-editor')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(RULES_CASES);
    for (const field of RULES_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of ['practiceRules', 'practiceSections', 'practiceTwist'])
      expect(keepsField(lab, field)).toBe(false);
  });
});

describe('Rules File Editor, practice cases', () => {
  it('judges rules with step-local reveal and blocks missing sections', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const rule = item.rules[0]!;
    const row = screen.getByRole('article', { name: rule.text });
    const wrong = RULE_VERDICTS.find((verdict) => verdict.id !== rule.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check rules' }));
    expect(within(row).getByText(rule.why, { exact: false })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('3');
    expect(screen.queryByRole('region', { name: 'Find the missing sections' })).toBeNull();
  });

  it('reveals each step only after its own three checks, and hides hints at tier 3', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const rule = item.rules[0]!;
    const row = screen.getByRole('article', { name: rule.text });
    const wrong = RULE_VERDICTS.find((verdict) => verdict.id !== rule.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 1; tryNumber <= 2; tryNumber += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check rules' }));
      expect(within(row).queryByText(rule.why, { exact: false }), `try ${tryNumber}`).toBeNull();
      expect(within(row).getByText('Look again…')).toBeTruthy();
    }
    cleanup();

    // Rules right; three wrong section checks reveal the suggestions, two do not.
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceRules: rightRules,
          practiceRulesChecked: 'true',
        }}
      />,
    );
    const sections = screen.getByRole('region', { name: 'Find the missing sections' });
    const first = missingSections(item)[0]!;
    const suggestion = item.suggestions[first]!;
    for (let tryNumber = 1; tryNumber <= 3; tryNumber += 1) {
      fireEvent.click(within(sections).getByRole('button', { name: 'Check sections' }));
      if (tryNumber < 3)
        expect(within(sections).queryByText(suggestion, { exact: false })).toBeNull();
    }
    expect(within(sections).getByText(suggestion, { exact: false })).toBeTruthy();
    expect(saved.labTwist ?? '').toBe('');
    cleanup();

    const tierThree = RULES_CASES.find((caseItem) => caseItem.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierThree.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('clears the twist when a rule verdict changes after the sections are found', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceRules: rightRules,
          practiceRulesChecked: 'true',
          practiceSections: rightSections,
          practiceSectionsChecked: 'true',
          labTwist: item.id,
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    const rule = item.rules[0]!;
    const wrong = RULE_VERDICTS.find((verdict) => verdict.id !== rule.verdict)!;
    fireEvent.click(
      within(screen.getByRole('article', { name: rule.text })).getByRole('button', {
        name: wrong.label,
      }),
    );
    expect(saved.labTwist).toBe('');
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
  });

  it('runs rules, sections and twist to a closed case', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByText(item.brief)).toBeNull();
    expect(screen.getByText(`Project: ${item.project}`)).toBeTruthy();

    for (const rule of item.rules) {
      const row = screen.getByRole('article', { name: rule.text });
      const verdict = RULE_VERDICTS.find((candidate) => candidate.id === rule.verdict)!;
      fireEvent.click(within(row).getByRole('button', { name: verdict.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check rules' }));
    expect(screen.getByText('✓ Rules judged')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check rules' })).toBeNull();

    const sections = screen.getByRole('region', { name: 'Find the missing sections' });
    fireEvent.click(within(sections).getByRole('button', { name: 'Check sections' }));
    expect(saved.labTwist ?? '').toBe('');
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();

    for (const sectionId of missingSections(item)) {
      const section = RULE_SECTIONS.find((candidate) => candidate.id === sectionId)!;
      fireEvent.click(within(sections).getByRole('button', { name: section.label }));
    }
    fireEvent.click(within(sections).getByRole('button', { name: 'Check sections' }));
    expect(screen.getByText('✓ Sections found')).toBeTruthy();
    expect(saved.labTwist).toBe(item.id);
    for (const sectionId of missingSections(item))
      expect(
        within(sections).getByText(item.suggestions[sectionId]!, { exact: false }),
      ).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
    expect(saved.practiceResult).toBe(rulesFilePracticeProgress(saved, item).summary);
  });

  it('shows tiered hints, bad-JSON-safe progress and debrief', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceRules: '{bad',
          practiceSections: '[]',
          practiceAttempts: 'nope',
          text: 'Own text',
          result: 'Own result',
        }}
      />,
    );
    expect(rulesFilePracticeProgress(saved, item).rulesCount).toBe(0);
    expect(rulesFilePracticeProgress(saved, item).attempts).toBe(0);
    expect(screen.getByText(`Hint: ${item.hints!.rules!}`)).toBeTruthy();
    cleanup();

    const tierTwo = RULES_CASES.find((caseItem) => caseItem.tier === 2 && caseItem.hints?.rules)!;
    render(<Harness initial={{ labMode: 'practice', labCase: tierTwo.id }} />);
    const hint = screen.getAllByRole('button', { name: 'Hint' })[0]!;
    fireEvent.click(hint);
    expect(saved.practiceHints).toBe(JSON.stringify(['rules']));
    cleanup();

    const closed = {
      labMode: 'practice',
      labCase: item.id,
      practiceRules: rightRules,
      practiceRulesChecked: 'true',
      practiceSections: rightSections,
      practiceSectionsChecked: 'true',
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
      labTwist: item.id,
      labCaseLog: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-10T00:00:00.000Z' },
      ]),
      text: 'Own text',
      result: 'Own result',
    };
    render(<Harness initial={closed} />);
    const debrief = screen.getByRole('region', { name: 'Case debrief' });
    expect(within(debrief).getByText(item.twistWhy)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceRules).toBe('');
    expect(saved.practiceStepTries).toBe('');
    expect(saved.labTwist).toBe('');
    expect(saved.text).toBe('Own text');
    expect(saved.result).toBe('Own result');
  });
});
