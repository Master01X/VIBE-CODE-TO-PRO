import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  type MarkdownLessonCatalogEntry,
  type SpecPackContent,
  type SpecPackPhaseId,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { SpecPackApi } from './spec-pack-api.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';
import { PhaseOneTools } from './PhaseOneTools.js';
import { PhaseTwoDeveloperTools } from './PhaseTwoDeveloperTools.js';
import { PhaseTwoLiteracyTools } from './PhaseTwoLiteracyTools.js';
import {
  PhaseThreeDataTools,
  PhaseThreeInterviewTools,
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import { PhaseFourTools } from './PhaseFourTools.js';
import { PhaseFiveTools } from './PhaseFiveTools.js';
import { PhaseSixTools } from './PhaseSixTools.js';
import type { SpecPackOutputId } from './spec-pack-tool-types.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { isCourseResourceUnlocked, SPEC_PACK_PHASE_UNLOCKS } from './course-resource-unlocks.js';
import { exportSpecPack, loadSpecPack, saveSpecPack } from './spec-pack-api.js';
import { readSavedConversation } from './SpecPackAiConversation.js';
import { useUiMemory } from './ui-memory.js';
import {
  buildInterviewScoreSubmission,
  CLIENT_INTERVIEW_RUBRIC,
  hasPassingInterviewScore,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import './spec-pack.css';

const emptyContent: SpecPackContent = {
  projectName: 'Untitled project',
  toolSessions: {},
  outputs: {
    pipelineSheet: '',
    prd: '',
    storiesAndFlow: '',
    mvpList: '',
    schemaSql: '',
    architecture: '',
    wireframes: '',
    interview: '',
  },
};

const phasePresentation: Record<SpecPackPhaseId, { eyebrow: string; title: string }> = {
  mindset: {
    eyebrow: 'AI foundations',
    title: 'Understand assumptions, evidence, and working rules',
  },
  literacy: {
    eyebrow: 'Digital foundations',
    title: 'Explore commands, requests, project structure, and code',
  },
  'developer-tools': {
    eyebrow: 'Working with code',
    title: 'Practice version control, debugging, and data inspection',
  },
  pipeline: {
    eyebrow: 'Project definition',
    title: 'Turn the problem into a testable product plan',
  },
  'data-wireframes': {
    eyebrow: 'Product design',
    title: 'Model the data and map the user experience',
  },
  stack: {
    eyebrow: 'Technical decisions',
    title: 'Compare technology options and explain your choices',
  },
  interview: {
    eyebrow: 'Review and validation',
    title: 'Test your assumptions, interview, and refine the spec',
  },
  prompting: {
    eyebrow: 'Prompt engineering',
    title: 'Build, compare, and reuse precise instructions',
  },
  workflow: {
    eyebrow: 'Development workflow',
    title: 'Plan small changes, review results, and hand off clearly',
  },
  'full-stack': {
    eyebrow: 'Application architecture',
    title: 'Design components, APIs, data, identity, and payments',
  },
};

type LoadStatus = 'loading' | 'ready' | 'error';
type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

const readableError = (error: unknown): string =>
  error instanceof Error ? error.message : 'The Spec Pack could not be saved.';

export const SpecPackScreen = ({
  api,
  tutorApi,
  scorerApi,
  onCompleted,
  catalog,
  lessonProgress,
  onOpenLesson,
}: {
  api: SpecPackApi;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
  onCompleted: () => void;
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => {
  const memory = useUiMemory();
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [content, setContent] = useState<SpecPackContent>(emptyContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState<SpecPackPhaseId>(
    () => memory.memory.specPackPhase,
  );
  // false shows every work area; choosing one opens it on its own page with a way back.
  const [phaseOpen, setPhaseOpen] = useState(false);
  const openPhase = (id: SpecPackPhaseId | null): void => {
    if (id !== null) {
      setActivePhase(id);
      memory.update({ specPackPhase: id });
    }
    setPhaseOpen(id !== null);
    document.getElementById('v-spec-pack')?.scrollIntoView?.({ block: 'start' });
  };
  const contentRef = useRef(content);
  const pendingContentRef = useRef<SpecPackContent | null>(null);
  const savingRef = useRef(false);
  contentRef.current = content;

  const load = useCallback(async (): Promise<void> => {
    setLoadStatus('loading');
    setLoadError(null);
    try {
      const pack = await loadSpecPack(api);
      const loaded = pack?.content ?? emptyContent;
      contentRef.current = loaded;
      setContent(loaded);
      setSaveStatus(pack ? 'saved' : 'idle');
      setLoadStatus('ready');
    } catch (error) {
      setLoadError(readableError(error));
      setLoadStatus('error');
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const persist = useCallback(
    async (nextContent: SpecPackContent): Promise<void> => {
      pendingContentRef.current = nextContent;
      if (savingRef.current) return;
      savingRef.current = true;

      while (pendingContentRef.current) {
        const contentToSave = pendingContentRef.current;
        pendingContentRef.current = null;
        setSaveStatus('saving');
        setSaveError(null);
        try {
          await saveSpecPack(api, contentToSave);
          if (JSON.stringify(contentRef.current) === JSON.stringify(contentToSave)) {
            setSaveStatus('saved');
          } else {
            setSaveStatus('dirty');
          }
        } catch (error) {
          pendingContentRef.current = null;
          setSaveError(readableError(error));
          setSaveStatus('error');
          savingRef.current = false;
          return;
        }
      }

      savingRef.current = false;
    },
    [api],
  );

  const updateContent = useCallback(
    (update: (current: SpecPackContent) => SpecPackContent): void => {
      setContent((current) => {
        const updated = update(current);
        const completedReview = current.toolSessions['spec-pack-review'];
        const next: SpecPackContent = completedReview?.passedAt
          ? {
              ...updated,
              toolSessions: {
                ...updated.toolSessions,
                'spec-pack-review': {
                  ...updated.toolSessions['spec-pack-review'],
                  passedAt: '',
                },
              },
            }
          : updated;
        contentRef.current = next;
        return next;
      });
      setSaveStatus('dirty');
      setSaveError(null);
      setExportMessage(null);
      setExportError(null);
    },
    [],
  );

  useEffect(() => {
    if (loadStatus !== 'ready' || saveStatus !== 'dirty') return;
    const timer = window.setTimeout(() => {
      void persist(content);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [content, loadStatus, persist, saveStatus]);

  const updateToolField = useCallback(
    (toolId: SpecPackToolId, field: string, value: string): void => {
      updateContent((current) => ({
        ...current,
        toolSessions: {
          ...current.toolSessions,
          [toolId]: { ...current.toolSessions[toolId], [field]: value },
        },
      }));
    },
    [updateContent],
  );

  const updateOutput = useCallback(
    (outputId: SpecPackOutputId, value: string): void => {
      updateContent((current) => ({
        ...current,
        outputs: { ...current.outputs, [outputId]: value },
      }));
    },
    [updateContent],
  );

  const updateProjectName = useCallback(
    (value: string): void => {
      updateContent((current) => ({ ...current, projectName: value }));
    },
    [updateContent],
  );

  const handleExport = async (format: 'markdown' | 'pdf' = 'markdown'): Promise<void> => {
    setExportMessage(null);
    setExportError(null);
    try {
      const result = await exportSpecPack(api, content, format);
      setExportMessage(
        result === 'exported'
          ? `Spec Pack exported as ${format === 'pdf' ? 'PDF' : 'Markdown'}.`
          : 'Export cancelled.',
      );
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'The Spec Pack could not be exported.',
      );
    }
  };

  const handlePass = async (): Promise<void> => {
    if (saveStatus !== 'saved' || savingRef.current || pendingContentRef.current !== null) {
      setSaveError('Save all Spec Pack changes before completing the project review.');
      setSaveStatus('error');
      return;
    }

    const allOutputsComplete = Object.values(content.outputs).every((value) => value.trim());
    const reviewComplete = readSavedConversation(
      content.toolSessions['spec-pack-review']?.conversation,
    ).some((message) => message.role === 'assistant');
    const summaryComplete = readSavedConversation(
      content.toolSessions['final-spec-summary']?.conversation,
    ).some((message) => message.role === 'assistant');
    const tutorSession = content.toolSessions['tutor-interview'];
    const clientSession = content.toolSessions['client-interview'];
    const tutorPassed = hasPassingInterviewScore(
      tutorSession,
      TUTOR_INTERVIEW_RUBRIC,
      buildInterviewScoreSubmission(
        readSavedConversation(tutorSession?.conversation),
        'interviewer',
      ),
    );
    const clientProfile = clientSession?.profile ?? '';
    const clientPassed = hasPassingInterviewScore(
      clientSession,
      CLIENT_INTERVIEW_RUBRIC,
      buildInterviewScoreSubmission(
        readSavedConversation(clientSession?.conversation),
        'interviewee',
        clientProfile,
      ),
    );
    if (
      !allOutputsComplete ||
      !reviewComplete ||
      !summaryComplete ||
      !tutorPassed ||
      !clientPassed
    ) {
      return;
    }

    const reviewSession = content.toolSessions['spec-pack-review'] ?? {};
    const nextContent: SpecPackContent = {
      ...content,
      toolSessions: {
        ...content.toolSessions,
        'spec-pack-review': {
          ...reviewSession,
          passedAt: new Date().toISOString(),
        },
      },
    };
    contentRef.current = nextContent;
    setContent(nextContent);
    setSaveStatus('saving');
    setSaveError(null);
    try {
      await saveSpecPack(api, nextContent);
      setSaveStatus('saved');
      onCompleted();
    } catch (error) {
      contentRef.current = content;
      setContent(content);
      setSaveError(readableError(error));
      setSaveStatus('error');
    }
  };

  const toolProps = {
    content,
    onChangeToolField: updateToolField,
    onChangeOutput: updateOutput,
    onChangeProjectName: updateProjectName,
    scorerApi,
  };
  const completedOutputs = Object.values(content.outputs).filter((value) => value.trim()).length;
  const phaseInfo = phasePresentation[activePhase];
  const activePhaseUnlocked = isCourseResourceUnlocked(
    lessonProgress,
    catalog,
    SPEC_PACK_PHASE_UNLOCKS[activePhase],
  );

  const renderPhase = () => {
    switch (activePhase) {
      case 'mindset':
        return <PhaseOneTools {...toolProps} />;
      case 'literacy':
        return <PhaseTwoLiteracyTools {...toolProps} />;
      case 'developer-tools':
        return <PhaseTwoDeveloperTools {...toolProps} />;
      case 'pipeline':
        return <PhaseThreePipelineTools {...toolProps} />;
      case 'data-wireframes':
        return <PhaseThreeDataTools {...toolProps} />;
      case 'stack':
        return <PhaseThreeStackTools {...toolProps} />;
      case 'interview':
        return (
          <PhaseThreeInterviewTools
            {...toolProps}
            tutorApi={tutorApi}
            onExport={() => void handleExport()}
            onPass={() => void handlePass()}
            readyToPass={saveStatus === 'saved'}
          />
        );
      case 'prompting':
        return <PhaseFourTools {...toolProps} />;
      case 'workflow':
        return <PhaseFiveTools {...toolProps} />;
      case 'full-stack':
        return <PhaseSixTools {...toolProps} />;
    }
  };

  return (
    <section className="view" id="v-spec-pack" aria-label="Spec Pack">
      <header className="hd spec-pack-header">
        {phaseOpen ? (
          <>
            <button className="bt sm spec-pack-back" type="button" onClick={() => openPhase(null)}>
              ← All work areas
            </button>
            <span className="lbl">{phaseInfo.eyebrow}</span>
            <h1 className="h1">{phaseInfo.title}</h1>
          </>
        ) : (
          <>
            <span className="lbl">Your project decisions</span>
            <h1 className="h1">Spec Pack</h1>
          </>
        )}
        {!phaseOpen && (
          <nav className="spec-pack-phase-nav" aria-label="Project work areas">
            {SPEC_PACK_PHASES.map(({ id, label }) => {
              const unlocked = isCourseResourceUnlocked(
                lessonProgress,
                catalog,
                SPEC_PACK_PHASE_UNLOCKS[id],
              );
              return (
                <button
                  className={`spec-pack-phase-card${activePhase === id ? ' on' : ''}${unlocked ? '' : ' locked'}`}
                  type="button"
                  key={id}
                  aria-label={unlocked ? label : `${label}, locked until its lesson is passed`}
                  onClick={() => openPhase(id)}
                >
                  <span className="spec-pack-phase-card-head">
                    <span className="spec-pack-phase-card-name">{label}</span>
                    <span className={`tag${unlocked ? ' ok' : ' lock'}`}>
                      {unlocked ? 'Open' : 'Locked'}
                    </span>
                  </span>
                  <span className="spec-pack-phase-card-goal">{phasePresentation[id].title}</span>
                  <span className="spec-pack-phase-card-unlock">
                    {unlocked ? 'Unlocked' : 'Unlocks'} after Week{' '}
                    {SPEC_PACK_PHASE_UNLOCKS[id].week} · Day {SPEC_PACK_PHASE_UNLOCKS[id].day}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
        <div className="spec-pack-status-row">
          <span className="tag ac">{completedOutputs} of 8 outputs</span>
          <span className="tag" role="status" aria-live="polite">
            {saveStatus === 'saving'
              ? 'Saving…'
              : saveStatus === 'saved'
                ? 'Saved locally'
                : saveStatus === 'error'
                  ? 'Save failed'
                  : saveStatus === 'dirty'
                    ? 'Unsaved changes'
                    : 'Not saved yet'}
          </span>
          {saveStatus === 'error' && (
            <button className="bt sm" type="button" onClick={() => void persist(content)}>
              Save now
            </button>
          )}
        </div>
      </header>

      {(saveError || exportError || exportMessage) && (
        <div className="spec-pack-messages" aria-live="polite">
          {saveError && <p role="alert">{saveError}</p>}
          {exportError && <p role="alert">{exportError}</p>}
          {exportMessage && <p role="status">{exportMessage}</p>}
        </div>
      )}

      {loadStatus === 'loading' ? (
        <p className="spec-pack-state" role="status">
          Loading your Spec Pack…
        </p>
      ) : loadStatus === 'error' ? (
        <div className="spec-pack-state">
          <p role="alert">{loadError}</p>
          <button className="bt" type="button" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : (
        phaseOpen && (
          <div className="spec-pack-phase-shell">
            {activePhaseUnlocked ? (
              <>
                <div className="spec-pack-phase-toolbar">
                  <span className="mu">
                    {SPEC_PACK_TOOLS.filter((tool) => tool.phase === activePhase).length} tools
                  </span>
                  <button className="bt sm" type="button" onClick={() => void handleExport()}>
                    Export Markdown
                  </button>
                  <button className="bt sm" type="button" onClick={() => void handleExport('pdf')}>
                    Export PDF
                  </button>
                </div>
                {renderPhase()}
              </>
            ) : (
              <div className="spec-pack-locked">
                <CourseResourceLock
                  title={phaseInfo.eyebrow}
                  target={SPEC_PACK_PHASE_UNLOCKS[activePhase]}
                  catalog={catalog}
                  onOpenLesson={onOpenLesson}
                  compact
                />
              </div>
            )}
          </div>
        )
      )}
    </section>
  );
};
