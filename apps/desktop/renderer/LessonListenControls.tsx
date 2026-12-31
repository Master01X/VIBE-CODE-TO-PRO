import { useEffect, useRef } from 'react';
import { LESSON_READER_RATES, useLessonReader } from './useLessonReader.js';

const rateLabel = (rate: number): string => `${rate}×`;

export interface LessonAudioReadRequest {
  readonly sectionId: string;
  readonly token: number;
}

/** Listen / pause / stop and speed for the current lesson step. */
export const LessonListenControls = ({
  lessonId,
  sectionId,
  readRequest = null,
  onReadRequestConsumed,
  onFinished,
  hideFinishedReplay = false,
  stepOutroMode = 'manual',
}: {
  lessonId: string;
  sectionId: string;
  readonly stepOutroMode?: 'manual' | 'ask' | 'automatic';
  readonly readRequest?: LessonAudioReadRequest | null;
  readonly onReadRequestConsumed?: (token: number) => void;
  readonly onFinished?: (sectionId: string) => void;
  readonly hideFinishedReplay?: boolean;
}) => {
  const { state, rate, start, pause, resume, stop, setRate } = useLessonReader(
    lessonId,
    sectionId,
    stepOutroMode,
  );
  const lastReadRequest = useRef(0);
  const finishReported = useRef(false);
  const active = state.status === 'playing' || state.status === 'paused';
  const progress =
    state.sentenceCount > 0 ? `${state.sentenceIndex + 1} of ${state.sentenceCount}` : '';

  useEffect(() => {
    if (state.status !== 'finished') {
      finishReported.current = false;
      return;
    }
    if (finishReported.current) return;
    finishReported.current = true;
    onFinished?.(sectionId);
  }, [onFinished, sectionId, state.status]);

  useEffect(() => {
    if (
      !readRequest ||
      readRequest.sectionId !== sectionId ||
      readRequest.token <= lastReadRequest.current
    ) {
      return;
    }
    lastReadRequest.current = readRequest.token;
    void start();
    onReadRequestConsumed?.(readRequest.token);
  }, [onReadRequestConsumed, readRequest, sectionId, start]);

  return (
    <>
      <div className="lesson-listen" role="group" aria-label="Listen to this step">
        {state.status === 'loading' ? (
          <button type="button" className="bt sm lesson-listen-main" disabled>
            <span className="lesson-listen-icon" aria-hidden="true">
              ◌
            </span>
            Preparing…
          </button>
        ) : state.status === 'playing' ? (
          <button type="button" className="bt sm lesson-listen-main on" onClick={pause}>
            <span className="lesson-listen-icon" aria-hidden="true">
              ❚❚
            </span>
            Pause
          </button>
        ) : state.status === 'paused' ? (
          <button type="button" className="bt sm lesson-listen-main" onClick={resume}>
            <span className="lesson-listen-icon" aria-hidden="true">
              ▶
            </span>
            Resume
          </button>
        ) : state.status === 'finished' && hideFinishedReplay ? null : (
          <button type="button" className="bt sm lesson-listen-main" onClick={() => void start()}>
            <span className="lesson-listen-icon" aria-hidden="true">
              ▶
            </span>
            {state.status === 'finished' ? 'Listen again' : 'Listen'}
          </button>
        )}
        {active && (
          <>
            <button
              type="button"
              className="bt sm lesson-ghost-button"
              aria-label="Stop listening"
              onClick={stop}
            >
              ■
            </button>
            <span className="mu sm lesson-listen-progress" aria-live="polite">
              {progress}
            </span>
          </>
        )}
        <label className="lesson-listen-rate">
          <span className="sr-only">Reading speed</span>
          <select
            className="in"
            value={rate}
            onChange={(event) =>
              setRate(Number(event.currentTarget.value) as (typeof LESSON_READER_RATES)[number])
            }
          >
            {LESSON_READER_RATES.map((option) => (
              <option key={option} value={option}>
                {rateLabel(option)}
              </option>
            ))}
          </select>
        </label>
        {state.engine === 'system' && active && (
          <span className="mu sm lesson-listen-note">
            Windows voice · get the Vibely voice in Settings
          </span>
        )}
        {state.status === 'error' && (
          <span className="er sm" role="alert">
            {state.error}
          </span>
        )}
      </div>
      {active && state.sentenceText && (
        <p className="lesson-listen-caption" aria-live="off">
          {state.sentenceText}
        </p>
      )}
    </>
  );
};
