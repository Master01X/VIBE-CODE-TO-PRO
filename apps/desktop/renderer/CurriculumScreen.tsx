import { useEffect, useState } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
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

const orientationItems = [
  'Install tools',
  'Accounts and workspace',
  'Pick learning project',
  'Baseline challenge',
];

const fieldTips = [
  'Prompt Notepad',
  'Build Graveyard',
  'Quick cards 3 to 15',
  'Submit your own tip',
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

const compareLessons = (
  left: MarkdownLessonCatalogEntry,
  right: MarkdownLessonCatalogEntry,
): number => left.week - right.week || left.day - right.day;

export const CurriculumScreen = ({
  workspace,
  selectedPhase,
  onOpenWorkspace,
}: {
  workspace: LessonWorkspaceModel;
  selectedPhase: CurriculumPhaseId | null;
  onOpenWorkspace: () => void;
}) => {
  const [expandedPhase, setExpandedPhase] = useState<CurriculumPhaseId | null>(
    selectedPhase === 1 ? null : selectedPhase,
  );
  const phases = curriculumPhases.map((phase) => ({
    ...phase,
    lessons: workspace.catalog
      .filter((lesson) => phase.weeks.includes(lesson.week))
      .sort(compareLessons),
  }));

  useEffect(() => {
    setExpandedPhase(selectedPhase === 1 ? null : selectedPhase);
    if (selectedPhase === null || workspace.catalogStatus !== 'ready') return;
    const phaseCard = document.getElementById(`phase-${selectedPhase}`);
    phaseCard?.scrollIntoView({
      block: 'start',
      behavior:
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.reducedMotion === 'true'
          ? 'auto'
          : 'smooth',
    });
  }, [selectedPhase, workspace.catalogStatus]);

  const openLesson = async (lessonId: string): Promise<void> => {
    if (await workspace.selectLesson(lessonId)) onOpenWorkspace();
  };

  const progress = new Map(
    workspace.lessonProgress.map((entry) => [entry.lessonId, entry] as const),
  );

  return (
    <section className="view curriculum-view" id="v-curriculum" aria-label="Curriculum map">
      <div className="curriculum-content">
        <header className="curriculum-header">
          <div className="curriculum-heading">
            <span className="lbl">12-week course</span>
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
              Tool screens coming later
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
        {workspace.catalogStatus === 'ready' && workspace.catalog.length === 0 && (
          <p className="mu">No local lessons are available yet.</p>
        )}
        <div className="curriculum-phase-list">
          <section className="pn curriculum-phase" id="phase-0">
            <div className="ph">
              <span>0 · Orientation</span>
            </div>
            <div className="pb curriculum-static-items">
              {orientationItems.map((item) => (
                <div className="t" key={item}>
                  <span className="dot" aria-hidden="true" />
                  {item}
                </div>
              ))}
            </div>
          </section>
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
                    <span>
                      {phase.id} · {phase.title}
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
                        onClick={() =>
                          setExpandedPhase(expandedPhase === phase.id ? null : phase.id)
                        }
                      >
                        {expandedPhase === phase.id
                          ? 'Hide lessons'
                          : `Open ${phase.lessons.length} ${phase.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                      </button>
                    ) : (
                      <span className="tag">Tools coming later</span>
                    )}
                  </div>
                  <div className="pb curriculum-lessons" id={`phase-content-${phase.id}`}>
                    {phase.id === 1 &&
                      phase.lessons.map((lesson) => (
                        <CurriculumLessonButton
                          key={lesson.id}
                          lesson={lesson}
                          phase={phase}
                          selected={lesson.id === workspace.selectedLessonId}
                          progress={progress.get(lesson.id)}
                          onOpen={openLesson}
                        />
                      ))}
                    {phase.id !== 1 &&
                      (expandedPhase === phase.id ? (
                        <>
                          <div className="curriculum-lesson-list">
                            {phase.lessons.map((lesson) => (
                              <CurriculumLessonButton
                                key={lesson.id}
                                lesson={lesson}
                                phase={phase}
                                selected={lesson.id === workspace.selectedLessonId}
                                progress={progress.get(lesson.id)}
                                onOpen={openLesson}
                              />
                            ))}
                          </div>
                        </>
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
          <section className="pn curriculum-phase lock">
            <div className="ph">
              <span>Bonus · Field tips</span>
              <span className="tag">Coming later</span>
            </div>
            <div className="pb curriculum-static-items">
              {fieldTips.map((tip) => (
                <div className="t" key={tip}>
                  <span className="dot" aria-hidden="true" />
                  {tip}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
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
  const position =
    phase.weeks.length === 1 ? `Day ${lesson.day}` : `W${lesson.week} · D${lesson.day}`;
  const label = `${position} · ${lesson.title}`;
  const locked = progress?.passed !== true;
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
