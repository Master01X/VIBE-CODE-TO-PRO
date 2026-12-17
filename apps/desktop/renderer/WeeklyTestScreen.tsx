import { useEffect, useRef, useState } from 'react';
import {
  drawWeeklyTestAttempt,
  getScheduledLessonPosition,
  gradeWeeklyTestAttempt,
  WEEKLY_TEST_PASS_MARK,
  type WeeklyTestAttempt,
  type WeeklyTestResult,
} from '@learn-to-vibe-code/shared';
import { saveWeeklyTestPass, type WeeklyTestPassRecord } from './weekly-test-storage.js';

/** Where the learner finds the lesson on the course map; its id holds the older file numbers. */
const lessonLabel = (lessonId: string): string => {
  const place = getScheduledLessonPosition(lessonId);
  return place ? `Week ${place.week} Day ${place.day}` : lessonId;
};

export const WeeklyTestScreen = ({
  week,
  attemptNumber,
  previousAttempt,
  onClose,
  onPassed,
}: {
  readonly week: number;
  readonly attemptNumber: number;
  readonly previousAttempt: WeeklyTestAttempt | null;
  readonly onClose: () => void;
  readonly onPassed: (record: WeeklyTestPassRecord) => void;
}) => {
  const [activeAttemptNumber, setActiveAttemptNumber] = useState(attemptNumber);
  const [attempt, setAttempt] = useState(() =>
    drawWeeklyTestAttempt(week, attemptNumber, previousAttempt ?? undefined),
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<WeeklyTestResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  // The test opens at the top of the map, which can be far above the button that opened it.
  useEffect(() => {
    section.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView?.({ block: 'start' });
  }, []);
  const complete = attempt.questions.every((question) => answers[question.id]);

  const submit = (): void => {
    if (!complete) return;
    const nextResult = gradeWeeklyTestAttempt(attempt, answers);
    setResult(nextResult);
    if (!nextResult.passed) return;
    const record: WeeklyTestPassRecord = {
      week,
      score: nextResult.score,
      attemptNumber: activeAttemptNumber,
      passedAt: new Date().toISOString(),
    };
    const error = saveWeeklyTestPass(record);
    setSaveError(error);
    onPassed(record);
  };

  return (
    <section
      ref={section}
      tabIndex={-1}
      className="pn weekly-test"
      aria-label={`Week ${week} mandatory test`}
    >
      <div className="ph">
        <span>Week {week} · Mandatory end-of-week test</span>
        <span className="tag ac">Pass mark {WEEKLY_TEST_PASS_MARK}%</span>
      </div>
      <div className="pb">
        <p role="status">
          The Tutor and Lab Guide are unavailable during this test. Go back to the lessons after a
          failed attempt.
        </p>
        {attempt.questions.map((question, index) => (
          <fieldset key={question.id} className="weekly-test-question">
            <legend>
              {index + 1}. {question.prompt}
            </legend>
            {question.options.map((option) => (
              <label key={option.id}>
                <input
                  type="radio"
                  name={question.id}
                  value={option.id}
                  checked={answers[question.id] === option.id}
                  disabled={result !== null}
                  onChange={() =>
                    setAnswers((current) => ({ ...current, [question.id]: option.id }))
                  }
                />
                {option.text}
              </label>
            ))}
          </fieldset>
        ))}
        {result && (
          <div role="status" className="weekly-test-result">
            <strong>
              Score: {result.score}% · {result.passed ? 'Passed' : 'Not passed'}
            </strong>
            {!result.passed && (
              <p>
                Revisit:{' '}
                {result.missedLessonIds.map(lessonLabel).join(', ') || `Week ${week} lessons`}.
                Correct answers are hidden. Return to the listed lessons before retaking.
              </p>
            )}
            {saveError && <p role="alert">{saveError}</p>}
          </div>
        )}
        <div className="lesson-step-controls">
          <button className="bt" type="button" onClick={onClose}>
            Back to lessons
          </button>
          {result && !result.passed ? (
            <button
              className="bt pr"
              type="button"
              onClick={() => {
                const nextAttemptNumber = activeAttemptNumber + 1;
                setActiveAttemptNumber(nextAttemptNumber);
                setAttempt(drawWeeklyTestAttempt(week, nextAttemptNumber, attempt));
                setAnswers({});
                setResult(null);
              }}
            >
              Revisit lessons, then retake
            </button>
          ) : result?.passed ? null : (
            <button className="bt pr" type="button" disabled={!complete} onClick={submit}>
              Submit test
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
