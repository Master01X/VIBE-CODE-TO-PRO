// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MvpCutter, buildMvpArtifact, mvpPracticeProgress } from './MvpCutter.js';
import { MVP_BUCKETS, MVP_CASES } from './mvp-cases.js';

let saved: Record<string, string> = {};
let mvpList = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <MvpCutter
      projectName="Focus Garden"
      session={session}
      pipelineSession={{}}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeMvpList={(value) => {
        mvpList = value;
      }}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  mvpList = '';
});

describe('MVP Cutter', () => {
  it('keeps the own-project tool and writes the MVP artifact', () => {
    render(<Harness />);
    expect(screen.queryByLabelText('Case card')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'New MVP feature' }), {
      target: { value: 'Export a report' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add feature' }));
    expect(saved.features).toContain('Export a report');
    expect(saved.result).toBe(mvpList);
  });

  it('saves labMode and runs the practice assumption check', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByText(/Ana, plant swap organiser/)).toBeTruthy();
    const item = MVP_CASES[0]!;
    fireEvent.click(screen.getByRole('radio', { name: item.assumptions[0]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(saved.practiceAttempts).toBe('1');
    expect(screen.queryByText(/Right assumption:/)).toBeNull();
    expect(saved.practiceAssumption).toBe('0');
  });

  it('reveals a wrong assumption after three tries and shows a done state', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = MVP_CASES[0]!;
    fireEvent.click(screen.getByRole('radio', { name: item.assumptions[0]! }));
    const check = screen.getByRole('button', { name: 'Check' });
    fireEvent.click(check);
    fireEvent.click(check);
    fireEvent.click(check);
    expect(screen.getByText(/Right assumption:/).parentElement?.textContent).toContain(
      item.assumptions[item.assumptionAnswer],
    );
    fireEvent.click(screen.getByRole('radio', { name: item.assumptions[item.assumptionAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('✓ Key assumption found')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
  });

  it('blocks sorting until the assumption is right and limits essentials', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('region', { name: 'Sort the wishlist' })).toBeNull();
    const item = MVP_CASES[0]!;
    fireEvent.click(screen.getByRole('radio', { name: item.assumptions[item.assumptionAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    const sorting = screen.getByRole('region', { name: 'Sort the wishlist' });
    const essentials = MVP_CASES[0]!.features.filter((feature) => feature.bucket === 'essential');
    essentials.slice(0, 4).forEach((feature) => {
      fireEvent.click(
        within(sorting).getByRole('button', {
          name: `Essential for ${feature.text}`,
        }),
      );
    });
    expect(within(sorting).getByText(/Essential:/).textContent).toContain(`${essentials.length}`);
  });

  it('runs sorting and the twist, and builds the debriet summary', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          practiceAssumption: '2',
          practiceAssumptionChecked: 'true',
        }}
      />,
    );
    const item = MVP_CASES[0]!;
    for (const feature of item.features) {
      const bucket = MVP_BUCKETS.find((candidate) => candidate.id === feature.bucket)!;
      fireEvent.click(screen.getByRole('button', { name: `${bucket.label} for ${feature.text}` }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check sorting' }));
    expect(saved.labTwist).toBe(item.id);
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('uses a pure progress summary and handles bad saved JSON', () => {
    const item = MVP_CASES[0]!;
    const bad = mvpPracticeProgress(
      { practiceAssumption: 'x', practiceBuckets: '{bad', practiceAttempts: 'nope' },
      item,
    );
    expect(bad.sortingCount).toBe(0);
    expect(bad.attempts).toBe(0);
    expect(bad.summary).toContain('Practice case');

    const own = buildMvpArtifact([
      { id: 'one', name: 'One', value: 'High', effort: 'Medium', keep: true, reason: '' },
      { id: 'two', name: 'Two', value: 'Low', effort: 'High', keep: false, reason: 'Wait' },
    ]);
    expect(own).toContain('Selection check: Ready for review');
  });

  it('exposes hints and clears only practice fields on start over', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labTwist: 'plant-swap',
          features: '[]',
          result: 'owned',
          practiceAssumption: '2',
          practiceAttempts: '4',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceAssumption).toBe('');
    expect(saved.practiceAttempts).toBe('');
    expect(saved.features).toBe('[]');
    expect(saved.result).toBe('owned');
  });

  it('three tries at the assumption do not reveal the sorting answers', () => {
    const item = MVP_CASES[0]!;
    const wrong = Object.fromEntries(
      item.features.map((feature) => [feature.id, feature.bucket === 'out' ? 'later' : 'out']),
    );
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceAssumption: String(item.assumptionAnswer),
          practiceAssumptionChecked: 'true',
          practiceAttempts: '4',
          practiceStepTries: JSON.stringify({ assumption: 3 }),
          practiceBuckets: JSON.stringify(wrong),
          practiceBucketsChecked: 'true',
        }}
      />,
    );
    expect(screen.getAllByText('Look again').length).toBeGreaterThan(0);
    for (const feature of item.features)
      expect(screen.queryByText(feature.why, { exact: false })).toBeNull();
    expect(screen.queryByText(item.twistWhy)).toBeNull();
  });
});
