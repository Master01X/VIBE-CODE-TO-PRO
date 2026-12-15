import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  CHECKPOINT_NAME_MAX,
  compareCheckpoints,
  compareCheckpointText,
  describeCheckpoint,
  isSameWork,
} from './checkpoint-summary.js';
import type { LessonCheckpointSummary, LessonWorkspaceModel } from './useLessonWorkspace.js';
import type { ToolsData } from './tool-storage.js';
import './checkpoint-panel.css';

const formatWhen = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        parsed,
      );
};

const NOW = 'now';

/**
 * Save points for the open lesson: name one, see word by word what changed since, and put
 * the lesson back without losing the work of the moment.
 */
export const CheckpointPanel = ({
  workspace,
  onOpenWorkspace,
  data,
  setData,
  storageError,
}: {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
}) => {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [createName, setCreateName] = useState('');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [earlierChoice, setEarlierChoice] = useState('');
  const [laterChoice, setLaterChoice] = useState('');
  // A new checkpoint's id is only known once the list is refreshed, so its name waits here.
  const pendingName = useRef<{ lessonId: string; knownIds: string[]; name: string } | null>(null);
  const lesson = workspace.lesson;
  const hasCurrentLesson = lesson !== null && workspace.playerState?.activeLessonId === lesson.id;
  const checkpoints = workspace.checkpoints;
  const newestFirst = useMemo(
    () => [...checkpoints].sort((left, right) => right.sequence - left.sequence),
    [checkpoints],
  );
  const locked = Boolean(storageError);

  useEffect(() => {
    const waiting = pendingName.current;
    if (!waiting) return;
    if (waiting.lessonId !== lesson?.id) {
      pendingName.current = null;
      return;
    }
    const created = newestFirst.find((checkpoint) => !waiting.knownIds.includes(checkpoint.id));
    if (!created) return;
    pendingName.current = null;
    setData((current) => ({
      ...current,
      checkpointNames: { ...current.checkpointNames, [created.id]: waiting.name },
    }));
  }, [lesson?.id, newestFirst, setData]);

  const now = workspace.playerState;
  if (!hasCurrentLesson || lesson === null || now === null) {
    return (
      <div className="ckpt-empty">
        <p className="mu">
          A checkpoint is a save point for one lesson. Open a lesson to save, compare or restore its
          checkpoints.
        </p>
        <button className="bt sm pr" type="button" onClick={onOpenWorkspace}>
          Open lesson workspace
        </button>
      </div>
    );
  }

  const newest = newestFirst[0];
  const savedIn = newestFirst.find((checkpoint) => isSameWork(now, checkpoint.state));
  const savedSomewhere = savedIn !== undefined;

  const saveCheckpoint = async (name: string): Promise<boolean> => {
    pendingName.current =
      name.trim() && !locked
        ? { lessonId: lesson.id, knownIds: checkpoints.map(({ id }) => id), name: name.trim() }
        : null;
    const saved = await workspace.createCheckpoint();
    if (!saved) pendingName.current = null;
    return saved;
  };

  const createCheckpoint = async (): Promise<void> => {
    setPending(true);
    setMessage(null);
    try {
      const saved = await saveCheckpoint(createName);
      if (saved) setCreateName('');
      setMessage(
        saved
          ? { text: 'Checkpoint saved.', ok: true }
          : { text: 'The checkpoint could not be saved.', ok: false },
      );
    } finally {
      setPending(false);
    }
  };

  const restore = async (checkpoint: LessonCheckpointSummary): Promise<void> => {
    setConfirmId(null);
    setPending(true);
    setMessage(null);
    try {
      if (
        !savedSomewhere &&
        !(await saveCheckpoint(`Before going back to checkpoint ${checkpoint.sequence}`))
      ) {
        setMessage({
          text: 'Your current work could not be saved first, so nothing was changed.',
          ok: false,
        });
        return;
      }
      const restored = await workspace.restoreCheckpoint(checkpoint.id);
      const back = `The lesson is back to checkpoint ${checkpoint.sequence}.`;
      setMessage(
        restored
          ? {
              text: savedSomewhere
                ? back
                : `${back} Your work from just before is saved as a new checkpoint.`,
              ok: true,
            }
          : { text: 'The checkpoint could not be restored.', ok: false },
      );
    } finally {
      setPending(false);
    }
  };

  // By default: what changed since the newest checkpoint, or between the last two.
  const secondNewest = newestFirst[1];
  const compareLastTwo = newest !== undefined && savedIn === newest && secondNewest !== undefined;
  const sideOf = (choice: string, fallback: string) => {
    const id = choice === NOW || checkpoints.some((item) => item.id === choice) ? choice : fallback;
    const checkpoint = checkpoints.find((item) => item.id === id);
    return checkpoint
      ? { id, state: checkpoint.state, label: `Checkpoint ${checkpoint.sequence}` }
      : { id: NOW, state: now, label: 'Now' };
  };
  const earlier = sideOf(earlierChoice, (compareLastTwo ? secondNewest : newest)?.id ?? NOW);
  const later = sideOf(laterChoice, compareLastTwo ? newest.id : NOW);
  const comparable = earlier.id !== later.id;
  const changes = comparable ? compareCheckpoints(earlier.state, later.state, lesson) : [];
  const textChanges = comparable ? compareCheckpointText(earlier.state, later.state, lesson) : [];
  const checkpointNames = data.checkpointNames ?? {};

  const checkpointLabel = (checkpoint: LessonCheckpointSummary): string => {
    const name = checkpointNames[checkpoint.id];
    return `Checkpoint ${checkpoint.sequence}${name ? ` · ${name}` : ''} · ${formatWhen(checkpoint.createdAt)}`;
  };

  const saveRename = (checkpoint: LessonCheckpointSummary): void => {
    if (locked) return;
    const name = renameText.trim();
    setData((current) => {
      const names = { ...(current.checkpointNames ?? {}) };
      if (name) names[checkpoint.id] = name;
      else delete names[checkpoint.id];
      return { ...current, checkpointNames: names };
    });
    setRenameId(null);
  };

  return (
    <div className="ckpt">
      <div className="ckpt-bar">
        <div className="ckpt-bar-text">
          <span className="lbl">
            Week {lesson.week} · Day {lesson.day}
          </span>
          <strong>{lesson.title}</strong>
          <span className="sm mu">
            Save your answers, notes and progress in this lesson, then come back to them later.
          </span>
        </div>
        <div className="ckpt-create">
          <label>
            <span>Name (optional)</span>
            <input
              className="in"
              type="text"
              aria-label="Name (optional)"
              placeholder="Before I rewrite the plan"
              maxLength={CHECKPOINT_NAME_MAX}
              value={createName}
              disabled={locked}
              onChange={(event) => setCreateName(event.currentTarget.value)}
            />
          </label>
          <button
            className="bt sm pr"
            type="button"
            disabled={pending}
            onClick={() => void createCheckpoint()}
          >
            {pending ? 'Working…' : 'Create checkpoint'}
          </button>
        </div>
      </div>
      {workspace.checkpointError && (
        <p className="sm er" role="alert">
          {workspace.checkpointError}
        </p>
      )}
      {message && (
        <p className={`sm ${message.ok ? 'ok' : 'er'}`} role="status">
          {message.text}
        </p>
      )}
      {newest && (
        <p
          className={`ckpt-status${savedIn ? ' saved' : ''}`}
          role="status"
          aria-label="Unsaved changes"
        >
          {savedIn
            ? `Your work is saved in checkpoint ${savedIn.sequence}.`
            : `You have changed your work since checkpoint ${newest.sequence}.`}
        </p>
      )}

      {checkpoints.length === 0 ? (
        <p className="mu ckpt-none">
          No checkpoints for this lesson yet. Create one before a big change, so you can come back
          if it goes wrong.
        </p>
      ) : (
        <div className="ckpt-layout">
          <section className="ckpt-list" aria-label="Saved checkpoints">
            <h3 className="h2">Saved checkpoints</h3>
            {newestFirst.map((checkpoint) => (
              <article className="ckpt-card" key={checkpoint.id}>
                <header className="ckpt-card-head">
                  <div className="ckpt-card-title">
                    <strong>Checkpoint {checkpoint.sequence}</strong>
                    {checkpointNames[checkpoint.id] && (
                      <span className="sm">{checkpointNames[checkpoint.id]}</span>
                    )}
                  </div>
                  <div className="r">
                    <span className="sm mu">{formatWhen(checkpoint.createdAt)}</span>
                    {renameId !== checkpoint.id && (
                      <button
                        className="bt sm"
                        type="button"
                        aria-label={`Rename checkpoint ${checkpoint.sequence}`}
                        disabled={locked}
                        onClick={() => {
                          setRenameId(checkpoint.id);
                          setRenameText(checkpointNames[checkpoint.id] ?? '');
                        }}
                      >
                        Rename
                      </button>
                    )}
                  </div>
                </header>
                {renameId === checkpoint.id && (
                  <form
                    className="ckpt-rename"
                    onSubmit={(event) => {
                      event.preventDefault();
                      saveRename(checkpoint);
                    }}
                  >
                    <label>
                      <span>Name (optional)</span>
                      <input
                        className="in"
                        type="text"
                        aria-label={`Name of checkpoint ${checkpoint.sequence}`}
                        autoFocus
                        maxLength={CHECKPOINT_NAME_MAX}
                        value={renameText}
                        onChange={(event) => setRenameText(event.currentTarget.value)}
                      />
                    </label>
                    <button className="bt sm pr" type="submit" disabled={locked}>
                      Save
                    </button>
                    <button className="bt sm" type="button" onClick={() => setRenameId(null)}>
                      Cancel
                    </button>
                  </form>
                )}
                <dl className="ckpt-facts">
                  {describeCheckpoint(checkpoint.state, lesson).map((fact) => (
                    <div key={fact.key}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
                {confirmId === checkpoint.id ? (
                  <div className="ckpt-confirm" role="group" aria-label="Confirm restore">
                    <span className="sm">
                      Your current work in this lesson is replaced by checkpoint{' '}
                      {checkpoint.sequence}.
                    </span>
                    {!savedSomewhere && (
                      <span className="sm">
                        Your current work is saved as a new checkpoint first.
                      </span>
                    )}
                    {isSameWork(now, checkpoint.state) ? (
                      <span className="sm">It holds the same work you have now.</span>
                    ) : (
                      <ul className="ckpt-confirm-facts">
                        {compareCheckpoints(now, checkpoint.state, lesson).map((change) => (
                          <li key={change.label}>
                            {change.label}: {change.earlier} → {change.later}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="r">
                      <button
                        className="bt sm pr"
                        type="button"
                        disabled={pending}
                        onClick={() => void restore(checkpoint)}
                      >
                        Restore
                      </button>
                      <button
                        className="bt sm"
                        type="button"
                        autoFocus
                        onClick={() => setConfirmId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="bt sm ckpt-restore"
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmId(checkpoint.id)}
                  >
                    Restore this checkpoint
                  </button>
                )}
              </article>
            ))}
          </section>

          <section className="ckpt-compare" aria-label="Compare checkpoints">
            <h3 className="h2">Compare</h3>
            <div className="ckpt-selects">
              <label>
                Compare
                <select
                  className="in"
                  aria-label="Earlier comparison"
                  value={earlier.id}
                  onChange={(event) => setEarlierChoice(event.currentTarget.value)}
                >
                  {newestFirst.map((checkpoint) => (
                    <option key={checkpoint.id} value={checkpoint.id}>
                      {checkpointLabel(checkpoint)}
                    </option>
                  ))}
                  <option value={NOW}>Now (your current work)</option>
                </select>
              </label>
              <label>
                With
                <select
                  className="in"
                  aria-label="Later comparison"
                  value={later.id}
                  onChange={(event) => setLaterChoice(event.currentTarget.value)}
                >
                  {newestFirst.map((checkpoint) => (
                    <option key={checkpoint.id} value={checkpoint.id}>
                      {checkpointLabel(checkpoint)}
                    </option>
                  ))}
                  <option value={NOW}>Now (your current work)</option>
                </select>
              </label>
            </div>
            {!comparable ? (
              <p className="sm mu">Choose two different sides to compare.</p>
            ) : (
              <>
                {changes.length === 0 ? (
                  <p className="sm ok">Nothing changed between these two.</p>
                ) : (
                  <table className="ckpt-diff">
                    <thead>
                      <tr>
                        <th scope="col">What changed</th>
                        <th scope="col">{earlier.label}</th>
                        <th scope="col">{later.label}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {changes.map((change) => (
                        <tr key={change.label}>
                          <th scope="row">{change.label}</th>
                          <td>{change.earlier}</td>
                          <td>{change.later}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {textChanges.length > 0 && (
                  <section className="ckpt-text-diff" aria-label="Written work comparison">
                    <h3 className="h2">What you wrote</h3>
                    <div className="ckpt-legend">
                      <span>
                        <del>Removed</del>
                      </span>
                      <span>
                        <ins>Added</ins>
                      </span>
                    </div>
                    {textChanges.map((change) => (
                      <div className="ckpt-text-item" key={change.key}>
                        <strong>{change.label}</strong>
                        <div
                          className="ckpt-text-box"
                          role="group"
                          aria-label={`${change.label}, word by word`}
                          tabIndex={0}
                        >
                          {change.parts.map((part, index) =>
                            part.kind === 'added' ? (
                              <ins key={index}>{part.text}</ins>
                            ) : part.kind === 'removed' ? (
                              <del key={index}>{part.text}</del>
                            ) : (
                              <span key={index}>{part.text}</span>
                            ),
                          )}
                        </div>
                      </div>
                    ))}
                  </section>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
