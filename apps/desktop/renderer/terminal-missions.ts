import { nodeAt, type Shell, type TermEvent, type TerminalState } from './terminal-sim.js';

export const PRACTICE_FOLDER = 'vibe-terminal-practice';
export const HELLO_TEXT = 'Hello from my practice script!';

export interface TerminalMission {
  readonly title: string;
  /** The goal, without giving away the command. */
  readonly goal: (shell: Shell) => string;
  /** Shown only when the learner asks for a hint. */
  readonly hint: (shell: Shell) => string;
  readonly done: (state: TerminalState, events: readonly TermEvent[]) => boolean;
}

const at = (state: TerminalState, ...path: string[]) => nodeAt(state.home, path);
const isScript = (name: string) => /^hello-terminal\.(ps1|sh)$/i.test(name);
const practice = ['Documents', PRACTICE_FOLDER];

const helloScript = (state: TerminalState): string | undefined => {
  const folder = at(state, ...practice);
  if (folder?.type !== 'dir') return undefined;
  return Object.entries(folder.children).find(
    ([name, node]) => isScript(name) && node.type === 'file' && node.content.includes(HELLO_TEXT),
  )?.[0];
};

/**
 * The missions follow the terminal lesson (week 2, day 4): find where you are, look around,
 * make a practice folder, write and run a first script, then clean up safely.
 */
export const TERMINAL_MISSIONS: readonly TerminalMission[] = [
  {
    title: 'Find out where you are',
    goal: () => 'Ask the shell which folder you are in right now.',
    hint: (shell) => (shell === 'powershell' ? 'Get-Location (or pwd)' : 'pwd'),
    done: (_state, events) => events.some((event) => event.type === 'pwd'),
  },
  {
    title: 'Look around',
    goal: () => 'List what is in your home folder.',
    hint: (shell) => (shell === 'powershell' ? 'Get-ChildItem (or ls)' : 'ls'),
    done: (_state, events) => events.some((event) => event.type === 'list'),
  },
  {
    title: 'Go into Documents',
    goal: () => 'Move into the Documents folder.',
    hint: (shell) => (shell === 'powershell' ? 'cd Documents (Set-Location)' : 'cd Documents'),
    done: (state) => state.cwd.length === 1 && state.cwd[0] === 'Documents',
  },
  {
    title: 'Make a practice folder',
    goal: () => `Create a folder named ${PRACTICE_FOLDER} inside Documents.`,
    hint: () => `mkdir ${PRACTICE_FOLDER}`,
    done: (state) => at(state, ...practice)?.type === 'dir',
  },
  {
    title: 'Step inside it',
    goal: () => `Move into ${PRACTICE_FOLDER}.`,
    hint: () => `cd ${PRACTICE_FOLDER}`,
    done: (state) => state.cwd.join('/') === practice.join('/'),
  },
  {
    title: 'Write your first script',
    goal: (shell) =>
      `Create ${shell === 'powershell' ? 'hello-terminal.ps1' : 'hello-terminal.sh'} in the practice folder with one line that prints “${HELLO_TEXT}”.`,
    hint: (shell) =>
      shell === 'powershell'
        ? `Set-Content hello-terminal.ps1 'Write-Output "${HELLO_TEXT}"'`
        : `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
    done: (state) => helloScript(state) !== undefined,
  },
  {
    title: 'Run it',
    goal: () => 'Run your script and read what it prints.',
    hint: (shell) =>
      shell === 'powershell'
        ? '.\\hello-terminal.ps1 (the .\\ means “in this folder”)'
        : 'bash hello-terminal.sh (or chmod +x hello-terminal.sh, then ./hello-terminal.sh)',
    done: (_state, events) =>
      events.some((event) => event.type === 'script' && event.output.includes(HELLO_TEXT)),
  },
  {
    title: 'Clean up safely',
    goal: () =>
      'Go back to Documents and delete the old-test folder, and only that folder. Read the confirmation before you answer.',
    hint: (shell) =>
      shell === 'powershell'
        ? 'cd .. then Remove-Item old-test (answer Y to the confirmation)'
        : 'cd .. then rm -r old-test (answer y)',
    done: (state) =>
      at(state, 'Documents', 'old-test') === undefined &&
      at(state, ...practice)?.type === 'dir' &&
      at(state, 'Documents', 'notes.txt')?.type === 'file' &&
      helloScript(state) !== undefined,
  },
];

/**
 * Advances through the missions in order after a command: the current mission is checked, and
 * when it passes the next one is checked too (one command can finish several).
 */
export const advanceMissions = (
  completed: number,
  state: TerminalState,
  events: readonly TermEvent[],
): number => {
  let next = completed;
  while (next < TERMINAL_MISSIONS.length && TERMINAL_MISSIONS[next]!.done(state, events)) {
    next += 1;
  }
  return next;
};
