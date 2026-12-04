import { describe, expect, it } from 'vitest';
import {
  answerDelete,
  completeCommandLine,
  initialTerminalState,
  nodeAt,
  parseCommandLine,
  promptFor,
  readTerminalState,
  runTerminalCommand,
  type TerminalState,
} from './terminal-sim.js';
import { advanceMissions, HELLO_TEXT, TERMINAL_MISSIONS } from './terminal-missions.js';

const run = (state: TerminalState, line: string) => runTerminalCommand(state, line);
const text = (result: ReturnType<typeof run>) => result.lines.map((line) => line.text).join('\n');
const runAll = (state: TerminalState, lines: string[]) =>
  lines.reduce((current, line) => run(current, line).state, state);

describe('practice shell: PowerShell', () => {
  const start = initialTerminalState('powershell');

  it('shows where you are and lists the folder like the real one', () => {
    expect(promptFor(start)).toBe('PS C:\\Users\\you> ');
    expect(text(run(start, 'Get-Location'))).toContain('C:\\Users\\you');
    const listing = text(run(start, 'ls'));
    expect(listing).toContain('Directory: C:\\Users\\you');
    expect(listing).toMatch(/Mode\s+LastWriteTime\s+Length Name/);
    expect(listing).toMatch(/d-----.*Documents/);
  });

  it('accepts any case and the cmdlet or alias names', () => {
    const moved = run(start, 'set-location documents').state;
    expect(moved.cwd).toEqual(['Documents']);
    expect(promptFor(moved)).toBe('PS C:\\Users\\you\\Documents> ');
    expect(run(moved, 'cd ..').state.cwd).toEqual([]);
  });

  it('gives the real errors for a typo and an unknown command', () => {
    const typo = run(start, 'cd Documnts');
    expect(typo.ok).toBe(false);
    expect(text(typo)).toContain(
      "cd : Cannot find path 'C:\\Users\\you\\Documnts' because it does not exist.",
    );
    expect(text(run(start, 'touch notes.txt'))).toContain(
      "The term 'touch' is not recognized as the name of a cmdlet",
    );
  });

  it('stays inside the home folder', () => {
    const result = run(start, 'cd ..');
    expect(result.ok).toBe(false);
    expect(result.state.cwd).toEqual([]);
    expect(run(start, 'cd C:\\Windows').ok).toBe(false);
  });

  it('writes, reads and runs a script; without .\\ it explains, like PowerShell', () => {
    let state = runAll(start, ['cd Documents', 'mkdir practice', 'cd practice']);
    state = run(state, `Set-Content hello.ps1 'Write-Output "${HELLO_TEXT}"'`).state;
    expect(text(run(state, 'Get-Content hello.ps1'))).toBe(`Write-Output "${HELLO_TEXT}"`);
    const ran = run(state, '.\\hello.ps1');
    expect(text(ran)).toBe(HELLO_TEXT);
    expect(ran.events).toContainEqual(expect.objectContaining({ type: 'script' }));
    expect(text(run(state, 'hello.ps1'))).toContain('instead type: ".\\hello.ps1"');
  });

  it('saves echo output to a file with > and >>', () => {
    let state = run(start, 'echo "first" > a.txt').state;
    state = run(state, 'Write-Output second >> a.txt').state;
    expect(nodeAt(state.home, ['a.txt'])).toMatchObject({ content: 'first\nsecond\n' });
  });

  it('asks before deleting a folder with things in it, and only deletes on yes', () => {
    const docs = run(start, 'cd Documents').state;
    const asked = run(docs, 'Remove-Item old-test');
    expect(asked.pending?.path).toEqual(['Documents', 'old-test']);
    expect(text(asked)).toContain('has children and the Recurse parameter was not specified');
    expect(nodeAt(asked.state.home, ['Documents', 'old-test'])).toBeDefined();

    const kept = answerDelete(asked.state, asked.pending!, 'n');
    expect(nodeAt(kept.state.home, ['Documents', 'old-test'])).toBeDefined();
    const removed = answerDelete(asked.state, asked.pending!, 'Y');
    expect(nodeAt(removed.state.home, ['Documents', 'old-test'])).toBeUndefined();
    expect(nodeAt(removed.state.home, ['Documents', 'notes.txt'])).toBeDefined();
  });

  it('will not delete the folder you are in', () => {
    const inside = run(start, 'cd Documents').state;
    expect(run(inside, 'rm ..').ok).toBe(false);
  });
});

