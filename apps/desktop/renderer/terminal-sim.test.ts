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
import { HELLO_TEXT } from './terminal-cases.js';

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

  it('needs -r for a folder, then asks first; -rf deletes at once, as the real one does', () => {
    const docs = run(start, 'cd Documents').state;
    expect(text(run(docs, 'rm old-test'))).toBe("rm: cannot remove 'old-test': Is a directory");
    expect(run(docs, 'rm -r old-test').pending).toBeDefined();
    const forced = run(docs, 'rm -rf old-test');
    expect(forced.pending).toBeUndefined();
    expect(nodeAt(forced.state.home, ['Documents', 'old-test'])).toBeUndefined();
    const ps = runAll(initialTerminalState('powershell'), ['cd Documents']);
    expect(run(ps, 'Remove-Item old-test -Recurse').pending).toBeDefined();
    expect(run(ps, 'Remove-Item old-test -Recurse -Force').pending).toBeUndefined();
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

describe('practice shell: wildcards, search and hidden files', () => {
  const world = {
    logs: {
      'a.log': 'ok\nERROR disk full\n',
      'b.log': 'all fine\n',
      'notes.txt': 'error in notes\n',
    },
    '.env': 'KEY=practice\n',
    'keep.txt': 'keep\n',
  };

  it('expands *.log in the folder it points into, in both shells', () => {
    const bash = initialTerminalState('bash', world);
    expect(text(run(bash, 'ls logs/*.log'))).toBe('logs/a.log\nlogs/b.log');
    const removed = run(bash, 'rm logs/*.log').state;
    expect(nodeAt(removed.home, ['logs', 'a.log'])).toBeUndefined();
    expect(nodeAt(removed.home, ['logs', 'notes.txt'])).toBeDefined();
    expect(text(run(bash, 'rm *.pdf'))).toBe(
      "rm: cannot remove '*.pdf': No such file or directory",
    );

    const ps = initialTerminalState('powershell', world);
    const moved = runAll(ps, ['mkdir old', 'Move-Item logs\\*.LOG old']);
    expect(nodeAt(moved.home, ['old', 'a.log'])).toBeDefined();
    expect(nodeAt(moved.home, ['logs', 'a.log'])).toBeUndefined();
    expect(run(ps, 'Remove-Item *.pdf').ok).toBe(true);
  });

  it('stops at a folder that needs confirming, and says what is left', () => {
    const state = initialTerminalState('bash', { a: { x: '1\n' }, b: { y: '2\n' } });
    const result = run(state, 'rm -r *');
    expect(result.pending).toEqual({ path: ['a'] });
    expect(text(result)).toContain('1 more item not touched yet');
  });

  it('searches files with grep and Select-String', () => {
    const bash = initialTerminalState('bash', world);
    expect(text(run(bash, 'grep ERROR logs/*.log'))).toBe('logs/a.log:ERROR disk full');
    expect(text(run(bash, 'grep -i -r error logs'))).toBe(
      'logs/a.log:ERROR disk full\nlogs/notes.txt:error in notes',
    );
    expect(text(run(bash, 'grep ERROR logs'))).toBe('grep: logs: Is a directory');
    const ps = initialTerminalState('powershell', world);
    expect(text(run(ps, 'Select-String error logs\\*.log'))).toBe('logs\\a.log:2:ERROR disk full');
    expect(run(ps, 'sls -Pattern ERROR -Path logs\\a.log').events).toEqual([
      { type: 'search', pattern: 'ERROR', files: ['logs/a.log'] },
    ]);
  });

  it('hides dot files in Bash unless asked, and shows them in PowerShell', () => {
    expect(text(run(initialTerminalState('bash', world), 'ls'))).toBe('logs  keep.txt');
    expect(text(run(initialTerminalState('bash', world), 'ls -a'))).toBe('logs  .env  keep.txt');
    expect(text(run(initialTerminalState('powershell', world), 'ls'))).toContain('.env');
  });
});
