import { useEffect, useMemo, useRef, useState } from 'react';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { InlineMarkdown } from './InlineMarkdown.js';
import { LessonResult } from './LessonResult.js';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { MarkdownContent } from './MarkdownContent.js';
import { SplitDivider, useSplitShare } from './SplitDivider.js';
import {
  countWords,
  practicePlan,
  readAnswers,
  writeAnswers,
  type PracticeTask,
} from './practice-tasks.js';
import { useLessonScoring } from './useLessonScoring.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import './practice-tab.css';

/** A task by its number, the text from before the tasks were split, or the check before scoring. */
type View = number | 'earlier' | 'check';

const wordsLabel = (count: number): string => `${count} ${count === 1 ? 'word' : 'words'}`;

const Extra = ({ entry, open }: { entry: PracticeTask; open: boolean }) => (
  <details className="practice-extra" open={open}>
    <summary>
      <InlineMarkdown text={entry.title} />
    </summary>
    <MarkdownContent source={entry.markdown} />
  </details>
);

/** The practice, one task at a time: the question, the answer under it, then a check and the score. */
export const PracticeTab = ({
  lesson,
  state,
  onChange,
  saveStatus,
  updatedAt,
  hintCount,
  completedSections,
  totalSections,
  onScoreRecorded,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
  saveStatus: LessonWorkspaceModel['saveStatus'];
  updatedAt: string | null;
  hintCount: number;
  completedSections: number;
  totalSections: number;
  onScoreRecorded: () => void;
}) => {
  const { tasks, background, afterwards } = useMemo(() => practicePlan(lesson), [lesson]);
  const draft = state.practiceDraft ?? '';
  const work = readAnswers(tasks, draft);
  const answered = work.answers.map((answer) => answer.trim().length > 0);
  const answeredCount = answered.filter(Boolean).length;

  const [view, setView] = useState<View>(() => {
    const open = answered.indexOf(false);
    return open < 0 ? 'check' : open;
  });
  const [showResult, setShowResult] = useState(false);
  /** The feedback being worked on, shown with the task it is about. */
  const [fixing, setFixing] = useState<{ task: number; text: string } | null>(null);
  const { share, setShare } = useSplitShare();
  const heading = useRef<HTMLHeadingElement>(null);
  const answerBox = useRef<HTMLTextAreaElement>(null);
  const moved = useRef(false);

  const scoring = useLessonScoring({
    lesson,
    submission: draft,
    hintCount,
    completedSections,
    totalSections,
    onScored: () => {
      setShowResult(true);
      onScoreRecorded();
    },
  });

  const go = (next: View) => {
    moved.current = true;
    setShowResult(false);
    setView(next);
  };
  // After a move by the learner the cursor is ready in the answer; never when the tab first opens.
  useEffect(() => {
    if (!moved.current || showResult) return;
    moved.current = false;
    (answerBox.current ?? heading.current)?.focus({ preventScroll: true });
  }, [view, showResult]);

  if (showResult && scoring.latest) {
    const { latest } = scoring;
    return (
      <div className="lesson-tab-content lesson-practice-content">
        <LessonResult
          key={latest.scoredAt}
          lesson={lesson}
          result={latest}
          attempts={scoring.summary?.attempts}
          changed={draft.trim() !== latest.submission.trim()}
          tasks={tasks}
          onImprove={() => go(typeof view === 'number' ? view : 0)}
          onFix={(task, text) => {
            setFixing({ task, text });
            go(task);
          }}
        />
      </div>
    );
  }

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : updatedAt
          ? 'Saved on this PC'
          : 'On this PC';
  const task = typeof view === 'number' ? tasks[view]! : null;
  const text = typeof view === 'number' ? work.answers[view]! : work.earlier;
  const write = (value: string) =>
    onChange({
      ...state,
      practiceDraft: writeAnswers(
        tasks,
        typeof view === 'number'
          ? { ...work, answers: work.answers.map((old, index) => (index === view ? value : old)) }
          : { ...work, earlier: value },
      ),
    });
  const title = task ? task.title : view === 'check' ? 'Check your answers' : 'Earlier answers';
  const section =
    typeof view === 'number' &&
    tasks[view]!.section !== title &&
    !background.some((entry) => entry.title === tasks[view]!.section)
      ? tasks[view]!.section
      : undefined;
  const hasEarlier = work.earlier.trim().length > 0;
  const nextTitle = typeof view === 'number' ? tasks[view + 1]?.title : tasks[0]?.title;

  return (
    <div className="lesson-tab-content lesson-practice-content">
      <section className="lesson-step-card practice-card" aria-labelledby="practice-heading">
        <header className="lesson-step-card-header">
          <div className="lesson-step-card-meta">
            <span className="lbl">
              {typeof view === 'number' ? `Task ${view + 1} of ${tasks.length}` : 'Practice'}
              {section && (
                <span className="practice-section">
                  {' · '}
                  <InlineMarkdown text={section} />
                </span>
              )}
            </span>
            <span className="mu sm">
              {answeredCount} of {tasks.length} answered
            </span>
          </div>
          <nav className="practice-steps" aria-label="Practice tasks">
            {(hasEarlier || view === 'earlier') && (
              <button
                type="button"
                className={`stp${view === 'earlier' ? ' on' : ''}`}
                aria-current={view === 'earlier' ? 'step' : undefined}
                onClick={() => go('earlier')}
              >
                Earlier answers
              </button>
            )}
            {tasks.map((item, index) => (
              <button
                key={index}
                type="button"
                className={`stp${view === index ? ' on' : ''}${answered[index] ? ' ok' : ''}`}
                aria-current={view === index ? 'step' : undefined}
                aria-label={`Task ${index + 1}${answered[index] ? ', answered' : ''}`}
                title={item.title}
                onClick={() => go(index)}
              >
                {index + 1}
              </button>
            ))}
            <button
              type="button"
              className={`stp${view === 'check' ? ' on' : ''}`}
              aria-current={view === 'check' ? 'step' : undefined}
              onClick={() => go('check')}
            >
              Check
            </button>
            {view !== 'check' && scoring.latest && (
              <button
                type="button"
                className="bt sm practice-feedback-button"
                onClick={() => setShowResult(true)}
              >
                See feedback
              </button>
            )}
          </nav>
          <h2 id="practice-heading" ref={heading} tabIndex={-1}>
            <InlineMarkdown text={title} />
          </h2>
        </header>

        {view === 'check' ? (
          <div className="lesson-step-body practice-check">
            <p className="mu">
              {answeredCount === tasks.length
                ? 'Every task has an answer. Read them once more, then submit.'
                : hasEarlier
                  ? 'Your earlier answers are sent too. A task that is answered there can stay empty.'
                  : 'Some tasks are still empty. You can submit anyway, but empty tasks cost points.'}
            </p>
            <ul className="practice-check-list">
              {tasks.map((item, index) => (
                <li key={index}>
                  <span className={`tag ${answered[index] ? 'ok' : 'ac'}`}>
                    {answered[index] ? 'Answered' : 'Empty'}
                  </span>
                  <span className="practice-check-title">
                    <InlineMarkdown text={item.title} />
                  </span>
                  <span className="mu sm">{wordsLabel(countWords(work.answers[index]!))}</span>
                  <button
                    type="button"
                    className="bt sm"
                    aria-label={`${answered[index] ? 'Edit' : 'Write'} the answer to task ${index + 1}`}
                    onClick={() => go(index)}
                  >
                    {answered[index] ? 'Edit' : 'Write'}
                  </button>
                  {answered[index] && (
                    <p className="practice-check-answer">{work.answers[index]!.trim()}</p>
                  )}
                </li>
              ))}
            </ul>
            {afterwards.map((entry, index) => (
              <Extra
                key={index}
                entry={entry}
                open={!/answer|check your thinking/i.test(entry.title)}
              />
            ))}
          </div>
        ) : (
          <div
            className={`practice-split${share === null ? '' : ' sized'}`}
            ref={(element) => {
              if (share !== null) element?.style.setProperty('--question-share', String(share));
            }}
          >
            <div className="lesson-step-body practice-question" key={`question-${view}`}>
              {task ? (
                <>
                  {background.map((entry, index) => (
                    <Extra key={index} entry={entry} open={view === 0} />
                  ))}
                  {task.markdown ? (
                    <MarkdownContent source={task.markdown} />
                  ) : (
                    <p role="status">This lesson does not include a practice section.</p>
                  )}
                </>
              ) : (
                <p>
                  You wrote this before each task had its own box. It is kept as it was and is still
                  sent to the Scorer. To sort it, cut a part here and paste it into its task.
                </p>
              )}
            </div>
            <SplitDivider share={share} onChange={setShare} />
            <div className="lesson-field practice-answer">
              {fixing && fixing.task === view && (
                <div className="msg tu practice-fix" role="status">
                  <span>
                    <b>Feedback:</b> {fixing.text}
                  </span>
                  <button type="button" className="bt sm" onClick={() => setFixing(null)}>
                    Hide
                  </button>
                </div>
              )}
              <div className="lesson-editor-header">
                <span>{task ? 'Your answer' : 'Your earlier answers'}</span>
                <span className="lesson-editor-meta">
                  <span className="mu">{wordsLabel(countWords(text))}</span>
                  <span className={`mu${saveStatus === 'error' ? ' er' : ''}`}>{saveLabel}</span>
                </span>
              </div>
              <textarea
                key={String(view)}
                ref={answerBox}
                className="in lesson-textarea lesson-practice-textarea"
                aria-label={task ? 'Your answer' : 'Your earlier answers'}
                placeholder="Write your answer to this task here."
                rows={3}
                value={text}
                onChange={(event) => write(event.currentTarget.value)}
              />
            </div>
          </div>
        )}

        {view === 'check' ? (
          <LessonScoringPanel
            lesson={lesson}
            hasSubmission={answeredCount > 0 || hasEarlier}
            summary={scoring.summary}
            busy={scoring.busy}
            error={scoring.error}
            pending={scoring.pending}
            onSubmit={() => void scoring.submit()}
            onShowResult={scoring.latest ? () => setShowResult(true) : undefined}
          />
        ) : (
          <footer className="lesson-step-controls">
            <button
              type="button"
              className="bt lesson-back-button"
              disabled={view === 'earlier' || (view === 0 && !hasEarlier)}
              onClick={() => go(view === 0 || view === 'earlier' ? 'earlier' : view - 1)}
            >
              Back
            </button>
            <span className="lesson-step-next">
              {nextTitle ? (
                <>
                  Next: <InlineMarkdown text={nextTitle} />
                </>
              ) : (
                'Next: check your answers and submit'
              )}
            </span>
            <button
              type="button"
              className="bt pr"
              onClick={() => go(view === 'earlier' ? 0 : nextTitle ? view + 1 : 'check')}
            >
              {nextTitle ? 'Next task' : 'Check answers'}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
};
