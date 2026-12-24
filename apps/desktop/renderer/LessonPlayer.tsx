import { useEffect, useState } from 'react';
import {
  SPEC_PACK_TOOLS,
  type LessonPlayerState,
  type LessonTabId,
  type MarkdownLessonContent,
  type MarkdownLessonSection,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import { MarkdownContent } from './MarkdownContent.js';
import { InlineMarkdown } from './InlineMarkdown.js';
import { stepTitle } from './LessonStepList.js';
import { LessonResult } from './LessonResult.js';
import { useLessonScoring } from './useLessonScoring.js';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { LessonListenControls } from './LessonListenControls.js';
import {
  lessonSteps,
  moveLessonStep,
  nextLessonTab,
  updateQuizAnswer,
} from './lesson-player-state.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import {
  isCourseResourceUnlocked,
  SPEC_PACK_TOOL_UNLOCKS,
  specPackToolsForLesson,
} from './course-resource-unlocks.js';
import { LAB_ROUNDS_FOR_LESSON, labFor, lessonPracticeResult } from './spec-pack-labs.js';
import { lessonPositionLabel } from './lesson-progress.js';

const tabIds = ['lesson', 'practice', 'quiz', 'notes'] as const;
type LessonTab = LessonTabId;

const tabLabel = (tab: LessonTab): string => `${tab[0]!.toUpperCase()}${tab.slice(1)}`;

const sectionContent = (
  lesson: MarkdownLessonContent,
  kind: MarkdownLessonSection['kind'],
): MarkdownLessonSection[] => lesson.sections.filter((section) => section.kind === kind);

const currentState = (workspace: LessonWorkspaceModel): LessonPlayerState | null =>
  workspace.playerState?.activeLessonId === workspace.lesson?.id ? workspace.playerState : null;

const updateState = (
  workspace: LessonWorkspaceModel,
  update: (state: LessonPlayerState) => LessonPlayerState,
): void => {
  const state = currentState(workspace);
  if (state) workspace.updatePlayerState(update(state));
};

const LessonTabs = ({
  state,
  onChange,
  status,
}: {
  state: LessonPlayerState;
  onChange: (tab: LessonTab) => void;
  status: string | null;
}) => (
  <div className="lesson-tab-bar">
    <div className="lesson-tabs" role="tablist" aria-label="Lesson workspace">
      {tabIds.map((tab) => (
        <button
          key={tab}
          id={`lesson-tab-${tab}`}
          type="button"
          role="tab"
          className={`tab${state.activeTab === tab ? ' on' : ''}`}
          aria-selected={state.activeTab === tab}
          aria-controls={`lesson-panel-${tab}`}
          tabIndex={state.activeTab === tab ? 0 : -1}
          onClick={() => onChange(tab)}
          onKeyDown={(event) => {
            const nextTab = nextLessonTab(tab, event.key);
            if (!nextTab) return;
            event.preventDefault();
            onChange(nextTab);
            document.getElementById(`lesson-tab-${nextTab}`)?.focus();
          }}
        >
          {tabLabel(tab)}
        </button>
      ))}
    </div>
    {status && <span className="lesson-tab-status">{status}</span>}
  </div>
);

