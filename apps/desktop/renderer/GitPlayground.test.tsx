// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GitPlayground } from './GitPlayground.js';
import { EXPERIMENT_LINE } from './git-missions.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <GitPlayground
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const input = () => screen.getByRole('textbox', { name: 'Git terminal command' });
const type = (command: string) => {
  fireEvent.change(input(), { target: { value: command } });
  fireEvent.submit(input());
};
const output = () => screen.getByRole('log', { name: 'Git terminal output' }).textContent ?? '';

afterEach(cleanup);

describe('Git Playground', () => {
  it('runs the whole lesson in the terminal and draws the history', () => {
    render(<Harness />);
    expect(
      screen.getByText('No repository yet. Run git init to start tracking history.'),
    ).toBeTruthy();
    for (const command of [
      'git init',
      'git status',
      'git add practice.txt',
      'git commit -m "Add practice notes"',
      'git switch -c safe-experiment',
      `echo "${EXPERIMENT_LINE}" >> practice.txt`,
      'git add practice.txt',
      'git commit -m "Add experiment note"',
      'git log --oneline',
      'git revert HEAD',
      'git switch main',
      'git merge safe-experiment',
    ])
      type(command);
    expect(output()).toContain('✓ Mission 9 complete: Bring it back to main');
    expect(saved.missions).toBe('9');
    expect(saved.result).toContain('Mission log (Git): 9 of 9 missions complete.');
    expect(saved.result).toContain('Revert "Add experiment note"');
    expect(screen.getByRole('img', { name: /Commit graph: 3 commits/ })).toBeTruthy();
    expect(screen.getByText('on main')).toBeTruthy();
  });

  it('edits a file in the Files card and shows its status', () => {
    render(<Harness />);
    type('git init');
    expect(screen.getByText('untracked')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit practice.txt' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Edit practice.txt' }), {
      target: { value: 'Changed in the editor' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    type('cat practice.txt');
    expect(output()).toContain('Changed in the editor');
  });

  it('asks before git reset --hard', () => {
    render(<Harness />);
    for (const command of ['git init', 'git add .', 'git commit -m "one"']) type(command);
    type('git reset --hard HEAD');
    expect(screen.getByText('Reset anyway? [y/N]')).toBeTruthy();
    type('n');
    expect(output()).toContain('Reset cancelled. Nothing was changed.');
  });

  it('clears the fields of the earlier Git Playground', () => {
    render(<Harness initial={{ lastAction: 'merge', history: '["x"]', reverted: 'true' }} />);
    type('git init');
    expect([saved.lastAction, saved.history, saved.reverted]).toEqual(['', '', '']);
  });
});
