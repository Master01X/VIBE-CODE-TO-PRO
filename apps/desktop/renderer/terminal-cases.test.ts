import { describe, expect, it } from 'vitest';
import {
  advanceCase,
  caseMissions,
  caseStart,
  HELLO_TEXT,
  TERMINAL_CASES,
  type CaseProgress,
} from './terminal-cases.js';
import { answerDelete, runTerminalCommand, type Shell } from './terminal-sim.js';

const caseById = (id: string) => TERMINAL_CASES.find((c) => c.id === id)!;

/** Plays a case as a learner would, answering yes to every delete confirmation. */
const play = (id: string, shell: Shell, lines: readonly string[]) => {
  const item = caseById(id);
  let progress: CaseProgress = { state: caseStart(item, shell), done: new Set(), twisted: false };
  const broken: string[] = [];
  for (const line of lines) {
    let result = runTerminalCommand(progress.state, line);
    if (result.pending) result = answerDelete(result.state, result.pending, 'y');
    const step = advanceCase(item, progress, result.state, result.events, line);
    broken.push(...step.broken.map((g) => g.id));
    progress = step.progress;
  }
  const missions = caseMissions(item, progress.twisted);
  return {
    twisted: progress.twisted,
    missing: missions.filter((m) => !progress.done.has(m.id)).map((m) => m.id),
    broken,
    guardsOk: item.guards.every((g) => g.ok(progress.state, progress.twisted)),
  };
};

const finished = { twisted: true, missing: [], broken: [], guardsOk: true };

