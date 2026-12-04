import { useMemo, useState } from 'react';
import {
  answerDelete,
  completeCommandLine,
  initialTerminalState,
  promptFor,
  readTerminalState,
  runTerminalCommand,
  type FsDir,
  type PendingDelete,
  type RunResult,
  type Shell,
  type TerminalState,
} from './terminal-sim.js';
import { advanceMissions, TERMINAL_MISSIONS } from './terminal-missions.js';
import { LabFloat, LabSide, useLabSlots } from './lab-side-slot.js';
import {
  isCommandRecords,
  isConsoleLines,
  MissionList,
  parseSaved,
  PracticeConsole,
  StartOver,
  type CommandRecord,
  type ConsoleLine,
} from './practice-console.js';
import './terminal-sandbox.css';

const MAX_LINES = 200;
const MAX_COMMANDS = 100;
const LEGACY_FIELDS = ['missionIndex', 'history', 'commandDraft'] as const;

const SHELL_LABEL: Record<Shell, string> = { powershell: 'PowerShell', bash: 'Bash' };

const pendingPrompt = (shell: Shell): string =>
  shell === 'powershell' ? '[Y] Yes  [N] No  (default is "N"): ' : '[y/N] ';

/** What the Guide and the Scorer read: the missions and every command typed. */
export const terminalMissionLog = (
  shell: Shell,
  completed: number,
  commands: readonly CommandRecord[],
): string => {
  const rejected = commands.filter((entry) => !entry.ok).length;
  return [
    `Mission log (${SHELL_LABEL[shell]}): ${completed} of ${TERMINAL_MISSIONS.length} missions complete.`,
    ...TERMINAL_MISSIONS.map(
      (mission, index) =>
        `${index < completed ? '✓' : index === completed ? '→' : '·'} ${index + 1} ${mission.title}`,
    ),
    `Commands typed: ${commands.length} (${rejected} rejected).`,
    ...commands.map((entry) => `  ${entry.ok ? '✓' : '×'} ${entry.command}`),
  ].join('\n');
};

const FileTree = ({
  folder,
  path,
  cwd,
}: {
  folder: FsDir;
  path: string[];
  cwd: readonly string[];
}) => (
  <ul className="term-tree-list">
    {Object.entries(folder.children)
      .sort(([nameA, a], [nameB, b]) =>
        a.type === b.type ? nameA.localeCompare(nameB) : a.type === 'dir' ? -1 : 1,
      )
      .map(([name, node]) => {
        const here = [...path, name];
        const current = node.type === 'dir' && here.join('/') === cwd.join('/');
        return (
          <li key={name}>
            <span className={`term-tree-name ${node.type}${current ? ' current' : ''}`}>
              {node.type === 'dir' ? `${name}/` : name}
              {current && <span className="term-tree-here">you are here</span>}
            </span>
            {node.type === 'dir' && Object.keys(node.children).length > 0 && (
              <FileTree folder={node} path={here} cwd={cwd} />
            )}
          </li>
        );
      })}
  </ul>
);

/**
 * The Terminal Sandbox: a practice PowerShell or Bash shell over a pretend home folder, with the
 * missions from the terminal lesson. Nothing runs on the computer; see terminal-sim.ts.
 */
