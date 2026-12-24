import { Fragment, useEffect, useRef, useState } from 'react';
import {
  COURSE_WEEK_COUNT,
  getScheduledLessonPosition,
  WEEKLY_TEST_CONCEPTS,
  WEEKLY_TEST_MIN_WORDS,
  WEEKLY_TEST_PARTS,
  WEEKLY_TEST_PART_WEIGHTS,
  WEEKLY_TEST_PASS_MARK,
  weeklyTestQuestions,
  weeklyTestWords,
  type MarkdownLessonCatalogEntry,
  type WeeklyTestProblem,
  type WeeklyTestResult,
  type WeeklyTestTopic,
} from '@learn-to-vibe-code/shared';
import { PaneDivider } from './PaneDivider.js';
import {
  WEEKLY_TEST_PART_ORDER,
  answerWeeklyTest,
  endWeeklyTest,
  markWeeklyTest,
  resumeWeeklyTest,
  startWeeklyTest,
  useWeeklyTestMarking,
  useWeeklyTests,
  weeklyTestLeft,
  weeklyTestUnsaved,
  type WeeklyTestInProgress,
  type WeeklyTestPart,
} from './weekly-test-session.js';
import { loadWeeklyTestPasses } from './weekly-test-storage.js';
import './spec-pack.css';
import './weekly-test.css';

const PARTS: Record<WeeklyTestPart, { name: string; heading: string; about: string }> = {
  choose: {
    name: 'Part 1: Choose',
    heading: 'Choose the right answer',
    about: 'Pick one of four answers.',
  },
  write: {
    name: 'Part 2: Write',
    heading: 'Write the answer',
    about: 'Answer from memory, in your own words.',
  },
  solve: {
    name: 'Part 3: Solve',
    heading: 'Solve a real problem',
    about: 'Read what happened to someone, then work it out.',
  },
};

/** The case of part 3 has its own screen, before the first question. */
const CASE = -1;

/** Where a part opens: on its first question without an answer, or on the case when it is new. */
const firstOpen = (test: WeeklyTestInProgress, part: WeeklyTestPart): number => {
  const left = weeklyTestLeft(test, part);
  return part === 'solve' && left.length === topicsOf(test.attempt.week, part).length
    ? CASE
    : (left[0] ?? 1) - 1;
};

/** The topics a part tests; every topic of the week belongs to one part. */
const topicsOf = (week: number, part: WeeklyTestPart): readonly WeeklyTestTopic[] => {
  const { write, solve } = WEEKLY_TEST_PARTS[week]!;
  return part === 'choose' ? WEEKLY_TEST_CONCEPTS[week]! : part === 'write' ? write : solve.topics;
};

/** Where the learner finds the lesson on the course map; its id holds the older file numbers. */
const lessonLabel = (lessonId: string, catalog: readonly MarkdownLessonCatalogEntry[]): string => {
  const place = getScheduledLessonPosition(lessonId);
  const title = catalog.find(({ id }) => id === lessonId)?.title;
  const day = place ? `Week ${place.week} Day ${place.day}` : lessonId;
  return title ? `${day} · ${title}` : day;
};

