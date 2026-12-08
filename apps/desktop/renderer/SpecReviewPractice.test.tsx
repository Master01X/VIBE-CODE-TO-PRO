// @vitest-environment jsdom

import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SummaryPractice } from './SummaryPractice.js';
import { PackReviewPractice } from './PackReviewPractice.js';
import { SUMMARY_CASES, REVIEW_CASES, CHECK_RESULTS } from './spec-review-cases.js';
import { practiceScore, recordPracticeFirstCheck } from './spec-review-practice.js';

afterEach(cleanup);

const SummaryHarness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  return (
    <SummaryPractice
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const ReviewHarness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  return (
    <PackReviewPractice
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

describe('Spec review practice', () => {
  it('saves labMode and keeps own content in its own mode', () => {
    const Harness = () => {
      const [session, setSession] = useState<Record<string, string>>({});
      return (
        <SummaryPractice
          session={session}
          onChangeField={(field, value) => {
            setSession((current) => ({ ...current, [field]: value }));
          }}
          ownContent={<div>Own summary content</div>}
        />
      );
    };
    render(<Harness />);
    expect(screen.getByText('Own summary content')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByText('Own summary content')).toBeNull();
  });

  it('blocks Summary step 2 until step 1 is right and reveals only step 1', () => {
    render(<SummaryHarness initial={{ labMode: 'practice' }} />);
    const item = SUMMARY_CASES[0]!;
    expect(screen.queryByText('2. Cite the source')).toBeNull();

    for (let index = 0; index < item.lines.length; index += 1) {
      const buttons = screen.getAllByRole('button', { name: 'Unsupported' });
      if (buttons[0]) fireEvent.click(buttons[0]!);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(screen.getAllByText('Look again…').length).toBeGreaterThan(0);
    expect(screen.queryByText('2. Cite the source')).toBeNull();

    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    }
    expect(screen.queryByText('2. Cite the source')).toBeNull();
  });

  it('closes a right Summary twist and shows the debrief', () => {
    const item = SUMMARY_CASES[0]!;
    const lines = Object.fromEntries(item.lines.map((line) => [line.id, line.check]));
    render(
      <SummaryHarness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          labTwist: item.id,
          practiceLines: JSON.stringify(lines),
          practiceLinesChecked: 'true',
          practiceSources: JSON.stringify(
            Object.fromEntries(
              item.lines
                .filter((line) => line.check === 'confirmed' || line.check === 'contradicts')
                .map((line) => [line.id, line.sources[0]]),
            ),
          ),
          practiceSourcesChecked: 'true',
        }}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: item.twistOptions[item.twistAnswer] ?? '' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(
      screen.getByText(/Case complete: .*\/100 on first checks\. The debrief is below\./),
    ).toBeTruthy();
  });

  it('uses local Pack review steps and hides the next step before step 1 is right', () => {
    render(<ReviewHarness initial={{ labMode: 'practice' }} />);
    const item = REVIEW_CASES[0]!;
    expect(screen.queryByText('2. Judge the critic')).toBeNull();
    for (const row of item.checks) {
      const wrong = CHECK_RESULTS.find((result) => result.id !== row.result)!;
      const buttons = screen.getAllByRole('button', { name: wrong.label ?? '' });
      if (buttons[0]) fireEvent.click(buttons[0]!);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check results' }));
    expect(screen.getAllByText('Look again…').length).toBeGreaterThan(0);
    expect(screen.queryByText('2. Judge the critic')).toBeNull();
  });

  it('records first checks once and calculates a local score', () => {
    let checks = recordPracticeFirstCheck(undefined, 'lines', 3, 4);
    checks = recordPracticeFirstCheck(JSON.stringify(checks), 'lines', 4, 4);
    checks = recordPracticeFirstCheck(JSON.stringify(checks), 'twist', 1, 1);
    expect(checks.lines).toEqual({ right: 3, total: 4 });
    expect(practiceScore(checks)).toBe(80);
  });

  it('does not hide bad saved JSON', () => {
    render(
      <SummaryHarness
        initial={{ labMode: 'practice', practiceLines: '{bad', practiceHints: 'oops' }}
      />,
    );
    expect(screen.getByText('1. Check each line')).toBeTruthy();
  });
});
