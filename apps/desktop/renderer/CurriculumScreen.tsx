import { useEffect, useState } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { buildLessonProgress, isOptionalLesson, lessonFlow } from './lesson-progress.js';
import { OrientationCard } from './OrientationCard.js';
import { isWholeCourseOpen } from './course-open.js';
import {
  COURSE_WEEK_COUNT,
  getScheduledLessonPosition,
  getScheduledWeekLessonIds,
  WEEKLY_TEST_PASS_MARK,
} from '@learn-to-vibe-code/shared';
import { useWeeklyTests } from './weekly-test-session.js';
import { loadWeeklyTestPasses, type WeeklyTestPassRecord } from './weekly-test-storage.js';
import { useWeekReviews, weekReviewProgress, weekReviewStatus } from './week-review-progress.js';
import './curriculum.css';

export type CurriculumPhaseId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const curriculumPhases: {
  id: CurriculumPhaseId;
  title: string;
  weeks: number[];
}[] = [
  { id: 1, title: 'Mindset', weeks: [1] },
  { id: 2, title: 'Developer literacy', weeks: [2, 3] },
  { id: 3, title: 'Structuring ideas', weeks: [4] },
  { id: 4, title: 'Prompting', weeks: [5] },
  { id: 5, title: 'Workflow', weeks: [6] },
  { id: 6, title: 'Full-stack', weeks: [7, 8] },
  { id: 7, title: 'Security', weeks: [9] },
  { id: 8, title: 'Tangles', weeks: [10] },
  { id: 9, title: 'Hosting and shipping', weeks: [11] },
  { id: 10, title: 'Pro and capstone', weeks: [12] },
];

