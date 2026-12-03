import { useEffect, useMemo, useState } from 'react';
import { compareCheckpoints, describeCheckpoint } from './checkpoint-summary.js';
import type { LessonCheckpointSummary, LessonWorkspaceModel } from './useLessonWorkspace.js';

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
}: {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
}) => {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [earlierId, setEarlierId] = useState('');
  const [laterId, setLaterId] = useState('');
  const lesson = workspace.lesson;
  const hasCurrentLesson = lesson !== null && workspace.playerState?.activeLessonId === lesson.id;
  const checkpoints = workspace.checkpoints;
  const newestFirst = useMemo(() => [...checkpoints].reverse(), [checkpoints]);

  useEffect(() => {
    const has = (id: string) => checkpoints.some((checkpoint) => checkpoint.id === id);
    setEarlierId((current) =>
      has(current) ? current : (checkpoints.at(-2)?.id ?? checkpoints[0]?.id ?? ''),
    );
    setLaterId((current) => (has(current) ? current : (checkpoints.at(-1)?.id ?? '')));
  }, [checkpoints]);

  if (!hasCurrentLesson || lesson === null) {
    return (
      <div className="cp-empty">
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
    try {
      const saved = await workspace.createCheckpoint();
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
      const restored = await workspace.restoreCheckpoint(checkpoint.id);
      setMessage(
        restored
          ? { text: `The lesson is back to checkpoint ${checkpoint.sequence}.`, ok: true }
          : { text: 'The checkpoint could not be restored.', ok: false },
      );
    } finally {
      setPending(false);
    }
  };

  const earlier = checkpoints.find((checkpoint) => checkpoint.id === earlierId);
  const later = checkpoints.find((checkpoint) => checkpoint.id === laterId);
  const changes =
    earlier && later && earlier.id !== later.id
      ? compareCheckpoints(earlier.state, later.state, lesson)
      : [];

  return (
    <div className="cp">
      <div className="cp-bar">
        <div className="cp-bar-text">
          <span className="lbl">
            Week {lesson.week} · Day {lesson.day}
          </span>
          <strong>{lesson.title}</strong>
          <span className="sm mu">
            Save your answers, notes and progress in this lesson, then come back to them later.
          </span>
        </div>
        <button
          className="bt pr"
          type="button"
          disabled={pending || Boolean(workspace.checkpointError)}
          onClick={() => void createCheckpoint()}
        >
          {pending ? 'Working…' : 'Create checkpoint'}
        </button>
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

      {checkpoints.length === 0 ? (
        <p className="mu cp-none">
          No checkpoints for this lesson yet. Create one before a big change, so you can come back
          if it goes wrong.
        </p>
      ) : (
        <div className="cp-layout">
          <section className="cp-list" aria-label="Saved checkpoints">
            <h3 className="h2">Saved checkpoints</h3>
            {newestFirst.map((checkpoint) => (
              <article className="cp-card" key={checkpoint.id}>
                <header className="cp-card-head">
                  <strong>Checkpoint {checkpoint.sequence}</strong>
                  <span className="sm mu">{formatWhen(checkpoint.createdAt)}</span>
                </header>
                <dl className="cp-facts">
                  {describeCheckpoint(checkpoint.state, lesson).map((fact) => (
                    <div key={fact.key}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
                {confirmId === checkpoint.id ? (
                  <div className="cp-confirm" role="group" aria-label="Confirm restore">
                    <span className="sm">
                      Replace your current work in this lesson with checkpoint {checkpoint.sequence}
                      ?
                    </span>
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
                    className="bt sm cp-restore"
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

          <section className="cp-compare" aria-label="Compare checkpoints">
            <h3 className="h2">Compare</h3>
            {checkpoints.length < 2 ? (
              <p className="sm mu">
                Create a second checkpoint after you change something, then compare the two here.
              </p>
            ) : (
              <>
                <div className="cp-selects">
                  <label>
                    Earlier
                    <select
                      className="in"
                      value={earlierId}
                      onChange={(event) => setEarlierId(event.currentTarget.value)}
                    >
                      {checkpoints.map((checkpoint) => (
                        <option key={checkpoint.id} value={checkpoint.id}>
                          Checkpoint {checkpoint.sequence} · {formatWhen(checkpoint.createdAt)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Later
                    <select
                      className="in"
                      value={laterId}
                      onChange={(event) => setLaterId(event.currentTarget.value)}
                    >
                      {checkpoints.map((checkpoint) => (
                        <option key={checkpoint.id} value={checkpoint.id}>
                          Checkpoint {checkpoint.sequence} · {formatWhen(checkpoint.createdAt)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {earlier?.id === later?.id ? (
                  <p className="sm mu">Choose two different checkpoints.</p>
                ) : changes.length === 0 ? (
                  <p className="sm ok">Nothing changed between these two checkpoints.</p>
                ) : (
                  <table className="cp-diff">
                    <thead>
                      <tr>
                        <th scope="col">What changed</th>
                        <th scope="col">Checkpoint {earlier?.sequence}</th>
                        <th scope="col">Checkpoint {later?.sequence}</th>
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
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
