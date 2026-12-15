import { useState } from 'react';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  CHECKPOINT_NAME_MAX,
  compareCheckpoints,
  compareCheckpointText,
  describeCheckpoint,
  isSameWork,
} from './checkpoint-summary.js';
import { focusOnMount } from './tool-kit.js';

export const NoLesson = ({ onOpen }: { onOpen: () => void }) => (
  <div className="tk-start">
    <div className="tk-hero">
      <h2>Save your place before you change things</h2>
      <p>
        A checkpoint keeps your answers, notes and progress in one lesson, so you can always go
        back.
      </p>
    </div>
    <button type="button" className="bt tk-big pr cp-open" onClick={onOpen}>
      Open lesson workspace
    </button>
  </div>
);

/** What a state of the lesson holds, as figures. */
export const Facts = ({
  state,
  lesson,
}: {
  state: LessonPlayerState;
  lesson: MarkdownLessonContent;
}) => (
  <dl className="cp-facts">
    {describeCheckpoint(state, lesson).map(({ key, label, value }) => (
      <div key={key}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

export const SaveForm = ({
  name,
  locked,
  pending,
  main,
  onName,
  onSave,
}: {
  name: string;
  /** Names cannot be saved; checkpoints still can. */
  locked: boolean;
  pending: boolean;
  /** Whether saving is the thing to do now. */
  main: boolean;
  onName: (name: string) => void;
  onSave: () => void;
}) => (
  <form
    className="tk-ask"
    onSubmit={(event) => {
      event.preventDefault();
      if (!pending) onSave();
    }}
  >
    <input
      className="in"
      aria-label="Name (optional)"
      placeholder="Before I rewrite the plan"
      maxLength={CHECKPOINT_NAME_MAX}
      value={name}
      disabled={locked}
      onChange={(event) => onName(event.currentTarget.value)}
    />
    <button type="submit" className={`bt tk-big ${main ? 'pr' : ''}`} disabled={pending}>
      {pending ? 'Working…' : 'Save checkpoint'}
    </button>
  </form>
);

/** What happened. It takes focus, because the button that was pressed may be gone. */
export const Message = ({ text, ok }: { text: string; ok: boolean }) => (
  <p
    ref={focusOnMount}
    className={`cp-message ${ok ? 'ok' : 'er'}`}
    role="status"
    aria-label="Result"
    tabIndex={-1}
  >
    {text}
  </p>
);

/** Saves when the learner leaves the field or presses Enter; Escape brings the old name back. */
export const NameField = ({
  sequence,
  name,
  locked,
  onSave,
}: {
  sequence: number;
  name: string;
  locked: boolean;
  onSave: (name: string) => void;
}) => {
  const [text, setText] = useState(name);
  return (
    <input
      className="tk-title"
      aria-label={`Name of checkpoint ${sequence}`}
      placeholder="Name this checkpoint"
      maxLength={CHECKPOINT_NAME_MAX}
      value={text}
      disabled={locked}
      onChange={(event) => setText(event.currentTarget.value)}
      onBlur={() => {
        setText(text.trim());
        if (text.trim() !== name) onSave(text.trim());
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') setText(name);
      }}
    />
  );
};

/** The figures that changed, then the written work word by word. */
export const Comparison = ({
  before,
  after,
  lesson,
}: {
  before: LessonPlayerState;
  after: LessonPlayerState;
  lesson: MarkdownLessonContent;
}) => {
  const changes = compareCheckpoints(before, after, lesson);
  const texts = compareCheckpointText(before, after, lesson);
  if (changes.length === 0) return <p>Nothing changed between these two.</p>;
  return (
    <div className="cp-changes">
      <ul aria-label="Figures that changed">
        {changes.map(({ label, earlier, later }) => (
          <li key={label}>
            <span>{label}</span>
            <span>
              {earlier} <span aria-label="became">→</span> <strong>{later}</strong>
            </span>
          </li>
        ))}
      </ul>
      {texts.length > 0 && (
        <section aria-label="What you wrote">
          <header>
            <h4>What you wrote</h4>
            <p className="tk-diff cp-legend">
              <del>Removed</del> <ins>Added</ins>
            </p>
          </header>
          {texts.map(({ key, label, parts }) => (
            <div key={key}>
              <p className="tk-meta">{label}</p>
              <div
                className="tk-diff cp-diff"
                role="group"
                aria-label={`${label}, word by word`}
                tabIndex={0}
              >
                {parts.map((part, index) =>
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
    </div>
  );
};

/** The way back to one checkpoint: it says first what will change, and what is saved before. */
export const GoBack = ({
  sequence,
  state,
  now,
  saved,
  lesson,
  pending,
  onGoBack,
}: {
  sequence: number;
  state: LessonPlayerState;
  now: LessonPlayerState;
  /** The work of the moment is already in a checkpoint. */
  saved: boolean;
  lesson: MarkdownLessonContent;
  pending: boolean;
  onGoBack: () => void;
}) => {
  const [step, setStep] = useState<'idle' | 'asking' | 'cancelled'>('idle');
  const same = isSameWork(now, state);
  if (step === 'asking')
    return (
      <div className="tk-note cp-confirm" role="group" aria-label="Confirm going back">
        <div>
          <strong>Your lesson goes back to checkpoint {sequence}.</strong>
          {!saved && <p>Your current work is saved as a new checkpoint first.</p>}
          <ul>
            {compareCheckpoints(now, state, lesson).map(({ label, earlier, later }) => (
              <li key={label}>
                {label}: {earlier} → {later}
              </li>
            ))}
          </ul>
        </div>
        <button type="button" className="bt tk-big" autoFocus onClick={() => setStep('cancelled')}>
          Cancel
        </button>
        <button
          type="button"
          className="bt tk-big pr"
          onClick={() => {
            setStep('idle');
            onGoBack();
          }}
        >
          Go back
        </button>
      </div>
    );
  return (
    <div className="tk-foot">
      <button
        ref={step === 'cancelled' ? focusOnMount : undefined}
        type="button"
        className="bt tk-big pr"
        disabled={pending || same}
        onClick={() => setStep('asking')}
      >
        {pending ? 'Working…' : 'Go back to this checkpoint'}
      </button>
      {same && <p className="tk-hint">It holds the same work you have now.</p>}
    </div>
  );
};
