import { useMemo, useRef, useState } from 'react';
import {
  answerReset,
  editFile,
  fileStatuses,
  initialGitState,
  promptForGit,
  readGitState,
  runGitCommand,
  shortId,
  type GitResult,
  type GitState,
  type PendingReset,
} from './git-sim.js';
import { advanceGitMissions, GIT_MISSIONS } from './git-missions.js';
import { GitGraph } from './GitGraph.js';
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
import './git-playground.css';

/** Graph room kept free under the docked Files card (its width and a margin). */
const FLOAT_ROOM = 300;
const MAX_LINES = 250;
const MAX_COMMANDS = 120;
/** Fields of the earlier, button-only Git Playground. */
const LEGACY_FIELDS = ['lastAction', 'history', 'branchCreated', 'reverted'] as const;

const STATUS_LABEL = {
  untracked: 'untracked',
  modified: 'modified',
  staged: 'staged',
  clean: 'committed',
} as const;

/** What the Guide and the Scorer read: missions, the history and every command typed. */
export const gitMissionLog = (
  state: GitState,
  completed: number,
  commands: readonly CommandRecord[],
): string => {
  const rejected = commands.filter((entry) => !entry.ok).length;
  return [
    `Mission log (Git): ${completed} of ${GIT_MISSIONS.length} missions complete.`,
    ...GIT_MISSIONS.map(
      (mission, index) =>
        `${index < completed ? '✓' : index === completed ? '→' : '·'} ${index + 1} ${mission.title}`,
    ),
    `Current branch: ${state.head}. History (oldest first):`,
    ...(state.commits.length
      ? state.commits.map(
          (commit) =>
            `  ${shortId(commit.id)} [${commit.branch}] ${commit.message}${commit.parents.length > 1 ? ' (merge)' : ''}`,
        )
      : ['  (no commits)']),
    `Commands typed: ${commands.length} (${rejected} rejected).`,
    ...commands.map((entry) => `  ${entry.ok ? '✓' : '×'} ${entry.command}`),
  ].join('\n');
};

/** The Files card: each file with its Git status, and a small editor. */
const GitFiles = ({
  state,
  onSave,
}: {
  state: GitState;
  onSave: (file: string, text: string) => void;
}) => {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const statuses = fileStatuses(state);
  if (editing !== null)
    return (
      <form
        className="git-editor"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(editing, draft);
          setEditing(null);
        }}
      >
        <span className="mono sm">{editing}</span>
        <textarea
          className="in mono"
          aria-label={`Edit ${editing}`}
          value={draft}
          rows={6}
          spellCheck={false}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="r">
          <button type="submit" className="bt sm pr">
            Save
          </button>
          <button type="button" className="bt sm" onClick={() => setEditing(null)}>
            Cancel
          </button>
        </div>
      </form>
    );
  return (
    <ul className="git-files" aria-label="Files in git-practice">
      {statuses.map(({ file, status }) => (
        <li key={file}>
          <span className="mono">{file}</span>
          <span className={`git-file-status ${status}`}>{STATUS_LABEL[status]}</span>
          <button
            type="button"
            className="bt sm"
            aria-label={`Edit ${file}`}
            onClick={() => {
              setDraft(state.work[file] ?? '');
              setEditing(file);
            }}
          >
            Edit
          </button>
        </li>
      ))}
      {statuses.length === 0 && <li className="mu sm">No files.</li>}
    </ul>
  );
};

/**
 * The Git Playground: a practice repository driven by real git commands in a terminal, with a
 * live commit graph, the missions from the Git lesson and an editable file list. Nothing touches
 * the disk; see git-sim.ts.
 */
