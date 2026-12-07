// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StackExplorer, stackPracticeProgress } from './StackExplorer.js';
import { STACK_CASES, STACK_LAYERS } from './stack-cases.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <StackExplorer
      projectName="Focus Garden"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

describe('Stack Explorer', () => {
  it('keeps own mode and saves labMode in practice mode', () => {
    render(<Harness />);
    expect(screen.getByText('Layer cards')).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Technology layer' })).getByRole('button', {
        name: 'Database',
      }),
    );
    expect(saved.layer).toBe('Database');
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('places jobs, reveals three-check answers, and blocks the flow before jobs are right', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = STACK_CASES[0]!;
    for (const job of item.jobs) {
      const wrong = STACK_LAYERS.find((layer) => layer.id !== job.layer)!;
      fireEvent.click(screen.getByRole('button', { name: `${wrong.label} for ${job.text}` }));
    }
    const check = screen.getByRole('button', { name: 'Check' });
    fireEvent.click(check);
    fireEvent.click(check);
    fireEvent.click(check);
    expect(screen.getAllByText(/Look again/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('region', { name: 'Trace the request' })).toBeNull();
  });

  it('after three wrong orders shows where each step belongs and the reason once', () => {
    const item = STACK_CASES[0]!;
    const jobs = Object.fromEntries(item.jobs.map((job) => [job.id, job.layer]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceJobs: JSON.stringify(jobs),
          practiceJobsChecked: 'true',
          practiceOrder: JSON.stringify(item.flowShown),
        }}
      />,
    );
    const trace = screen.getByRole('region', { name: 'Trace the request' });
    const check = within(trace).getByRole('button', { name: 'Check order' });
    fireEvent.click(check);
    fireEvent.click(check);
    expect(within(trace).queryByText(item.flowWhy)).toBeNull();
    expect(within(trace).queryByText(/Belongs at step/)).toBeNull();
    fireEvent.click(check);
    expect(within(trace).getAllByText(item.flowWhy)).toHaveLength(1);
    const misplaced = item.flowShown.filter((id, index) => item.flow[index]!.id !== id);
    expect(within(trace).getAllByText(/Belongs at step/)).toHaveLength(misplaced.length);
    const first = item.flow.find((step) => step.id === item.flowShown[0])!;
    const row = within(trace).getByRole('article', { name: first.text });
    const place = item.flow.indexOf(first) + 1;
    expect(within(row).getByText(new RegExp(`Belongs at step ${place}\\.`))).toBeTruthy();
  });

  it('fades hints by level: shown at level 1, counted behind a button at level 2, none at level 3', () => {
    const one = STACK_CASES.find((c) => c.tier === 1 && c.hints?.j3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: one.id }} />);
    expect(screen.getByText(`Hint: ${one.hints!.j3!}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    cleanup();

    const two = STACK_CASES.find((c) => c.tier === 2 && c.hints?.j3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: two.id }} />);
    expect(screen.queryByText(`Hint: ${two.hints!.j3!}`)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByText(`Hint: ${two.hints!.j3!}`)).toBeTruthy();
    expect(JSON.parse(saved.practiceHints ?? '[]')).toEqual(['j3']);
    cleanup();

    const three = STACK_CASES.find((c) => c.tier === 3)!;
    render(<Harness initial={{ labMode: 'practice', labCase: three.id }} />);
    expect(screen.queryByText(/^Hint:/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
  });

  it('traces the request, saves moves, accepts the right order, and runs the twist', () => {
    const item = STACK_CASES[0]!;
    const jobs = Object.fromEntries(item.jobs.map((job) => [job.id, job.layer]));
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceJobs: JSON.stringify(jobs),
          practiceJobsChecked: 'true',
          practiceOrder: JSON.stringify(item.flowShown),
        }}
      />,
    );
    const trace = screen.getByRole('region', { name: 'Trace the request' });
    const step = item.flow.find((candidate) => candidate.id === item.flowShown[0])!;
    fireEvent.click(within(trace).getByRole('button', { name: `Move down ${step.text}` }));
    expect(saved.practiceOrder).toBeTruthy();
    expect(JSON.parse(saved.practiceOrder!).length).toBe(item.flow.length);

    for (let index = 0; index < item.flow.length; index += 1) {
      let current = JSON.parse(saved.practiceOrder!) as string[];
      let targetIndex = current.indexOf(item.flow[index]!.id);
      while (targetIndex > index) {
        const targetId = current[targetIndex]!;
        const text = item.flow.find((candidate) => candidate.id === targetId)!.text;
        fireEvent.click(screen.getByRole('button', { name: `Move up ${text}` }));
        current = JSON.parse(saved.practiceOrder!) as string[];
        targetIndex = current.indexOf(item.flow[index]!.id);
      }
      while (targetIndex < index) {
        const targetId = current[targetIndex]!;
        const text = item.flow.find((candidate) => candidate.id === targetId)!.text;
        fireEvent.click(screen.getByRole('button', { name: `Move down ${text}` }));
        current = JSON.parse(saved.practiceOrder!) as string[];
        targetIndex = current.indexOf(item.flow[index]!.id);
      }
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check order' }));
    expect(saved.labTwist).toBe(item.id);
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');
  });

  it('builds a pure summary and handles bad saved JSON', () => {
    const item = STACK_CASES[0]!;
    const progress = stackPracticeProgress(
      { practiceJobs: '{bad', practiceOrder: '[]', practiceAttempts: 'nope' },
      item,
    );
    expect(progress.jobsCount).toBe(0);
    expect(progress.attempts).toBe(0);
    expect(progress.summary).toContain('Practice case');
  });

  it('shows no job or flow answers hidden by job-only tries', () => {
    const item = STACK_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceJobs: '{}',
          practiceJobsChecked: 'true',
          practiceAttempts: '4',
          practiceStepTries: JSON.stringify({ jobs: 3 }),
        }}
      />,
    );
    expect(screen.queryByRole('region', { name: 'Trace the request' })).toBeNull();
  });

  it('clears only practice fields on start over', () => {
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: STACK_CASES[0]!.id,
          labTwist: STACK_CASES[0]!.id,
          layer: 'Frontend',
          result: 'owned',
          practiceJobs: '{}',
          practiceAttempts: '4',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceJobs).toBe('');
    expect(saved.practiceAttempts).toBe('');
    expect(saved.layer).toBe('Frontend');
    expect(saved.result).toBe('owned');
  });
});
