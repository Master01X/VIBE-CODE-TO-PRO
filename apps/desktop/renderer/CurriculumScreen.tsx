import { useEffect, useState } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { buildLessonProgress, isOptionalLesson, lessonFlow } from './lesson-progress.js';
import { useUiMemory } from './ui-memory.js';
import { OrientationCard } from './OrientationCard.js';
import { BonusHtmlCssCourse } from './BonusHtmlCssCourse.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { HTML_CSS_REFERENCE_UNLOCK, isCourseResourceUnlocked } from './course-resource-unlocks.js';
import { FieldTipsPanel } from './FieldTipsPanel.js';
import { fieldTips } from './field-tips.js';
import { readBonusCourseProgress } from './bonus-course-storage.js';
import {
  COURSE_WEEK_COUNT,
  getScheduledLessonPosition,
  getScheduledWeekLessonIds,
} from '@learn-to-vibe-code/shared';
import { WeeklyTestScreen } from './WeeklyTestScreen.js';
import { loadWeeklyTestPasses, type WeeklyTestPassRecord } from './weekly-test-storage.js';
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

const phaseTools: Record<CurriculumPhaseId, string[]> = {
  1: [],
  2: [
    'Terminal Sandbox',
    'HTTP Explorer',
    'Project Structure Explorer',
    'Code Reader',
    'Git Playground',
    'Debug Lab',
    'Data and API Lab',
  ],
  3: [
    'Idea to Spec Pipeline',
    'PRD Builder',
    'Stories and Flow Mapper',
    'MVP Cutter',
    'Data Modeler',
    'Stack Primer and Chooser',
    'Wireframe Board',
    'Interview the AI',
  ],
  4: ['Prompt Anatomy Builder', 'Prompt Gauntlet', 'Rules File Editor', 'Prompt Library'],
  5: ['Build Loop Tracker', 'Diff Reviewer', 'Handoff Notes Generator', 'Test Writer'],
  6: [
    'Component Playground',
    'API Builder and Tester',
    'Schema and Migration Lab',
    'Auth Flow Simulator',
    'Payment Sandbox',
  ],
  7: [
    'Secrets Scanner',
    'Spot the Hole',
    'Access Control Tester',
    'Red Team Arena',
    'Security Checklist Builder',
  ],
  8: [
    'Tangle Rescue Lab',
    'Bisect Tool',
    'Context Packer',
    'Session Summarizer',
    'Red Flag Detector',
  ],
  9: [
    'Deploy Walkthrough',
    'Env Var Practice Vault',
    'Launch Checklist',
    'Rollback Drill',
    'Cost Estimator',
  ],
  10: ['Capstone Workspace', 'Baseline Compare', 'Portfolio Generator'],
};

