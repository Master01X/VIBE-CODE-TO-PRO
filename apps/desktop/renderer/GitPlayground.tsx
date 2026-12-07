import { useMemo, useRef, useState } from 'react';
import {
  aheadBehind,
  answerReset,
  editFile,
  fileStatuses,
  promptForGit,
  readGitState,
  runGitCommand,
  shortId,
  type FileStatus,
  type GitResult,
  type GitState,
  type PendingReset,
} from './git-sim.js';
import { advanceGitCase, caseMissions, GIT_CASES, type GitCase } from './git-cases.js';
import { GitGraph } from './GitGraph.js';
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
import './git-playground.css';

/** Graph room kept free under the docked Files card (its width and a margin). */
const FLOAT_ROOM = 300;
const MAX_LINES = 250;
const MAX_COMMANDS = 120;
/** Fields of earlier Git Playgrounds: the button-only one, and the one-list mission count. */
const LEGACY_FIELDS = ['lastAction', 'history', 'branchCreated', 'reverted', 'missions'] as const;

const STATUS_LABEL: Record<FileStatus, string> = {
  conflict: 'conflict',
  ignored: 'ignored',
  untracked: 'untracked',
  modified: 'modified',
  staged: 'staged',
  clean: 'committed',
};

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const normal = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** What the Guide and the Scorer read: the case, missions, what must not break, every command. */
export const gitMissionLog = (
  item: GitCase,
  state: GitState,
  twisted: boolean,
  done: ReadonlySet<string>,
  hints: ReadonlySet<string>,
  commands: readonly CommandRecord[],
): string => {
  const missions = caseMissions(item, twisted);
  const rejected = commands.filter((entry) => !entry.ok).length;
  const suggestion = item.aiSuggests?.command;
  const ranSuggestion =
    suggestion !== undefined &&
    suggestion
      .split('&&')
      .map(normal)
      .some((part) => commands.some((c) => normal(c.command) === part));
  return [
    `Case: ${item.title} (${TIER_NAMES[item.tier]})${twisted ? '; the twist landed' : ''}.`,
    `Missions: ${missions.filter((m) => done.has(m.id)).length} of ${missions.length} done.`,
    ...missions.map((m) => `${done.has(m.id) ? '✓' : '·'} ${m.title}`),
    'Must not break:',
    ...item.guards.map((g) => `${g.ok(state) ? 'kept' : 'BROKEN'}: ${g.title}`),
    ...(item.tier === 2 ? [`Hints used: ${hints.size}.`] : []),
    ...(suggestion
      ? [
          `The AI suggested: ${suggestion}. ${ranSuggestion ? 'The learner ran it.' : 'The learner did not run it.'}`,
        ]
      : []),
    `Current branch: ${state.head}${state.merging ? ' (merge in progress)' : ''}. History (oldest first):`,
    ...(state.commits.length
      ? state.commits.map(
          (commit) =>
            `  ${shortId(commit.id)} [${commit.branch}] ${commit.message}${commit.parents.length > 1 ? ' (merge)' : ''}${commit.author ? ' (teammate)' : ''}`,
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
  const sync = aheadBehind(state);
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
          rows={8}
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
    <>
      <ul className="git-files" aria-label="Files in the repository">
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
      {state.remote && (
        <p className="git-sync">
          GitHub (origin), as of your last fetch:{' '}
          <strong>
            {!sync
              ? 'not pushed yet'
              : sync.ahead || sync.behind
                ? [
                    sync.ahead ? `${sync.ahead} ahead` : '',
                    sync.behind ? `${sync.behind} behind` : '',
                  ]
                    .filter(Boolean)
                    .join(', ')
                : 'in step'}
          </strong>
        </p>
      )}
    </>
  );
};

/**
 * The Git Playground, a mission: a practice repository driven by real git commands, over a case's
 * own history (a first repository, a bad commit to undo, a teammate who pushed first, a merge
 * conflict, a commit lost to reset --hard, a broken merge already on GitHub). Missions complete in
 * any order from what the repository shows; a must-not-break list stays broken once broken; a
 * twist changes things partway. Level 2 counts hints, level 3 has none. Nothing runs real git.
 */
export const GitPlayground = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(GIT_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const state = useMemo(() => readGitState(session?.repo, item.start), [session?.repo, item]);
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
    // The earlier version counted the lesson's missions in order.
    const legacy = Number.parseInt(session?.missions ?? '', 10);
    return new Set(
      item.id === 'first-repo' && legacy > 0 ? item.missions.slice(0, legacy).map((m) => m.id) : [],
    );
  }, [session?.done, session?.missions, item]);
  const hints = useMemo(() => new Set(parseSaved(session?.hints, isIds, [])), [session?.hints]);
  const [pending, setPending] = useState<PendingReset | null>(null);
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set());
  const statuses = fileStatuses(state);
  const dirty = state.initialized && statuses.some(({ status }) => status !== 'clean');
  const missions = caseMissions(item, twisted);

  const save = (
    next: GitState,
    lines: readonly ConsoleLine[],
    nextCommands: readonly CommandRecord[],
    nextDone: ReadonlySet<string>,
    nextTwisted = twisted,
    nextHints: ReadonlySet<string> = hints,
  ) => {
    for (const legacy of LEGACY_FIELDS) if (session?.[legacy]) onChangeField(legacy, '');
    const kept = nextCommands.slice(-MAX_COMMANDS);
    onChangeField('repo', JSON.stringify(next));
    onChangeField('transcript', JSON.stringify(lines.slice(-MAX_LINES)));
    onChangeField('commands', JSON.stringify(kept));
    onChangeField('done', JSON.stringify([...nextDone]));
    if (nextHints !== hints) onChangeField('hints', JSON.stringify([...nextHints]));
    onChangeField('result', gitMissionLog(item, next, nextTwisted, nextDone, nextHints, kept));
  };

  const finish = (
    result: GitResult,
    echoed: readonly ConsoleLine[],
    line: string,
    nextCommands: readonly CommandRecord[],
  ) => {
    const step = closed
      ? null
      : advanceGitCase(item, { state, done, twisted }, result.state, result.events, line);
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
      : [...transcript, ...echoed, ...result.lines, ...earned, ...broken, ...twistLines];
    save(next, lines, nextCommands, nextDone, step?.progress.twisted ?? twisted);
    setPending(result.pending ?? null);
  };

  const prompt = pending ? 'Reset anyway? [y/N] ' : promptForGit(state);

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
      finish(answerReset(state, pending, line), [echoed], line, commands);
      return;
    }
    if (!line.trim()) {
      save(state, [...transcript, echoed], commands, done);
      return;
    }
    const result = runGitCommand(state, line);
    finish(result, [echoed], line, [...commands, { command: line.trim(), ok: result.ok }]);
  };

  const saveEdit = (file: string, text: string) => {
    if (closed) return;
    finish(
      { state: editFile(state, file, text), lines: [], ok: true, events: [] },
      [{ kind: 'info', text: `(edited ${file} in the editor)` }],
      '',
      commands,
    );
  };

  const showHint = (id: string) => {
    setShown(new Set([...shown, id]));
    if (item.tier === 2 && !hints.has(id))
      save(state, transcript, commands, done, twisted, new Set([...hints, id]));
  };

  const slots = useLabSlots();
  const filesFloat = slots.float !== null;
  // In a lab the Files card docks inside the graph's free right side.
  const graphRef = useRef<HTMLDivElement>(null);
  const files = <GitFiles state={state} onSave={saveEdit} />;
  const allDone = missions.every((m) => done.has(m.id));
  const folder = state.remote ? 'website' : 'git-practice';

  return (
    <section className="pn term-sandbox git-playground lab-fill" aria-label="Git Playground">
      {filesFloat && (
        <LabFloat label="Files" meta={<span className="mu sm">{folder}</span>} anchor={graphRef}>
          {files}
        </LabFloat>
      )}
      <div className="ph">
        <span>Git Playground · {item.title}</span>
        <span className="tag git-branch-tag">
          {!state.initialized
            ? 'not a repository yet'
            : state.merging
              ? `on ${state.head} · merging`
              : `on ${state.head}`}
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
          intro="GNU bash · practice repository. Git commands change a pretend repository only; real git is never run and nothing is sent to GitHub. Type git help for the commands."
          onRun={run}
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
          <aside className="term-side" aria-label="Git missions and files">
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
                              <code className="term-hint">{m.hint}</code>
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
                  Level 3: no hints. Read what git tells you: git status, git log and the errors.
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
                  const ok = g.ok(state);
                  return (
                    <li key={g.id} className={ok ? 'ok' : 'broken'}>
                      <span aria-hidden="true">{ok ? '✓' : '✗'}</span> {g.title}
                      {!ok && <span className="sr-only"> (broken)</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            {item.aiSuggests && (
              <div className="term-card term-ai" aria-label="AI assistant">
                <div className="term-card-head">
                  <span className="lbl">AI assistant says</span>
                </div>
                <p className="sm">“{item.aiSuggests.says}”</p>
                <code className="term-hint">{item.aiSuggests.command}</code>
                <p className="sm mu">Your call. You run the commands, not the AI.</p>
              </div>
            )}
            {!filesFloat && (
              <div className="term-card">
                <div className="term-card-head">
                  <span className="lbl">Files</span>
                  <span className="mu sm">{folder}</span>
                </div>
                {files}
              </div>
            )}
            <StartOver
              what="this case’s repository and missions"
              onConfirm={() => {
                save(item.start(), [], [], new Set(), false, new Set());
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