const LessonTabContent = ({
  lesson,
  state,
  onChange,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
}) => {
  const steps = lessonSteps(lesson);
  const foundIndex = steps.findIndex((section) => section.id === state.activeSectionId);
  const index = foundIndex < 0 ? 0 : foundIndex;
  const current = steps[index];
  const next = steps[index + 1];
  const completedCount = steps.filter((step) => state.completedSectionIds.includes(step.id)).length;

  if (steps.length === 0 || !current) {
    return (
      <div className="lesson-step">
        <p role="status">This lesson has no step content.</p>
      </div>
    );
  }

  return (
    <div className="lesson-step lesson-step-layout">
      <section className="lesson-step-card" aria-labelledby="lesson-step-heading">
        <header className="lesson-step-card-header">
          <div className="lesson-step-card-meta">
            <span className="lbl">
              Step {index + 1} of {steps.length}
            </span>
            <span className="mu sm">
              {completedCount} of {steps.length} complete
            </span>
          </div>
          <div
            className="lesson-step-bar"
            role="progressbar"
            aria-label="Lesson progress"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={completedCount}
            aria-valuetext={`${completedCount} of ${steps.length} steps complete`}
          >
            <i style={{ width: `${Math.round((completedCount / steps.length) * 100)}%` }} />
          </div>
          <div className="lesson-step-title-row">
            <h2 id="lesson-step-heading">
              <InlineMarkdown text={stepTitle(current.title)} />
            </h2>
            <LessonListenControls lessonId={lesson.id} sectionId={current.id} />
          </div>
        </header>
        <div className="lesson-step-body">
          {lesson.introMarkdown && <MarkdownContent source={lesson.introMarkdown} />}
          <MarkdownContent source={current.markdown} />
        </div>
        <footer className="lesson-step-controls">
          <button
            type="button"
            className="bt lesson-back-button"
            disabled={index === 0}
            onClick={() => onChange(moveLessonStep(state, steps, -1))}
          >
            Back
          </button>
          <span className="lesson-step-next" aria-live="polite">
            {next ? (
              <>
                Next: <InlineMarkdown text={stepTitle(next.title)} />
              </>
            ) : (
              'Last step'
            )}
          </span>
          <button
            type="button"
            className="bt pr"
            onClick={() => onChange(moveLessonStep(state, steps, 1))}
          >
            {next ? 'Next step' : 'Finish lesson'}
          </button>
        </footer>
      </section>
    </div>
  );
};

