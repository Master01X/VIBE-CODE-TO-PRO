import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import './home-screen.css';

interface HomeScreenProps {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
  onOpenCurriculum: () => void;
  onOpenTools: () => void;
  onOpenSpecPack: () => void;
}

export const HomeScreen = ({
  workspace,
  onOpenWorkspace,
  onOpenCurriculum,
  onOpenTools,
  onOpenSpecPack,
}: HomeScreenProps) => {
  const lessonEntry = workspace.catalog.find((entry) => entry.id === workspace.selectedLessonId);
  const lesson = workspace.lesson;
  const sections = lesson?.sections ?? [];
  const completedSections = new Set(workspace.playerState?.completedSectionIds ?? []);
  const completedCount = sections.filter((section) => completedSections.has(section.id)).length;
  const progress = sections.length > 0 ? Math.round((completedCount / sections.length) * 100) : 0;
  const weekCount = new Set(workspace.catalog.map((entry) => entry.week)).size;
  const lessonReady = lesson !== null && workspace.loadStatus === 'ready';
  const saveLabel =
    workspace.saveStatus === 'saving'
      ? 'Saving…'
      : workspace.saveStatus === 'error'
        ? 'Save failed'
        : workspace.updatedAt
          ? 'Saved on this PC'
          : 'On this PC';

  return (
    <section className="view home-screen" id="v-home-menu" aria-label="Home">
      <div className="home-content">
        <header className="home-heading">
          <div className="home-title">
            <h1 className="h1">Pick up where you left off</h1>
            <p className="mu">Resume your lesson or jump into the next part of your project.</p>
          </div>
        </header>

        <div className="home-overview">
          <section className="pn home-continue" aria-labelledby="home-continue-title">
            <div className="ph">
              <span>Continue learning</span>
              <span className={`tag${workspace.saveStatus === 'error' ? ' er' : ''}`}>
                {saveLabel}
              </span>
            </div>
            <div className="pb home-continue-body">
              {lessonReady ? (
                <>
                  <div className="home-lesson-meta">
                    {lessonEntry
                      ? `Week ${lessonEntry.week} · Day ${lessonEntry.day}`
                      : 'Current lesson'}
                    {lessonEntry ? ` · ${lessonEntry.estimatedMinutes} min` : ''}
                  </div>
                  <h2 className="h2 home-lesson-title" id="home-continue-title">
                    {lesson.title}
                  </h2>
                  <div className="home-progress">
                    <div
                      className="bar"
                      role="progressbar"
                      aria-label="Current lesson progress"
                      aria-valuemin={0}
                      aria-valuemax={sections.length}
                      aria-valuenow={completedCount}
                      aria-valuetext={`${completedCount} of ${sections.length} sections complete`}
                    >
                      <i style={{ width: `${progress}%` }} />
                    </div>
                    <span className="mu sm">
                      {completedCount} of {sections.length} sections complete
                    </span>
                  </div>
                  <div className="home-continue-actions">
                    <button className="bt pr" type="button" onClick={onOpenWorkspace}>
                      Resume lesson
                    </button>
                  </div>
                </>
              ) : workspace.catalogStatus === 'loading' || workspace.loadStatus === 'loading' ? (
                <p className="mu" role="status">
                  Loading your lessons…
                </p>
              ) : workspace.catalogStatus === 'error' || workspace.loadStatus === 'error' ? (
                <>
                  <h2 className="h2 home-lesson-title" id="home-continue-title">
                    Your lesson could not be loaded
                  </h2>
                  <p className="mu">Open the course to retry or choose another lesson.</p>
                  <div className="home-continue-actions">
                    <button className="bt pr" type="button" onClick={onOpenCurriculum}>
                      Open course
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="h2 home-lesson-title" id="home-continue-title">
                    Choose your first lesson
                  </h2>
                  <p className="mu">Start with the course map and pick a lesson to work through.</p>
                  <div className="home-continue-actions">
                    <button className="bt pr" type="button" onClick={onOpenCurriculum}>
                      Browse course
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="pn home-library" aria-labelledby="home-library-title">
            <div className="ph">
              <span id="home-library-title">Your course</span>
              <span className="tag">Local lessons</span>
            </div>
            <div className="pb home-library-body">
              {workspace.catalogStatus === 'ready' ? (
                <>
                  <div className="home-library-count">{workspace.catalog.length}</div>
                  <p className="mu">
                    {workspace.catalog.length === 1 ? 'lesson' : 'lessons'} across{' '}
                    {weekCount === 1 ? '1 week' : `${weekCount} weeks`}
                  </p>
                </>
              ) : workspace.catalogStatus === 'error' ? (
                <p className="mu" role="alert">
                  The lesson library is unavailable.
                </p>
              ) : (
                <p className="mu" role="status">
                  Loading the lesson library…
                </p>
              )}
            </div>
          </section>

          <section className="pn home-tools" aria-labelledby="home-tools-title">
            <div className="ph">
              <span id="home-tools-title">Build something</span>
              <span className="tag">Project tools</span>
            </div>
            <div className="pb home-tools-body">
              <p className="mu">
                Turn an idea into a plan with the Spec Pack, then practice each step with the tools.
              </p>
            </div>
          </section>
        </div>

        <section className="home-shortcuts" aria-labelledby="home-shortcuts-title">
          <h2 className="h2" id="home-shortcuts-title">
            Go to a workspace
          </h2>
          <div className="home-shortcut-grid">
            <button className="home-shortcut" type="button" onClick={onOpenCurriculum}>
              <img
                className="home-shortcut-preview"
                src="./images/home-course-preview.jpg"
                alt=""
              />
              <span className="home-shortcut-name">Course</span>
              <span className="mu sm">Choose a lesson and see the full course map.</span>
            </button>
            <button className="home-shortcut" type="button" onClick={onOpenTools}>
              <img className="home-shortcut-preview" src="./images/home-tools-preview.jpg" alt="" />
              <span className="home-shortcut-name">Tools</span>
              <span className="mu sm">Open the hands-on tool screens.</span>
            </button>
            <button className="home-shortcut" type="button" onClick={onOpenSpecPack}>
              <img
                className="home-shortcut-preview"
                src="./images/home-spec-pack-preview.jpg"
                alt=""
              />
              <span className="home-shortcut-name">Spec Pack</span>
              <span className="mu sm">Keep project decisions together as you build.</span>
            </button>
          </div>
        </section>
      </div>
    </section>
  );
};