export const CurriculumScreen = ({
  workspace,
  selectedPhase,
  focusWeek = null,
  onOpenWorkspace,
  onOpenSettings,
  onOpenReview,
  onOpenTest,
}: {
  workspace: LessonWorkspaceModel;
  selectedPhase: CurriculumPhaseId | null;
  /** The week whose review or test the learner just came back from. */
  focusWeek?: number | null;
  onOpenWorkspace: () => void;
  onOpenSettings: () => void;
  onOpenReview: (week: number) => void;
  onOpenTest: (week: number) => void;
}) => {
  const [weeklyPasses] = useState(() => loadWeeklyTestPasses());
  const { current, waiting } = useWeeklyTests();
  const openTestWeeks = [current, ...waiting].map((test) => test?.attempt.week);
  const phases = curriculumPhases.map((phase) => {
    const lessons = lessonFlow(
      workspace.catalog.filter((lesson) => phase.weeks.includes(lesson.week)),
    );
    const scheduledWeeks = Array.from(
      new Set([
        ...lessons
          .map((lesson) => getScheduledLessonPosition(lesson.id)?.week)
          .filter((week): week is number => week !== undefined),
        ...phaseScheduledWeeks(phase.weeks),
      ]),
    ).sort((left, right) => left - right);
    return { ...phase, lessons, scheduledWeeks };
  });
  // The course is the 22-week schedule: one card per week, grouped under its phase.
  const lessonWeek = (lessonId: string) => getScheduledLessonPosition(lessonId)?.week;
  const currentWeek =
    workspace.selectedLessonId === null ? undefined : lessonWeek(workspace.selectedLessonId);

  useEffect(() => {
    if (focusWeek === null || workspace.catalogStatus !== 'ready') return;
    const card = document.getElementById(`week-${focusWeek}`);
    card?.scrollIntoView?.({ block: 'center', behavior: 'instant' });
    card?.querySelector<HTMLElement>('.curriculum-week-review')?.focus({ preventScroll: true });
  }, [focusWeek, workspace.catalogStatus]);

  useEffect(() => {
    if (selectedPhase === null || focusWeek !== null || workspace.catalogStatus !== 'ready') return;
    const phaseCard = document.getElementById(`phase-${selectedPhase}`);
    phaseCard?.scrollIntoView({
      block: 'start',
      behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.reducedMotion === 'true'
          ? 'auto'
          : 'smooth',
    });
  }, [focusWeek, selectedPhase, workspace.catalogStatus]);

  const openLesson = async (lessonId: string): Promise<void> => {
    if (await workspace.selectLesson(lessonId)) onOpenWorkspace();
  };

  const progressEntries =
    workspace.lessonProgress.length > 0
      ? workspace.lessonProgress
      : buildLessonProgress(
          workspace.catalog,
          {},
          false,
          new Set(Object.keys(weeklyPasses).map(Number)),
        );
  const progress = new Map(progressEntries.map((entry) => [entry.lessonId, entry] as const));
  return (
    <section className="view curriculum-view" id="v-curriculum" aria-label="Curriculum map">
      <div className="curriculum-content">
        <header className="curriculum-header">
          <div className="curriculum-heading">
            <span className="lbl">{COURSE_WEEK_COUNT}-week course</span>
            <h1 className="h1">Curriculum map</h1>
          </div>
          <div className="sp" />
          <div className="curriculum-legend" role="group" aria-label="Lesson status">
            <span className="tag">
              <span className="dot tu" aria-hidden="true" />
              Available
            </span>
            <span className="tag ac">
              <span className="dot ac" aria-hidden="true" />
              Current
            </span>
            <span className="tag">
              <span className="dot" aria-hidden="true" />
              Locked until the previous day passes
            </span>
          </div>
        </header>
        {workspace.catalogStatus === 'loading' && (
          <p role="status" aria-live="polite">
            Loading lessons…
          </p>
        )}
        {workspace.catalogStatus === 'error' && (
          <section className="pn" aria-label="Lesson catalog error">
            <div className="pb">
              <p role="alert">The local lesson list could not be loaded.</p>
              <button className="bt" type="button" onClick={workspace.retryCatalog}>
                Retry
              </button>
            </div>
          </section>
        )}
        {workspace.saveError && <p role="alert">{workspace.saveError}</p>}
        {workspace.lessonProgressError && (
          <p role="alert">
            {workspace.lessonProgressError} Only the first course day is available until progress
            can be verified.
          </p>
        )}
        {workspace.catalogStatus === 'ready' && workspace.catalog.length === 0 && (
          <p className="mu">No local lessons are available yet.</p>
        )}
        <div className="curriculum-phase-list">
          <OrientationCard onOpenSettings={onOpenSettings} />
          {workspace.catalogStatus === 'ready' &&
            phases.flatMap((phase) => [
              <h2
                className="curriculum-phase-divider"
                key={`phase-${phase.id}`}
                id={`phase-${phase.id}`}
              >
                <span>
                  Phase {phase.id} · {phase.title}
                </span>
                {phase.scheduledWeeks.length > 0 && (
                  <span className="mu sm">
                    {phase.scheduledWeeks.length === 1 ? 'Week' : 'Weeks'}{' '}
                    {formatScheduledWeeks(phase.scheduledWeeks)}
                  </span>
                )}
              </h2>,
              ...phase.scheduledWeeks.map((week) => {
                const lessons = phase.lessons.filter((lesson) => lessonWeek(lesson.id) === week);
                const required = lessons.filter((lesson) => !isOptionalLesson(lesson));
                const passedCount = required.filter(
                  (lesson) => progress.get(lesson.id)?.passed,
                ).length;
                const isCurrent = week === currentWeek;
                const testPassed = (weeklyPasses[week]?.score ?? 0) >= WEEKLY_TEST_PASS_MARK;
                return (
                  <section
                    className={`pn curriculum-phase curriculum-week curriculum-square${isCurrent ? ' current' : ''}${phase.id === selectedPhase && week === phase.scheduledWeeks[0] ? ' focused' : ''}`}
                    key={`week-${week}`}
                    id={`week-${week}`}
                    aria-label={`Week ${week}`}
                  >
                    <div className="ph">
                      <span className="curriculum-phase-heading">
                        <span>Week {week}</span>
                        <span className="mu sm curriculum-phase-weeks">
                          {`${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'} · review · test`}
                          {testPassed ? ' passed' : ''}
                        </span>
                      </span>
                      <div className="curriculum-phase-progress">
                        <div
                          className="bar"
                          role="progressbar"
                          aria-label={`Week ${week} progress`}
                          aria-valuemin={0}
                          aria-valuemax={required.length}
                          aria-valuenow={passedCount}
                        >
                          <i
                            style={{
                              width: `${required.length ? Math.round((passedCount / required.length) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="mu sm">
                          {passedCount} of {required.length} passed
                        </span>
                      </div>
                      {isCurrent && <span className="tag ac">Current</span>}
                    </div>
                    {/* Every week shows its topics; cards keep one size whatever the count. */}
                    <div className="pb curriculum-lessons">
                      <CurriculumScheduledWeek
                        week={week}
                        lessons={lessons}
                        catalog={workspace.catalog}
                        progress={progress}
                        selectedLessonId={workspace.selectedLessonId}
                        weeklyPasses={weeklyPasses}
                        onOpenLesson={openLesson}
                        testInProgress={openTestWeeks.includes(week)}
                        onOpenReview={onOpenReview}
                        onOpenTest={onOpenTest}
                      />
                    </div>
                  </section>
                );
              }),
            ])}
          {workspace.catalogStatus === 'error' && (
            <section className="pn curriculum-phase lock">
              <div className="ph">
                <span>Course lessons</span>
                <span className="tag">Unavailable</span>
              </div>
              <div className="pb">
                <p className="mu">Retry to load the local lesson catalog.</p>
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
};

/** The 22-week schedule weeks a phase spans, from its original weeks (first and last day). */
export const phaseScheduledWeeks = (originalWeeks: readonly number[]): number[] =>
  Array.from(
    new Set(
      originalWeeks.flatMap((originalWeek) =>
        [1, 7].flatMap((originalDay) => {
          const position = getScheduledLessonPosition(
            `week-${String(originalWeek).padStart(2, '0')}-day-${originalDay}`,
          );
          return position ? [position.week] : [];
        }),
      ),
    ),
  ).sort((left, right) => left - right);

export const formatScheduledWeeks = (weeks: readonly number[]): string => {
  if (weeks.length === 0) return '';
  if (weeks.length === 1) return String(weeks[0]);

  const ranges: string[] = [];
  let start = weeks[0]!;
  let end = weeks[0]!;
  for (const week of weeks.slice(1)) {
    if (week === end + 1) {
      end = week;
    } else {
      ranges.push(start === end ? String(start) : `${start}–${end}`);
      start = week;
      end = week;
    }
  }
  ranges.push(start === end ? String(start) : `${start}–${end}`);
  return ranges.join(', ');
};

const CurriculumScheduledWeek = ({
  week,
  lessons: weekLessons,
  catalog,
  progress,
  selectedLessonId,
  weeklyPasses,
  testInProgress,
  onOpenLesson,
  onOpenReview,
  onOpenTest,
}: {
  week: number;
  lessons: readonly MarkdownLessonCatalogEntry[];
  catalog: readonly MarkdownLessonCatalogEntry[];
  progress: Map<string, LessonProgressEntry>;
  selectedLessonId: string | null;
  weeklyPasses: Record<number, WeeklyTestPassRecord>;
  testInProgress: boolean;
  onOpenLesson: (lessonId: string) => Promise<void>;
  onOpenReview: (week: number) => void;
  onOpenTest: (week: number) => void;
}) => {
  const passed = (weeklyPasses[week]?.score ?? 0) >= WEEKLY_TEST_PASS_MARK;
  const reviewLessonIds = getScheduledWeekLessonIds(
    catalog.map((lesson) => lesson.id),
    week,
  ).filter((lessonId) => getScheduledLessonPosition(lessonId)?.optional !== true);
  const review = weekReviewStatus(week, weekReviewProgress(useWeekReviews(), week));
  const courseOpen = isWholeCourseOpen();
  const previousPassed =
    courseOpen || week === 1 || (weeklyPasses[week - 1]?.score ?? 0) >= WEEKLY_TEST_PASS_MARK;
  const lessonsComplete =
    reviewLessonIds.length > 0 &&
    (courseOpen || reviewLessonIds.every((lessonId) => progress.get(lessonId)?.passed));

  return (
    <div className="curriculum-scheduled-week">
      {weekLessons.length > 0 && (
        <div className="curriculum-lesson-list">
          {weekLessons.map((lesson) => (
            <CurriculumLessonButton
              key={lesson.id}
              lesson={lesson}
              selected={lesson.id === selectedLessonId}
              progress={progress.get(lesson.id)}
              onOpen={onOpenLesson}
            />
          ))}
        </div>
      )}
      <button
        type="button"
        className={`t curriculum-lesson curriculum-week-recap${review === 'done' ? ' passed' : ''}`}
        disabled={!previousPassed || !lessonsComplete}
        onClick={() => onOpenReview(week)}
      >
        <span className="dot" aria-hidden="true" />
        <span>Week {week} review</span>
        <span className="tag curriculum-lesson-lock">
          {review === 'done'
            ? 'Done'
            : review === 'started'
              ? 'In progress'
              : !previousPassed
                ? 'Locked'
                : lessonsComplete
                  ? 'Available'
                  : 'Complete week lessons'}
        </span>
      </button>
      <button
        type="button"
        className={`t curriculum-lesson curriculum-week-review${passed ? ' passed' : ''}`}
        disabled={!previousPassed || !lessonsComplete}
        onClick={() => onOpenTest(week)}
      >
        <span className="dot" aria-hidden="true" />
        <span>Week {week} test</span>
        <span className="tag curriculum-lesson-lock">
          {testInProgress
            ? 'In progress'
            : passed
              ? 'Passed'
              : !previousPassed
                ? 'Locked'
                : lessonsComplete
                  ? 'Available'
                  : 'Complete week lessons'}
        </span>
      </button>
    </div>
  );
};

const CurriculumLessonButton = ({
  lesson,
  selected,
  progress,
  onOpen,
}: {
  lesson: MarkdownLessonCatalogEntry;
  selected: boolean;
  progress: LessonProgressEntry | undefined;
  onOpen: (lessonId: string) => Promise<void>;
}) => {
  // The day in the 22-week schedule, never the old 12-week numbering.
  const dayPosition = `Day ${getScheduledLessonPosition(lesson.id)?.day ?? lesson.day}`;
  const position = isOptionalLesson(lesson) ? `${dayPosition} · Optional` : dayPosition;
  const label = `${position} · ${lesson.title}`;
  const locked = progress?.locked ?? true;
  return (
    <button
      className={`t curriculum-lesson${locked ? ' lock' : ''}${selected ? ' ac' : ''}`}
      type="button"
      disabled={locked}
      aria-current={selected ? 'true' : undefined}
      aria-label={label}
      title={progress ? progress.note : label}
      onClick={() => {
        if (!locked) void onOpen(lesson.id);
      }}
    >
      <span className={`dot${selected ? ' ac' : ' tu'}`} aria-hidden="true" />
      <span>{label}</span>
      {progress && (progress.passed || progress.attempts > 0) && (
        <span className="tag curriculum-lesson-score" aria-hidden="true">
          {progress.bestScore ?? '–'}
        </span>
      )}
      {locked && (
        <span className="tag curriculum-lesson-lock" aria-hidden="true">
          Locked
        </span>
      )}
    </button>
  );
};
