import { useId } from 'react';
import {
  PASS_MARK,
  buildLessonRubric,
  type LessonScoreSummary,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';

/** The bar under the practice answers: where the learner stands, and the button that scores. */
export const LessonScoringPanel = ({
  lesson,
  hasSubmission,
  summary,
  busy,
  error,
  pending,
  onSubmit,
  onShowResult,
}: {
  readonly lesson: MarkdownLessonContent;
  readonly hasSubmission: boolean;
  readonly summary: LessonScoreSummary | null;
  readonly busy: boolean;
  readonly error: string | null;
  readonly pending: string | null;
  readonly onSubmit: () => void;
  /** Opens the saved result; absent while there is none. */
  readonly onShowResult?: (() => void) | undefined;
}) => {
  const rubricId = useId();
  const rubric = buildLessonRubric(lesson);

  return (
    <section className="lesson-score-panel" aria-label="Lesson scoring">
      <div className="lesson-score-row">
        <div className="lesson-score-status">
          <h3 className="lesson-score-title">Submit your practice for scoring</h3>
          {summary && summary.bestScore !== null ? (
            <>
              <span className={`tag ${summary.passed ? 'ok' : 'ac'}`}>
                {summary.passed ? 'Passed' : 'Needs revision'}
              </span>
              <p className="lesson-score-summary">
                Best score {summary.bestScore} / 100 · {summary.attempts}{' '}
                {summary.attempts === 1 ? 'attempt' : 'attempts'} · Pass mark {PASS_MARK}
              </p>
            </>
          ) : (
            <>
              <span className="tag">Not scored</span>
              <p className="lesson-score-summary">
                Pass mark {PASS_MARK}. You can submit as often as you like.
              </p>
            </>
          )}
        </div>

        {/* A native popover sits above the whole page, so no scrolling panel can cut it off. */}
        <div className="lesson-score-rubric">
          <button type="button" className="lesson-score-rubric-button" popoverTarget={rubricId}>
            How this is scored
          </button>
          <ul id={rubricId} className="lesson-score-rubric-pop" popover="auto">
            {rubric.dimensions.map((dimension) => (
              <li key={dimension.id}>
                <strong>
                  {dimension.name} ({dimension.weight}%)
                </strong>
                : {dimension.description}
              </li>
            ))}
          </ul>
        </div>

        {onShowResult && (
          <button type="button" className="bt lesson-score-show" onClick={onShowResult}>
            See feedback
          </button>
        )}
        <button
          type="button"
          className="bt pr lesson-score-submit"
          disabled={busy || !hasSubmission}
          onClick={onSubmit}
        >
          {busy ? 'Scoring…' : 'Submit for scoring'}
        </button>
      </div>
      <p className="lesson-score-privacy">
        Only your answers, the tasks, the marking points and your lesson progress go to the Scorer.
      </p>
      {!hasSubmission && <p className="mu sm">Write your answers to the practice tasks first.</p>}

      {error && (
        <p className="scorer-error" role="alert">
          {error}
        </p>
      )}
      {pending && (
        <p className="scorer-feedback mu" role="status">
          {pending}
        </p>
      )}
    </section>
  );
};
