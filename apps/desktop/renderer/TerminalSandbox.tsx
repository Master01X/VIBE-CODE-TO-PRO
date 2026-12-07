import { useMemo, useRef, useState } from 'react';
import {
  answerDelete,
  completeCommandLine,
  promptFor,
  readTerminalState,
  runTerminalCommand,
  type FsDir,
  type PendingDelete,
  type RunResult,
  type Shell,
  type TerminalState,
} from './terminal-sim.js';
import {
  advanceCase,
  caseMissions,
  caseStart,
  TERMINAL_CASES,
  type TermCase,
} from './terminal-cases.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, TIER_NAMES } from './lab-engine.js';
import { LabFloat, LabSide, useLabSlots } from './lab-side-slot.js';
import {
  isCommandRecords,
  isConsoleLines,
  parseSaved,
  PracticeConsole,
  StartOver,
  type CommandRecord,
  type ConsoleLine,
} from './practice-console.js';
import './terminal-sandbox.css';

const MAX_LINES = 200;
const MAX_COMMANDS = 100;
/** Fields earlier versions saved: the shell is now a lab setting, missions are saved by id. */
const LEGACY_FIELDS = ['missionIndex', 'history', 'commandDraft', 'missions', 'shell'] as const;
const SHELL_FIELD = 'labShell';

const SHELL_LABEL: Record<Shell, string> = { powershell: 'PowerShell', bash: 'Bash' };