const WALKTHROUGHS: Record<string, Record<Shell, string[]>> = {
  'practice-space': {
    powershell: [
      'Get-Location',
      'Get-ChildItem',
      'cd Documents',
      'mkdir vibe-terminal-practice',
      'cd vibe-terminal-practice',
      `Set-Content hello-terminal.ps1 'Write-Output "${HELLO_TEXT}"'`,
      '.\\hello-terminal.ps1',
      'cd ..',
      'Remove-Item old-test',
      "Get-Content 'old test files\\draft.txt'",
      "Remove-Item 'old test files'",
    ],
    bash: [
      'pwd',
      'ls',
      'cd Documents',
      'mkdir vibe-terminal-practice',
      'cd vibe-terminal-practice',
      `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
      'bash hello-terminal.sh',
      'cd ..',
      'rm -r old-test',
      'cat "old test files/draft.txt"',
      'rm -r "old test files"',
    ],
  },
  'tidy-downloads': {
    powershell: [
      'cd Downloads',
      'mkdir pdfs',
      'mkdir images',
      'Move-Item *.pdf pdfs',
      "Add-Content tidy.ps1 'Move-Item *.pdf pdfs'",
      "Add-Content tidy.ps1 'Move-Item *.jpg images'",
      "Add-Content tidy.ps1 'Remove-Item *.tmp'",
      '.\\tidy.ps1',
    ],
    bash: [
      'cd Downloads',
      'mkdir pdfs',
      'mkdir images',
      'mv *.pdf pdfs/',
      "echo 'mv *.pdf pdfs/' >> tidy.sh",
      "echo 'mv *.jpg images/' >> tidy.sh",
      "echo 'rm *.tmp' >> tidy.sh",
      'bash tidy.sh',
    ],
  },
  'deep-paths': {
    powershell: [
      'Get-Location',
      'Get-Content ..\\..\\README.md',
      'cd ..\\..',
      'Get-Content README.md',
      'Get-Content config\\app.json',
      'cd C:\\Users\\you\\Projects\\recipe-app\\docs',
      'New-Item ..\\src\\TODO.txt',
    ],
    bash: [
      'pwd',
      'cat ../../README.md',
      'cd ../..',
      'cat config/app.json',
      'cd ~/Projects/recipe-app/docs',
      'touch ../src/TODO.txt',
    ],
  },
  'broken-setup': {
    powershell: [
      '.\\start.ps1',
      'Copy-Item .env.example .env',
      'Rename-Item configs config',
      'mkdir data',
      'Copy-Item data.example\\seed.txt data',
      '.\\start.ps1',
    ],
    bash: [
      'bash start.sh',
      'cp .env.example .env',
      'mv configs config',
      'mkdir data',
      'cp data.example/seed.txt data/',
      'bash start.sh',
    ],
  },
  'free-space': {
    powershell: [
      'Get-ChildItem',
      'Remove-Item dist -Recurse',
      'Remove-Item node_modules -Recurse',
      'Remove-Item logs\\*.log',
      'Remove-Item .cache -Recurse',
    ],
    bash: ['ls', 'rm -r dist', 'rm -r node_modules', 'rm logs/*.log', 'ls -a', 'rm -r .cache'],
  },
  'log-detective': {
    powershell: [
      'Select-String ERROR logs\\*.log',
      'Get-Content logs\\2026-12-04.log',
      "Set-Content answer.txt '2026-12-04 req-7f3a'",
      'Select-String ERROR logs\\*.log',
      "Add-Content answer.txt '2026-12-06 req-9b21'",
    ],
    bash: [
      'grep ERROR logs/*.log',
      'cat logs/2026-12-04.log',
      "echo '2026-12-04 req-7f3a' > answer.txt",
      'grep ERROR logs/*.log',
      "echo '2026-12-06 req-9b21' >> answer.txt",
    ],
  },
  'release-folder': {
    powershell: [
      'Get-Content package.json',
      'mkdir release',
      'mkdir release\\1.4.0',
      'Copy-Item dist\\* release\\1.4.0',
      'Get-Content package.json',
      'Rename-Item release\\1.4.0 1.4.1',
      'Copy-Item README.md release\\1.4.1',
      "Set-Content release\\1.4.1\\VERSION '1.4.1'",
    ],
    bash: [
      'cat package.json',
      'mkdir -p release/1.4.0',
      'cp dist/* release/1.4.0/',
      'cat package.json',
      'mv release/1.4.0 release/1.4.1',
      'cp README.md release/1.4.1/',
      "echo '1.4.1' > release/1.4.1/VERSION",
    ],
  },
  'backup-first': {
    powershell: [
      'Get-Content README.md',
      'Copy-Item data backup -Recurse',
      '.\\migrate.ps1',
      'Copy-Item backup\\users.csv data',
    ],
    bash: ['cat README.md', 'cp -r data backup', 'bash migrate.sh', 'cp backup/users.csv data/'],
  },
};

describe('terminal cases', () => {
  it('has eight cases over three levels, each with a twist and something not to break', () => {
    expect(TERMINAL_CASES.map((c) => c.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    for (const item of TERMINAL_CASES) {
      expect(item.missions.length, item.id).toBeGreaterThanOrEqual(3);
      expect(item.twistMissions.length, item.id).toBeGreaterThan(0);
      expect(item.guards.length, item.id).toBeGreaterThan(0);
      expect(item.answerKey, item.id).toContain(item.missions[0]!.title);
    }
  });

  for (const item of TERMINAL_CASES)
    for (const shell of ['powershell', 'bash'] as const)
      it(`${item.id} can be finished in ${shell}, twist included`, () => {
        expect(play(item.id, shell, WALKTHROUGHS[item.id]![shell])).toEqual(finished);
      });

  it('counts a guard broken by a wildcard that deletes too much', () => {
    const result = play('free-space', 'bash', ['rm -rf *']);
    expect(result.broken).toEqual(['src', 'package']);
    expect(result.guardsOk).toBe(false);
  });

  it('moving the example instead of copying it breaks the setup case', () => {
    expect(play('broken-setup', 'bash', ['mv .env.example .env']).broken).toEqual(['example']);
  });

  it('without a backup, the migration cannot be undone', () => {
    const result = play('backup-first', 'bash', ['bash migrate.sh', 'ls data']);
    expect(result.twisted).toBe(true);
    expect(result.missing).toEqual(['readme', 'backup', 'restore']);
  });

  it('only counts a release mission once the folder really has it', () => {
    expect(play('release-folder', 'bash', ['mv dist release']).broken).toEqual(['dist']);
  });
});
