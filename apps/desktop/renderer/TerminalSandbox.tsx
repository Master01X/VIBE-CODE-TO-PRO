import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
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
  type TermLine,
  type TerminalState,
} from './terminal-sim.js';
import { advanceMissions, TERMINAL_MISSIONS } from './terminal-missions.js';
import { LabFloat, LabSide, useLabSlots } from './lab-side-slot.js';
import './terminal-sandbox.css';

const MAX_LINES = 200;
const MAX_COMMANDS = 100;
const LEGACY_FIELDS = ['missionIndex', 'history', 'commandDraft'] as const;

const SHELL_LABEL: Record<Shell, string> = { powershell: 'PowerShell', bash: 'Bash' };

interface CommandRecord {
  readonly command: string;
  readonly ok: boolean;
}

const parseJson = <T,>(
  raw: string | undefined,
  valid: (value: unknown) => value is T,
  fallback: T,
): T => {
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
};

const isLines = (value: unknown): value is TermLine[] =>
  Array.isArray(value) &&
  value.every(
    (line) =>
      line &&
      typeof line === 'object' &&
      typeof (line as TermLine).text === 'string' &&
      typeof (line as TermLine).kind === 'string',
  );

const isCommands = (value: unknown): value is CommandRecord[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as CommandRecord).command === 'string' &&
      typeof (entry as CommandRecord).ok === 'boolean',
  );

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
    () => parseJson(session?.transcript, isLines, []),
    [session?.transcript],
  );
  const commands = useMemo(() => parseJson(session?.commands, isCommands, []), [session?.commands]);
  const completed = Math.min(
    Math.max(Number.parseInt(session?.missions ?? '0', 10) || 0, 0),
    TERMINAL_MISSIONS.length,
  );

  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [hintFor, setHintFor] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // A terminal always follows its newest output.
  useLayoutEffect(() => {
    const output = outputRef.current;
    if (output) output.scrollTop = output.scrollHeight;
  }, [transcript, pending]);

  const save = (
    next: TerminalState,
    lines: readonly TermLine[],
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

  const finish = (result: RunResult, echoed: TermLine, nextCommands: readonly CommandRecord[]) => {
    const missions = advanceMissions(completed, result.state, result.events);
    const earned: TermLine[] = TERMINAL_MISSIONS.slice(completed, missions).map(
      (mission, offset) => ({
        kind: 'success',
        text: `✓ Mission ${completed + offset + 1} complete: ${mission.title}`,
      }),
    );
    const lines = result.clear ? earned : [...transcript, echoed, ...result.lines, ...earned];
    save(result.state, lines, nextCommands, missions);
    setPending(result.pending ?? null);
    if (missions !== completed) setHintFor(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const line = draft;
    setDraft('');
    setHistoryIndex(null);
    if (pending) {
      finish(
        answerDelete(state, pending, line),
        { kind: 'input', text: `${pendingPrompt(state.shell)}${line}` },
        commands,
      );
      return;
    }
    const echoed: TermLine = { kind: 'input', text: `${promptFor(state)}${line}` };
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

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const history = commands.map((entry) => entry.command);
    if (event.key === 'ArrowUp' && history.length && !pending) {
      event.preventDefault();
      const index = historyIndex === null ? history.length - 1 : Math.max(historyIndex - 1, 0);
      setHistoryIndex(index);
      setDraft(history[index] ?? '');
    } else if (event.key === 'ArrowDown' && historyIndex !== null) {
      event.preventDefault();
      const index = historyIndex + 1;
      setHistoryIndex(index >= history.length ? null : index);
      setDraft(index >= history.length ? '' : (history[index] ?? ''));
    } else if (event.key === 'Tab' && !pending) {
      event.preventDefault();
      setDraft(completeCommandLine(state, draft));
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      save(state, [], commands, completed);
    } else if (event.key === 'c' && event.ctrlKey && !window.getSelection()?.toString()) {
      event.preventDefault();
      const shown = pending ? pendingPrompt(state.shell) : promptFor(state);
      save(
        state,
        [...transcript, { kind: 'input', text: `${shown}${draft}^C` }],
        commands,
        completed,
      );
      setDraft('');
      setPending(null);
    }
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
    inputRef.current?.focus();
  };

  const startOver = () => {
    const fresh = initialTerminalState(state.shell);
    save(fresh, [], [], 0);
    setPending(null);
    setDraft('');
    setHintFor(null);
    setConfirmReset(false);
  };

  const current = TERMINAL_MISSIONS[completed];
  const allDone = completed >= TERMINAL_MISSIONS.length;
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
        <div
          className="term-screen"
          onMouseUp={() => {
            if (!window.getSelection()?.toString()) inputRef.current?.focus();
          }}
        >
          <div className="term-output" ref={outputRef} role="log" aria-label="Terminal output">
            {transcript.length === 0 && (
              <p className="term-line info">
                {state.shell === 'powershell' ? 'Windows PowerShell' : 'GNU bash'} · practice shell.
                Commands change pretend files only; nothing on your computer is touched. Type help
                for the commands.
              </p>
            )}
            {transcript.map((line, index) => (
              <p className={`term-line ${line.kind}`} key={index}>
                {line.text}
              </p>
            ))}
            <form className="term-input-row" onSubmit={submit}>
              <label className="term-prompt" htmlFor="term-input">
                {pending ? pendingPrompt(state.shell) : promptFor(state)}
              </label>
              <input
                id="term-input"
                ref={inputRef}
                className="term-input"
                aria-label="Terminal command"
                value={draft}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                onChange={(event) => {
                  setDraft(event.target.value);
                  setHistoryIndex(null);
                }}
                onKeyDown={onKeyDown}
              />
            </form>
          </div>
          <p className="term-keys mu sm">
            <kbd>Enter</kbd> run · <kbd>↑</kbd> <kbd>↓</kbd> earlier commands · <kbd>Tab</kbd>{' '}
            complete a name · <kbd>Ctrl</kbd>+<kbd>L</kbd> clear · <kbd>Ctrl</kbd>+<kbd>C</kbd>{' '}
            cancel
          </p>
        </div>

        <LabSide>
          <aside className="term-side" aria-label="Terminal missions and files">
            <div className="term-card">
              <div className="term-card-head">
                <span className="lbl">Missions</span>
                <span className={`tag${allDone ? ' ok' : ''}`}>
                  {completed} / {TERMINAL_MISSIONS.length}
                </span>
              </div>
              <ol className="term-missions">
                {TERMINAL_MISSIONS.map((mission, index) => {
                  const status = index < completed ? 'done' : index === completed ? 'now' : 'later';
                  return (
                    <li key={mission.title} className={`term-mission ${status}`}>
                      <span className="term-mission-mark" aria-hidden="true">
                        {status === 'done' ? '✓' : index + 1}
                      </span>
                      <div>
                        <span className="term-mission-title">
                          {mission.title}
                          {status === 'done' && <span className="sr-only"> (done)</span>}
                        </span>
                        {status === 'now' && current && (
                          <>
                            <p className="term-mission-goal">{current.goal(state.shell)}</p>
                            {hintFor === index ? (
                              <code className="term-hint">{current.hint(state.shell)}</code>
                            ) : (
                              <button
                                type="button"
                                className="term-hint-button"
                                onClick={() => setHintFor(index)}
                              >
                                Show a hint
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {allDone && (
                <p className="msg ok term-all-done" role="status">
                  All missions complete. Score your work, or keep exploring.
                </p>
              )}
            </div>

            {!filesFloat && (
              <div className="term-card">
                <div className="term-card-head">
                  <span className="lbl">Your files</span>
                  {filesLabel}
                </div>
                {fileTree}
              </div>
            )}

            <div className="term-reset">
              {confirmReset ? (
                <>
                  <span className="sm">Reset your practice files and missions?</span>
                  <button type="button" className="bt sm er" onClick={startOver}>
                    Start over
                  </button>
                  <button type="button" className="bt sm" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="bt sm" onClick={() => setConfirmReset(true)}>
                  Start over
                </button>
              )}
            </div>
          </aside>
        </LabSide>
      </div>
    </section>
  );
};
