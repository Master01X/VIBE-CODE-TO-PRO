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

  const kpis = [
    {
      label: 'Average best score',
      value: progressReady ? averageScoreLabel : '—',
      note: !progressReady
        ? 'Loading score data…'
        : stats.averageBestScore === null
          ? 'Score a lesson to see your average.'
          : `Across ${stats.bestScoreCount} lesson${stats.bestScoreCount === 1 ? '' : 's'} with scores`,
    },
    {
      label: 'Current week',
      value: progressReady ? (stats.currentWeek ? `Week ${stats.currentWeek}` : '—') : '—',
      note: !progressReady
        ? 'Loading course data…'
        : currentLesson
          ? `Day ${currentLesson.day} in your current lesson`
          : 'Choose a lesson to get started.',
    },
    {
      label: 'Tools unlocked',
      value: toolCountValue,
      note: !progressReady
        ? 'Loading tool unlocks…'
        : stats.toolsUnlocked > 0
          ? 'Opened by passing linked lessons.'
          : 'Pass your first lesson to unlock a tool.',
    },
    {
      label: 'Field tips practiced',
      value: fieldTipCountValue,
      note: !progressReady
        ? 'Loading field-tip progress…'
        : stats.fieldTipsUnlocked > 0
          ? 'Practice a tip after its lesson unlocks it.'
          : 'Pass a linked lesson to unlock field tips.',
    },
    {
      label: 'Spec Pack phases',
      value: specPackCountValue,
      note: !progressReady
        ? 'Loading Spec Pack progress…'
        : stats.specPackPhasesCompleted > 0
          ? 'Phases complete when their saved work is finished.'
          : 'Save your first phase output in Spec Pack.',
    },
  ];
  const progressStatus = (
    <p className="mu sm" role={workspace.lessonProgressStatus === 'error' ? 'alert' : 'status'}>
      {workspace.lessonProgressStatus === 'error'
        ? 'Course progress is unavailable.'
        : 'Loading course progress…'}
    </p>
  );

  return (
    <section className="view home-screen" id="v-home-menu" aria-label="Home">
      <div className="home-content">
        <header className="home-head">
          <div className="home-head-copy">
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
          <div className="home-head-side">
            <nav className="home-shortcuts" aria-label="Workspaces">
              <div className="home-shortcut-grid">
                <button
                  className="home-card home-shortcut"
                  type="button"
                  onClick={onOpenCurriculum}
                >
                  <img
                    className="home-shortcut-preview"
                    src="./images/home-course-preview.jpg"
                    alt=""
                  />
                  <span className="home-shortcut-copy">
                    <span className="home-shortcut-name">Course</span>
                    <span className="mu sm">Choose a lesson and see the course map.</span>
                  </span>
                </button>
                <button className="home-card home-shortcut" type="button" onClick={onOpenTools}>
                  <img
                    className="home-shortcut-preview"
                    src="./images/home-tools-preview.jpg"
                    alt=""
                  />
                  <span className="home-shortcut-copy">
                    <span className="home-shortcut-name">Tools</span>
                    <span className="mu sm">Open your hands-on tools.</span>
                  </span>
                </button>
                <button className="home-card home-shortcut" type="button" onClick={onOpenSpecPack}>
                  <img
                    className="home-shortcut-preview"
                    src="./images/home-spec-pack-preview.jpg"
                    alt=""
                  />
                  <span className="home-shortcut-copy">
                    <span className="home-shortcut-name">Spec Pack</span>
                    <span className="mu sm">Keep project decisions together as you build.</span>
                  </span>
                </button>
              </div>
            </nav>
            <span className={`tag${workspace.saveStatus === 'error' ? ' er' : ''}`}>
              {saveLabel}
            </span>
          </div>
        </header>

        <div className="home-grid">
          <section className="home-card home-continue" aria-labelledby="home-continue-title">
            <span className="lbl">
              Continue learning
              {currentLesson ? ` · Week ${currentLesson.week} · Day ${currentLesson.day}` : ''}
            </span>
            <h2 className="home-continue-title" id="home-continue-title">
              {lessonReady && workspace.lesson ? workspace.lesson.title : 'Pick your next lesson'}
            </h2>
            {lessonReady && sections.length > 0 && (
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
            <div className="home-continue-actions">
              {lessonReady ? (
                <button className="bt pr" type="button" onClick={onOpenWorkspace}>
                  Resume lesson
                </button>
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
              {lessonReady && (
                <button className="bt" type="button" onClick={onOpenCurriculum}>
                  Course map
                </button>
              )}
              {currentLesson && (
                <span className="mu sm home-continue-meta">
                  {currentLesson.estimatedMinutes} min lesson
                </span>
              )}
            </div>
          </section>

          <section className="home-card home-ring" aria-labelledby="home-ring-title">
            <h2 className="lbl" id="home-ring-title">
              Course progress
            </h2>
            {progressReady ? (
              <div className="home-ring-body">
                <CourseProgressRing
                  passed={stats.requiredLessonsPassed}
                  total={stats.requiredLessonsTotal}
                  percent={stats.courseProgressPercent}
                />
                <dl className="home-ring-facts">
                  <div>
                    <dt>Lessons passed</dt>
                    <dd>{lessonCountValue}</dd>
                  </div>
                  <div>
                    <dt>Optional</dt>
                    <dd>
                      {stats.optionalLessonsPassed} / {stats.optionalLessonsTotal}
                    </dd>
                  </div>
                  <p className="mu sm">
                    {stats.requiredLessonsTotal === 0
                      ? 'Start with Week 1 Day 1 to begin the course.'
                      : stats.requiredLessonsPassed === 0
                        ? 'Your first passed lesson starts the ring.'
                        : `${stats.optionalLessonsPassed} optional lesson${stats.optionalLessonsPassed === 1 ? '' : 's'} passed separately.`}
                  </p>
                </dl>
              </div>
            ) : (
              progressStatus
            )}
          </section>

          <dl className="home-kpis" aria-label="Course stats">
            {kpis.map((kpi) => (
              <div className="home-card home-kpi" key={kpi.label}>
                <dt className="lbl">{kpi.label}</dt>
                <dd>{kpi.value}</dd>
                <span className="mu sm">{kpi.note}</span>
              </div>
            ))}
          </dl>

          <article className="home-card home-week" aria-labelledby="home-week-title">
            <div className="home-card-head">
              <h2 className="h2" id="home-week-title">
                Progress by week
              </h2>
              <span className="tag">Required and optional</span>
            </div>
            {progressReady ? <WeekProgressChart weeks={stats.weeks} /> : progressStatus}
          </article>

          <article className="home-card home-scores" aria-labelledby="home-scores-title">
            <div className="home-card-head">
              <h2 className="h2" id="home-scores-title">
                Best scores
              </h2>
              <span className="tag">Pass mark {PASS_MARK}</span>
            </div>
            {progressReady ? <LessonScoresChart scores={stats.scores} /> : progressStatus}
          </article>

          <div className="home-side">
            <section className="home-card home-next" aria-labelledby="home-next-title">
              <div className="home-card-head">
                <h2 className="h2" id="home-next-title">
                  Next up
                </h2>
                {stats.nextLessons.length > 0 && (
                  <span className="tag">{stats.nextLessons.length} available</span>
                )}
              </div>
              {workspace.catalogStatus === 'loading' ||
              workspace.lessonProgressStatus === 'loading' ? (
                <p className="mu sm" role="status">
                  Loading lessons…
                </p>
              ) : workspace.catalogStatus === 'error' ||
                workspace.lessonProgressStatus === 'error' ? (
                <p className="mu sm" role="alert">
                  Your lesson list could not be loaded.
                </p>
              ) : stats.nextLessons.length > 0 ? (
                <ol className="home-list">
                  {stats.nextLessons.map((lesson, index) => (
                    <li className="home-row" key={lesson.id}>
                      <span className="home-row-index" aria-hidden="true">
                        {index + 1}
                      </span>
                      <div className="home-row-copy">
                        <h3>{lesson.title}</h3>
                        <span className="mu sm">
                          Week {lesson.week} · Day {lesson.day} · {lesson.estimatedMinutes} min
                        </span>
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
                  <p className="mu sm">
                    {stats.requiredLessonsTotal > 0
                      ? 'All available lessons are passed. Explore optional lessons in the course.'
                      : 'Your next lesson will appear here when the course is ready.'}
                  </p>
                  <button className="bt sm" type="button" onClick={onOpenCurriculum}>
                    Open course
                  </button>
                </div>
              )}
            </section>

            <section className="home-card home-tools" aria-labelledby="home-recent-title">
              <div className="home-card-head">
                <h2 className="h2" id="home-recent-title">
                  Recently unlocked
                </h2>
              </div>
              {workspace.lessonProgressStatus === 'loading' ||
              workspace.catalogStatus === 'loading' ? (
                <p className="mu sm" role="status">
                  Checking your unlocked tools…
                </p>
              ) : workspace.lessonProgressStatus === 'error' ||
                workspace.catalogStatus === 'error' ? (
                <p className="mu sm" role="alert">
                  Tool unlocks could not be loaded.
                </p>
              ) : stats.recentlyUnlockedTools.length > 0 ? (
                <ul className="home-list">
                  {stats.recentlyUnlockedTools.map((tool) => (
                    <li key={tool.tab}>
                      <button
                        className="home-row home-row-button"
                        type="button"
                        onClick={() => onOpenTool(tool.tab)}
                      >
                        <span className="home-row-copy">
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
                  <p className="mu sm">Pass a linked lesson to open your first tool.</p>
                  <button className="bt sm" type="button" onClick={onOpenCurriculum}>
                    Start a lesson
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
};