export const CurriculumScreen = ({
  workspace,
  selectedPhase,
  onOpenWorkspace,
  onOpenSettings,
  previewHtmlCssCourse = false,
}: {
  workspace: LessonWorkspaceModel;
  selectedPhase: CurriculumPhaseId | null;
  onOpenWorkspace: () => void;
  onOpenSettings: () => void;
  previewHtmlCssCourse?: boolean;
}) => {
  const memory = useUiMemory();
  const [testWeek, setTestWeek] = useState<number | null>(null);
  const [weeklyPasses, setWeeklyPasses] = useState<Record<number, WeeklyTestPassRecord>>(() =>
    loadWeeklyTestPasses(),
  );
  const [expandedPhase, setExpandedPhase] = useState<CurriculumPhaseId | null>(
    () => memory.memory.expandedCurriculumPhase,
  );
  const [expandedHtmlCssBonus, setExpandedHtmlCssBonus] = useState(
    () => previewHtmlCssCourse || memory.memory.expandedHtmlCssBonus,
  );
  const [expandedFieldTipsBonus, setExpandedFieldTipsBonus] = useState(
    () => memory.memory.expandedFieldTipsBonus,
  );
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

  useEffect(() => {
    if (selectedPhase === null || workspace.catalogStatus !== 'ready') return;
    const expanded = selectedPhase === 1 ? null : selectedPhase;
    setExpandedPhase(expanded);
    memory.update({ expandedCurriculumPhase: expanded });
    const phaseCard = document.getElementById(`phase-${selectedPhase}`);
    phaseCard?.scrollIntoView({
      block: 'start',
      behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.reducedMotion === 'true'
          ? 'auto'
          : 'smooth',
    });
  }, [memory.update, selectedPhase, workspace.catalogStatus]);

  useEffect(() => {
    if (!previewHtmlCssCourse) return;
    setExpandedHtmlCssBonus(true);
    memory.update({ expandedHtmlCssBonus: true });
    document.getElementById('bonus-html-css')?.scrollIntoView({
      block: 'start',
      behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.reducedMotion === 'true'
          ? 'auto'
          : 'smooth',
    });
  }, [memory.update, previewHtmlCssCourse]);

  const togglePhase = (phase: CurriculumPhaseId): void => {
    const expanded = expandedPhase === phase ? null : phase;
    setExpandedPhase(expanded);
    memory.update({ expandedCurriculumPhase: expanded });
  };

  const toggleHtmlCssBonus = (): void => {
    const expanded = !expandedHtmlCssBonus;
    setExpandedHtmlCssBonus(expanded);
    memory.update({ expandedHtmlCssBonus: expanded });
  };

  const toggleFieldTipsBonus = (): void => {
    const expanded = !expandedFieldTipsBonus;
    setExpandedFieldTipsBonus(expanded);
    memory.update({ expandedFieldTipsBonus: expanded });
  };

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
  const htmlCssCourseUnlocked =
    previewHtmlCssCourse ||
    isCourseResourceUnlocked(progressEntries, workspace.catalog, HTML_CSS_REFERENCE_UNLOCK);
  const htmlCssDoneCount = readBonusCourseProgress().progress.completedLessonIds.length;
  const unlockedFieldTips = fieldTips.filter((tip) =>
    isCourseResourceUnlocked(progressEntries, workspace.catalog, tip.unlock),
  ).length;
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
          {testWeek !== null ? (
            <WeeklyTestScreen
              week={testWeek}
              attemptNumber={(weeklyPasses[testWeek]?.attemptNumber ?? 0) + 1}
              previousAttempt={null}
              onClose={() => setTestWeek(null)}
              onPassed={(record) => {
                setWeeklyPasses((current) => ({ ...current, [record.week]: record }));
                setTestWeek(null);
              }}
            />
          ) : (
            <OrientationCard onOpenSettings={onOpenSettings} />
          )}
          {workspace.catalogStatus === 'ready' &&
            phases.map((phase) => {
              const isCurrent = phase.lessons.some(
                (lesson) => lesson.id === workspace.selectedLessonId,
              );
              const isFocused = phase.id === selectedPhase;
              return (
                <section
                  className={`pn curriculum-phase${isCurrent ? ' current' : ''}${isFocused ? ' focused' : ''}`}
                  key={phase.id}
                  id={`phase-${phase.id}`}
                >
                  <div className="ph">
                    <span className="curriculum-phase-heading">
                      <span>
                        {phase.id} · {phase.title}
                      </span>
                      {phase.scheduledWeeks.length > 0 && (
                        <span className="mu sm curriculum-phase-weeks">
                          Scheduled weeks {formatScheduledWeeks(phase.scheduledWeeks)}
                        </span>
                      )}
                    </span>
                    {phase.id === 1 ? (
                      <span className={`tag${isCurrent ? ' ac' : ' tu'}`}>
                        {isCurrent
                          ? 'Current'
                          : phase.lessons.length > 0
                            ? `Live · ${phase.lessons.length} days`
                            : 'No local lessons'}
                      </span>
                    ) : phase.lessons.length > 0 ? (
                      <button
                        className="curriculum-map-action"
                        type="button"
                        aria-expanded={expandedPhase === phase.id}
                        aria-controls={`phase-content-${phase.id}`}
                        onClick={() => togglePhase(phase.id)}
                      >
                        {expandedPhase === phase.id
                          ? 'Hide lessons'
                          : `Open ${phase.lessons.length} ${phase.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                      </button>
                    ) : (
                      <span className="tag">Tools coming later</span>
                    )}
                  </div>
                  {phase.lessons.length > 0 &&
                    (() => {
                      const requiredLessons = phase.lessons.filter(
                        (lesson) => !isOptionalLesson(lesson),
                      );
                      const passedCount = requiredLessons.filter(
                        (lesson) => progress.get(lesson.id)?.passed,
                      ).length;
                      return (
                        <div className="curriculum-phase-progress">
                          <div
                            className="bar"
                            role="progressbar"
                            aria-label={`${phase.title} progress`}
                            aria-valuemin={0}
                            aria-valuemax={requiredLessons.length}
                            aria-valuenow={passedCount}
                          >
                            <i
                              style={{
                                width: `${requiredLessons.length ? Math.round((passedCount / requiredLessons.length) * 100) : 0}%`,
                              }}
                            />
                          </div>
                          <span className="mu sm">
                            {passedCount} of {requiredLessons.length} passed
                          </span>
                        </div>
                      );
                    })()}
                  <div className="pb curriculum-lessons" id={`phase-content-${phase.id}`}>
                    {phase.id === 1 &&
                      phase.scheduledWeeks.map((week) => (
                        <CurriculumScheduledWeek
                          key={week}
                          week={week}
                          phase={phase}
                          catalog={workspace.catalog}
                          progress={progress}
                          selectedLessonId={workspace.selectedLessonId}
                          weeklyPasses={weeklyPasses}
                          onOpenLesson={openLesson}
                          onOpenTest={setTestWeek}
                        />
                      ))}
                    {phase.id !== 1 &&
                      (expandedPhase === phase.id ? (
                        <div className="curriculum-lesson-list">
                          {phase.scheduledWeeks.map((week) => (
                            <CurriculumScheduledWeek
                              key={week}
                              week={week}
                              phase={phase}
                              catalog={workspace.catalog}
                              progress={progress}
                              selectedLessonId={workspace.selectedLessonId}
                              weeklyPasses={weeklyPasses}
                              onOpenLesson={openLesson}
                              onOpenTest={setTestWeek}
                            />
                          ))}
                        </div>
                      ) : (
                        <>
                          {phaseTools[phase.id].map((tool) => (
                            <div className="t lock" key={tool}>
                              <span className="dot" aria-hidden="true" />
                              {tool}
                            </div>
                          ))}
                        </>
                      ))}
                  </div>
                </section>
              );
            })}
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
        <section className="curriculum-bonus-group" aria-labelledby="curriculum-bonus-heading">
          <h2 className="h2 curriculum-bonus-heading" id="curriculum-bonus-heading">
            Bonus resources
          </h2>
          <section
            className="pn curriculum-phase"
            id="bonus-html-css"
            aria-label="HTML and CSS bonus course"
          >
            <div className="ph">
              <span className="curriculum-phase-heading">
                <span>Bonus · HTML & CSS field guide</span>
                <span className="mu sm">3 units · 11 lessons</span>
              </span>
              <button
                className="curriculum-map-action"
                type="button"
                aria-expanded={expandedHtmlCssBonus}
                aria-controls="bonus-html-css-content"
                onClick={toggleHtmlCssBonus}
              >
                {expandedHtmlCssBonus ? 'Hide course' : 'Open course'}
              </button>
            </div>
            <div className="curriculum-phase-progress">
              {htmlCssCourseUnlocked ? (
                <>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-label="HTML and CSS bonus course progress"
                    aria-valuemin={0}
                    aria-valuemax={11}
                    aria-valuenow={htmlCssDoneCount}
                  >
                    <i
                      style={{
                        width: `${Math.round((htmlCssDoneCount / 11) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="tag ac">{htmlCssDoneCount} of 11 done</span>
                </>
              ) : (
                <span className="tag lock">Locked</span>
              )}
            </div>
            <div className="pb" id="bonus-html-css-content">
              {expandedHtmlCssBonus &&
                (htmlCssCourseUnlocked ? (
                  <BonusHtmlCssCourse />
                ) : (
                  <CourseResourceLock
                    compact
                    title="Bonus · HTML & CSS field guide"
                    target={HTML_CSS_REFERENCE_UNLOCK}
                    catalog={workspace.catalog}
                    onOpenLesson={(lessonId) => void openLesson(lessonId)}
                  />
                ))}
              {!expandedHtmlCssBonus && (
                <>
                  <p className="curriculum-bonus-explanation">
                    Use this field guide to shape interface structure and style, and to give AI
                    agents specific instructions you can verify.
                  </p>
                  <ul className="curriculum-bonus-parts">
                    <li>HTML elements: structure and browser-facing building blocks.</li>
                    <li>CSS properties: visual style and layout choices.</li>
                    <li>Prompt recipes: specific instructions for styling agents.</li>
                  </ul>
                </>
              )}
            </div>
          </section>
          <section className="pn curriculum-phase" id="bonus-field-tips" aria-label="Field tips">
            <div className="ph">
              <span className="curriculum-phase-heading">
                <span>Bonus · Field tips</span>
                <span className="mu sm">
                  {unlockedFieldTips} of {fieldTips.length} taught · add your own
                </span>
              </span>
              <button
                className="curriculum-map-action"
                type="button"
                aria-expanded={expandedFieldTipsBonus}
                aria-controls="bonus-field-tips-content"
                onClick={toggleFieldTipsBonus}
              >
                {expandedFieldTipsBonus ? 'Hide tips' : 'Open tips'}
              </button>
            </div>
            <div className="curriculum-phase-progress">
              <div
                className="bar"
                role="progressbar"
                aria-label="Field tips unlock progress"
                aria-valuemin={0}
                aria-valuemax={fieldTips.length}
                aria-valuenow={unlockedFieldTips}
              >
                <i
                  style={{
                    width: `${fieldTips.length ? Math.round((unlockedFieldTips / fieldTips.length) * 100) : 0}%`,
                  }}
                />
              </div>
              <span className="tag ac">
                {unlockedFieldTips} of {fieldTips.length} taught
              </span>
            </div>
            <div className="pb" id="bonus-field-tips-content">
              {expandedFieldTipsBonus ? (
                <FieldTipsPanel
                  catalog={workspace.catalog}
                  lessonProgress={progressEntries}
                  onOpenLesson={(lessonId) => void openLesson(lessonId)}
                />
              ) : (
                <>
                  <p className="curriculum-bonus-explanation">
                    Use a tip, try its drill, then keep the ones that improve your work. Tips unlock
                    as related lessons pass.
                  </p>
                  <ul className="curriculum-bonus-parts">
                    <li>Passed lessons unlock more field tips.</li>
                    <li>You can save and revisit your own tips.</li>
                  </ul>
                </>
              )}
            </div>
          </section>
        </section>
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
  phase,
  catalog,
  progress,
  selectedLessonId,
  weeklyPasses,
  onOpenLesson,
  onOpenTest,
}: {
  week: number;
  phase: (typeof curriculumPhases)[number] & {
    lessons: MarkdownLessonCatalogEntry[];
    scheduledWeeks: number[];
  };
  catalog: readonly MarkdownLessonCatalogEntry[];
  progress: Map<string, LessonProgressEntry>;
  selectedLessonId: string | null;
  weeklyPasses: Record<number, WeeklyTestPassRecord>;
  onOpenLesson: (lessonId: string) => Promise<void>;
  onOpenTest: (week: number) => void;
}) => {
  const weekLessonIds = getScheduledWeekLessonIds(
    phase.lessons.map((lesson) => lesson.id),
    week,
  );
  const weekLessons = weekLessonIds
    .map((lessonId) => phase.lessons.find((lesson) => lesson.id === lessonId))
    .filter((lesson): lesson is MarkdownLessonCatalogEntry => lesson !== undefined);

  const passed = (weeklyPasses[week]?.score ?? 0) >= 80;
  const reviewLessonIds = getScheduledWeekLessonIds(
    catalog.map((lesson) => lesson.id),
    week,
  ).filter((lessonId) => getScheduledLessonPosition(lessonId)?.optional !== true);
  const previousPassed = week === 1 || (weeklyPasses[week - 1]?.score ?? 0) >= 80;
  const lessonsComplete =
    reviewLessonIds.length > 0 &&
    reviewLessonIds.every((lessonId) => progress.get(lessonId)?.passed);

  return (
    <section className="curriculum-scheduled-week" aria-label={`Week ${week}`}>
      <h3 className="h3 curriculum-week-heading">Week {week}</h3>
      {weekLessons.length > 0 && (
        <div className="curriculum-lesson-list">
          {weekLessons.map((lesson) => (
            <CurriculumLessonButton
              key={lesson.id}
              lesson={lesson}
              phase={phase}
              selected={lesson.id === selectedLessonId}
              progress={progress.get(lesson.id)}
              onOpen={onOpenLesson}
            />
          ))}
        </div>
      )}
      <button
        type="button"
        className={`t curriculum-lesson curriculum-week-review${passed ? ' passed' : ''}`}
        disabled={!previousPassed || !lessonsComplete}
        onClick={() => onOpenTest(week)}
      >
        <span className="dot" aria-hidden="true" />
        <span>Week {week} review and test</span>
        <span className="tag curriculum-lesson-lock">
          {passed
            ? 'Passed'
            : !previousPassed
              ? 'Locked'
              : lessonsComplete
                ? 'Available'
                : 'Complete week lessons'}
        </span>
      </button>
    </section>
  );
};

const CurriculumLessonButton = ({
  lesson,
  phase,
  selected,
  progress,
  onOpen,
}: {
  lesson: MarkdownLessonCatalogEntry;
  phase: (typeof curriculumPhases)[number];
  selected: boolean;
  progress: LessonProgressEntry | undefined;
  onOpen: (lessonId: string) => Promise<void>;
}) => {
  const dayPosition =
    phase.weeks.length === 1 ? `Day ${lesson.day}` : `W${lesson.week} · D${lesson.day}`;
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