const PracticeTabContent = ({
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
  const sections = sectionContent(lesson, 'practice');
  const [answersOpen, setAnswersOpen] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const practiceNotes = state.practiceDraft ?? '';
  const scoring = useLessonScoring({
    lesson,
    submission: practiceNotes,
    hintCount,
    completedSections,
    totalSections,
    onScored: () => {
      setShowResult(true);
      onScoreRecorded();
    },
  });
  const wordCount = practiceNotes.trim() ? practiceNotes.trim().split(/\s+/).length : 0;
  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : updatedAt
          ? 'Saved on this PC'
          : 'On this PC';

  if (showResult && scoring.latest)
    return (
      <div className="lesson-tab-content lesson-practice-content">
        <LessonResult
          key={scoring.latest.scoredAt}
          lesson={lesson}
          result={scoring.latest}
          attempts={scoring.summary?.attempts}
          changed={practiceNotes.trim() !== scoring.latest.submission.trim()}
          onImprove={() => {
            setShowResult(false);
            setAnswersOpen(true);
          }}
        />
      </div>
    );

  return (
    <div className="lesson-tab-content lesson-practice-content">
      {sections.length > 0 ? (
        <section className="lesson-instructions-card">
          {sections.map((section) => (
            <div className="lesson-practice-instructions" key={section.id}>
              <h3>
                <InlineMarkdown text={section.title} />
              </h3>
              <MarkdownContent source={section.markdown} />
            </div>
          ))}
        </section>
      ) : (
        <p role="status">This lesson does not include a practice section.</p>
      )}
      {/* Collapsed by default so the tasks get the full height; opening it gives the editor
          the room and the tasks stay scrollable above it. */}
      <section
        className={`lesson-field lesson-editor-card lesson-answers${answersOpen ? ' open' : ''}`}
        aria-label="Your answers"
      >
        <div className="lesson-editor-header">
          <span>Your answers</span>
          <span className="lesson-editor-meta">
            <span className="mu">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className={`mu${saveStatus === 'error' ? ' er' : ''}`}>{saveLabel}</span>
            <button
              type="button"
              className={`bt sm${answersOpen ? ' lesson-ghost-button' : ' pr'}`}
              aria-expanded={answersOpen}
              aria-controls="lesson-practice-answers"
              onClick={() => setAnswersOpen((open) => !open)}
            >
              {answersOpen ? 'Hide answers' : wordCount > 0 ? 'Edit answers' : 'Write answers'}
            </button>
          </span>
        </div>
        {answersOpen && (
          <textarea
            id="lesson-practice-answers"
            className="in lesson-textarea lesson-practice-textarea"
            aria-label="Your answers"
            placeholder="Work through the practice tasks above and write your answers here. This is what gets scored."
            rows={3}
            autoFocus
            value={practiceNotes}
            onChange={(event) => onChange({ ...state, practiceDraft: event.currentTarget.value })}
          />
        )}
      </section>
      <LessonScoringPanel
        lesson={lesson}
        hasSubmission={practiceNotes.trim().length > 0}
        summary={scoring.summary}
        busy={scoring.busy}
        error={scoring.error}
        pending={scoring.pending}
        onSubmit={() => void scoring.submit()}
        onShowResult={scoring.latest ? () => setShowResult(true) : undefined}
      />
    </div>
  );
};

const QuizTabContent = ({
  lesson,
  state,
  onChange,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
}) => {
  if (!lesson.quizQuestions?.length) {
    const quizSections = sectionContent(lesson, 'quiz');
    return (
      <div className="lesson-tab-content">
        {quizSections.length > 0 ? (
          quizSections.map((section) => (
            <section key={section.id} className="lesson-source-section">
              <h2>
                <InlineMarkdown text={section.title} />
              </h2>
              <MarkdownContent source={section.markdown} />
            </section>
          ))
        ) : (
          <p role="status">This exercise day does not include a quiz.</p>
        )}
      </div>
    );
  }

  return (
    <div className="lesson-tab-content lesson-quiz-content">
      <header className="lesson-quiz-header">
        <h2>Quiz</h2>
      </header>
      {lesson.quizQuestions.map((question, index) => {
        const answer = state.quizAnswers?.find((item) => item.questionId === question.id);
        const update = (
          changes: Partial<NonNullable<LessonPlayerState['quizAnswers']>[number]>,
        ): void => onChange(updateQuizAnswer(state, question.id, changes));
        return (
          <section key={question.id} className="lesson-quiz-question">
            <header className="lesson-quiz-question-header">
              <span className="lesson-quiz-number" aria-label={`Question ${index + 1}`}>
                {index + 1}
              </span>
              <div className="lesson-quiz-prompt">
                <MarkdownContent source={question.prompt} />
              </div>
            </header>
            <label className="lesson-field">
              <span>Your answer</span>
              <textarea
                className="in lesson-textarea"
                rows={3}
                value={answer?.answer ?? ''}
                onChange={(event) => update({ answer: event.currentTarget.value })}
              />
            </label>
            {answer?.modelAnswerRevealed ? (
              <div className="lesson-model-answer">
                <strong>Model answer</strong>
                <MarkdownContent source={question.modelAnswer} />
              </div>
            ) : null}
            <footer className="lesson-quiz-footer">
              {answer?.modelAnswerRevealed ? (
                <div
                  className="lesson-quiz-assessment"
                  role="group"
                  aria-label={`Self-assessment for question ${index + 1}`}
                >
                  <button
                    type="button"
                    className={`bt sm${answer.selfAssessment === 'got_it' ? ' on' : ''}`}
                    aria-pressed={answer.selfAssessment === 'got_it'}
                    onClick={() => update({ selfAssessment: 'got_it' })}
                  >
                    Got it
                  </button>
                  <button
                    type="button"
                    className={`bt sm${answer.selfAssessment === 'not_yet' ? ' on' : ''}`}
                    aria-pressed={answer.selfAssessment === 'not_yet'}
                    onClick={() => update({ selfAssessment: 'not_yet' })}
                  >
                    Not yet
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="bt sm lesson-reveal-answer"
                  aria-label="Reveal model answer"
                  disabled={!answer?.answer.trim()}
                  onClick={() => update({ modelAnswerRevealed: true })}
                >
                  Reveal answer
                </button>
              )}
            </footer>
          </section>
        );
      })}
    </div>
  );
};

const NotesTabContent = ({
  lesson,
  state,
  onChange,
  saveStatus,
  updatedAt,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
  saveStatus: LessonWorkspaceModel['saveStatus'];
  updatedAt: string | null;
}) => {
  const sections = sectionContent(lesson, 'notes');
  const template = sections.find(
    (section) => section.title.trim().toLowerCase() === 'your notes template',
  );
  const notes = state.notes ?? '';
  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;
  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : updatedAt
          ? 'Saved on this PC'
          : 'On this PC';
  return (
    <div
      className={`lesson-tab-content lesson-notes-content${sections.length > 0 ? ' has-reference' : ''}`}
    >
      {sections.length > 0 && (
        <div className="lesson-notes-reference">
          {sections.map((section) => (
            <section key={section.id} className="lesson-source-section">
              <h2>
                <InlineMarkdown text={section.title} />
              </h2>
              <MarkdownContent source={section.markdown} />
            </section>
          ))}
        </div>
      )}
      <section className="lesson-field lesson-editor-card" aria-label="Your notes">
        <span className="lesson-editor-header">
          <label htmlFor="lesson-notes-editor">Your notes</label>
          <span className="lesson-editor-meta">
            <span className="mu">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className={`mu${saveStatus === 'error' ? ' er' : ''}`}>{saveLabel}</span>
            {template && !notes.trim() && (
              <button
                className="bt sm lesson-ghost-button"
                type="button"
                onClick={() => onChange({ ...state, notes: template.markdown })}
              >
                Insert template
              </button>
            )}
          </span>
        </span>
        <textarea
          id="lesson-notes-editor"
          className="in lesson-textarea lesson-notes-textarea"
          aria-label="Your notes"
          rows={8}
          value={notes}
          onChange={(event) => onChange({ ...state, notes: event.currentTarget.value })}
        />
      </section>
    </div>
  );
};

export interface LessonPracticeTarget {
  lessonId: string;
  lessonTitle: string;
  sectionId: string | null;
}

/**
 * Spec Pack tools this lesson teaches or names. A tool rebuilt as a lab starts this lesson's
 * practice rounds; others open straight at the tool.
 */
const LessonSpecPackTools = ({
  lesson,
  workspace,
  onOpen,
}: {
  lesson: MarkdownLessonContent;
  workspace: LessonWorkspaceModel;
  onOpen: (toolId: SpecPackToolId, practice?: LessonPracticeTarget) => void;
}) => {
  const tools = specPackToolsForLesson(lesson);
  if (tools.length === 0) return null;
  const practiceLabel = (toolId: SpecPackToolId, title: string): string => {
    if (!labFor(toolId)) return `${title} ↗`;
    const result = lessonPracticeResult(workspace.specPackContent, toolId, lesson.id);
    if (!result) return `Practise: ${title} · ${LAB_ROUNDS_FOR_LESSON} rounds`;
    return result.complete
      ? `✓ ${title} · best ${result.best ?? '–'}`
      : `Practise: ${title} · ${result.done} of ${result.rounds} done`;
  };
  return (
    <nav className="lesson-spec-tools" aria-label="Spec Pack tools for this lesson">
      <span className="lbl">Use it in the Spec Pack</span>
      {tools.map((toolId) => {
        const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
        const unlocked = isCourseResourceUnlocked(
          workspace.lessonProgress,
          workspace.catalog,
          SPEC_PACK_TOOL_UNLOCKS[toolId],
        );
        return (
          <button
            key={toolId}
            type="button"
            className="bt sm"
            title={unlocked ? `Open ${title}` : `${title} opens when you pass this lesson`}
            onClick={() =>
              onOpen(
                toolId,
                labFor(toolId)
                  ? {
                      lessonId: lesson.id,
                      lessonTitle: `${lessonPositionLabel(lesson)}: ${lesson.title}`,
                      sectionId: workspace.playerState?.activeSectionId ?? null,
                    }
                  : undefined,
              )
            }
          >
            {unlocked ? '' : '🔒 '}
            {practiceLabel(toolId, title)}
          </button>
        );
      })}
    </nav>
  );
};

export const LessonPlayer = ({
  workspace,
  onOpenSpecPackTool,
}: {
  workspace: LessonWorkspaceModel;
  onOpenSpecPackTool?: (toolId: SpecPackToolId, practice?: LessonPracticeTarget) => void;
}) => {
  const lesson = workspace.lesson;
  const state = currentState(workspace);
  const [hintVisible, setHintVisible] = useState(false);

  useEffect(() => {
    setHintVisible(false);
  }, [lesson?.id]);

  if (workspace.catalogStatus === 'error') {
    return (
      <div className="lesson-status">
        <p role="alert">The lesson catalog could not be loaded.</p>
        <button type="button" className="bt" onClick={workspace.retryCatalog}>
          Retry catalog
        </button>
      </div>
    );
  }
  if (workspace.catalogStatus === 'loading') {
    return (
      <p className="lesson-status" role="status">
        Loading lessons…
      </p>
    );
  }
  if (workspace.catalog.length === 0) {
    return (
      <p className="lesson-status" role="status">
        No lessons are available on this device.
      </p>
    );
  }
  if (workspace.loadStatus === 'error') {
    return (
      <div className="lesson-status">
        <p role="alert">{workspace.loadError ?? 'The lesson could not be loaded.'}</p>
        <button
          type="button"
          className="bt"
          onClick={() => void workspace.selectLesson(workspace.selectedLessonId ?? '')}
        >
          Retry lesson
        </button>
      </div>
    );
  }
  if (workspace.loadStatus === 'loading' || !lesson || !state) {
    return (
      <p className="lesson-status" role="status">
        Loading lesson…
      </p>
    );
  }

  const activeTab: LessonTab = state.activeTab;
  const steps = lessonSteps(lesson);
  const completedSections = steps.filter((step) =>
    state.completedSectionIds.includes(step.id),
  ).length;
  const quizQuestionCount = lesson.quizQuestions?.length ?? 0;
  const answeredQuizCount =
    state.quizAnswers?.filter(
      (answer) =>
        lesson.quizQuestions?.some((question) => question.id === answer.questionId) &&
        answer.answer.trim().length > 0,
    ).length ?? 0;
  const tabStatus =
    activeTab === 'quiz' && quizQuestionCount > 0
      ? `${answeredQuizCount} of ${quizQuestionCount} answered`
      : null;

  return (
    <div className="lesson-player">
      <div className="lesson-player-title">
        <div>
          <p className="lbl">{lessonPositionLabel(lesson)}</p>
          <h2>{lesson.title}</h2>
        </div>
        <span className="mu sm">{lesson.estimatedMinutes} min</span>
      </div>
      {onOpenSpecPackTool && (
        <LessonSpecPackTools lesson={lesson} workspace={workspace} onOpen={onOpenSpecPackTool} />
      )}
      {lesson.hint && (
        <div className="lesson-hint">
          <button
            type="button"
            className="bt sm"
            aria-expanded={hintVisible}
            onClick={() => setHintVisible(!hintVisible)}
          >
            {hintVisible ? 'Hide hint' : 'Show hint'}
          </button>
          {hintVisible && <p role="status">{lesson.hint}</p>}
        </div>
      )}
      <LessonTabs
        state={state}
        status={tabStatus}
        onChange={(activeTab) => updateState(workspace, (current) => ({ ...current, activeTab }))}
      />
      {tabIds.map((tab) => (
        <section
          key={tab}
          id={`lesson-panel-${tab}`}
          className={`lesson-panel lesson-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`lesson-tab-${tab}`}
          tabIndex={activeTab === tab ? 0 : -1}
          hidden={activeTab !== tab}
        >
          {tab === 'lesson' && (
            <LessonTabContent
              lesson={lesson}
              state={state}
              onChange={workspace.updatePlayerState}
            />
          )}
          {tab === 'practice' && (
            <PracticeTabContent
              key={lesson.id}
              lesson={lesson}
              state={state}
              onChange={workspace.updatePlayerState}
              saveStatus={workspace.saveStatus}
              updatedAt={workspace.updatedAt}
              hintCount={hintVisible && lesson.hint ? 1 : 0}
              completedSections={completedSections}
              totalSections={steps.length}
              onScoreRecorded={workspace.refreshLessonProgress}
            />
          )}
          {tab === 'quiz' && (
            <QuizTabContent lesson={lesson} state={state} onChange={workspace.updatePlayerState} />
          )}
          {tab === 'notes' && (
            <NotesTabContent
              lesson={lesson}
              state={state}
              onChange={workspace.updatePlayerState}
              saveStatus={workspace.saveStatus}
              updatedAt={workspace.updatedAt}
            />
          )}
        </section>
      ))}
    </div>
  );
};
