import { useEffect, useRef } from 'react';
import {
  PASS_MARK,
  buildLessonRubric,
  type LessonScoreResult,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { readAnswers, taskNamedIn, taskQuotedIn, type PracticeTask } from './practice-tasks.js';
import './lesson-result.css';

const formatWhen = (date: string): string =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(date),
  );

/** How a score moved since the attempt before; nothing when there was none. */
const Change = ({ now, before }: { now: number; before: number | undefined }) => {
  if (before === undefined) return null;
  const change = now - before;
  return (
    <span className={`lesson-result-change${change > 0 ? ' up' : change < 0 ? ' down' : ''}`}>
      {change === 0 ? 'Same as last time' : `${change > 0 ? '▲ +' : '▼ −'}${Math.abs(change)}`}
      {change !== 0 && <span className="sr-only"> since last time</span>}
    </span>
  );
};

/**
 * The practice result, on the whole card: the score and how it moved, the one thing to fix first,
 * then each marking point, weakest first, with the learner's own words the Scorer looked at.
 */
export const LessonResult = ({
  lesson,
  result,
  attempts,
  changed,
  tasks,
  onImprove,
  onFix,
}: {
  readonly lesson: MarkdownLessonContent;
  readonly result: LessonScoreResult;
  readonly attempts: number | undefined;
  /** The answers were edited after this score. */
  readonly changed: boolean;
  readonly tasks: readonly PracticeTask[];
  readonly onImprove: () => void;
  /** Opens the task that a piece of feedback is about, with that feedback beside it. */
  readonly onFix: (task: number, feedback: string) => void;
}) => {
  const heading = useRef<HTMLHeadingElement>(null);
  // Shown in place of the answers: move there, so the keyboard and screen readers follow.
  useEffect(() => heading.current?.focus(), []);

  const { score, previous } = result;
  const passed = score.verdict === 'pass';
  const rubric = buildLessonRubric(lesson).dimensions;
  const { answers } = readAnswers(tasks, result.submission);
  const fixButton = (task: number | null, feedback: string) =>
    task !== null && (
      <button
        type="button"
        className="bt sm lesson-result-fix"
        aria-label={`Fix this in task ${task + 1}`}
        title={tasks[task]!.title}
        onClick={() => onFix(task, feedback)}
      >
        Fix this
      </button>
    );
  const points = [...score.dimensions].sort((a, b) => a.score - b.score);

  return (
    <section className="lesson-step-card lesson-result" aria-label="Practice result">
      <header className="lesson-step-card-header">
        <div className="lesson-step-card-meta">
          <span className="lbl">Practice result</span>
          <span className="mu sm">
            {attempts ? `Attempt ${attempts} · ` : ''}
            {formatWhen(result.scoredAt)}
          </span>
        </div>
        <div className="lesson-result-total">
          <h2 ref={heading} tabIndex={-1}>
            {score.overallScore}
            <span className="mu"> / 100</span>
          </h2>
          <Change now={score.overallScore} before={previous?.overallScore} />
          <span className={`tag ${passed ? 'ok' : 'ac'}`}>
            {passed ? 'Passed' : 'Needs revision'}
          </span>
        </div>
        <div className={`lesson-result-bar${passed ? ' ok' : ''}`} aria-hidden="true">
          <i style={{ width: `${score.overallScore}%` }} />
          <b style={{ left: `${PASS_MARK}%` }} />
        </div>
      </header>

      <div className="lesson-step-body">
        {changed && (
          <p className="msg tu" role="status">
            You changed your answers after this score. Submit them again to see the effect.
          </p>
        )}
        <div className="lesson-result-next">
          <h3 className="lbl">{passed ? 'Next step' : 'Fix this first'}</h3>
          <p>{score.nextAction}</p>
          {fixButton(taskNamedIn(tasks, score.nextAction), score.nextAction)}
        </div>

        <div className="lesson-result-columns">
          {score.gaps.length > 0 && (
            <div>
              <h3 className="lbl">What to improve</h3>
              <ul>
                {score.gaps.map((gap) => (
                  <li key={gap}>
                    {gap} {fixButton(taskNamedIn(tasks, gap), gap)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {score.strengths.length > 0 && (
            <div>
              <h3 className="lbl">What went well</h3>
              <ul>
                {score.strengths.map((strength) => (
                  <li key={strength}>{strength}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <h3 className="lbl">Marking points, weakest first</h3>
        <ul className="lesson-result-points">
          {points.map((point) => {
            const marked = rubric.find(({ id }) => id === point.dimensionId);
            const good = point.score >= PASS_MARK;
            return (
              <li key={point.dimensionId}>
                <div className="lesson-result-point-head">
                  <strong>{marked?.name ?? point.dimensionId}</strong>
                  <Change
                    now={point.score}
                    before={
                      previous?.dimensions.find(
                        ({ dimensionId }) => dimensionId === point.dimensionId,
                      )?.score
                    }
                  />
                  <span className="lesson-result-point-score">{point.score} / 100</span>
                </div>
                <div className={`lesson-result-bar${good ? ' ok' : ''}`} aria-hidden="true">
                  <i style={{ width: `${point.score}%` }} />
                </div>
                {marked && <p className="mu sm">{marked.description}</p>}
                {!good &&
                  fixButton(
                    taskQuotedIn(answers, point.evidence),
                    `${marked?.name ?? point.dimensionId}: ${marked?.description ?? ''}`,
                  )}
                {point.evidence && (
                  <blockquote className="scorer-evidence">
                    <span className="mu sm">From your answers</span>
                    {point.evidence}
                  </blockquote>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <footer className="lesson-step-controls">
        <span className="lesson-step-next whole">
          {passed
            ? 'You passed. You can still improve your answers and submit again.'
            : `Improve your answers and submit again. Pass mark ${PASS_MARK}.`}
        </span>
        <button type="button" className={`bt${passed ? '' : ' pr'}`} onClick={onImprove}>
          {passed ? 'Back to my answers' : 'Improve my answers'}
        </button>
      </footer>
    </section>
  );
};
