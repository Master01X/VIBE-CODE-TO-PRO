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

/**
 * Save points for the open lesson: create one, see what each holds, compare two, and put
 * the lesson back to one of them.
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
  const pendingName = useRef<{ beforeIds: string[]; name: string } | null>(null);
  const lesson = workspace.lesson;
  const hasCurrentLesson = lesson !== null && workspace.playerState?.activeLessonId === lesson.id;
  const checkpoints = workspace.checkpoints;
  const newestFirst = useMemo(
    () => [...checkpoints].sort((left, right) => right.sequence - left.sequence),
    [checkpoints],
  );
  const locked = Boolean(storageError);

  useEffect(() => {
    const pendingValue = pendingName.current;
    if (!pendingValue) return;
    const newCheckpoint = checkpoints.find(
      (checkpoint) => !pendingValue.beforeIds.includes(checkpoint.id),
    );
    if (!newCheckpoint) return;
    if (!locked && typeof setData === 'function') {
      const name = pendingValue.name.trim();
      setData((current) => {
        const names = { ...(current.checkpointNames ?? {}) };
        if (name) names[newCheckpoint.id] = name;
        else delete names[newCheckpoint.id];
        return { ...current, checkpointNames: names };
      });
    }
    pendingName.current = null;
    setCreateName('');
  }, [checkpoints, locked, setData]);

  if (!hasCurrentLesson || lesson === null || workspace.playerState === null) {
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

  const createCheckpoint = async (): Promise<void> => {
    setPending(true);
    setMessage(null);
    pendingName.current = {
      beforeIds: checkpoints.map((checkpoint) => checkpoint.id),
      name: createName,
    };
    try {
      const saved = await workspace.createCheckpoint();
      if (saved) {
        setMessage({ text: 'Checkpoint saved.', ok: true });
      } else {
        pendingName.current = null;
        setMessage({ text: 'The checkpoint could not be saved.', ok: false });
      }
    } finally {
      setPending(false);
    }
  };

  const restore = async (checkpoint: LessonCheckpointSummary): Promise<void> => {
    setConfirmId(null);
    setPending(true);
    setMessage(null);
    try {
      if (!checkpoints.some((item) => isSameWork(workspace.playerState!, item.state))) {
        pendingName.current = {
          beforeIds: checkpoints.map((item) => item.id),
          name: `Before going back to checkpoint ${checkpoint.sequence}`,
        };
        const saved = await workspace.createCheckpoint();
        if (!saved) {
          pendingName.current = null;
          setMessage({
            text: 'Your current work could not be saved first, so nothing was changed.',
            ok: false,
          });
          return;
        }
      }
      const restored = await workspace.restoreCheckpoint(checkpoint.id);
      const protectedWork = !checkpoints.some((item) =>
        isSameWork(workspace.playerState!, item.state),
      );
      setMessage(
        restored
          ? {
              text: protectedWork
                ? `The lesson is back to checkpoint ${checkpoint.sequence}. Your work from just before is saved as a new checkpoint.`
                : `The lesson is back to checkpoint ${checkpoint.sequence}.`,
              ok: true,
            }
          : { text: 'The checkpoint could not be restored.', ok: false },
      );
    } finally {
      setPending(false);
    }
  };

  const sequenceSorted = [...checkpoints].sort((left, right) => right.sequence - left.sequence);
  const newest = sequenceSorted[0];
  const secondNewest = sequenceSorted[1];
  const currentIsNewest =
    newest && isSameWork(workspace.playerState, newest.state);
  const defaultEarlier = newest?.id ?? '';
  const defaultLater =
    newest && !currentIsNewest
      ? 'now'
      : secondNewest?.id ?? (newest ? 'now' : '');
  const choices = new Set(['now', ...checkpoints.map((checkpoint) => checkpoint.id)]);
  const earlierId =
    earlierChoice && choices.has(earlierChoice) ? earlierChoice : defaultEarlier;
  const laterId = laterChoice && choices.has(laterChoice) ? laterChoice : defaultLater;
  const earlier =
    earlierId === 'now'
      ? { id: 'now', state: workspace.playerState, sequence: 0 }
      : checkpoints.find((checkpoint) => checkpoint.id === earlierId);
  const later =
    laterId === 'now'
      ? { id: 'now', state: workspace.playerState, sequence: 0 }
      : checkpoints.find((checkpoint) => checkpoint.id === laterId);
  const changes =
    earlier && later && earlier.id !== later.id
      ? compareCheckpoints(earlier.state, later.state, lesson)
      : [];
  const textChanges =
    earlier && later && earlier.id !== later.id
      ? compareCheckpointText(earlier.state, later.state, lesson)
      : [];
  const checkpointNames = data?.checkpointNames ?? {};

  const checkpointLabel = (checkpoint: LessonCheckpointSummary): string => {
    const name = checkpointNames[checkpoint.id]?.trim();
    return `Checkpoint ${checkpoint.sequence}${name ? ` · ${name}` : ''} · ${formatWhen(checkpoint.createdAt)}`;
  };

  const saveRename = (checkpoint: LessonCheckpointSummary): void => {
    if (locked || typeof setData !== 'function') return;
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
            disabled={pending || Boolean(workspace.checkpointError)}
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
        <div className="ckpt-status" role="status" aria-label="Unsaved changes">
          <strong>
            {isSameWork(workspace.playerState, newest.state)
              ? `Your work is saved in checkpoint ${newest.sequence}.`
              : `You have changed your work since checkpoint ${newest.sequence}.`}
          </strong>
          {isSameWork(workspace.playerState, newest.state) && (
            <span className="sm mu">
              Nothing has changed since checkpoint {newest.sequence}.
            </span>
          )}
        </div>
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
                    {checkpointNames[checkpoint.id]?.trim() && (
                      <span className="sm">{checkpointNames[checkpoint.id]}</span>
                    )}
                  </div>
                  <div className="r">
                    <span className="sm mu">{formatWhen(checkpoint.createdAt)}</span>
                    {renameId !== checkpoint.id && (
                      <button
                        className="bt sm"
                        type="button"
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
                  <div className="ckpt-rename">
                    <label>
                      <span>Name (optional)</span>
                      <input
                        className="in"
                        type="text"
                        aria-label={`Rename checkpoint ${checkpoint.sequence}`}
                        maxLength={CHECKPOINT_NAME_MAX}
                        value={renameText}
                        onChange={(event) => setRenameText(event.currentTarget.value)}
                      />
                    </label>
                    <button
                      className="bt sm pr"
                      type="button"
                      onClick={() => saveRename(checkpoint)}
                    >
                      Save
                    </button>
                    <button
                      className="bt sm"
                      type="button"
                      onClick={() => setRenameId(null)}
                    >
                      Cancel
                    </button>
                  </div>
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
                    {!checkpoints.some((item) =>
                      isSameWork(workspace.playerState, item.state),
                    ) && (
                      <span className="sm">
                        Your current work is saved as a new checkpoint first.
                      </span>
                    )}
                    {isSameWork(workspace.playerState, checkpoint.state) ? (
                      <span className="sm">It holds the same work you have now.</span>
                    ) : (
                      <ul className="ckpt-confirm-facts">
                        {compareCheckpoints(workspace.playerState, checkpoint.state, lesson).map(
                          (change) => (
                            <li key={change.label}>
                              {change.label}: {change.earlier} → {change.later}
                            </li>
                          ),
                        )}
                      </ul>
                    )}
                    <button
                      className="bt sm pr"
                      type="button"
                      disabled={pending}
                      onClick={() => void restore(checkpoint)}
                    >
                      Restore
                    </button>
                    <button className="bt sm" type="button" onClick={() => setConfirmId(null)}>
                      Cancel
                    </button>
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
                  value={earlierId}
                  onChange={(event) => setEarlierChoice(event.currentTarget.value)}
                >
                  {checkpoints.map((checkpoint) => (
                    <option key={checkpoint.id} value={checkpoint.id}>
                      {checkpointLabel(checkpoint)}
                    </option>
                  ))}
                  <option value="now">Now (your current work)</option>
                </select>
              </label>
              <label>
                With
                <select
                  className="in"
                  aria-label="Later comparison"
                  value={laterId}
                  onChange={(event) => setLaterChoice(event.currentTarget.value)}
                >
                  {checkpoints.map((checkpoint) => (
                    <option key={checkpoint.id} value={checkpoint.id}>
                      {checkpointLabel(checkpoint)}
                    </option>
                  ))}
                  <option value="now">Now (your current work)</option>
                </select>
              </label>
            </div>
            {earlier?.id === later?.id ? (
              <p className="sm mu">Choose two different choices.</p>
            ) : (
              <>
                {changes.length === 0 ? (
                  <p className="sm ok">Nothing changed between these two choices.</p>
                ) : (
                  <table className="ckpt-diff">
                    <thead>
                      <tr>
                        <th scope="col">What changed</th>
                        <th scope="col">
                          {earlierId === 'now'
                            ? 'Now'
                            : `Checkpoint ${earlier?.sequence}`}
                        </th>
                        <th scope="col">
                          {laterId === 'now' ? 'Now' : `Checkpoint ${later?.sequence}`}
                        </th>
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
                    <div className="ckpt-legend" aria-label="Diff legend">
                      <span><del>Removed</del></span>
                      <span><ins>Added</ins></span>
                    </div>
                    {textChanges.map((change) => (
                      <div className="ckpt-text-item" key={change.key}>
                        <strong>{change.label}</strong>
                        <div className="ckpt-text-box">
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
