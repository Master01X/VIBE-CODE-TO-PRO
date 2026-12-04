// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TerminalSandbox } from './TerminalSandbox.js';
import { HELLO_TEXT } from './terminal-missions.js';

let saved: Record<string, string> = {};

const Harness = () => {
  const [session, setSession] = useState<Record<string, string>>({});
  saved = session;
  return (
    <TerminalSandbox
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const input = () => screen.getByRole('textbox', { name: 'Terminal command' });
const type = (command: string) => {
  fireEvent.change(input(), { target: { value: command } });
  fireEvent.submit(input());
};
const output = () => screen.getByRole('log', { name: 'Terminal output' }).textContent ?? '';

afterEach(cleanup);

describe('Terminal Sandbox', () => {
  it('runs commands with a real-looking prompt and keeps the work', () => {
    render(<Harness />);
    expect(screen.getByText('PS C:\\Users\\you>')).toBeTruthy();
    type('Get-Location');
    expect(output()).toContain('PS C:\\Users\\you> Get-Location');
    expect(output()).toContain('✓ Mission 1 complete: Find out where you are');
    type('cd Documnts');
    expect(output()).toContain("Cannot find path 'C:\\Users\\you\\Documnts'");
    expect(saved.missions).toBe('1');
    expect(saved.result).toContain('Mission log (PowerShell): 1 of 8 missions complete.');
    expect(saved.result).toContain('× cd Documnts');
  });

  it('completes the missions in Bash, confirming the folder delete', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Bash' }));
    for (const command of [
      'pwd',
      'ls',
      'cd Documents',
      'mkdir vibe-terminal-practice',
      'cd vibe-terminal-practice',
      `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
      'bash hello-terminal.sh',
      'cd ..',
      'rm -r old-test',
    ])
      type(command);
    expect(screen.getByText('[y/N]')).toBeTruthy();
    expect(saved.missions).toBe('7');
    type('y');
    expect(saved.missions).toBe('8');
    expect(screen.getByRole('status').textContent).toContain('All missions complete');
    expect(saved.result).toContain('Mission log (Bash): 8 of 8 missions complete.');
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

  it('gives a hint only when asked, and shows where you are in the files', () => {
    render(<Harness />);
    expect(screen.queryByText('Get-Location (or pwd)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show a hint' }));
    expect(screen.getByText('Get-Location (or pwd)')).toBeTruthy();
    type('cd Documents');
    const tree = within(screen.getByLabelText('Your practice files'));
    expect(tree.getByText('you are here').parentElement?.textContent).toContain('Documents/');
  });

  it('clears the fields of the earlier terminal on the first command', () => {
    const Legacy = () => {
      const [session, setSession] = useState<Record<string, string>>({
        missionIndex: '3',
        history: '["PS> pwd"]',
        commandDraft: 'ls',
      });
      saved = session;
      return (
        <TerminalSandbox
          session={session}
          onChangeField={(field, value) =>
            setSession((current) => ({ ...current, [field]: value }))
          }
        />
      );
    };
    render(<Legacy />);
    type('pwd');
    expect([saved.missionIndex, saved.history, saved.commandDraft]).toEqual(['', '', '']);
  });

  it('starts over only after confirming', () => {
    render(<Harness />);
    type('mkdir junk');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect(saved.fs).not.toContain('junk');
    expect(saved.missions).toBe('0');
  });
});
