// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { OwnStageFlow } from './OwnStageFlow.js';
import type { OwnFlow } from './own-flows.js';

const flow: OwnFlow = {
  stages: [
    { id: 'one', label: 'First', question: 'What comes first here?', help: 'Help for one.' },
    { id: 'two', label: 'Second', question: 'What comes second here?', help: 'Help for two.' },
  ],
  checks: [
    { id: 'a', stage: 'one', label: 'One is written', state: 'ok', hint: 'Write one.' },
    { id: 'b', stage: 'two', label: 'Two is written', state: 'todo', hint: 'Write two.' },
    { id: 'c', stage: 'two', label: 'Two is safe', state: 'warn', hint: 'Remove the key.' },
  ],
};

const Harness = () => {
  const [active, setActive] = useState('one');
  return (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Test stages"
      checksLabel="Test checks"
      editor={<textarea aria-label={`Editor ${active}`} />}
      sheet={<p>Sheet</p>}
    />
  );
};

afterEach(cleanup);

describe('OwnStageFlow', () => {
  it('shows one stage at a time with its notes, and moves with Next, Back and the rail', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Test stages' });
    expect(within(rail).getByRole('button', { name: /First/ }).getAttribute('aria-current')).toBe(
      'step',
    );
    expect(screen.getByText('What comes first here?')).toBeTruthy();
    expect(screen.getByText('Stage 1 of 2')).toBeTruthy();
    // Stage one is met: no notes, a clear status instead; Back is disabled on the first stage.
    expect(screen.getByRole('status').textContent).toMatch(/reads clearly/);
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next: Second' }));
    expect(screen.getByRole('textbox', { name: 'Editor two' })).toBeTruthy();
    const notes = screen.getByRole('list', { name: 'Notes on this stage' });
    expect(
      within(notes)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Write two.', 'Remove the key.']);
    expect(screen.queryByRole('button', { name: /^Next:/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('What comes first here?')).toBeTruthy();
    fireEvent.click(within(rail).getByRole('button', { name: /Second/ }));
    expect(screen.getByText('What comes second here?')).toBeTruthy();
  });

  it('marks the rail by stage state and lists every check, outside a lab in place', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Test stages' });
    expect(within(rail).getByRole('button', { name: /First/ }).textContent).toContain('✓');
    expect(within(rail).getByRole('button', { name: /Second/ }).textContent).toContain(
      '(needs work)',
    );
    const checks = screen.getByRole('complementary', { name: 'Test checks' });
    expect(within(checks).getByText('1 of 3')).toBeTruthy();
    expect(within(checks).getByText('Two is safe').textContent).toContain('(needs work)');
    // The stage names in the checks list open their stage.
    fireEvent.click(within(checks).getByRole('button', { name: 'Second' }));
    expect(screen.getByText('What comes second here?')).toBeTruthy();
  });

  it('gives an untouched stage one note, not the whole list', () => {
    const untouched: OwnFlow = {
      stages: flow.stages,
      checks: [
        { id: 'x', stage: 'one', label: 'X', state: 'todo', hint: 'First thing.' },
        { id: 'y', stage: 'one', label: 'Y', state: 'todo', hint: 'Second thing.' },
        { id: 'z', stage: 'two', label: 'Z', state: 'todo', hint: 'Other stage.' },
      ],
    };
    render(
      <OwnStageFlow
        flow={untouched}
        active="one"
        onSelect={() => undefined}
        railLabel="Rail"
        checksLabel="Checks"
        editor={null}
        sheet={null}
      />,
    );
    const notes = screen.getByRole('list', { name: 'Notes on this stage' });
    expect(
      within(notes)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['First thing.']);
  });
});
