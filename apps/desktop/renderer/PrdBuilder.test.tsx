// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PrdBuilder, prdPracticeProgress } from './PrdBuilder.js';
import { PRD_CASES, PRD_FLAWS } from './prd-cases.js';

let saved: Record<string, string> = {};
let prd = '';

const Harness = ({
  initial = {},
  pipeline,
}: {
  initial?: Record<string, string>;
  pipeline?: Record<string, string>;
}) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PrdBuilder
      projectName="Study week"
      session={session}
      pipelineSession={pipeline}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangePrd={(value) => {
        prd = value;
      }}
    />
  );
};

const addItem = (section: string, text: string) => {
  const input = screen.getByRole('textbox', { name: `Add to ${section}` });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

afterEach(() => {
  cleanup();
  saved = {};
  prd = '';
});

describe('One-page PRD Builder', () => {
  it('saves text and list sections and writes the PRD', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Goal' }), {
      target: { value: 'Choose three weekly priorities.' },
    });
    addItem('Must-haves', 'List up to three priorities');
    expect(saved.summary).toBe('Choose three weekly priorities.');
    expect(JSON.parse(saved.mustHave!)).toEqual(['List up to three priorities']);
    expect(saved.result).toBe(prd);
    expect(prd).toContain('## Must-haves\n\n1. List up to three priorities');
    expect(screen.getByRole('meter', { name: 'Page length' }).getAttribute('aria-valuenow')).toBe(
      '9',
    );
  });

  it('labels constraints and assumptions as the learner chooses', () => {
    render(<Harness />);
    fireEvent.change(
      screen.getByRole('combobox', { name: 'New Constraints and assumptions label' }),
      {
        target: { value: 'assumption' },
      },
    );
    addItem('Constraints and assumptions', 'Three priorities are enough');
    expect(JSON.parse(saved.constraints!)).toEqual([
      { kind: 'assumption', text: 'Three priorities are enough' },
    ]);
    expect(prd).toContain('- Assumption: Three priorities are enough');
  });

  it('notes a contradiction in the margin of the section', () => {
    render(<Harness />);
    addItem('Nice-to-haves', 'Calendar sync');
    addItem('Explicitly out of scope', 'Calendar sync');
    const section = screen.getByRole('region', { name: 'Explicitly out of scope' });
    expect(section.textContent).toContain('“Calendar sync” is planned and also out of scope');
  });

  it('brings in the learner’s own pipeline answers for an empty section, on request', () => {
    render(<Harness pipeline={{ scopeOut: JSON.stringify(['Push notifications', 'Photos']) }} />);
    const section = screen.getByRole('region', { name: 'Explicitly out of scope' });
    expect(saved.outOfScope).toBeUndefined();
    fireEvent.click(within(section).getByRole('button', { name: 'Bring in from Pipeline sheet' }));
    expect(JSON.parse(saved.outOfScope!)).toEqual(['Push notifications', 'Photos']);
    expect(
      within(section).queryByRole('button', { name: 'Bring in from Pipeline sheet' }),
    ).toBeNull();
    // Sections the pipeline has nothing for offer no import.
    expect(
      within(screen.getByRole('region', { name: 'Goal' })).queryByRole('button', {
        name: 'Bring in from Pipeline sheet',
      }),
    ).toBeNull();
  });

  it('shows free text from earlier builds as items', () => {
    render(<Harness initial={{ mustHave: 'Track plants\nMark watered' }} />);
    expect(screen.getByRole('textbox', { name: 'Must-haves 2' })).toHaveProperty(
      'value',
      'Mark watered',
    );
  });

  it('starts over only when asked twice', () => {
    render(<Harness initial={{ summary: 'A goal', users: 'Students' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.summary).toBe('A goal');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.summary).toBe('');
    expect(saved.users).toBe('');
  });

  it('runs the PRD practice review and records attempts and reasons', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const prdCase = PRD_CASES[0]!;
    const first = prdCase.draft[0]!;
    const row = screen.getByText(first.text).closest('article')!;
    const wrong = PRD_FLAWS.find((flaw) => flaw.id !== first.flaw)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(saved.practiceAttempts).toBe('1');
    expect(within(row).getByText('Wrong')).toBeTruthy();
    // A wrong flag never gives the answer away until the third try.
    expect(within(row).queryByText(/Right flaw:/)).toBeNull();
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(within(row).getByText(/Right flaw:/).textContent).toContain(
      PRD_FLAWS.find((flaw) => flaw.id === first.flaw)!.label,
    );

    for (const line of prdCase.draft) {
      const lineRow = screen.getByText(line.text).closest('article')!;
      const right = PRD_FLAWS.find((flaw) => flaw.id === line.flaw)!;
      fireEvent.click(within(lineRow).getByRole('button', { name: right.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    expect(saved.practiceAttempts).toBe('4');
    expect(screen.getByText('✓ Review right')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check review' })).toBeNull();
  });

  it('blocks triage before review is right and limits kept must-haves to five', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('region', { name: 'Triage the must-haves' })).toBeNull();

    const prdCase = PRD_CASES[0]!;
    for (const line of prdCase.draft) {
      const row = screen.getByText(line.text).closest('article')!;
      const right = PRD_FLAWS.find((flaw) => flaw.id === line.flaw)!;
      fireEvent.click(within(row).getByRole('button', { name: right.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    const triage = screen.getByRole('region', { name: 'Triage the must-haves' });
    expect(triage).toBeTruthy();
    for (const item of prdCase.triage) {
      fireEvent.click(within(triage).getByRole('checkbox', { name: item.text }));
    }
    expect(JSON.parse(saved.practiceKeep!).length).toBe(5);
    expect(
      within(triage)
        .getAllByRole('checkbox')
        .filter((box) => box.hasAttribute('disabled')),
    ).toHaveLength(prdCase.triage.length - 5);
  });

  it('accepts the right triage set and lands the twist ruling', () => {
    const prdCase = PRD_CASES[0]!;
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    for (const line of prdCase.draft) {
      const row = screen.getByText(line.text).closest('article')!;
      const right = PRD_FLAWS.find((flaw) => flaw.id === line.flaw)!;
      fireEvent.click(within(row).getByRole('button', { name: right.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check review' }));
    const triage = screen.getByRole('region', { name: 'Triage the must-haves' });
    for (const item of prdCase.triage.filter((item) => item.need)) {
      fireEvent.click(within(triage).getByRole('checkbox', { name: item.text }));
    }
    fireEvent.click(within(triage).getByRole('button', { name: 'Check triage' }));
    expect(saved.labTwist).toBe(prdCase.id);
    expect(screen.getByText('✓ Must-haves right')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();

    fireEvent.click(
      screen.getByRole('radio', { name: prdCase.twistOptions[prdCase.twistAnswer]! }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('summarizes practice state safely and shows debrief only after close', () => {
    const prdCase = PRD_CASES[0]!;
    const flags = Object.fromEntries(prdCase.draft.map((line) => [line.id, line.flaw]));
    const keep = prdCase.triage.filter((item) => item.need).map((item) => item.id);
    const closed = [
      {
        caseId: prdCase.id,
        tier: prdCase.tier,
        score: 90,
        at: '2026-12-08T00:00:00Z',
      },
    ];
    const initial = {
      labMode: 'practice',
      labCase: prdCase.id,
      labTwist: prdCase.id,
      labCaseLog: JSON.stringify(closed),
      practiceFlags: JSON.stringify(flags),
      practiceKeep: JSON.stringify(keep),
      practiceTwist: String(prdCase.twistAnswer),
      practiceTwistChecked: 'true',
      practiceAttempts: '3',
      practiceHints: '["d1","triage"]',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(screen.getByText(`${prdCase.title} debrief`)).toBeTruthy();
    const progress = prdPracticeProgress(initial, prdCase);
    expect(progress.reviewRight).toBe(true);
    expect(progress.triageRight).toBe(true);
    expect(progress.twistRight).toBe(true);
    expect(progress.closed).toBe(true);
  });

  it('handles bad practice JSON safely', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: PRD_CASES[0]!.id,
          practiceFlags: '{bad',
          practiceKeep: '{bad',
          practiceTwist: 'oops',
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Check review' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Triage the must-haves' })).toBeNull();
  });

  it('three tries at the review do not reveal the triage reasons', () => {
    const prdCase = PRD_CASES[0]!;
    const flags = Object.fromEntries(prdCase.draft.map((line) => [line.id, line.flaw]));
    const wrongKeep = prdCase.triage.filter((item) => !item.need).map((item) => item.id);
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: prdCase.id,
          practiceFlags: JSON.stringify(flags),
          practiceReviewChecked: 'true',
          practiceAttempts: '4',
          practiceStepTries: JSON.stringify({ review: 3 }),
          practiceKeep: JSON.stringify(wrongKeep.slice(0, 5)),
          practiceTriageChecked: 'true',
        }}
      />,
    );
    for (const item of prdCase.triage)
      expect(screen.queryByText(item.why, { exact: false })).toBeNull();
  });
});
