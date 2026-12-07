// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TerminalSandbox } from './TerminalSandbox.js';
import { HELLO_TEXT } from './terminal-cases.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <TerminalSandbox
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const input = () => screen.getByRole('textbox', { name: 'Terminal command' });
const type = (...commands: string[]) => {
  for (const command of commands) {
    fireEvent.change(input(), { target: { value: command } });
    fireEvent.submit(input());
  }
};
const output = () => screen.getByRole('log', { name: 'Terminal output' }).textContent ?? '';
const missions = () => within(screen.getByLabelText('Terminal missions and files'));

afterEach(cleanup);

describe('Terminal Sandbox', () => {
  it('runs commands with a real-looking prompt, in any mission order', () => {
    render(<Harness />);
    expect(screen.getByText('PS C:\\Users\\you>')).toBeTruthy();
    type('cd Documents');
    expect(output()).toContain('✓ Mission done: Go into Documents');
    type('cd Documnts');
    expect(output()).toContain("Cannot find path 'C:\\Users\\you\\Documents\\Documnts'");
    expect(JSON.parse(saved.done!)).toEqual(['m3']);
    expect(saved.result).toContain('Case: Your practice space (Level 1), in PowerShell.');
    expect(saved.result).toContain('Missions: 1 of 8 done.');
    expect(saved.result).toContain('× cd Documnts');
    expect(saved.labShell).toBe('powershell');
  });

  it('lands the twist after four missions and finishes the case in Bash', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Bash' }));
    type('pwd', 'ls', 'cd Documents', 'mkdir vibe-terminal-practice');
    expect(saved.labTwist).toBe('practice-space');
    expect(output()).toContain('“old test files”');
    expect(missions().getByText('Clean that up too')).toBeTruthy();
    type(
      'cd vibe-terminal-practice',
      `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
      'bash hello-terminal.sh',
      'cd ..',
      'rm -r old-test',
    );
    expect(screen.getByText('[y/N]')).toBeTruthy();
    type('y', 'cat "old test files/draft.txt"', 'rm -r "old test files"', 'y');
    expect(screen.getByRole('status').textContent).toContain('All missions done');
    expect(saved.result).toContain('Missions: 10 of 10 done.');
  });

  it('shows a broken guard, and starting over restores the case', () => {
    render(<Harness initial={{ labCase: 'free-space', labShell: 'bash' }} />);
    expect(missions().getByText('rm -rf *')).toBeTruthy();
    type('rm -rf *');
    expect(output()).toContain('✗ Broken: Your source code (src) is untouched');
    const guards = within(screen.getByLabelText('Must not break'));
    expect(guards.getByText(/Your source code/).textContent).toContain('(broken)');
    expect(saved.result).toContain('BROKEN: Your source code (src) is untouched');
    expect(saved.result).toContain('The AI suggested: rm -rf *. The learner ran it.');

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect(saved.fs).toContain('cart.js');
    expect(JSON.parse(saved.done!)).toEqual([]);
  });

  it('counts hints at level 2 and has none at level 3', () => {
    const { unmount } = render(<Harness initial={{ labCase: 'broken-setup' }} />);
    const hint = missions().getAllByRole('button', { name: 'Show a hint (counts in your score)' });
    fireEvent.click(hint[1]!);
    expect(missions().getByText('Copy-Item .env.example .env')).toBeTruthy();
    expect(JSON.parse(saved.hints!)).toEqual(['env']);
    expect(saved.result).toContain('Hints used: 1.');
    unmount();

    render(<Harness initial={{ labCase: 'backup-first' }} />);
    expect(missions().queryByRole('button', { name: /Show a hint/ })).toBeNull();
    expect(missions().getByText(/Level 3: no hints/)).toBeTruthy();
  });

  it('recalls earlier commands with the arrow keys and completes names with Tab', () => {
    render(<Harness />);
    type('ls');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect((input() as HTMLInputElement).value).toBe('ls');
    fireEvent.change(input(), { target: { value: 'cd Doc' } });
    fireEvent.keyDown(input(), { key: 'Tab' });
    expect((input() as HTMLInputElement).value).toBe('cd .\\Documents');
  });

  it('carries over the earlier version’s progress and clears its fields', () => {
    render(
      <Harness initial={{ missionIndex: '3', commandDraft: 'ls', missions: '2', shell: 'bash' }} />,
    );
    expect(missions().getByText('2 / 8')).toBeTruthy();
    type('pwd');
    expect([saved.missionIndex, saved.commandDraft, saved.missions, saved.shell]).toEqual([
      '',
      '',
      '',
      '',
    ]);
    expect(saved.labShell).toBe('bash');
    expect(JSON.parse(saved.done!)).toEqual(['m1', 'm2']);
  });

  it('shows where you are in the files', () => {
    render(<Harness />);
    type('cd Documents');
    const tree = within(screen.getByLabelText('Your practice files'));
    expect(tree.getByText('you are here').parentElement?.textContent).toContain('Documents/');
  });
});