describe('practice shell: Bash', () => {
  const start = initialTerminalState('bash');

  it('uses the Bash prompt, names and errors', () => {
    expect(promptFor(start)).toBe('you@vibely:~$ ');
    expect(text(run(start, 'pwd'))).toBe('/home/you');
    expect(text(run(start, 'ls'))).toBe('Desktop  Documents  Downloads');
    expect(text(run(start, 'cd nowhere'))).toBe('bash: cd: nowhere: No such file or directory');
    expect(text(run(start, 'Get-ChildItem'))).toBe('bash: Get-ChildItem: command not found');
    expect(run(start, 'cd documents').ok).toBe(false); // Bash names are case-sensitive.
  });

  it('needs -r for a folder, then asks first', () => {
    const docs = run(start, 'cd Documents').state;
    expect(text(run(docs, 'rm old-test'))).toBe("rm: cannot remove 'old-test': Is a directory");
    expect(run(docs, 'rm -rf old-test').pending).toBeDefined();
  });

  it('runs a script with bash, and ./ only after chmod +x', () => {
    let state = run(start, `echo 'echo "${HELLO_TEXT}"' > hello.sh`).state;
    expect(text(run(state, 'bash hello.sh'))).toBe(HELLO_TEXT);
    expect(text(run(state, './hello.sh'))).toBe('bash: ./hello.sh: Permission denied');
    state = run(state, 'chmod +x hello.sh').state;
    expect(text(run(state, './hello.sh'))).toBe(HELLO_TEXT);
  });

  it('points real programs elsewhere instead of failing confusingly', () => {
    expect(text(run(start, 'git status'))).toContain('Git Playground');
  });
});

describe('practice shell helpers', () => {
  it('parses quotes and redirects', () => {
    expect(parseCommandLine(`echo "two words" 'and more' > out.txt`)).toEqual({
      words: ['echo', 'two words', 'and more'],
      redirect: { append: false, target: 'out.txt' },
    });
  });

  it('completes a name with Tab', () => {
    const ps = initialTerminalState('powershell');
    expect(completeCommandLine(ps, 'cd Doc')).toBe('cd .\\Documents');
    expect(completeCommandLine(initialTerminalState('bash'), 'cd Doc')).toBe('cd Documents/');
    expect(completeCommandLine(ps, 'cd D')).toBe('cd D'); // Desktop, Documents, Downloads.
  });

  it('reads saved state, and starts fresh when it is broken', () => {
    const state = run(initialTerminalState('bash'), 'cd Documents').state;
    const saved = readTerminalState('bash', JSON.stringify(state.home), JSON.stringify(state.cwd));
    expect(saved).toEqual(state);
    expect(readTerminalState('powershell', '{bad json', '[]').cwd).toEqual([]);
    expect(readTerminalState('bash', JSON.stringify(state.home), '["Nowhere"]').cwd).toEqual([]);
  });
});

describe('terminal missions', () => {
  const play = (shell: 'powershell' | 'bash', lines: string[]) => {
    let state = initialTerminalState(shell);
    let done = 0;
    for (const line of lines) {
      const result = run(state, line);
      state = result.state;
      if (result.pending) state = answerDelete(state, result.pending, 'y').state;
      done = advanceMissions(done, state, result.events);
    }
    return done;
  };

  it('completes all eight missions in PowerShell, checking results not exact words', () => {
    expect(
      play('powershell', [
        'pwd',
        'Get-ChildItem',
        'Set-Location Documents',
        'New-Item vibe-terminal-practice -ItemType Directory',
        'cd .\\vibe-terminal-practice',
        `Write-Output 'Write-Output "${HELLO_TEXT}"' > hello-terminal.ps1`,
        '.\\hello-terminal.ps1',
        'cd ..',
        'rm old-test',
      ]),
    ).toBe(TERMINAL_MISSIONS.length);
  });

  it('completes them in Bash too', () => {
    expect(
      play('bash', [
        'pwd',
        'ls',
        'cd Documents',
        'mkdir vibe-terminal-practice',
        'cd vibe-terminal-practice',
        `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
        'bash hello-terminal.sh',
        'cd ..',
        'rm -r old-test',
      ]),
    ).toBe(TERMINAL_MISSIONS.length);
  });

  it('does not count a cleanup that deletes more than old-test', () => {
    expect(
      play('bash', [
        'pwd',
        'ls',
        'cd Documents',
        'mkdir vibe-terminal-practice',
        'cd vibe-terminal-practice',
        `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
        'bash hello-terminal.sh',
        'cd ..',
        'rm notes.txt',
        'rm -r old-test',
      ]),
    ).toBe(TERMINAL_MISSIONS.length - 1);
  });

  it('keeps missions in order: a later step does not count early', () => {
    expect(play('bash', ['ls', 'pwd'])).toBe(1);
  });
});
