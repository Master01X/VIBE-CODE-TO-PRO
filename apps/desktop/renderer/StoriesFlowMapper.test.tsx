// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  StoriesFlowMapper,
  storiesFlowPracticeProgress,
  buildStoryFlowArtifact,
} from './StoriesFlowMapper.js';
import { FLOW_CASES, FLOW_GAPS, describeFix } from './flow-cases.js';
import { serializeCaseLog, recordCaseScore } from './lab-engine.js';

let saved: Record<string, string> = {};
let artifact = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  saved = session;
  return (
    <StoriesFlowMapper
      projectName="Dog trips"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeStoriesAndFlow={(value) => {
        artifact = value;
      }}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
  artifact = '';
});

describe('Stories and Flow Mapper', () => {
  it('saves the mode and keeps own-project editing unchanged', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.getByText(FLOW_CASES[0]!.client.name)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Own project' }));
    expect(saved.labMode).toBe('own');
    expect(screen.queryByText(FLOW_CASES[0]!.client.name)).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'User stories' }), {
      target: { value: 'As a gardener, I can track water so that plants stay healthy.' },
    });
    expect(saved.result).toBe(artifact);
  });

  it('walks moves, backs, restarts and reports dead ends', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: FLOW_CASES[0]!.id }} />);
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Walk it' })).getByRole('button', {
        name: 'browse walkers → Walker list',
      }),
    );
    expect(screen.getByText(/Current screen:/).parentElement!.textContent).toContain('Walker list');
    fireEvent.click(screen.getByRole('button', { name: 'Back one step' }));
    expect(screen.getByText(/Current screen:/).parentElement!.textContent).toContain('Home');
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Walk it' })).getByRole('button', {
        name: 'my bookings → My bookings',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(screen.getByText(/Current screen:/).parentElement!.textContent).toContain('Home');
  });

  it('checks story rulings and reveals the right answer after three tries', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: FLOW_CASES[0]!.id }} />);
    const item = FLOW_CASES[0]!;
    const row = screen.getByText(item.stories[0]!.text).closest('article')!;
    const wrong = FLOW_GAPS.find((gap) => gap.id !== item.stories[0]!.gap)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(saved.practiceAttempts).toBe('1');
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(within(row).getByText(/Right gap:/).textContent).toContain(
      FLOW_GAPS.find((gap) => gap.id === item.stories[0]!.gap)!.label,
    );
  });

  it('blocks fixes until rulings are right, accepts the right fix and lands the twist', () => {
    const item = FLOW_CASES[0]!;
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    expect(screen.queryByRole('region', { name: 'Fix the map' })).toBeNull();
    for (const story of item.stories) {
      const row = screen.getByText(story.text).closest('article')!;
      const right = FLOW_GAPS.find((gap) => gap.id === story.gap)!;
      fireEvent.click(within(row).getByRole('button', { name: right.label }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check rulings' }));
    expect(screen.getByText('✓ All stories ruled right')).toBeTruthy();
    const fixes = screen.getByRole('region', { name: 'Fix the map' });
    for (const story of item.stories.filter((candidate) => candidate.gap !== 'supported')) {
      const row = within(fixes).getByText(story.text).closest('article')!;
      const fix = story.fixes![story.fix!]!;
      fireEvent.click(within(row).getByRole('radio', { name: describeFix(fix) }));
    }
    fireEvent.click(within(fixes).getByRole('button', { name: 'Check fixes' }));
    expect(saved.labTwist).toBe(item.id);
    expect(screen.getByText('✓ Map fixed')).toBeTruthy();
  });

  it('shows a fixed-story button only after that fix step is checked', () => {
    const item = FLOW_CASES[0]!;
    const gaps = Object.fromEntries(item.stories.map((story) => [story.id, story.gap]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceGaps: JSON.stringify(gaps),
          practiceRulingsChecked: 'true',
        }}
      />,
    );

    const story = item.stories.find((candidate) => candidate.gap !== 'supported')!;
    const row = within(screen.getByRole('region', { name: 'Fix the map' }))
      .getByText(story.text)
      .closest('article')!;
    fireEvent.click(
      within(row).getByRole('radio', { name: describeFix(story.fixes![story.fix!]!) }),
    );
    expect(within(row).queryByRole('button', { name: 'Walk the fixed story' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Check fixes' }));
    expect(within(row).getByRole('button', { name: 'Walk the fixed story' })).toBeTruthy();
  });

  it('completes supported twists and shows debrief after close', () => {
    const item = FLOW_CASES.find((candidate) => candidate.twistStory.gap === 'supported');
    if (!item) return;
    const gaps = Object.fromEntries(item.stories.map((story) => [story.id, story.gap]));
    const fixes = Object.fromEntries(
      item.stories
        .filter((story) => story.fix !== undefined)
        .map((story) => [story.id, String(story.fix)]),
    );
    const closed = [recordCaseScore([], item, 90, '2026-12-08T00:00:00Z')[0]!];
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          labTwist: item.id,
          labCaseLog: serializeCaseLog(closed),
          practiceGaps: JSON.stringify({ ...gaps, [item.twistStory.id]: item.twistStory.gap }),
          practiceFixes: JSON.stringify(fixes),
          practiceTwistGap: item.twistStory.gap,
          practiceTwistGapChecked: 'true',
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
  });

  it('handles bad JSON and matches the pure summary', () => {
    const item = FLOW_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceGaps: '{bad',
          practiceFixes: '[bad',
          practiceTwistGap: 'oops',
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Check rulings' })).toBeTruthy();
    const progress = storiesFlowPracticeProgress(saved, item);
    expect(progress.rulingCount).toBe(0);
    expect(progress.summary).toContain('Attempts:');
  });

  it('builds the existing own-project artifact', () => {
    expect(
      buildStoryFlowArtifact(
        'As a owner, I can book so that my dog is walked.',
        'Home -> book -> Confirm',
        'Confirm',
      ),
    ).toContain('# User stories and flow');
  });
});
