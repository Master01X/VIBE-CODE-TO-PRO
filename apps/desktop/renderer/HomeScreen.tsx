import { useState } from 'react';
import { PASS_MARK } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { readFieldTipProgress } from './field-tip-storage.js';
import { deriveHomeDashboardStats } from './home-dashboard.js';
import type { ToolTabId } from './course-resource-unlocks.js';
import { CourseProgressRing, LessonScoresChart, WeekProgressChart } from './HomeDashboardCharts.js';
import './home-screen.css';

interface HomeScreenProps {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
  onOpenCurriculum: () => void;
  onOpenTools: () => void;
  onOpenTool: (tab: ToolTabId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenSpecPack: () => void;
}

export const HomeScreen = ({
  workspace,
  onOpenWorkspace,
  onOpenCurriculum,
  onOpenTools,
  onOpenTool,
  onOpenLesson,
  onOpenSpecPack,
}: HomeScreenProps) => {
  const [fieldTipProgress] = useState(readFieldTipProgress);
  const stats = deriveHomeDashboardStats({
    catalog: workspace.catalog,
    lessonProgress: workspace.lessonProgress,
    selectedLessonId: workspace.selectedLessonId,
    completedTipIds: fieldTipProgress.progress.completedIds,
    specPackContent: workspace.specPackContent,
  });
  const lessonReady = workspace.lesson !== null && workspace.loadStatus === 'ready';
  const progressReady =
    workspace.catalogStatus === 'ready' && workspace.lessonProgressStatus === 'ready';
  const currentLesson =
    workspace.catalog.find((entry) => entry.id === workspace.selectedLessonId) ??
    stats.currentLesson;
  const sections = lessonReady ? (workspace.lesson?.sections ?? []) : [];
  const activePlayerState =
    lessonReady && workspace.playerState?.activeLessonId === workspace.lesson?.id
      ? workspace.playerState
      : null;
  const completedSections = new Set(activePlayerState?.completedSectionIds ?? []);
  const completedSectionCount = sections.filter((section) =>
    completedSections.has(section.id),
  ).length;
  const sectionProgress = sections.length
    ? Math.round((completedSectionCount / sections.length) * 100)
    : 0;
  const statusLine = progressReady
    ? currentLesson
      ? `Week ${currentLesson.week} · Day ${currentLesson.day} · ${stats.requiredLessonsPassed} of ${stats.requiredLessonsTotal} lessons passed`
      : `${stats.requiredLessonsPassed} of ${stats.requiredLessonsTotal} lessons passed`
    : workspace.lessonProgressStatus === 'error'
      ? 'Course progress could not be loaded.'
      : 'Loading your course progress…';
  const saveLabel =
    workspace.saveStatus === 'saving'
      ? 'Saving…'
      : workspace.saveStatus === 'error'
        ? 'Save failed'
        : workspace.updatedAt
          ? 'Saved on this PC'
          : 'On this PC';
  const averageScoreLabel = stats.averageBestScore === null ? '—' : `${stats.averageBestScore}%`;
  const lessonCountValue = progressReady
    ? `${stats.requiredLessonsPassed} / ${stats.requiredLessonsTotal}`
    : '—';
  const toolCountValue = progressReady ? `${stats.toolsUnlocked} / ${stats.toolsTotal}` : '—';
  const fieldTipCountValue = progressReady
    ? `${stats.fieldTipsPracticed} / ${stats.fieldTipsUnlocked}`
    : '—';
  const specPackCountValue = progressReady
    ? `${stats.specPackPhasesCompleted} / ${stats.specPackPhasesTotal}`
    : '—';

  return (
    <section className="view home-screen" id="v-home-menu" aria-label="Home">
      <div className="home-content">
        <header className="pn home-hero">
          <div className="pb home-hero-body">
            <div className="home-hero-copy">
              <h1 className="h1">Welcome back</h1>
              <p className="mu">{statusLine}</p>
              {workspace.lessonProgressError && (
                <p className="sm er" role="alert">
                  {workspace.lessonProgressError}
                </p>
              )}
              {fieldTipProgress.error && (
                <p className="sm er" role="alert">
                  {fieldTipProgress.error}
                </p>
              )}
            </div>
            <div className="home-hero-action">
              {lessonReady ? (
                <>
                  <button className="bt pr" type="button" onClick={onOpenWorkspace}>
                    Resume lesson
                  </button>
                  {sections.length > 0 && (
                    <div className="home-section-progress">
                      <div
                        className="bar"
                        role="progressbar"
                        aria-label="Current lesson section progress"
                        aria-valuemin={0}
                        aria-valuemax={sections.length}
                        aria-valuenow={completedSectionCount}
                        aria-valuetext={`${completedSectionCount} of ${sections.length} sections complete`}
                      >
                        <i style={{ width: `${sectionProgress}%` }} />
                      </div>
                      <span className="mu sm">
                        {completedSectionCount} of {sections.length} sections complete
                      </span>
                    </div>
                  )}
                  <span className={`tag${workspace.saveStatus === 'error' ? ' er' : ''}`}>
                    {saveLabel}
                  </span>
                </>
              ) : workspace.catalogStatus === 'loading' || workspace.loadStatus === 'loading' ? (
                <button className="bt pr" type="button" disabled>
                  Loading lesson…
                </button>
              ) : workspace.catalogStatus === 'error' || workspace.loadStatus === 'error' ? (
                <button className="bt pr" type="button" onClick={onOpenCurriculum}>
                  Open course
                </button>
              ) : (
                <button className="bt pr" type="button" onClick={onOpenCurriculum}>
                  Choose a lesson
                </button>
              )}
            </div>
          </div>
          {lessonReady && workspace.lesson && (
            <div className="home-hero-current">
              <div>
                <span className="lbl">Current lesson</span>
                <h2 className="h2">{workspace.lesson.title}</h2>
              </div>
              {currentLesson && <span className="tag">{currentLesson.estimatedMinutes} min</span>}
            </div>
          )}
        </header>

        <section className="pn home-stats" aria-label="Course stats">
          <div className="ph">
            <span>At a glance</span>
          </div>
          <dl className="pb home-kpi-grid">
            <div className="home-kpi">
              <dt>Lessons passed</dt>
              <dd>{lessonCountValue}</dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading course data…'
                  : stats.requiredLessonsPassed > 0
                    ? `${stats.optionalLessonsPassed} of ${stats.optionalLessonsTotal} optional`
                    : `${stats.optionalLessonsPassed} of ${stats.optionalLessonsTotal} optional · pass your first lesson`}
              </span>
            </div>
            <div className="home-kpi">
              <dt>Average best score</dt>
              <dd>{progressReady ? averageScoreLabel : '—'}</dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading score data…'
                  : stats.averageBestScore === null
                    ? 'Score a lesson to see your average.'
                    : `Across ${stats.bestScoreCount} lesson${stats.bestScoreCount === 1 ? '' : 's'} with scores`}
              </span>
            </div>
            <div className="home-kpi">
              <dt>Current week</dt>
              <dd>
                {progressReady ? (stats.currentWeek ? `Week ${stats.currentWeek}` : '—') : '—'}
              </dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading course data…'
                  : currentLesson
                    ? `Day ${currentLesson.day} in your current lesson`
                    : 'Choose a lesson to get started.'}
              </span>
            </div>
            <div className="home-kpi">
              <dt>Tools unlocked</dt>
              <dd>{toolCountValue}</dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading tool unlocks…'
                  : stats.toolsUnlocked > 0
                    ? 'Opened by passing linked lessons.'
                    : 'Pass your first lesson to unlock a tool.'}
              </span>
            </div>
            <div className="home-kpi">
              <dt>Field tips practiced</dt>
              <dd>{fieldTipCountValue}</dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading field-tip progress…'
                  : stats.fieldTipsUnlocked > 0
                    ? 'Practice a tip after its lesson unlocks it.'
                    : 'Pass a linked lesson to unlock field tips.'}
              </span>
            </div>
            <div className="home-kpi">
              <dt>Spec Pack phases</dt>
              <dd>{specPackCountValue}</dd>
              <span className="mu sm">
                {!progressReady
                  ? 'Loading Spec Pack progress…'
                  : stats.specPackPhasesCompleted > 0
                    ? 'Phases complete when their saved work is finished.'
                    : 'Save your first phase output in Spec Pack.'}
              </span>
            </div>
          </dl>
        </section>

        <section className="home-charts" aria-label="Course charts">
          <article className="pn home-chart-panel home-week-panel">
            <div className="ph">
              <h2 className="h2">Progress by week</h2>
              <span className="tag">Required and optional</span>
            </div>
            <div className="pb">
              {progressReady ? (
                <WeekProgressChart weeks={stats.weeks} />
              ) : (
                <p
                  className="mu"
                  role={workspace.lessonProgressStatus === 'error' ? 'alert' : 'status'}
                >
                  {workspace.lessonProgressStatus === 'error'
                    ? 'Course progress is unavailable.'
                    : 'Loading course progress…'}
                </p>
              )}
            </div>
          </article>
          <article className="pn home-chart-panel home-score-panel">
            <div className="ph">
              <h2 className="h2">Best scores</h2>
              <span className="tag">Pass mark {PASS_MARK}</span>
            </div>
            <div className="pb">
              {progressReady ? (
                <LessonScoresChart scores={stats.scores} />
              ) : (
                <p
                  className="mu"
                  role={workspace.lessonProgressStatus === 'error' ? 'alert' : 'status'}
                >
                  {workspace.lessonProgressStatus === 'error'
                    ? 'Scores are unavailable.'
                    : 'Loading course scores…'}
                </p>
              )}
            </div>
          </article>
          <article className="pn home-chart-panel home-ring-panel">
            <div className="ph">
              <h2 className="h2">Course progress</h2>
            </div>
            <div className="pb">
              {progressReady ? (
                <>
                  <CourseProgressRing
                    passed={stats.requiredLessonsPassed}
                    total={stats.requiredLessonsTotal}
                    percent={stats.courseProgressPercent}
                  />
                  <p className="mu sm">
                    {stats.requiredLessonsTotal === 0
                      ? 'Start with Week 1 Day 1 to begin the course.'
                      : stats.requiredLessonsPassed === 0
                        ? 'Your first passed lesson starts the ring.'
                        : `${stats.optionalLessonsPassed} optional lesson${stats.optionalLessonsPassed === 1 ? '' : 's'} passed separately.`}
                  </p>
                </>
              ) : (
                <p
                  className="mu"
                  role={workspace.lessonProgressStatus === 'error' ? 'alert' : 'status'}
                >
                  {workspace.lessonProgressStatus === 'error'
                    ? 'Course progress is unavailable.'
                    : 'Loading course progress…'}
                </p>
              )}
            </div>
          </article>
        </section>

        <section className="home-next-tools" aria-label="Next steps">
          <section className="pn home-next-panel" aria-labelledby="home-next-title">
            <div className="ph">
              <h2 className="h2" id="home-next-title">
                Next up
              </h2>
              {stats.nextLessons.length > 0 && (
                <span className="tag">{stats.nextLessons.length} available</span>
              )}
            </div>
            <div className="pb">
              {workspace.catalogStatus === 'loading' ||
              workspace.lessonProgressStatus === 'loading' ? (
                <p className="mu" role="status">
                  Loading lessons…
                </p>
              ) : workspace.catalogStatus === 'error' ||
                workspace.lessonProgressStatus === 'error' ? (
                <p className="mu" role="alert">
                  Your lesson list could not be loaded.
                </p>
              ) : stats.nextLessons.length > 0 ? (
                <ol className="home-next-list">
                  {stats.nextLessons.map((lesson) => (
                    <li className="home-next-row" key={lesson.id}>
                      <div className="home-next-copy">
                        <span className="mu sm">
                          Week {lesson.week} · Day {lesson.day} · {lesson.estimatedMinutes} min
                        </span>
                        <h3>{lesson.title}</h3>
                      </div>
                      <button
                        className="bt sm"
                        type="button"
                        onClick={() => onOpenLesson(lesson.id)}
                        aria-label={`Open ${lesson.title}`}
                      >
                        Open
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="home-empty">
                  <p className="mu">
                    {stats.requiredLessonsTotal > 0
                      ? 'All available lessons are passed. Explore optional lessons in the course.'
                      : 'Your next lesson will appear here when the course is ready.'}
                  </p>
                  <button className="bt sm" type="button" onClick={onOpenCurriculum}>
                    Open course
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="pn home-recent-panel" aria-labelledby="home-recent-title">
            <div className="ph">
              <h2 className="h2" id="home-recent-title">
                Recently unlocked
              </h2>
            </div>
            <div className="pb">
              {workspace.lessonProgressStatus === 'loading' ||
              workspace.catalogStatus === 'loading' ? (
                <p className="mu" role="status">
                  Checking your unlocked tools…
                </p>
              ) : workspace.lessonProgressStatus === 'error' ||
                workspace.catalogStatus === 'error' ? (
                <p className="mu" role="alert">
                  Tool unlocks could not be loaded.
                </p>
              ) : stats.recentlyUnlockedTools.length > 0 ? (
                <ul className="home-tool-list">
                  {stats.recentlyUnlockedTools.map((tool) => (
                    <li key={tool.tab}>
                      <button
                        className="home-tool-row"
                        type="button"
                        onClick={() => onOpenTool(tool.tab)}
                      >
                        <span>
                          <strong>{tool.label}</strong>
                          <small className="mu">
                            Unlocked after Week {tool.week} Day {tool.day}
                          </small>
                        </span>
                        <span className="tag">Open</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="home-empty">
                  <p className="mu">Pass a linked lesson to open your first tool.</p>
                  <button className="bt sm" type="button" onClick={onOpenCurriculum}>
                    Start a lesson
                  </button>
                </div>
              )}
            </div>
          </section>
        </section>

        <section className="home-shortcuts" aria-labelledby="home-shortcuts-title">
          <h2 className="h2" id="home-shortcuts-title">
            Workspaces
          </h2>
          <div className="home-shortcut-grid">
            <button className="home-shortcut" type="button" onClick={onOpenCurriculum}>
              <img
                className="home-shortcut-preview"
                src="./images/home-course-preview.jpg"
                alt=""
              />
              <span className="home-shortcut-name">Course</span>
              <span className="mu sm">Choose a lesson and see the course map.</span>
            </button>
            <button className="home-shortcut" type="button" onClick={onOpenTools}>
              <img className="home-shortcut-preview" src="./images/home-tools-preview.jpg" alt="" />
              <span className="home-shortcut-name">Tools</span>
              <span className="mu sm">Open your hands-on tools.</span>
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