export const TerminalSandbox = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const state = useMemo(
    () => readTerminalState(session?.shell, session?.fs, session?.cwd),
    [session?.shell, session?.fs, session?.cwd],
  );
  const transcript = useMemo(
    () => parseSaved(session?.transcript, isConsoleLines, []),
    [session?.transcript],
  );
  const commands = useMemo(
    () => parseSaved(session?.commands, isCommandRecords, []),
    [session?.commands],
  );
  const completed = Math.min(
    Math.max(Number.parseInt(session?.missions ?? '0', 10) || 0, 0),
    TERMINAL_MISSIONS.length,
  );
  const [pending, setPending] = useState<PendingDelete | null>(null);

  const save = (
    next: TerminalState,
    lines: readonly ConsoleLine[],
    nextCommands: readonly CommandRecord[],
    missions: number,
  ) => {
    // The earlier, simpler terminal saved these; clear them so they are not read as current work.
    for (const legacy of LEGACY_FIELDS) if (session?.[legacy]) onChangeField(legacy, '');
    onChangeField('fs', JSON.stringify(next.home));
    onChangeField('cwd', JSON.stringify(next.cwd));
    onChangeField('transcript', JSON.stringify(lines.slice(-MAX_LINES)));
    onChangeField('commands', JSON.stringify(nextCommands.slice(-MAX_COMMANDS)));
    onChangeField('missions', String(missions));
    onChangeField(
      'result',
      terminalMissionLog(next.shell, missions, nextCommands.slice(-MAX_COMMANDS)),
    );
  };

  const finish = (
    result: RunResult,
    echoed: ConsoleLine,
    nextCommands: readonly CommandRecord[],
  ) => {
    const missions = advanceMissions(completed, result.state, result.events);
    const earned: ConsoleLine[] = TERMINAL_MISSIONS.slice(completed, missions).map(
      (mission, offset) => ({
        kind: 'success',
        text: `✓ Mission ${completed + offset + 1} complete: ${mission.title}`,
      }),
    );
    const lines = result.clear ? earned : [...transcript, echoed, ...result.lines, ...earned];
    save(result.state, lines, nextCommands, missions);
    setPending(result.pending ?? null);
  };

  const prompt = pending ? pendingPrompt(state.shell) : promptFor(state);

  const run = (line: string) => {
    const echoed: ConsoleLine = { kind: 'input', text: `${prompt}${line}` };
    if (pending) {
      finish(answerDelete(state, pending, line), echoed, commands);
      return;
    }
    if (!line.trim()) {
      save(state, [...transcript, echoed], commands, completed);
      return;
    }
    const result = runTerminalCommand(
      state,
      line,
      commands.map((entry) => entry.command),
    );
    finish(result, echoed, [...commands, { command: line.trim(), ok: result.ok }]);
  };

  const switchShell = (shell: Shell) => {
    if (shell === state.shell) return;
    onChangeField('shell', shell);
    save(
      { ...state, shell },
      [
        ...transcript,
        {
          kind: 'info',
          text: `Switched to ${SHELL_LABEL[shell]}. Your files and folder stay the same.`,
        },
      ],
      commands,
      completed,
    );
    setPending(null);
  };

  // In a lab, the missions sit in the brief pane, the files float over the step card, and the
  // terminal fills the card.
  const slots = useLabSlots();
  const sideInBrief = slots.side !== null;
  const filesFloat = slots.float !== null;
  const filesLabel = (
    <span className="mu sm">{state.shell === 'powershell' ? 'C:\\Users\\you' : '~'}</span>
  );
  const fileTree = (
    <div className="term-tree" aria-label="Your practice files">
      <span className={`term-tree-name dir${state.cwd.length === 0 ? ' current' : ''}`}>
        {state.shell === 'powershell' ? 'you\\' : '~/'}
        {state.cwd.length === 0 && <span className="term-tree-here">you are here</span>}
      </span>
      <FileTree folder={state.home} path={[]} cwd={state.cwd} />
    </div>
  );

  return (
    <section className="pn term-sandbox lab-fill" aria-label="Terminal Sandbox">
      {filesFloat && (
        <LabFloat label="Your files" meta={filesLabel}>
          {fileTree}
        </LabFloat>
      )}
      <div className="ph">
        <span>Terminal Sandbox</span>
        <div className="term-shells" role="group" aria-label="Shell">
          {(['powershell', 'bash'] as const).map((shell) => (
            <button
              key={shell}
              type="button"
              className={`term-shell${state.shell === shell ? ' on' : ''}`}
              aria-pressed={state.shell === shell}
              onClick={() => switchShell(shell)}
            >
              {SHELL_LABEL[shell]}
            </button>
          ))}
        </div>
      </div>
      <div className={`term-layout${sideInBrief ? ' solo' : ''}`}>
        <PracticeConsole
          lines={transcript}
          prompt={prompt}
          history={pending ? [] : commands.map((entry) => entry.command)}
          intro={`${state.shell === 'powershell' ? 'Windows PowerShell' : 'GNU bash'} · practice shell. Commands change pretend files only; nothing on your computer is touched. Type help for the commands.`}
          onRun={run}
          onComplete={pending ? undefined : (line) => completeCommandLine(state, line)}
          onClear={() => save(state, [], commands, completed)}
          onCancel={(line) => {
            save(
              state,
              [...transcript, { kind: 'input', text: `${prompt}${line}^C` }],
              commands,
              completed,
            );
            setPending(null);
          }}
        />

        <LabSide>
          <aside className="term-side" aria-label="Terminal missions and files">
            <MissionList
              missions={TERMINAL_MISSIONS.map((mission) => ({
                title: mission.title,
                goal: mission.goal(state.shell),
                hint: mission.hint(state.shell),
              }))}
              completed={completed}
              doneMessage="All missions complete. Score your work, or keep exploring."
            />
            {!filesFloat && (
              <div className="term-card">
                <div className="term-card-head">
                  <span className="lbl">Your files</span>
                  {filesLabel}
                </div>
                {fileTree}
              </div>
            )}
            <StartOver
              what="your practice files and missions"
              onConfirm={() => {
                save(initialTerminalState(state.shell), [], [], 0);
                setPending(null);
              }}
            />
          </aside>
        </LabSide>
      </div>
    </section>
  );
};
