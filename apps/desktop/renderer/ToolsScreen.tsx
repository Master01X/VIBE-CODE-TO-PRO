import { useState } from 'react';
import type { LessonTabId } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import './tools-screen.css';

interface ToolsScreenProps {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
  onOpenLessonTab: (tab: LessonTabId) => void;
  onOpenSpecPack: () => void;
}

const PlannedTool = ({ title, detail }: { title: string; detail: string }) => (
  <section className="pn tools-card" aria-label={title}>
    <header className="ph">
      <h2 className="h2">{title}</h2>
      <span className="tag">Coming later</span>
    </header>
    <div className="pb">
      <p className="mu">{detail}</p>
    </div>
  </section>
);

export const ToolsScreen = ({
  workspace,
  onOpenWorkspace,
  onOpenLessonTab,
  onOpenSpecPack,
}: ToolsScreenProps) => {
  const [checkpointPending, setCheckpointPending] = useState(false);
  const [checkpointMessage, setCheckpointMessage] = useState<string | null>(null);
  const hasCurrentLesson =
    workspace.lesson !== null && workspace.playerState?.activeLessonId === workspace.lesson.id;
  const lessonHasQuiz =
    workspace.lesson?.quizQuestions?.length ||
    workspace.lesson?.sections.some((section) => section.kind === 'quiz');

  const createCheckpoint = async (): Promise<void> => {
    setCheckpointPending(true);
    setCheckpointMessage(null);
    try {
      const saved = await workspace.createCheckpoint();
      setCheckpointMessage(saved ? 'Checkpoint saved.' : 'The checkpoint could not be created.');
    } finally {
      setCheckpointPending(false);
    }
  };

  return (
    <section className="view" id="v-cross" aria-label="Cross-cutting tools">
      <header className="hd">
        <span className="lbl">Available everywhere · toolbar</span>
        <h1 className="h1">Checkpoints, notepad, graveyard, Spec Pack, safety nets</h1>
      </header>
      <div className="tools-screen-body">
        <div className="g2 tools-grid">
          <section className="pn tools-card" aria-label="Checkpoint history">
            <header className="ph">
              <h2 className="h2">Checkpoint history</h2>
              <span className="tag ac">
                {hasCurrentLesson
                  ? `${workspace.checkpointCount} saved`
                  : workspace.selectedLessonId && workspace.loadStatus === 'loading'
                    ? 'Loading lesson'
                    : 'Lesson required'}
              </span>
            </header>
            <div className="pb">
              {hasCurrentLesson ? (
                <>
                  <div className="r wr">
                    <span className="dot ac" aria-hidden="true" />
                    <strong>{workspace.lesson?.title}</strong>
                  </div>
                  <p className="sm mu">
                    Save a checkpoint for this lesson. Restoring and comparing checkpoints are not
                    available yet.
                  </p>
                  {workspace.checkpointError ? (
                    <p className="sm er" role="alert">
                      {workspace.checkpointError}
                    </p>
                  ) : checkpointMessage ? (
                    <p
                      className={`sm${checkpointMessage === 'Checkpoint saved.' ? ' ok' : ' er'}`}
                      role={checkpointMessage === 'Checkpoint saved.' ? 'status' : 'alert'}
                    >
                      {checkpointMessage}
                    </p>
                  ) : null}
                  <div className="r">
                    <span className="sp" />
                    <button
                      className="bt sm pr"
                      type="button"
                      disabled={checkpointPending}
                      onClick={() => void createCheckpoint()}
                    >
                      {checkpointPending ? 'Saving…' : 'Create checkpoint'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mu">Open a lesson to create and view its saved checkpoint count.</p>
                  <div className="r">
                    <span className="sp" />
                    <button className="bt sm" type="button" onClick={onOpenWorkspace}>
                      Open lesson workspace
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
          <PlannedTool
            title="Prompt Notepad"
            detail="Saving and organizing reusable prompts is not available in this build."
          />
        </div>

        <div className="g2 tools-grid">
          <PlannedTool
            title="Build Graveyard"
            detail="Archiving or removing retired project features is not available in this build."
          />
          <section className="pn tools-card" aria-label="Spec Pack exporter">
            <header className="ph">
              <h2 className="h2">Spec Pack exporter</h2>
              <span className="tag ok">Markdown</span>
            </header>
            <div className="pb">
              <p className="mu">
                Edit the eight planning outputs and export them as a local Markdown file.
              </p>
              <div className="r">
                <span className="sp" />
                <button className="bt sm pr" type="button" onClick={onOpenSpecPack}>
                  Open Spec Pack
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="g3 tools-grid">
          <PlannedTool
            title="Secrets Scanner"
            detail="No background or on-demand secret scan runs in this build."
          />
          <section className="pn tools-card" aria-label="Notes">
            <header className="ph">
              <h2 className="h2">Notes</h2>
              <span className="tag ok">Available in lessons</span>
            </header>
            <div className="pb">
              <p className="mu">Open the current lesson’s saved notes.</p>
              <div className="r">
                <span className="sp" />
                <button className="bt sm" type="button" onClick={() => onOpenLessonTab('notes')}>
                  Open lesson notes
                </button>
              </div>
            </div>
          </section>
          <section className="pn tools-card" aria-label="Flashcards and quick quiz">
            <header className="ph">
              <h2 className="h2">Flashcards and quick quiz</h2>
              <span className={`tag${lessonHasQuiz ? ' ok' : ''}`}>
                {lessonHasQuiz ? 'Quiz available' : 'Lesson-based'}
              </span>
            </header>
            <div className="pb">
              <p className="mu">
                {lessonHasQuiz
                  ? 'Open the current lesson’s quiz.'
                  : hasCurrentLesson
                    ? 'The current lesson does not include a quiz.'
                    : 'Open a lesson to check for its quiz.'}
              </p>
              <p className="sm mu">Flashcards are not available in this build.</p>
              <div className="r">
                <span className="sp" />
                <button className="bt sm" type="button" onClick={() => onOpenLessonTab('quiz')}>
                  Open lesson quiz
                </button>
              </div>
            </div>
          </section>
        </div>

        <PlannedTool
          title="Progress and levels dashboard"
          detail="Course levels and cross-lesson progress are not implemented. No progress or level is being estimated here."
        />
      </div>
    </section>
  );
};
