import { useEffect, useRef, useState } from 'react';
import {
  getScheduledLessonPosition,
  type MarkdownLessonCatalogEntry,
} from '@learn-to-vibe-code/shared';
import { PaneDivider } from './PaneDivider.js';
import { InlineMarkdown } from './InlineMarkdown.js';
import {
  setWeekReview,
  useWeekReviews,
  weekReviewLeft,
  weekReviewProgress,
  weekReviewStatus,
  weekReviewUnsaved,
  type WeekReviewProgress,
} from './week-review-progress.js';
import { WEEK_REVIEWS, type WeekReview } from './week-reviews.js';
import './spec-pack.css';
import './weekly-test.css';

const STEPS = ['Recap', 'Quiz', 'Self-check'] as const;
const HEADINGS = ['The week in one page', 'Answer from memory', 'Can you do these?'] as const;

/** A week's review on its own page: recap, quiz and self-check. No lesson work and no test. */
export const WeekReviewScreen = ({
  week,
  catalog,
  onBack,
  onOpenTest,
  onOpenLesson,
}: {
  readonly week: number;
  readonly catalog: readonly MarkdownLessonCatalogEntry[];
  readonly onBack: () => void;
  readonly onOpenTest: (week: number) => void;
  readonly onOpenLesson: (lessonId: string) => void;
}) => {
  const review = WEEK_REVIEWS[week]!;
  const progress = weekReviewProgress(useWeekReviews(), week);
  const left = weekReviewLeft(week, progress);
  const done = [
    weekReviewStatus(week, progress) !== 'new',
    left.quiz.length === 0,
    left.checks.length === 0,
  ];
  // Coming back to a review opens it where the learner stopped.
  const [step, setStep] = useState(() => (!done[0] ? 0 : !done[1] ? 1 : 2));
  const [at, setAt] = useState(() => Math.max(0, (left.quiz[0] ?? 1) - 1));

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [step]);

  const openDay = (day: number): void => {
    const lesson = lessonOf(week, day, catalog);
    if (lesson) onOpenLesson(lesson.id);
  };
  const open = (numbers: readonly number[], one: string) =>
    `Still to do: ${one}${numbers.length > 1 ? 's' : ''} ${numbers.join(', ')}`;
  const next =
    step === 0
      ? 'Next: answer the quiz without looking back'
      : step === 1
        ? left.quiz.length
          ? open(left.quiz, 'question')
          : 'Quiz done. Next: the self-check'
        : left.checks.length
          ? open(left.checks, 'check')
          : left.quiz.length
            ? 'The quiz still has open questions'
            : 'Review done. Next: the test';

  return (
    <section className="view lab-view" id="v-week-review" aria-label={`Week ${week} review`}>
      <div className="lesson bd lab-shell">
        <aside className="side nf lab-brief" aria-label="About the review">
          <div className="ph">
            <button className="bt sm" type="button" onClick={onBack}>
              ← Course map
            </button>
          </div>
          <div className="pb">
            <div className="lesson-brief-content">
              <p className="r wr">
                <span className="tag">Week {week} · Review</span>
                {done[1] && done[2] && <span className="tag ok">Done</span>}
              </p>
              <h2>Week {week} review</h2>
              <h3 className="lbl">How it works</h3>
              <ul>
                <li>
                  It looks back at{' '}
                  {hasOneDay(review) ? 'Day 1' : `Days 1 to ${review.recap.length}`}. Nothing new is
                  taught.
                </li>
                <li>You mark your own answers. It does not count as a score.</li>
                <li>You can leave and come back: your answers are saved.</li>
                <li>The Week {week} test comes after it, on its own page.</li>
              </ul>
              <nav className="lesson-step-list" aria-label="Review steps">
                <h3 className="lbl">Steps</h3>
                <ol>
                  {STEPS.map((label, index) => (
                    <li key={label}>
                      <button
                        type="button"
                        className={`lesson-step-list-item${step === index ? ' current' : ''}`}
                        aria-current={step === index ? 'step' : undefined}
                        onClick={() => setStep(index)}
                      >
                        <span className="lesson-step-list-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span className="lesson-step-list-title">{label}</span>
                        {done[index] && (
                          <span className="lesson-step-list-done" aria-label="done">
                            ✓
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </div>
        </aside>
        <PaneDivider pane="brief" label="Brief" />

        <main aria-label="Week review">
          <section className="pn lesson-workspace-panel lab-main">
            <div className="lesson-player">
              <div className="lesson-player-title">
                <div>
                  <p className="lbl">Course map · Review</p>
                  <h2>Week {week} review</h2>
                </div>
                <button className="bt sm test-back-narrow" type="button" onClick={onBack}>
                  ← Course map
                </button>
              </div>
              <div className="lesson-step lesson-step-layout">
                <section className="lesson-step-card" aria-labelledby="week-review-heading">
                  <header className="lesson-step-card-header">
                    <div className="lesson-step-card-meta">
                      <span className="lbl">
                        Step {step + 1} of {STEPS.length} · {STEPS[step]}
                      </span>
                      {step > 0 && (
                        <span className="mu sm" role="status">
                          {step === 1
                            ? `${review.quiz.length - left.quiz.length} of ${review.quiz.length} marked`
                            : `${review.checks.length - left.checks.length} of ${review.checks.length} checked`}
                        </span>
                      )}
                    </div>
                    <div className="lesson-step-bar" aria-hidden="true">
                      <i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
                    </div>
                    <div className="lesson-step-title-row">
                      <h2 id="week-review-heading" ref={heading} tabIndex={-1}>
                        {HEADINGS[step]}
                      </h2>
                    </div>
                  </header>
                  <div className="lesson-step-body test-body">
                    {step === 0 ? (
                      <Recap week={week} review={review} catalog={catalog} onOpenDay={openDay} />
                    ) : step === 1 ? (
                      <Quiz
                        week={week}
                        review={review}
                        progress={progress}
                        at={at}
                        onGo={setAt}
                        catalog={catalog}
                        onOpenDay={openDay}
                      />
                    ) : (
                      <SelfCheck
                        week={week}
                        review={review}
                        progress={progress}
                        catalog={catalog}
                        onOpenDay={openDay}
                      />
                    )}
                  </div>
                  {weekReviewUnsaved() && (
                    <p className="scorer-error" role="alert">
                      Your review could not be saved on this PC. Finish it before you close the app.
                    </p>
                  )}
                  <footer className="lesson-step-controls">
                    <button
                      className="bt lesson-back-button"
                      type="button"
                      onClick={step === 0 ? onBack : () => setStep(step - 1)}
                    >
                      {step === 0 ? 'Course map' : `Back to the ${STEPS[step - 1]!.toLowerCase()}`}
                    </button>
                    <span className="lesson-step-next" aria-live="polite">
                      {next}
                    </span>
                    {step < 2 ? (
                      <button className="bt pr" type="button" onClick={() => setStep(step + 1)}>
                        {step === 0 ? 'Start the quiz' : 'Go to the self-check'}
                      </button>
                    ) : (
                      <button className="bt pr" type="button" onClick={() => onOpenTest(week)}>
                        Open the Week {week} test
                      </button>
                    )}
                  </footer>
                </section>
              </div>
            </div>
          </section>
        </main>
      </div>
    </section>
  );
};

const lessonOf = (week: number, day: number, catalog: readonly MarkdownLessonCatalogEntry[]) =>
  catalog.find(({ id }) => {
    const place = getScheduledLessonPosition(id);
    return place?.week === week && place.day === day && !place.optional;
  });

/** Buttons that open the lessons of these days, once each and in order. */
const Days = ({
  days,
  week,
  catalog,
  onOpenDay,
}: {
  days: readonly (number | undefined)[];
  week: number;
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenDay: (day: number) => void;
}) => (
  <>
    {[...new Set(days)]
      .filter((day) => day !== undefined)
      .sort((left, right) => left - right)
      .map((day) => {
        const lesson = lessonOf(week, day, catalog);
        return (
          lesson && (
            <button
              key={day}
              type="button"
              className="bt test-lesson"
              onClick={() => onOpenDay(day)}
            >
              Day {day} · {lesson.title}
            </button>
          )
        );
      })}
  </>
);

interface PartProps {
  week: number;
  review: WeekReview;
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenDay: (day: number) => void;
}

/** A week with one lesson: its recap gives that lesson's main points instead of one per day. */
const hasOneDay = ({ recap }: WeekReview): boolean => recap.at(-1)!.day === 1;

const Recap = ({ week, review, catalog, onOpenDay }: PartProps) => (
  <>
    <div className="test-paper">
      <span className="lbl">{hasOneDay(review) ? 'The main points' : 'Day by day'}</span>
      <ol className="test-topics">
        {review.recap.map(({ day, title, text }) => (
          <li key={title}>
            <strong>{hasOneDay(review) ? title : `Day ${day} · ${title}`}</strong>
            <span>
              <InlineMarkdown text={text} />
            </span>
          </li>
        ))}
      </ol>
    </div>
    <div className="test-desk">
      <span className="lbl">Never forget</span>
      <ol className="test-topics">
        {review.ideas.map((idea) => (
          <li key={idea}>
            <span>
              <InlineMarkdown text={idea} />
            </span>
          </li>
        ))}
      </ol>
      <span className="lbl">{hasOneDay(review) ? 'Read it again' : 'Read a day again'}</span>
      <Days
        days={review.recap.map(({ day }) => day)}
        week={week}
        catalog={catalog}
        onOpenDay={onOpenDay}
      />
    </div>
  </>
);

const Quiz = ({
  week,
  review,
  progress: { answers, shown, marks },
  at,
  onGo,
  catalog,
  onOpenDay,
}: PartProps & { progress: WeekReviewProgress; at: number; onGo: (index: number) => void }) => {
  const { quiz } = review;
  const question = quiz[at]!;
  const answer = answers[at] ?? '';
  const right = quiz.filter((_, index) => marks[index]).length;
  const finished = quiz.every((_, index) => index in marks);
  const desk = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (desk.current) desk.current.scrollTop = 0;
  }, [at]);
  return (
    <>
      <nav className="test-paper" aria-label="Questions">
        <span className="lbl">Questions</span>
        {quiz.map(({ ask }, index) => (
          <button
            key={ask}
            type="button"
            className={`test-entry${index === at ? ' on' : ''}`}
            aria-current={index === at ? 'step' : undefined}
            onClick={() => onGo(index)}
          >
            <strong>
              {index + 1}. <InlineMarkdown text={ask} />
            </strong>
            <span className="mu">
              {index in marks
                ? marks[index]
                  ? '✓ You had it'
                  : '✗ You missed it'
                : shown[index]
                  ? 'Mark your answer'
                  : answers[index]?.trim()
                    ? 'Answered, not checked yet'
                    : 'Not answered yet'}
            </span>
          </button>
        ))}
      </nav>
      <div className="test-desk" ref={desk}>
        {finished && (
          <div className="review-result" role="status">
            <p className="test-ask">
              You had {right} of {quiz.length}
            </p>
            <p>
              {right >= review.solid
                ? 'Solid. You are ready for the self-check.'
                : right >= review.reread
                  ? `Good. Reread ${hasOneDay(review) ? 'the lesson:' : 'the days you missed:'}`
                  : `Go through ${hasOneDay(review) ? 'the lesson' : 'these days'} again before the test:`}
            </p>
            <Days
              days={quiz.flatMap(({ day }, index) => (marks[index] ? [] : [day]))}
              week={week}
              catalog={catalog}
              onOpenDay={onOpenDay}
            />
          </div>
        )}
        <span className="lbl">
          Question {at + 1} of {quiz.length}
        </span>
        <p className="test-ask" id="week-review-question">
          <InlineMarkdown text={question.ask} />
        </p>
        <textarea
          className="lesson-textarea review-answer"
          aria-labelledby="week-review-question"
          placeholder="Write your answer first"
          rows={5}
          maxLength={4000}
          value={answer}
          readOnly={shown[at] === true}
          onChange={(event) => setWeekReview(week, 'answers', at, event.currentTarget.value)}
        />
        {shown[at] ? (
          <>
            <span className="lbl">A good answer</span>
            <p>
              <InlineMarkdown text={question.answer} />
            </p>
            <div className="r" role="group" aria-label="Mark your answer">
              <button
                className="bt review-mark"
                type="button"
                aria-pressed={marks[at] === true}
                onClick={() => setWeekReview(week, 'marks', at, true)}
              >
                I had it
              </button>
              <button
                className="bt review-mark"
                type="button"
                aria-pressed={marks[at] === false}
                onClick={() => setWeekReview(week, 'marks', at, false)}
              >
                I missed it
              </button>
            </div>
          </>
        ) : (
          <div className="r">
            <button
              className="bt pr"
              type="button"
              disabled={!answer.trim()}
              onClick={() => setWeekReview(week, 'shown', at, true)}
            >
              Check my answer
            </button>
            {!answer.trim() && <span className="mu sm">Write something to open the answer</span>}
          </div>
        )}
        <div className="r">
          {at > 0 && (
            <button className="bt" type="button" onClick={() => onGo(at - 1)}>
              Previous question
            </button>
          )}
          {at < quiz.length - 1 && (
            <button className="bt" type="button" onClick={() => onGo(at + 1)}>
              Next question
            </button>
          )}
        </div>
      </div>
    </>
  );
};

const SelfCheck = ({
  week,
  review,
  progress: { checks },
  catalog,
  onOpenDay,
}: PartProps & { progress: WeekReviewProgress }) => (
  <div className="test-paper review-checks">
    <span className="lbl">
      I can… (for every "Not yet", read its {hasOneDay(review) ? 'lesson' : 'day'} again before the
      test)
    </span>
    <ol className="test-marks">
      {review.checks.map(({ day, text }, index) => (
        <li
          key={text}
          className={index in checks ? (checks[index] ? 'hit' : 'miss') : ''}
          aria-label={`Check ${index + 1}`}
        >
          <strong>
            {index + 1}. <InlineMarkdown text={text} />
          </strong>
          <div className="r wr">
            {checks[index] === false && (
              <Days days={[day]} week={week} catalog={catalog} onOpenDay={onOpenDay} />
            )}
            <button
              className="bt review-mark"
              type="button"
              aria-pressed={checks[index] === true}
              onClick={() => setWeekReview(week, 'checks', index, true)}
            >
              Yes
            </button>
            <button
              className="bt review-mark"
              type="button"
              aria-pressed={checks[index] === false}
              onClick={() => setWeekReview(week, 'checks', index, false)}
            >
              Not yet
            </button>
          </div>
        </li>
      ))}
    </ol>
  </div>
);