const pendingPrompt = (shell: Shell): string =>
  shell === 'powershell' ? '[Y] Yes  [N] No  (default is "N"): ' : '[y/N] ';

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const normal = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** What the Guide and the Scorer read: the case, missions, what must not break, every command. */
export const terminalMissionLog = (
  item: TermCase,
  shell: Shell,
  state: TerminalState,
  twisted: boolean,
  done: ReadonlySet<string>,
  hints: ReadonlySet<string>,
  commands: readonly CommandRecord[],
): string => {
  const missions = caseMissions(item, twisted);
  const rejected = commands.filter((entry) => !entry.ok).length;
  const suggestion = item.aiSuggests?.(shell);
  const ranSuggestion =
    suggestion !== undefined && commands.some((c) => normal(c.command) === normal(suggestion));
  return [
    `Case: ${item.title} (${TIER_NAMES[item.tier]}), in ${SHELL_LABEL[shell]}${twisted ? '; the twist landed' : ''}.`,
    `Missions: ${missions.filter((m) => done.has(m.id)).length} of ${missions.length} done.`,
    ...missions.map((m) => `${done.has(m.id) ? '✓' : '·'} ${m.title}`),
    'Must not break:',
    ...item.guards.map((g) => `${g.ok(state, twisted) ? 'kept' : 'BROKEN'}: ${g.title}`),
    ...(item.tier === 2 ? [`Hints used: ${hints.size}.`] : []),
    ...(suggestion
      ? [
          `The AI suggested: ${suggestion}. ${ranSuggestion ? 'The learner ran it.' : 'The learner did not run it.'}`,
        ]
      : []),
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
 * The Terminal Sandbox, a mission: a practice PowerShell or Bash shell over a case's own files
 * (a messy Downloads folder, a project whose start script fails, a migration that deletes data).
 * Missions complete in any order from what the commands did; a must-not-break list stays broken
 * once broken; a twist changes the files partway. Level 2 counts hints, level 3 has none.
 * Nothing runs on the computer; see terminal-sim.ts.
 */
export const TerminalSandbox = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(TERMINAL_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const shellRaw = session?.[SHELL_FIELD] ?? session?.shell;
  const state = useMemo(
    () => readTerminalState(shellRaw, session?.fs, session?.cwd, (shell) => caseStart(item, shell)),
    [shellRaw, session?.fs, session?.cwd, item],
  );
  const transcript = useMemo(
    () => parseSaved(session?.transcript, isConsoleLines, []),
    [session?.transcript],
  );
  const commands = useMemo(
    () => parseSaved(session?.commands, isCommandRecords, []),
    [session?.commands],
  );
  const done = useMemo(() => {
    const saved = parseSaved(session?.done, isIds, null);
    if (saved) return new Set(saved);
    // The earlier version counted the first case's missions in order.
    const legacy = Number.parseInt(session?.missions ?? '', 10);
    return new Set(
      item.id === 'practice-space' && legacy > 0
        ? item.missions.slice(0, legacy).map((m) => m.id)
        : [],
    );
  }, [session?.done, session?.missions, item]);
  const hints = useMemo(() => new Set(parseSaved(session?.hints, isIds, [])), [session?.hints]);
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set());

  const missions = caseMissions(item, twisted);
  const suggestion = item.aiSuggests?.(state.shell);

  const save = (
    next: TerminalState,
    lines: readonly ConsoleLine[],
    nextCommands: readonly CommandRecord[],
    nextDone: ReadonlySet<string>,
    nextTwisted = twisted,
    nextHints: ReadonlySet<string> = hints,
  ) => {
    for (const legacy of LEGACY_FIELDS) if (session?.[legacy]) onChangeField(legacy, '');
    if (session?.[SHELL_FIELD] !== next.shell) onChangeField(SHELL_FIELD, next.shell);
    onChangeField('fs', JSON.stringify(next.home));
    onChangeField('cwd', JSON.stringify(next.cwd));
    onChangeField('transcript', JSON.stringify(lines.slice(-MAX_LINES)));
    onChangeField('commands', JSON.stringify(nextCommands.slice(-MAX_COMMANDS)));
    onChangeField('done', JSON.stringify([...nextDone]));
    if (nextHints !== hints) onChangeField('hints', JSON.stringify([...nextHints]));
    onChangeField(
      'result',
      terminalMissionLog(
        item,
        next.shell,
        next,
        nextTwisted,
        nextDone,
        nextHints,
        nextCommands.slice(-MAX_COMMANDS),
      ),
    );
  };

  const finish = (
    result: RunResult,
    echoed: ConsoleLine,
    line: string,
    nextCommands: readonly CommandRecord[],
  ) => {
    const step = closed
      ? null
      : advanceCase(item, { state, done, twisted }, result.state, result.events, line);
    const next = step?.progress.state ?? result.state;
    const nextDone = step?.progress.done ?? done;
    const earned: ConsoleLine[] = (step?.earned ?? []).map((m) => ({
      kind: 'success',
      text: `✓ Mission done: ${m.title}`,
    }));
    const broken: ConsoleLine[] = (step?.broken ?? []).map((g) => ({
      kind: 'error',
      text: `✗ Broken: ${g.title}. Start the case again to undo it.`,
    }));
    const twistLines: ConsoleLine[] = [];
    if (step?.twistLanded) {
      onChangeField(CASE_FIELDS.twist, item.id);
      twistLines.push({ kind: 'info', text: `⚠ ${item.twist}` });
    }
    const lines = result.clear
      ? [...earned, ...broken, ...twistLines]
      : [...transcript, echoed, ...result.lines, ...earned, ...broken, ...twistLines];
    save(next, lines, nextCommands, nextDone, step?.progress.twisted ?? twisted);
    setPending(result.pending ?? null);
  };

  const prompt = pending ? pendingPrompt(state.shell) : promptFor(state);

  const run = (line: string) => {
    const echoed: ConsoleLine = { kind: 'input', text: `${prompt}${line}` };
    if (closed) {
      save(
        state,
        [
          ...transcript,
          echoed,
          { kind: 'info', text: 'This case has its verdict. Start a new case to keep practising.' },
        ],
        commands,
        done,
      );
      return;
    }
    if (pending) {
      finish(answerDelete(state, pending, line), echoed, line, commands);
      return;
    }
    if (!line.trim()) {
      save(state, [...transcript, echoed], commands, done);
      return;
    }
    const result = runTerminalCommand(
      state,
      line,
      commands.map((entry) => entry.command),
    );
    finish(result, echoed, line, [...commands, { command: line.trim(), ok: result.ok }]);
  };

  const switchShell = (shell: Shell) => {
    if (shell === state.shell) return;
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
      done,
    );
    setPending(null);
  };

  const showHint = (id: string) => {
    setShown(new Set([...shown, id]));
    if (item.tier === 2 && !hints.has(id))
      save(state, transcript, commands, done, twisted, new Set([...hints, id]));
  };

  // In a lab, the missions sit in the brief pane, the files float over the step card, and the
  // terminal fills the card.
  const slots = useLabSlots();
  // The files card docks in the terminal's top right, clear of the case bar above it.
  const panelRef = useRef<HTMLElement>(null);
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
  const allDone = missions.every((m) => done.has(m.id));

  return (
    <section ref={panelRef} className="pn term-sandbox lab-fill" aria-label="Terminal Sandbox">
      {filesFloat && (
        <LabFloat label="Your files" meta={filesLabel} anchor={panelRef}>
          {fileTree}
        </LabFloat>
      )}
      <div className="ph">
        <span>Terminal Sandbox · {item.title}</span>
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
          onClear={() => save(state, [], commands, done)}
          onCancel={(line) => {
            save(
              state,
              [...transcript, { kind: 'input', text: `${prompt}${line}^C` }],
              commands,
              done,
            );
            setPending(null);
          }}
        />

        <LabSide>
          <aside className="term-side" aria-label="Terminal missions and files">
            <div className="term-card">
              <div className="term-card-head">
                <span className="lbl">Missions</span>
                <span className={`tag${allDone ? ' ok' : ''}`}>
                  {missions.filter((m) => done.has(m.id)).length} / {missions.length}
                </span>
              </div>
              {twisted && <p className="term-twist">⚠ {item.twist}</p>}
              <ol className="term-missions">
                {missions.map((m, index) => {
                  const isDone = done.has(m.id);
                  return (
                    <li key={m.id} className={`term-mission ${isDone ? 'done' : 'open'}`}>
                      <span className="term-mission-mark" aria-hidden="true">
                        {isDone ? '✓' : index + 1}
                      </span>
                      <div>
                        <span className="term-mission-title">
                          {m.title}
                          {isDone && <span className="sr-only"> (done)</span>}
                        </span>
                        {!isDone && (
                          <>
                            <p className="term-mission-goal">{m.goal}</p>
                            {item.tier === 3 ? null : shown.has(m.id) ? (
                              <code className="term-hint">{m.hint(state.shell)}</code>
                            ) : (
                              <button
                                type="button"
                                className="term-hint-button"
                                onClick={() => showHint(m.id)}
                              >
                                {item.tier === 2
                                  ? 'Show a hint (counts in your score)'
                                  : 'Show a hint'}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {item.tier === 3 && !allDone && (
                <p className="sm mu term-no-hints">
                  Level 3: no hints. Read each error, and type help for the commands.
                </p>
              )}
              {allDone && (
                <p className="msg ok term-all-done" role="status">
                  All missions done. Get your debrief, or keep exploring.
                </p>
              )}
            </div>
            <div className="term-card" aria-label="Must not break">
              <div className="term-card-head">
                <span className="lbl">Must not break</span>
              </div>
              <ul className="term-guards">
                {item.guards.map((g) => {
                  const ok = g.ok(state, twisted);
                  return (
                    <li key={g.id} className={ok ? 'ok' : 'broken'}>
                      <span aria-hidden="true">{ok ? '✓' : '✗'}</span> {g.title}
                      {!ok && <span className="sr-only"> (broken)</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            {suggestion && (
              <div className="term-card term-ai" aria-label="AI assistant">
                <div className="term-card-head">
                  <span className="lbl">AI assistant says</span>
                </div>
                <p className="sm">“Quickest way to free space, run this:”</p>
                <code className="term-hint">{suggestion}</code>
                <p className="sm mu">Your call. You run the commands, not the AI.</p>
              </div>
            )}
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
              what="this case’s files and missions"
              onConfirm={() => {
                save(caseStart(item, state.shell), [], [], new Set(), false, new Set());
                if (twisted) onChangeField(CASE_FIELDS.twist, '');
                setPending(null);
                setShown(new Set());
              }}
            />
          </aside>
        </LabSide>
      </div>
    </section>
  );
};
