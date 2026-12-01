import { useEffect, useRef, useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  PASS_MARK,
  buildLessonRubric,
  type LessonScoreSummary,
  type MarkdownLessonContent,
  type ScorerSubmitResponse,
} from '@learn-to-vibe-code/shared';
import { ScorerResult } from './ScorerScreen.js';
import { scorerErrorMessage } from './scorer-test.js';

type ScoreState =
  | { readonly status: 'idle' | 'submitting' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'response'; readonly response: ScorerSubmitResponse };

const loadSummary = async (lessonId: string): Promise<LessonScoreSummary | null> => {
  const { payload } = await window.learnToVibeCode.getLessonScore({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { lessonId },
  });
  return payload.summary;
};

export const LessonScoringPanel = ({
  lesson,
  submission,
  hintCount,
  completedSections,
  totalSections,
  onScoreRecorded,
}: {
  readonly lesson: MarkdownLessonContent;
  readonly submission: string;
  readonly hintCount: number;
  readonly completedSections: number;
  readonly totalSections: number;
  readonly onScoreRecorded: () => void;
}) => {
  const [state, setState] = useState<ScoreState>({ status: 'idle' });
  const [summary, setSummary] = useState<LessonScoreSummary | null>(null);
  const rubricRef = useRef<HTMLDetailsElement>(null);

  // The rubric is a popover: a click anywhere outside it closes it.
  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent): void => {
      const rubric = rubricRef.current;
      if (rubric?.open && !rubric.contains(event.target as Node)) rubric.open = false;
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, []);
  const rubric = buildLessonRubric(lesson);
  const busy = state.status === 'submitting';
  const hasSubmission = submission.trim().length > 0;

  useEffect(() => {
    let active = true;
    setSummary(null);
    setState({ status: 'idle' });

    loadSummary(lesson.id)
      .then((loaded) => {
        if (active) setSummary(loaded);
      })
      .catch(() => {
        if (active) setSummary(null);
      });

    return () => {
      active = false;
    };
  }, [lesson.id]);

  const scoreSubmission = async (): Promise<void> => {
    if (busy || !hasSubmission) return;

    setState({ status: 'submitting' });
    try {
      const { payload } = await window.learnToVibeCode.submitForScore({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: crypto.randomUUID(),
          lessonId: lesson.id,
          submission,
          rubric,
          evidence: {
            hintCount,
            timeSpentSeconds: 0,
            toolChecks: [
              {
                id: 'sections-complete',
                description: `Completed ${completedSections} of ${totalSections} lesson steps.`,
                status: completedSections >= totalSections ? 'pass' : 'warning',
              },
            ],
          },
        },
      });
      setState({ status: 'response', response: payload });
      if (payload.status === 'scored') onScoreRecorded();
      setSummary(await loadSummary(lesson.id));
    } catch (error) {
      setState({ status: 'error', message: scorerErrorMessage(error) });
    }
  };

  return (
    <section className="lesson-score-panel" aria-label="Lesson scoring">
      <div className="lesson-score-row">
        <div className="lesson-score-status">
          <h3 className="lesson-score-title">Submit your practice for scoring</h3>
          {summary && summary.bestScore !== null && (
            <span className={`tag ${summary.passed ? 'ok' : 'ac'}`}>
              {summary.passed ? 'Passed' : 'Needs revision'}
            </span>
          )}
          {summary && summary.bestScore !== null ? (
            <p className="lesson-score-summary">
              Best score {summary.bestScore} / 100 · {summary.attempts}{' '}
              {summary.attempts === 1 ? 'attempt' : 'attempts'} · Pass mark {PASS_MARK}
            </p>
          ) : (
            <>
              <span className="tag">Not scored</span>
              <p className="lesson-score-summary">
                Not scored yet. Pass mark {PASS_MARK}. You can resubmit as many times as you like.
              </p>
            </>
          )}
        </div>

        <details
          ref={rubricRef}
          className="lesson-score-rubric"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && rubricRef.current?.open) {
              event.stopPropagation();
              rubricRef.current.open = false;
              rubricRef.current.querySelector('summary')?.focus();
            }
          }}
        >
          <summary>How this is scored</summary>
          <ul className="lesson-score-rubric-pop">
            {rubric.dimensions.map((dimension) => (
              <li key={dimension.id}>
                <strong>
                  {dimension.name} ({dimension.weight}%)
                </strong>
                : {dimension.description}
              </li>
            ))}
          </ul>
        </details>

        <button
          type="button"
          className="bt pr lesson-score-submit"
          disabled={busy || !hasSubmission}
          onClick={() => void scoreSubmission()}
        >
          {busy ? 'Scoring…' : 'Submit for scoring'}
        </button>
      </div>
      <p className="lesson-score-privacy">
        Your answers are the submission. Only your answers, the rubric below, and lesson progress
        are sent to the Scorer.
      </p>
      {!hasSubmission && <p className="mu sm">Write your answers to the practice tasks first.</p>}

      {state.status === 'error' && (
        <p className="scorer-error" role="alert" aria-live="polite">
          {state.message}
        </p>
      )}
      {state.status === 'response' && <ScorerResult response={state.response} rubric={rubric} />}
    </section>
  );
};
