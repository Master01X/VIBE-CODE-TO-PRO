// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { IdeaToSpec, ideaPracticeProgress } from './IdeaToSpec.js';
import { IDEA_CASES, STATEMENT_KINDS } from './idea-cases.js';

let saved: Record<string, string> = {};
let sheet = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <IdeaToSpec
      projectName="Plant pal"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeSheet={(value) => {
        sheet = value;
      }}
    />
  );
};

const stage = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Pipeline stages' })).getByRole('button', {
      name: new RegExp(name),
    }),
  );

const addItem = (list: string, text: string) => {
  const input = screen.getByRole('textbox', { name: `Add to ${list}` });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

afterEach(() => {
  cleanup();
  saved = {};
  sheet = '';
});

describe('Idea to Spec Pipeline', () => {
  it('saves what the learner writes and builds the sheet', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Rough idea' }), {
      target: { value: 'Help people water plants' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'The problem' }), {
      target: { value: 'I want to build an app for plants' },
    });
    expect(saved.problem).toBe('I want to build an app for plants');
    expect(saved.result).toBe(sheet);
    expect(sheet).toContain('Rough idea: Help people water plants');
    // The margin note names the solution word instead of offering an answer.
    expect(screen.getByRole('list', { name: 'Notes on this stage' }).textContent).toContain(
      '“an app” is your solution',
    );

    fireEvent.click(screen.getByRole('radio', { name: /Assumption: I believe/ }));
    expect(saved.problemBasis).toBe('assumption');
  });

  it('builds scope lists item by item and marks unmeasurable success checks', () => {
    render(<Harness />);
    stage('Scope');
    addItem('Out', 'Push notifications');
    addItem('Out', 'Photo uploads');
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Push notifications', 'Photo uploads']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Out 1' }));
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Photo uploads']);

    stage('Success');
    addItem('Success checks', 'People find it easy');
    expect(screen.getByText('Not measurable yet')).toBeTruthy();
    addItem('Success checks', '3 of 5 testers finish in under 2 minutes');
    expect(screen.getByText('Measurable')).toBeTruthy();
  });

  it('labels notes as evidence, assumption or open question', () => {
    render(<Harness />);
    stage('Unknowns');
    fireEvent.click(screen.getByRole('radio', { name: 'Open question' }));
    const input = screen.getByRole('textbox', { name: 'Add a note' });
    fireEvent.change(input, { target: { value: 'Days of the week or every N days?' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(JSON.parse(saved.unknowns!)).toEqual([
      { kind: 'question', text: 'Days of the week or every N days?' },
    ]);
    expect(sheet).toContain('Open questions:\n- Days of the week or every N days?');
  });

  it('moves free-text scope from earlier builds into the list and clears the old field', () => {
    render(<Harness initial={{ scope: 'Accounts\nSharing' }} />);
    stage('Scope');
    expect(screen.getByRole('textbox', { name: 'Out 1' })).toHaveProperty('value', 'Accounts');
    addItem('Out', 'Reminders');
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Accounts', 'Sharing', 'Reminders']);
    expect(saved.scope).toBe('');
  });

  it('counts the checks met and starts over only when asked twice', () => {
    render(<Harness initial={{ contact: 'My roommate', idea: 'Plants' }} />);
    expect(screen.getByLabelText('Pipeline checks').textContent).toContain('2 of 12');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.contact).toBe('My roommate');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.contact).toBe('');
    expect(saved.idea).toBe('');
  });

  it('rules practice statements, checks attempts, and reveals reasons only after checking', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByText(/A count from a named source/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(saved.practiceAttempts).toBe('1');
    expect(screen.getAllByText('Wrong').length).toBeGreaterThan(0);
    // A wrong ruling never gives the answer away until the third try.
    expect(screen.queryByText(/Right kind:/)).toBeNull();
    expect(screen.getAllByText(/Look again/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(screen.getAllByText(/Right kind:/).length).toBeGreaterThan(0);

    const firstCase = IDEA_CASES[0]!;
    for (const statement of firstCase.statements) {
      const row = screen.getByText(statement.text).closest('article')!;
      const kind = STATEMENT_KINDS.find((item) => item.id === statement.kind)!;
      fireEvent.click(within(row).getByRole('button', { name: `${kind.label}: ${kind.meaning}` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(screen.getByRole('region', { name: 'Choose the smallest first version' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: firstCase.cores[firstCase.core]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check core choice' }));
    expect(screen.getByText(/One small action/)).toBeTruthy();
    expect(saved.labTwist).toBe(firstCase.id);
    expect(screen.getByRole('region', { name: 'Twist statements' })).toBeTruthy();
    expect(screen.getByText('✓ All rulings right')).toBeTruthy();
    expect(screen.getByText('✓ Smallest first version chosen')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check core choice' })).toBeNull();

    for (const statement of firstCase.twistStatements) {
      const row = screen.getByText(statement.text).closest('article')!;
      const kind = STATEMENT_KINDS.find((item) => item.id === statement.kind)!;
      fireEvent.click(within(row).getByRole('button', { name: `${kind.label}: ${kind.meaning}` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check twist rulings' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
    expect(screen.queryByRole('button', { name: 'Check twist rulings' })).toBeNull();
  });

  it('reopens on the practice case when practice work is saved (e.g. after Back)', () => {
    render(<Harness initial={{ labCase: 'gym-buddy', practiceRulings: '{"g1":"evidence"}' }} />);
    expect(screen.getByText(IDEA_CASES[0]!.client.name)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Practice cases' }).className).toContain('pr');
  });

  it('saves the chosen mode so the lab frame and Back see it', () => {
    render(<Harness initial={{ labCase: 'gym-buddy', practiceRulings: '{"g1":"evidence"}' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Own project' }));
    expect(saved.labMode).toBe('own');
    expect(screen.queryByText(IDEA_CASES[0]!.client.name)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('summarizes the next practice state and handles bad saved JSON safely', () => {
    const bad = render(<Harness initial={{ practiceRulings: '{bad', practiceAttempts: 'oops' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.getByText(IDEA_CASES[0]!.client.name)).toBeTruthy();
    bad.unmount();

    const next = {
      practiceRulings: JSON.stringify({ g1: 'evidence', g2: 'assumption' }),
      practiceCore: IDEA_CASES[0]!.cores[IDEA_CASES[0]!.core]!,
      practiceCoreChecked: 'true',
      practiceAttempts: '3',
      practiceHints: '["g1","core"]',
      labCase: 'gym-buddy',
    };
    const progress = ideaPracticeProgress(next, IDEA_CASES[0]!);
    expect(progress.rulings).toBe(2);
    expect(progress.coreRight).toBe(true);
    expect(progress.attempts).toBe(3);
    expect(progress.hintsUsed).toBe(2);
    expect(progress.summary).toContain('Attempts: 3');
  });

  it('shows the practice debrief after the case is closed', () => {
    render(
      <Harness
        initial={{
          labCase: 'gym-buddy',
          labCaseLog: JSON.stringify([
            { caseId: 'gym-buddy', tier: 1, score: 82, at: '2026-12-08T00:00:00Z' },
          ]),
          practiceRulings: JSON.stringify({ g1: 'evidence' }),
          practiceCore: IDEA_CASES[0]!.cores[0]!,
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(screen.getAllByText(/Right kind:/).length).toBeGreaterThan(0);
    expect(screen.getByText(/One small action/)).toBeTruthy();
  });
});
