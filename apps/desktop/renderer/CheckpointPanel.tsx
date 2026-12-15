import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { isSameWork } from './checkpoint-summary.js';
import {
  Comparison,
  Facts,
  GoBack,
  Message,
  NameField,
  NoLesson,
  SaveForm,
} from './CheckpointViews.js';
import type { ToolsData } from './tool-storage.js';
import type { LessonCheckpointSummary, LessonWorkspaceModel } from './useLessonWorkspace.js';
import './tool-kit.css';
import './checkpoint-panel.css';
import { lessonPositionLabel } from './lesson-progress.js';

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
  const [openId, setOpenId] = useState(NOW);
  const [otherId, setOtherId] = useState(NOW);
  const [createName, setCreateName] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  // A new checkpoint's id is only known once the list is refreshed, so its name waits here.
  const pendingName = useRef<{ lessonId: string; knownIds: string[]; name: string } | null>(null);

  const { lesson, playerState: now, checkpoints } = workspace;
  const locked = Boolean(storageError);
  const newestFirst = useMemo(
    () => [...checkpoints].sort((left, right) => right.sequence - left.sequence),
    [checkpoints],
  );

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

  if (lesson === null || now === null || now.activeLessonId !== lesson.id) {
    return (
      <div className="tk">
        <NoLesson onOpen={onOpenWorkspace} />
      </div>
    );
  }

  const names = data.checkpointNames ?? {};
  const newest = newestFirst[0];
  const secondNewest = newestFirst[1];
  const savedIn = newestFirst.find((checkpoint) => isSameWork(now, checkpoint.state));
  const opened = newestFirst.find(({ id }) => id === openId);
  const other = newestFirst.find(({ id }) => id === otherId && id !== openId);

  const open = (id: string): void => {
    setOpenId(id);
    setOtherId(NOW);
    setMessage(null);
  };

  const saveCheckpoint = async (name: string): Promise<boolean> => {
    pendingName.current =
      name.trim() && !locked
        ? { lessonId: lesson.id, knownIds: checkpoints.map(({ id }) => id), name: name.trim() }
        : null;
    const saved = await workspace.createCheckpoint();
    if (!saved) pendingName.current = null;
    return saved;
  };

  const run = async (action: () => Promise<{ text: string; ok: boolean }>): Promise<void> => {
    setPending(true);
    setMessage(null);
    try {
      setMessage(await action());
    } finally {
      setPending(false);
    }
  };

  const create = () =>
    run(async () => {
      if (!(await saveCheckpoint(createName)))
        return { text: 'The checkpoint could not be saved.', ok: false };
      setCreateName('');
      return { text: 'Checkpoint saved.', ok: true };
    });

  const goBack = (checkpoint: LessonCheckpointSummary) =>
    run(async () => {
      if (
        !savedIn &&
        !(await saveCheckpoint(`Before going back to checkpoint ${checkpoint.sequence}`))
      )
        return {
          text: 'Your current work could not be saved first, so nothing was changed.',
          ok: false,
        };
      if (!(await workspace.restoreCheckpoint(checkpoint.id)))
        return { text: 'The checkpoint could not be restored.', ok: false };
      setOpenId(NOW);
      const back = `The lesson is back to checkpoint ${checkpoint.sequence}.`;
      return {
        text: savedIn ? back : `${back} Your work from just before is saved as a new checkpoint.`,
        ok: true,
      };
    });

  const rename = (id: string, name: string): void => {
    if (locked) return;
    setData((current) => {
      const next = { ...current.checkpointNames };
      if (name) next[id] = name;
      else delete next[id];
      return { ...current, checkpointNames: next };
    });
  };

  const place = `${lessonPositionLabel(lesson)}: ${lesson.title}`;
  const notices = (
    <>
      {workspace.checkpointError && (
        <p className="tk-alert" role="alert">
          {workspace.checkpointError}
        </p>
      )}
      {message && <Message {...message} />}
    </>
  );
  const saveForm = (
    <SaveForm
      name={createName}
      locked={locked}
      pending={pending}
      main={!savedIn}
      onName={setCreateName}
      onSave={() => void create()}
    />
  );

  if (!newest) {
    return (
      <div className="tk">
        <div className="tk-start">
          <div className="tk-hero">
            <h2>Save your first checkpoint</h2>
            <p>You are in {place}. Save now, then change anything you like.</p>
          </div>
          {notices}
          {saveForm}
          <Facts state={now} lesson={lesson} />
          <ul className="tk-points">
            <li>
              <strong>Try something risky</strong> Your work is safe before you rewrite it.
            </li>
            <li>
              <strong>See what changed</strong> Word by word, between any two moments.
            </li>
            <li>
              <strong>Go back</strong> One button, and nothing gets lost.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const compareLastTwo = savedIn === newest && secondNewest !== undefined;

  const nowView = (
    <div className="tk-main">
      <div className="tk-head">
        <div className="tk-name">
          <h2 className="cp-title">Your work now</h2>
          <p className="tk-meta">{place}</p>
        </div>
      </div>
      <div className="tk-stack">
        {notices}
        <div className={`tk-banner cp-banner ${savedIn ? 'worked' : 'partly'}`}>
          <i aria-hidden="true">{savedIn ? '✓' : '!'}</i>
          <p role="status" aria-label="Unsaved changes">
            {savedIn
              ? `Your work is saved in checkpoint ${savedIn.sequence}.`
              : `You have changed your work since checkpoint ${newest.sequence}.`}
          </p>
          {saveForm}
        </div>
        <Facts state={now} lesson={lesson} />
        <section className="cp-compare">
          <h3>
            {compareLastTwo
              ? `What changed between checkpoint ${secondNewest.sequence} and ${newest.sequence}`
              : `What changed since checkpoint ${newest.sequence}`}
          </h3>
          <Comparison
            before={compareLastTwo ? secondNewest.state : newest.state}
            after={compareLastTwo ? newest.state : now}
            lesson={lesson}
          />
        </section>
      </div>
    </div>
  );

  const checkpointView = (checkpoint: LessonCheckpointSummary) => {
    // The older side is always "before", whichever one is open. Now is the newest of all.
    const isOlder = !other || checkpoint.sequence < other.sequence;
    const otherState = other?.state ?? now;
    const name = names[checkpoint.id] ?? '';
    return (
      <div className="tk-main">
        <div className="tk-head">
          <div className="tk-name">
            <NameField
              key={`${checkpoint.id}:${name}`}
              sequence={checkpoint.sequence}
              name={name}
              locked={locked}
              onSave={(next) => rename(checkpoint.id, next)}
            />
            <p className="tk-meta">
              Checkpoint {checkpoint.sequence} · {formatWhen(checkpoint.createdAt)}
            </p>
          </div>
        </div>
        <div className="tk-stack">
          {notices}
          <Facts state={checkpoint.state} lesson={lesson} />
          <section className="cp-compare">
            <div className="cp-pick">
              <h3>What changed</h3>
              <label>
                {isOlder ? 'from here to' : 'to here from'}
                <select
                  className="in"
                  aria-label="Compare with"
                  value={other?.id ?? NOW}
                  onChange={(event) => setOtherId(event.currentTarget.value)}
                >
                  <option value={NOW}>Your work now</option>
                  {newestFirst
                    .filter(({ id }) => id !== checkpoint.id)
                    .map(({ id, sequence }) => (
                      <option key={id} value={id}>
                        Checkpoint {sequence}
                        {names[id] ? ` · ${names[id]}` : ''}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <Comparison
              before={isOlder ? checkpoint.state : otherState}
              after={isOlder ? otherState : checkpoint.state}
              lesson={lesson}
            />
          </section>
        </div>
        <GoBack
          key={checkpoint.id}
          sequence={checkpoint.sequence}
          state={checkpoint.state}
          now={now}
          saved={savedIn !== undefined}
          lesson={lesson}
          pending={pending}
          onGoBack={() => void goBack(checkpoint)}
        />
      </div>
    );
  };

  return (
    <div className="tk">
      <div className="tk-grid with-rail">
        <nav className="tk-rail" aria-label="Saved checkpoints">
          <div className="tk-list cp-timeline">
            <button
              type="button"
              className={`tk-item ${savedIn ? 'worked' : 'partly'}`}
              aria-current={opened ? undefined : 'true'}
              onClick={() => open(NOW)}
            >
              <strong>Your work now</strong>
              <span>
                {savedIn
                  ? `Saved in checkpoint ${savedIn.sequence}`
                  : `Changed since checkpoint ${newest.sequence}`}
              </span>
            </button>
            {newestFirst.map((checkpoint) => (
              <button
                key={checkpoint.id}
                type="button"
                className={`tk-item ${checkpoint === savedIn ? 'worked' : ''}`}
                aria-current={checkpoint === opened ? 'true' : undefined}
                onClick={() => open(checkpoint.id)}
              >
                <strong>{names[checkpoint.id] ?? `Checkpoint ${checkpoint.sequence}`}</strong>
                <span>
                  {names[checkpoint.id] ? `Checkpoint ${checkpoint.sequence} · ` : ''}
                  {formatWhen(checkpoint.createdAt)}
                </span>
              </button>
            ))}
          </div>
        </nav>
        {opened ? checkpointView(opened) : nowView}
      </div>
    </div>
  );
};
