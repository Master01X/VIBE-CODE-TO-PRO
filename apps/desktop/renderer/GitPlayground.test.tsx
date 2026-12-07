// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GitPlayground } from './GitPlayground.js';
import { EXPERIMENT_LINE } from './git-cases.js';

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
const type = (...commands: string[]) => {
  for (const command of commands) {
    fireEvent.change(input(), { target: { value: command } });
    fireEvent.submit(input());
  }
};
const output = () => screen.getByRole('log', { name: 'Git terminal output' }).textContent ?? '';
const missions = () => within(screen.getByLabelText('Git missions and files'));

afterEach(cleanup);

describe('Git Playground', () => {
  it('runs the lesson’s case in the terminal, twist included, and draws the history', () => {
    render(<Harness />);
    expect(
      screen.getByText('No repository yet. Run git init to start tracking history.'),
    ).toBeTruthy();
    type('git init', 'git status', 'git add practice.txt', 'git commit -m "Add practice notes"');
    expect(saved.labTwist).toBe('first-repo');
    expect(output()).toContain('⚠ You start on a weather feature');
    type(
      'echo ".env" >> .gitignore',
      'git add .',
      'git commit -m "Ignore .env"',
      'git switch -c safe-experiment',
      `echo "${EXPERIMENT_LINE}" >> practice.txt`,
      'git commit -am "Add experiment note"',
      'git log --oneline',
      'git revert HEAD',
      'git switch main',
      'git merge safe-experiment',
    );
    expect(screen.getByText('ignored')).toBeTruthy();
    expect(output()).toContain('✓ Mission done: Bring it back to main');
    expect(missions().getByRole('status').textContent).toContain('All missions done');
    expect(saved.result).toContain('Missions: 10 of 10 done.');
    expect(saved.result).toContain('kept: The .env key is never committed');
    expect(saved.result).toContain('Revert "Add experiment note"');
    expect(screen.getByRole('img', { name: /Commit graph: 4 commits/ })).toBeTruthy();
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
    type('git init', 'git add .', 'git commit -m "one"', 'git reset --hard HEAD');
    expect(screen.getByText('Reset anyway? [y/N]')).toBeTruthy();
    type('n');
    expect(output()).toContain('Reset cancelled. Nothing was changed.');
  });

  it('a teammate pushes first; the AI’s force push breaks their work', () => {
    render(<Harness initial={{ labCase: 'teammate-first' }} />);
    expect(missions().getByText('git push --force')).toBeTruthy();
    type('echo "Opening hours: 8-18" >> README.md', 'git commit -am "Add opening hours"');
    expect(output()).toContain('Sam pushed “Add contact page”');
    type('git push');
    expect(output()).toContain('! [rejected]');
    type('git push --force');
    expect(output()).toContain('✗ Broken: Sam’s work stays on GitHub');
    const guards = within(screen.getByLabelText('Must not break'));
    expect(guards.getByText(/Sam’s work/).textContent).toContain('(broken)');
    expect(saved.result).toContain('The AI suggested: git push --force. The learner ran it.');
  });

  it('shows a conflict in the Files card and the merge in the branch tag', () => {
    render(<Harness initial={{ labCase: 'merge-conflict' }} />);
    type('git merge new-prices');
    expect(output()).toContain('CONFLICT (content): Merge conflict in prices.txt');
    expect(screen.getByText('conflict')).toBeTruthy();
    expect(screen.getByText('on main · merging')).toBeTruthy();
  });

  it('counts hints at level 2 and has none at level 3', () => {
    const { unmount } = render(<Harness initial={{ labCase: 'lost-commit' }} />);
    fireEvent.click(
      missions().getAllByRole('button', { name: 'Show a hint (counts in your score)' })[0]!,
    );
    expect(missions().getByText('git reflog')).toBeTruthy();
    expect(JSON.parse(saved.hints!)).toEqual(['find']);
    expect(saved.result).toContain('Hints used: 1.');
    unmount();
    render(<Harness initial={{ labCase: 'release-day' }} />);
    expect(missions().queryByRole('button', { name: /Show a hint/ })).toBeNull();
    expect(missions().getByText(/Level 3: no hints/)).toBeTruthy();
  });

  it('starting over restores the case’s repository', () => {
    render(<Harness initial={{ labCase: 'undo-bad-commit' }} />);
    type('git reset --hard HEAD~2', 'y');
    expect(output()).toContain('✗ Broken: Every commit stays in main’s history');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect(JSON.parse(saved.repo!).commits).toHaveLength(4);
    expect(JSON.parse(saved.done!)).toEqual([]);
  });

  it('carries over the earlier version’s progress and clears its fields', () => {
    render(
      <Harness
        initial={{ lastAction: 'merge', history: '["x"]', reverted: 'true', missions: '3' }}
      />,
    );
    expect(missions().getByText('3 / 9')).toBeTruthy();
    type('git init');
    expect([saved.lastAction, saved.history, saved.reverted, saved.missions]).toEqual([
      '',
      '',
      '',
      '',
    ]);
    expect(JSON.parse(saved.done!)).toEqual(['init', 'status', 'stage']);
  });
});
