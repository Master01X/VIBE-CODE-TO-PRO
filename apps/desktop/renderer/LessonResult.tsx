import { useEffect, useRef, useState } from 'react';
import {
  PASS_MARK,
  buildLessonRubric,
  type LessonAttempt,
  type LessonScoreResult,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { InlineMarkdown } from './InlineMarkdown.js';
import {
  readAnswers,
  taskNamedIn,
  taskQuotedIn,
  withoutTitles,
  type PracticeTask,
} from './practice-tasks.js';
import { loadAttempt } from './useLessonScoring.js';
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
 * then each marking point, weakest first, with the learner's own words the Scorer looked at. Older
 * attempts open in the same place, with the answers given then.
 */
export const LessonResult = ({
  lesson,
  latest,
  attempts,
  changed,
  tasks,
  onImprove,
  onFix,
}: {
  readonly lesson: MarkdownLessonContent;
  readonly latest: LessonScoreResult;
  /** Newest first. */
  readonly attempts: readonly LessonAttempt[];
  /** The answers were edited after the latest score. */
  readonly changed: boolean;
  readonly tasks: readonly PracticeTask[];
  readonly onImprove: () => void;
  /** Opens the task that a piece of feedback is about, with that feedback beside it. */
  readonly onFix: (task: number, feedback: string) => void;
}) => {
  const heading = useRef<HTMLHeadingElement>(null);
  // Shown in place of the answers: move there, so the keyboard and screen readers follow.
  useEffect(() => heading.current?.focus(), []);

  const [older, setOlder] = useState<{ number: number; result: LessonScoreResult } | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const wanted = useRef<number | null>(null);
  const newest = attempts[0]?.number;
  const open = async (number: number) => {
    wanted.current = number;
    setFailed(null);
    if (number === newest) {
      setOlder(null);
      return;
    }
    const result = await loadAttempt(lesson.id, number).catch(() => null);
    // Another attempt may have been chosen while this one was read.
    if (wanted.current !== number) return;
    if (result) setOlder({ number, result });
    else setFailed(number);
  };

  const result = older?.result ?? latest;
  const shown = older?.number ?? newest;
  const { score, previous } = result;
  const passed = score.verdict === 'pass';
  const rubric = buildLessonRubric(lesson).dimensions;
  const { earlier, answers } = readAnswers(tasks, result.submission);
  const fixButton = (task: number | null, feedback: string) =>
    // An older attempt is about answers that may have changed since.
    task !== null &&
    !older && (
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
            {shown ? `Attempt ${shown} · ` : ''}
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
        {attempts.length > 1 && (
          <nav className="lesson-result-attempts" aria-label="Attempts">
            <span className="mu sm">Attempts</span>
            <div
              ref={(row) => {
                // The newest stand at the end; many attempts scroll sideways.
                if (row && !older) row.scrollLeft = row.scrollWidth;
              }}
            >
              {[...attempts].reverse().map((attempt) => (
                <button
                  key={attempt.number}
                  type="button"
                  className={`stp${attempt.number === shown ? ' on' : ''}${attempt.overallScore >= PASS_MARK ? ' ok' : ''}`}
                  aria-current={attempt.number === shown ? 'true' : undefined}
                  aria-label={`Attempt ${attempt.number}: ${attempt.overallScore} out of 100`}
                  title={formatWhen(attempt.scoredAt)}
                  onClick={() => void open(attempt.number)}
                >
                  {attempt.number}: <b>{attempt.overallScore}</b>
                </button>
              ))}
            </div>
          </nav>
        )}
        {failed !== null && (
          <p className="scorer-error" role="alert">
            Attempt {failed} could not be opened. Try again.
          </p>
        )}
      </header>

      <div className="lesson-step-body" key={shown}>
        {changed && !older && (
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
            const quote = withoutTitles(tasks, point.evidence);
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
                    taskQuotedIn(answers, quote),
                    `${marked?.name ?? point.dimensionId}: ${marked?.description ?? ''}`,
                  )}
                {quote && (
                  <blockquote className="scorer-evidence">
                    <span className="mu sm">From your answers</span>
                    {quote}
                  </blockquote>
                )}
              </li>
            );
          })}
        </ul>

        <details className="lesson-result-answers" open={older !== null}>
          <summary className="lbl">Your answers in this attempt</summary>
          {earlier.trim() && <p>{earlier.trim()}</p>}
          {answers.map((answer, index) =>
            answer.trim() ? (
              <div key={index}>
                {tasks.length > 1 && (
                  <strong>
                    <InlineMarkdown text={tasks[index]!.title} />
                  </strong>
                )}
                <p>{answer.trim()}</p>
              </div>
            ) : null,
          )}
        </details>
      </div>

      <footer className="lesson-step-controls">
        <span className="lesson-step-next whole">
          {older
            ? `This is attempt ${older.number}. Your answers from then are at the end of this page.`
            : passed
              ? 'You passed. You can still improve your answers and submit again.'
              : `Improve your answers and submit again. Pass mark ${PASS_MARK}.`}
        </span>
        {older ? (
          <button type="button" className="bt pr" onClick={() => void open(newest!)}>
            Latest result
          </button>
        ) : (
          <button type="button" className={`bt${passed ? '' : ' pr'}`} onClick={onImprove}>
            {passed ? 'Back to my answers' : 'Improve my answers'}
          </button>
        )}
      </footer>
    </section>
  );
};