export const GitPlayground = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const state = useMemo(() => readGitState(session?.repo), [session?.repo]);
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
    GIT_MISSIONS.length,
  );
  const [pending, setPending] = useState<PendingReset | null>(null);
  const statuses = fileStatuses(state);
  const dirty = state.initialized && statuses.some(({ status }) => status !== 'clean');

  const save = (
    next: GitState,
    lines: readonly ConsoleLine[],
    nextCommands: readonly CommandRecord[],
    missions: number,
  ) => {
    for (const legacy of LEGACY_FIELDS) if (session?.[legacy]) onChangeField(legacy, '');
    const kept = nextCommands.slice(-MAX_COMMANDS);
    onChangeField('repo', JSON.stringify(next));
    onChangeField('transcript', JSON.stringify(lines.slice(-MAX_LINES)));
    onChangeField('commands', JSON.stringify(kept));
    onChangeField('missions', String(missions));
    onChangeField('result', gitMissionLog(next, missions, kept));
  };

  const finish = (
    result: GitResult,
    echoed: ConsoleLine[],
    nextCommands: readonly CommandRecord[],
  ) => {
    const missions = advanceGitMissions(completed, result.state, result.events);
    const earned: ConsoleLine[] = GIT_MISSIONS.slice(completed, missions).map(
      (mission, offset) => ({
        kind: 'success',
        text: `✓ Mission ${completed + offset + 1} complete: ${mission.title}`,
      }),
    );
    const lines = result.clear ? earned : [...transcript, ...echoed, ...result.lines, ...earned];
    save(result.state, lines, nextCommands, missions);
    setPending(result.pending ?? null);
  };

  const prompt = pending ? 'Reset anyway? [y/N] ' : promptForGit(state);

  const run = (line: string) => {
    const echoed: ConsoleLine = { kind: 'input', text: `${prompt}${line}` };
    if (pending) {
      finish(answerReset(state, pending, line), [echoed], commands);
      return;
    }
    if (!line.trim()) {
      save(state, [...transcript, echoed], commands, completed);
      return;
    }
    const result = runGitCommand(state, line);
    finish(result, [echoed], [...commands, { command: line.trim(), ok: result.ok }]);
  };

  const saveEdit = (file: string, text: string) => {
    const next = editFile(state, file, text);
    finish(
      { state: next, lines: [], ok: true, events: [] },
      [{ kind: 'info', text: `(edited ${file} in the editor)` }],
      commands,
    );
  };

  const slots = useLabSlots();
  const filesFloat = slots.float !== null;
  // In a lab the Files card docks inside the graph's free right side.
  const graphRef = useRef<HTMLDivElement>(null);
  const files = <GitFiles state={state} onSave={saveEdit} />;

  return (
    <section className="pn term-sandbox git-playground lab-fill" aria-label="Git Playground">
      {filesFloat && (
        <LabFloat
          label="Files"
          meta={<span className="mu sm">git-practice</span>}
          anchor={graphRef}
        >
          {files}
        </LabFloat>
      )}
      <div className="ph">
        <span>Git Playground</span>
        <span className="tag git-branch-tag">
          {state.initialized ? `on ${state.head}` : 'not a repository yet'}
        </span>
      </div>
      <GitGraph
        state={state}
        dirty={dirty}
        frameRef={graphRef}
        reserveRight={filesFloat ? FLOAT_ROOM : 0}
      />
      <div className={`term-layout${slots.side ? ' solo' : ''}`}>
        <PracticeConsole
          label="Git terminal"
          lines={transcript}
          prompt={prompt}
          history={pending ? [] : commands.map((entry) => entry.command)}
          intro="GNU bash · practice repository. Git commands change the pretend git-practice folder only; real git is never run. Type git help for the commands."
          onRun={run}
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
          <aside className="term-side" aria-label="Git missions and files">
            <MissionList
              missions={GIT_MISSIONS}
              completed={completed}
              doneMessage="All missions complete. Score your work, or keep experimenting."
            />
            {!filesFloat && (
              <div className="term-card">
                <div className="term-card-head">
                  <span className="lbl">Files</span>
                  <span className="mu sm">git-practice</span>
                </div>
                {files}
              </div>
            )}
            <StartOver
              what="the practice repository and missions"
              onConfirm={() => {
                save(initialGitState(), [], [], 0);
                setPending(null);
              }}
            />
          </aside>
        </LabSide>
      </div>
    </section>
  );
};
