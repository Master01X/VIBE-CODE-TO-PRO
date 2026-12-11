// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DiffReviewer, diffReviewPracticeProgress } from './DiffReviewer.js';
import {
  DIFF_REVIEW_CASES,
  DIFF_REVIEW_OWN_FIELDS,
  FILE_VERDICTS,
  HUNK_VERDICTS,
  REVIEW_DECISIONS,
} from './diff-review-cases.js';
import { diffReviewResult } from './diff-review-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <DiffReviewer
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

const item = DIFF_REVIEW_CASES[0]!;
const rightStatus = JSON.stringify(
  Object.fromEntries(item.status.map((row) => [row.id, row.verdict])),
);

describe('Diff Reviewer lab and own mode', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('diff-reviewer')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(DIFF_REVIEW_CASES);
    for (const field of DIFF_REVIEW_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of ['practiceStatus', 'practiceHunks', 'practiceDecision', 'practiceTwist'])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('reveals status answers only after right or three checks', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    // A status line starts with a space for an unstaged change; its accessible name is trimmed.
    const row = screen.getByRole('article', { name: item.status[0]!.line.trim() });
    const wrong = FILE_VERDICTS.find((choice) => choice.id !== item.status[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 2; tryNumber += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(within(row).queryByText(item.status[0]!.why, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(within(row).getByText(item.status[0]!.why, { exact: false })).toBeTruthy();
  });

  it('keeps the diff closed until the status is checked right', () => {
    render(
      <Harness initial={{ labMode: 'practice', labCase: item.id, practiceStatus: rightStatus }} />,
    );
    expect(screen.queryByRole('region', { name: 'Read the diff' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    const diff = within(screen.getByRole('region', { name: 'Read the diff' }));
    // A closed note explains the diff and command lines the learner is graded on.
    const note = diff.getByText('How to read this').closest('details')!;
    expect(note.open).toBe(false);
    expect(within(note).getByText('@@ -12,4 +12,6 @@')).toBeTruthy();
    expect(within(note).getByText('$ npm run dev')).toBeTruthy();
  });

  it('refuses the review when every hunk is right but the decision is not', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceStatus: rightStatus,
          practiceStatusChecked: 'true',
          practiceHunks: JSON.stringify(
            Object.fromEntries(item.hunks.map((row) => [row.id, row.verdict])),
          ),
        }}
      />,
    );
    const wrong = REVIEW_DECISIONS.find((choice) => choice.id !== item.decision)!;
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(wrong.label) }));
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(screen.getByText('Look again at your decision')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Commit message' })).toBeNull();
  });

  it('blocks the diff until status is right and gates the message and twist', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceStatus: rightStatus,
          practiceStatusChecked: 'true',
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Read the diff' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Commit message' })).toBeNull();

    for (const row of item.hunks) {
      const article = screen.getByRole('article', { name: `Hunk ${row.id} in ${row.file}` });
      const right = HUNK_VERDICTS.find((choice) => choice.id === row.verdict)!;
      fireEvent.click(within(article).getByRole('button', { name: right.label }));
    }
    fireEvent.click(
      screen.getByRole('radio', {
        name: new RegExp(REVIEW_DECISIONS.find((choice) => choice.id === item.decision)!.label),
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(screen.getByRole('region', { name: 'Commit message' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: item.messages[item.messageAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check message' }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
  });

  it('updates own stages and the result, and renders a diff preview', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Review stages' });
    fireEvent.click(within(rail).getByRole('button', { name: /Diff/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Diff' }), {
      target: { value: 'diff --git a/src/list.js b/src/list.js\n@@ -1 +1 @@\n- old\n+ new' },
    });
    expect(saved.text).toContain('+ new');
    expect(saved.result).toBe(diffReviewResult(saved));
    // Under the preview and on the review sheet.
    expect(screen.getAllByText(/1 files · 2 changed lines/)).toHaveLength(2);
    // The own diff stage explains diff lines but not the practice run commands.
    const note = screen.getByText('How to read this').closest('details')!;
    expect(within(note).queryByText('$ npm run dev')).toBeNull();
  });

  it('opens old Request changes values and guards the practice summary', () => {
    render(
      <Harness
        initial={{
          scope: 'src/list.js',
          text: 'diff --git a/src/list.js b/src/list.js\n@@ -1 +1 @@\n+new',
          verdict: 'Request changes',
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Review stages' })).getByRole('button', {
        name: /Decide/,
      }),
    );
    expect((screen.getByRole('radio', { name: /Fix forward/ }) as HTMLInputElement).checked).toBe(
      true,
    );
    expect(
      diffReviewPracticeProgress({ practiceStatus: '{bad', practiceAttempts: 'x' }, item).attempts,
    ).toBe(0);
  });

  it('gives hints by level: shown at level 1, on request at level 2, none at level 3', () => {
    const first = DIFF_REVIEW_CASES.find((c) => c.tier === 1 && c.hints?.status)!;
    render(<Harness initial={{ labMode: 'practice', labCase: first.id }} />);
    expect(screen.getByText(`Hint: ${first.hints!.status!}`)).toBeTruthy();
    cleanup();

    const second = DIFF_REVIEW_CASES.find((c) => c.tier === 2 && c.hints?.diff)!;
    const sorted = JSON.stringify(
      Object.fromEntries(second.status.map((row) => [row.id, row.verdict])),
    );
    const open = { labMode: 'practice', labCase: second.id, practiceStatus: sorted };
    render(<Harness initial={{ ...open, practiceStatusChecked: 'true' }} />);
    const diff = within(screen.getByRole('region', { name: 'Read the diff' }));
    expect(diff.queryByText(`Hint: ${second.hints!.diff!}`)).toBeNull();
    fireEvent.click(diff.getAllByRole('button', { name: 'Hint' })[0]!);
    expect(diff.getByText(`Hint: ${second.hints!.diff!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints!)).toEqual(['diff']);
    cleanup();

    const third = DIFF_REVIEW_CASES.find((c) => c.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: third.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('asks for a commit message only on approval, and shows the commit to run', () => {
    render(<Harness initial={{ scope: 'src/list.js\nsrc/list.css' }} />);
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Review stages' })).getByRole('button', {
        name: /Decide/,
      }),
    );
    fireEvent.click(screen.getByRole('radio', { name: /Abandon/ }));
    expect(screen.queryByRole('textbox', { name: 'Commit message' })).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: /Approve/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Commit message' }), {
      target: { value: 'Add the sort control' },
    });
    expect(saved.verdict).toBe('Approve');
    expect(saved.message).toBe('Add the sort control');
    expect(saved.result).toBe(diffReviewResult(saved));
    expect(screen.getByText('20 of 72 characters')).toBeTruthy();
    expect(
      screen.getByText(
        /git add src\/list\.js src\/list\.css && git commit -m "Add the sort control"/,
      ),
    ).toBeTruthy();
  });

  it('shows the debrief with every answer once the case is closed', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          [CASE_FIELDS.log]: JSON.stringify([
            { caseId: item.id, tier: item.tier, score: 80, at: '2026-12-11T00:00:00.000Z' },
          ]),
        }}
      />,
    );
    const debrief = within(screen.getByRole('region', { name: 'Case debrief' }));
    expect(debrief.getByText(item.decisionWhy)).toBeTruthy();
    expect(debrief.getByText(item.messageWhy)).toBeTruthy();
    expect(debrief.getByText(item.twistWhy)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check status' })).toBeNull();
  });
});