/** A weekly test on its own page: what it covers, one question at a time, then the result. */
export const WeeklyTestScreen = ({
  week,
  catalog,
  onBack,
  onOpenLesson,
}: {
  readonly week: number;
  readonly catalog: readonly MarkdownLessonCatalogEntry[];
  readonly onBack: () => void;
  readonly onOpenLesson: (lessonId: string) => void;
}) => {
  const { current, waiting: waitingTests, weeks } = useWeeklyTests();
  const [asking, setAsking] = useState(false);
  const active = current?.attempt.week === week ? current : null;
  const waiting = waitingTests.find(({ attempt }) => attempt.week === week);
  const log = weeks[week];
  const result = active ? null : (log?.result ?? null);
  const parts = WEEKLY_TEST_PART_ORDER;
  const marking = useWeeklyTestMarking();
  const busy = active !== null && marking.busy;
  const markError = marking.week === week ? marking.error : null;
  const markingElsewhere = !active && marking.busy;
  // One part at a time: a later part opens once the one before it is complete.
  const firstUnfinished = active
    ? parts.findIndex((part) => weeklyTestLeft(active, part).length)
    : 0;
  const reached = firstUnfinished < 0 ? parts.length - 1 : firstUnfinished;
  const [chosenPart, setPart] = useState(reached);
  const partIndex = Math.min(chosenPart, reached);
  const part = parts[partIndex]!;
  const lastPart = partIndex === parts.length - 1;
  const steps = ['Before you start', ...parts.map((item) => PARTS[item].name), 'Result'];
  const step = active ? partIndex + 1 : result ? steps.length - 1 : 0;
  const total = parts.reduce((sum, item) => sum + topicsOf(week, item).length, 0);
  const pass = loadWeeklyTestPasses()[week];
  const passed = (pass?.score ?? 0) >= WEEKLY_TEST_PASS_MARK;
  const count = topicsOf(week, part).length;
  const left = active ? weeklyTestLeft(active, part) : [];
  const [at, setAt] = useState(() => (active ? firstOpen(active, part) : 0));
  const openLessons = (ids: readonly string[]) =>
    ids.filter((id) => catalog.some((lesson) => lesson.id === id));
  const revisit = openLessons(result?.missedLessonIds ?? []);
  const canRetake = !result || passed || log?.revisited || revisit.length === 0;

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [step, week]);

  const openPart = (index: number) => {
    setPart(index);
    setAt(active ? firstOpen(active, parts[index]!) : 0);
  };

  const start = () => {
    setPart(0);
    setAt(0);
    setAsking(false);
    startWeeklyTest(week);
  };

  const resume = () => {
    if (!waiting) return;
    const open = parts.findIndex((item) => weeklyTestLeft(waiting, item).length);
    const index = open < 0 ? parts.length - 1 : open;
    setPart(index);
    setAt(firstOpen(waiting, parts[index]!));
    resumeWeeklyTest(week);
  };

  const next = asking ? (
    'End the test? Your answers are thrown away and you start again later.'
  ) : active ? (
    busy ? (
      'The Scorer is reading your answers. This can take a minute.'
    ) : left.length ? (
      <span className="test-left">
        Still to do:
        {left.map((number) => (
          <button
            key={number}
            type="button"
            className="bt sm"
            aria-label={`Go to question ${number}`}
            onClick={() => setAt(number - 1)}
          >
            {number}
          </button>
        ))}
      </span>
    ) : lastPart ? (
      'Every question is answered. You can still change an answer.'
    ) : (
      `This part is complete. ${PARTS[parts[partIndex + 1]!].name} is next.`
    )
  ) : markingElsewhere ? (
    'The Scorer is still marking another test. Wait a moment.'
  ) : waiting ? (
    'You have an open test here. Your answers are saved.'
  ) : result && !canRetake ? (
    'Open one of the lessons above to unlock the retake'
  ) : result && !passed ? (
    'Ready when you are: the retake has new questions and a new problem'
  ) : result || passed ? (
    'You passed this week. You can take the test again for practice; your best score stays'
  ) : (
    'The Tutor and Lab Guide go off when you start'
  );

  return (
    <section className="view lab-view" id="v-weekly-test" aria-label={`Week ${week} test`}>
      <div className="lesson bd lab-shell">
        <aside className="side nf lab-brief" aria-label="About the test">
          <div className="ph">
            <button className="bt sm" type="button" onClick={onBack}>
              ← Course map
            </button>
          </div>
          <div className="pb">
            <div className="lesson-brief-content">
              <p className="r wr">
                <span className="tag">Week {week} · Test</span>
                {passed && <span className="tag ok">Passed</span>}
              </p>
              <h2>Week {week} test</h2>
              {!active && (
                <>
                  <h3 className="lbl">The rules</h3>
                  <ul>
                    <li>
                      {total} questions. Pass mark {WEEKLY_TEST_PASS_MARK}%.
                    </li>
                    <li>The Scorer marks parts 2 and 3, so you need its key and the internet.</li>
                    <li>The Tutor and Lab Guide are off until you hand it in or end it.</li>
                    <li>You can leave and come back: your answers are saved.</li>
                    <li>After a fail, reread one of the lessons it names, then try again.</li>
                  </ul>
                </>
              )}
              <nav className="lesson-step-list" aria-label="Test steps">
                <h3 className="lbl">Steps</h3>
                <ol>
                  {steps.map((label, index) => (
                    <li key={label}>
                      <span
                        className={`lesson-step-list-item${step === index ? ' current' : ''}`}
                        aria-current={step === index ? 'step' : undefined}
                      >
                        <span className="lesson-step-list-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span className="lesson-step-list-title">{label}</span>
                        {index < step && (
                          <span className="lesson-step-list-done" aria-label="done">
                            ✓
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </nav>
              {log && log.tries.length > 0 && (
                <>
                  <h3 className="lbl">Your attempts</h3>
                  <ol className="lab-history">
                    {log.tries.map(({ attemptNumber, score, old }) => (
                      <li key={attemptNumber}>
                        <span className={(score ?? 0) >= WEEKLY_TEST_PASS_MARK ? 'ok' : ''}>
                          {score === null ? 'Ended' : `${score}%`}
                          {old && ' (old test)'}
                        </span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          </div>
        </aside>
        <PaneDivider pane="brief" label="Brief" />

        <main aria-label="Weekly test">
          <section className="pn lesson-workspace-panel lab-main">
            <div className="lesson-player">
              <div className="lesson-player-title">
                <div>
                  <p className="lbl">Course map · Test</p>
                  <h2>Week {week} test</h2>
                </div>
                <div className="r">
                  {pass && (
                    <span className={`tag${passed ? ' ok' : ' ac'}`}>Best {pass.score}%</span>
                  )}
                  <button className="bt sm test-back-narrow" type="button" onClick={onBack}>
                    ← Course map
                  </button>
                </div>
              </div>
              <div className="lesson-step lesson-step-layout">
                <section className="lesson-step-card" aria-labelledby="weekly-test-heading">
                  <header className="lesson-step-card-header">
                    <div className="lesson-step-card-meta">
                      <span className="lbl">
                        Step {step + 1} of {steps.length} · {steps[step]}
                      </span>
                      {active && (
                        <span className="mu sm" role="status">
                          {count - left.length} of {count} answered
                        </span>
                      )}
                    </div>
                    <div className="lesson-step-bar" aria-hidden="true">
                      <i style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
                    </div>
                    <div className="lesson-step-title-row">
                      <h2 id="weekly-test-heading" ref={heading} tabIndex={-1}>
                        {active
                          ? PARTS[part].heading
                          : result
                            ? result.passed
                              ? 'You passed'
                              : 'Not passed yet'
                            : 'What this test covers'}
                      </h2>
                    </div>
                  </header>
                  <div className={`lesson-step-body test-body${active ? ' one' : ''}`}>
                    {active ? (
                      <Paper
                        key={`${active.attempt.id}-${part}`}
                        test={active}
                        part={part}
                        at={at}
                        busy={busy}
                        onGo={setAt}
                      />
                    ) : result ? (
                      <Result
                        week={week}
                        result={result}
                        revisit={revisit}
                        revisited={log?.revisited === true}
                        feedback={log?.feedback ?? []}
                        passedBefore={passed}
                        catalog={catalog}
                        onOpenLesson={onOpenLesson}
                      />
                    ) : (
                      <Overview week={week} catalog={catalog} onOpenLesson={onOpenLesson} />
                    )}
                  </div>
                  {(markError || weeklyTestUnsaved()) && (
                    <p className="scorer-error" role="alert">
                      {markError
                        ? `${markError}${active ? ' Your answers are saved.' : ''}`
                        : 'Your test could not be saved on this PC. Finish it before you close the app.'}
                    </p>
                  )}
                  <footer className="lesson-step-controls">
                    {active ? (
                      <button
                        className="bt lesson-back-button"
                        type="button"
                        disabled={busy}
                        onClick={() => setAsking(!asking)}
                      >
                        {asking ? 'Keep the test' : 'End the test'}
                      </button>
                    ) : (
                      <button className="bt lesson-back-button" type="button" onClick={onBack}>
                        Course map
                      </button>
                    )}
                    {active && partIndex > 0 && !asking && (
                      <button
                        className="bt"
                        type="button"
                        disabled={busy}
                        onClick={() => openPart(partIndex - 1)}
                      >
                        Back to part {partIndex}
                      </button>
                    )}
                    <span className="lesson-step-next" aria-live="polite">
                      {next}
                    </span>
                    {active ? (
                      asking ? (
                        <button
                          className="bt er"
                          type="button"
                          onClick={() => {
                            setAsking(false);
                            endWeeklyTest();
                          }}
                        >
                          Yes, end the test
                        </button>
                      ) : lastPart ? (
                        <button
                          className="bt pr"
                          type="button"
                          disabled={left.length > 0 || busy}
                          onClick={() => void markWeeklyTest()}
                        >
                          {busy ? 'Marking…' : 'Submit test'}
                        </button>
                      ) : (
                        <button
                          className="bt pr"
                          type="button"
                          disabled={left.length > 0}
                          onClick={() => openPart(partIndex + 1)}
                        >
                          Go to part {partIndex + 2}
                        </button>
                      )
                    ) : waiting ? (
                      <button
                        className="bt pr"
                        type="button"
                        disabled={markingElsewhere}
                        onClick={resume}
                      >
                        Continue the test
                      </button>
                    ) : (
                      <button
                        className={`bt${passed ? '' : ' pr'}`}
                        type="button"
                        disabled={!canRetake || markingElsewhere}
                        onClick={start}
                      >
                        {passed ? 'Practise again' : result ? 'Retake the test' : 'Start the test'}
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

const dayOf = (id: string): number => getScheduledLessonPosition(id)?.day ?? 0;

const LessonLinks = ({
  ids,
  catalog,
  onOpenLesson,
}: {
  ids: readonly string[];
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => (
  <>
    {ids
      .filter((id) => catalog.some((lesson) => lesson.id === id))
      .sort((a, b) => dayOf(a) - dayOf(b))
      .map((id) => (
        <button key={id} type="button" className="bt test-lesson" onClick={() => onOpenLesson(id)}>
          {lessonLabel(id, catalog)}
        </button>
      ))}
  </>
);

/** What one part asks, on the start page. */
const PartCard = ({ week, part }: { week: number; part: WeeklyTestPart }) => (
  <>
    <span className="lbl">
      {PARTS[part].name} · {topicsOf(week, part).length} questions ·{' '}
      {WEEKLY_TEST_PART_WEIGHTS[part]}%
    </span>
    <p className="mu">{PARTS[part].about}</p>
    <ul className="test-marks rows">
      {topicsOf(week, part).map(({ id, label }) => (
        <li key={id}>{label}</li>
      ))}
    </ul>
  </>
);

const Overview = ({
  week,
  catalog,
  onOpenLesson,
}: {
  week: number;
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => {
  const parts = WEEKLY_TEST_PART_ORDER;
  const concepts = parts.flatMap((part) => topicsOf(week, part));
  return (
    <>
      <div className="test-paper">
        <PartCard week={week} part="choose" />
      </div>
      <div className="test-desk">
        {parts.slice(1).map((part) => (
          <PartCard key={part} week={week} part={part} />
        ))}
        <span className="lbl">Read again before you start</span>
        <LessonLinks
          ids={[...new Set(concepts.flatMap(({ lessonIds }) => lessonIds))]}
          catalog={catalog}
          onOpenLesson={onOpenLesson}
        />
      </div>
    </>
  );
};

const CaseText = ({ problem: { story, material } }: { problem: WeeklyTestProblem }) => (
  <>
    <p>{story}</p>
    {material.map(({ heading, lines }) => (
      <Fragment key={heading}>
        <span className="lbl">{heading}</span>
        <ul>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </Fragment>
    ))}
  </>
);

/** One question at a time, in the middle of the page, with its answer under it. */
const Paper = ({
  test: { attempt, answers },
  part,
  at,
  busy,
  onGo,
}: {
  test: WeeklyTestInProgress;
  part: WeeklyTestPart;
  at: number;
  busy: boolean;
  onGo: (index: number) => void;
}) => {
  const [caseOpen, setCaseOpen] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const shown = useRef(at);
  useEffect(() => {
    if (shown.current === at) return;
    shown.current = at;
    (card.current?.querySelector('textarea') ?? card.current)?.focus();
  }, [at]);

  const set = attempt.set ?? 1;
  const problem =
    part === 'solve' ? WEEKLY_TEST_PARTS[attempt.week]!.solve.problems[set - 1]! : null;
  if (problem && at === CASE)
    return (
      <div className="test-one">
        <article className="test-focus test-case" aria-label="The case">
          <p className="test-ask">{problem.title}</p>
          <CaseText problem={problem} />
          <div className="r">
            <button className="bt pr" type="button" onClick={() => onGo(0)}>
              Go to the questions
            </button>
          </div>
        </article>
      </div>
    );

  const questions =
    part === 'choose' ? attempt.questions : weeklyTestQuestions(attempt.week, set, part);
  const index = Math.min(Math.max(at, 0), questions.length - 1);
  const { id, prompt } = questions[index]!;
  const options = attempt.questions.find((question) => question.id === id)?.options;
  const words = weeklyTestWords(answers[id]);
  return (
    <div className="test-one">
      <div
        className="test-focus"
        role="group"
        aria-labelledby="weekly-test-question"
        tabIndex={-1}
        ref={card}
      >
        <span className="lbl">
          Question {index + 1} of {questions.length}
        </span>
        <p className="test-ask" id="weekly-test-question">
          {prompt}
        </p>
        {options ? (
          <div className="test-options">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="bt"
                aria-pressed={answers[id] === option.id}
                onClick={() => answerWeeklyTest(id, option.id)}
              >
                {option.text}
              </button>
            ))}
          </div>
        ) : (
          <>
            {problem && (
              <button
                className="bt sm"
                type="button"
                aria-expanded={caseOpen}
                onClick={() => setCaseOpen(!caseOpen)}
              >
                {caseOpen ? 'Hide the case' : 'Show the case'}
              </button>
            )}
            {problem && caseOpen && (
              <div className="test-case">
                <CaseText problem={problem} />
              </div>
            )}
            <textarea
              key={id}
              className="in lesson-textarea test-answer"
              aria-labelledby="weekly-test-question"
              placeholder="Write your answer here"
              value={answers[id] ?? ''}
              maxLength={4000}
              readOnly={busy}
              onChange={(event) => answerWeeklyTest(id, event.currentTarget.value)}
            />
            <span className="mu">
              {words < WEEKLY_TEST_MIN_WORDS
                ? `${words} of at least ${WEEKLY_TEST_MIN_WORDS} words`
                : `${words} words`}
            </span>
          </>
        )}
        <div className="r">
          {index > 0 ? (
            <button className="bt" type="button" onClick={() => onGo(index - 1)}>
              Previous question
            </button>
          ) : (
            problem && (
              <button className="bt" type="button" onClick={() => onGo(CASE)}>
                Back to the case
              </button>
            )
          )}
          {index < questions.length - 1 && (
            <button className="bt pr" type="button" onClick={() => onGo(index + 1)}>
              Next question
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/** The topics of one part with their marks. */
const Marks = ({
  week,
  part,
  result,
}: {
  week: number;
  part: WeeklyTestPart;
  result: WeeklyTestResult;
}) => (
  <>
    <span className="lbl">
      {PARTS[part].name} · {result.parts[part]}% (counts for {WEEKLY_TEST_PART_WEIGHTS[part]}%)
    </span>
    <ul className="test-marks rows">
      {topicsOf(week, part).map(({ id, label }) => {
        const hit = !result.missedConceptIds.includes(id);
        return (
          <li key={id} className={hit ? 'hit' : 'miss'}>
            <strong>
              {hit ? '✓' : '✗'} {label}
            </strong>
            <span className="mu">
              {result.marks[id] !== undefined
                ? `${result.marks[id]} of 100`
                : hit
                  ? 'Right'
                  : 'Not right yet'}
            </span>
          </li>
        );
      })}
    </ul>
  </>
);

const Result = ({
  week,
  result,
  revisit,
  revisited,
  passedBefore,
  feedback,
  catalog,
  onOpenLesson,
}: {
  week: number;
  result: WeeklyTestResult;
  revisit: readonly string[];
  revisited: boolean;
  passedBefore: boolean;
  feedback: readonly string[];
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => {
  return (
    <>
      <div className="test-paper">
        <Marks week={week} part="choose" result={result} />
        <Marks week={week} part="write" result={result} />
      </div>
      <div className="test-desk">
        <p className="test-ask" role="status">
          Score: {result.score}% · {result.passed ? 'Passed' : 'Not passed'}
        </p>
        <Marks week={week} part="solve" result={result} />
        {feedback.length > 0 && (
          <>
            <span className="lbl">What the Scorer says</span>
            <ul className="test-feedback">
              {feedback.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </>
        )}
        {result.passed ? (
          <p>
            {week < COURSE_WEEK_COUNT
              ? `Week ${week} is done. Week ${week + 1} is next on the course map.`
              : 'That was the last weekly test of the course.'}
          </p>
        ) : (
          <p>
            {passedBefore
              ? 'This was practice: your earlier pass stays. Right answers stay hidden.'
              : revisited
                ? 'You reread a lesson, so the retake is open. Right answers stay hidden.'
                : 'Right answers stay hidden. Open at least one of these lessons, then come back for the retake.'}
          </p>
        )}
        {revisit.length > 0 && (
          <>
            <span className="lbl">
              {result.passed ? 'Worth another read' : 'Lessons to revisit'}
            </span>
            <LessonLinks ids={revisit} catalog={catalog} onOpenLesson={onOpenLesson} />
          </>
        )}
      </div>
    </>
  );
};
