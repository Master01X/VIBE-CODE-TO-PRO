import { useEffect, useState } from 'react';
import type {
  LessonPlayerState,
  LessonTabId,
  MarkdownLessonContent,
  MarkdownLessonSection,
} from '@learn-to-vibe-code/shared';
import { MarkdownContent } from './MarkdownContent.js';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import {
  lessonSteps,
  moveLessonStep,
  nextLessonTab,
  updateQuizAnswer,
} from './lesson-player-state.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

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
}: {
  state: LessonPlayerState;
  onChange: (tab: LessonTab) => void;
}) => (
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

  return (
    <div className="lesson-step">
      {steps.length > 0 &&
        (current ? (
          <section className="lesson-step-card" aria-labelledby="lesson-step-heading">
            <header className="lesson-step-card-header">
              <div className="lesson-step-card-heading">
                <span className="mu sm">
                  Step {index + 1} of {steps.length}
                </span>
                <h2 id="lesson-step-heading">{current.title}</h2>
              </div>
              <span className="mu sm">
                {completedCount} of {steps.length} complete
              </span>
            </header>
            <progress
              className="lesson-progress"
              value={completedCount}
              max={steps.length}
              aria-label="Lesson progress"
            />
            <div className="lesson-step-body">
              {lesson.introMarkdown && <MarkdownContent source={lesson.introMarkdown} />}
              <MarkdownContent source={current.markdown} />
            </div>
            <footer className="lesson-step-controls">
              <button
                type="button"
                className="bt"
                disabled={index === 0}
                onClick={() => onChange(moveLessonStep(state, steps, -1))}
              >
                Back
              </button>
              <span className="lesson-step-next" aria-live="polite">
                {next ? `Next: ${next.title}` : 'Last step'}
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
        ) : (
          <p role="status">This lesson has no step content.</p>
        ))}
      {steps.length === 0 && <p role="status">This lesson has no step content.</p>}
    </div>
  );
};

const PracticeTabContent = ({
  lesson,
  state,
  onChange,
  hintCount,
  completedSections,
  totalSections,
  onScoreRecorded,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
  hintCount: number;
  completedSections: number;
  totalSections: number;
  onScoreRecorded: () => void;
}) => {
  const sections = sectionContent(lesson, 'practice');
  return (
    <div className="lesson-tab-content">
      {sections.length > 0 ? (
        sections.map((section) => (
          <section key={section.id} className="lesson-source-section">
            <h2>{section.title}</h2>
            <MarkdownContent source={section.markdown} />
          </section>
        ))
      ) : (
        <p role="status">This lesson does not include a practice section.</p>
      )}
      <label className="lesson-field">
        <span>Your practice notes</span>
        <textarea
          className="in lesson-textarea"
          rows={7}
          value={state.practiceDraft ?? ''}
          onChange={(event) => onChange({ ...state, practiceDraft: event.currentTarget.value })}
        />
      </label>
      <LessonScoringPanel
        lesson={lesson}
        submission={state.practiceDraft ?? ''}
        hintCount={hintCount}
        completedSections={completedSections}
        totalSections={totalSections}
        onScoreRecorded={onScoreRecorded}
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
              <h2>{section.title}</h2>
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
    <div className="lesson-tab-content">
      {lesson.quizQuestions.map((question, index) => {
        const answer = state.quizAnswers?.find((item) => item.questionId === question.id);
        const update = (
          changes: Partial<NonNullable<LessonPlayerState['quizAnswers']>[number]>,
        ): void => onChange(updateQuizAnswer(state, question.id, changes));
        return (
          <section key={question.id} className="card lesson-quiz-question">
            <h2>Question {index + 1}</h2>
            <MarkdownContent source={question.prompt} />
            <label className="lesson-field">
              <span>Your answer</span>
              <textarea
                className="in lesson-textarea"
                rows={4}
                value={answer?.answer ?? ''}
                onChange={(event) => update({ answer: event.currentTarget.value })}
              />
            </label>
            {answer?.modelAnswerRevealed ? (
              <>
                <div className="msg tu">
                  <strong>Model answer</strong>
                  <MarkdownContent source={question.modelAnswer} />
                </div>
                <div
                  className="r wr"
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
              </>
            ) : (
              <button
                type="button"
                className="bt sm"
                disabled={!answer?.answer.trim()}
                onClick={() => update({ modelAnswerRevealed: true })}
              >
                Reveal model answer
              </button>
            )}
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
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onChange: (state: LessonPlayerState) => void;
}) => {
  const sections = sectionContent(lesson, 'notes');
  return (
    <div className="lesson-tab-content">
      {sections.map((section) => (
        <section key={section.id} className="lesson-source-section">
          <h2>{section.title}</h2>
          <MarkdownContent source={section.markdown} />
        </section>
      ))}
      <label className="lesson-field">
        <span>Your notes</span>
        <textarea
          className="in lesson-textarea"
          rows={8}
          value={state.notes ?? ''}
          onChange={(event) => onChange({ ...state, notes: event.currentTarget.value })}
        />
      </label>
    </div>
  );
};

export const LessonPlayer = ({ workspace }: { workspace: LessonWorkspaceModel }) => {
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

  return (
    <div className="lesson-player">
      <div className="lesson-player-title">
        <div>
          <p className="lbl">
            Week {lesson.week} · Day {lesson.day}
          </p>
          <h2>{lesson.title}</h2>
        </div>
        <span className="mu sm">{lesson.estimatedMinutes} min</span>
      </div>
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
        onChange={(activeTab) => updateState(workspace, (current) => ({ ...current, activeTab }))}
      />
      {tabIds.map((tab) => (
        <section
          key={tab}
          id={`lesson-panel-${tab}`}
          className={`lesson-panel${tab === 'lesson' ? ' lesson-panel-lesson' : ''}`}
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
              lesson={lesson}
              state={state}
              onChange={workspace.updatePlayerState}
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
            <NotesTabContent lesson={lesson} state={state} onChange={workspace.updatePlayerState} />
          )}
        </section>
      ))}
    </div>
  );
};
