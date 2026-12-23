import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SPEC_PACK_ARTIFACTS,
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
import { PhaseSevenTools } from './PhaseSevenTools.js';
import type { SpecPackOutputId } from './spec-pack-tool-types.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import {
  findUnlockLesson,
  isCourseResourceUnlocked,
  SPEC_PACK_OUTPUT_PHASES,
  SPEC_PACK_PHASE_UNLOCKS,
  SPEC_PACK_STAGES,
  specPackStageWeeks,
  SPEC_PACK_TOOL_UNLOCKS,
  specPackToolLesson,
} from './course-resource-unlocks.js';
import {
  specPackToolAnchor,
  SpecPackToolAccessProvider,
  type SpecPackToolAccess,
} from './SpecPackToolFrame.js';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { SpecPackToolList } from './SpecPackToolList.js';
import {
  LAB_PROMPTING_TABS,
  LAB_ROUNDS_FOR_LESSON,
  LAB_TARGET_SCORE,
  labFor,
  readLessonPractice,
  type LabLessonPractice,
} from './spec-pack-labs.js';
import { exportSpecPack, loadSpecPack, saveSpecPack } from './spec-pack-api.js';
import { buildSpecPackExport } from './spec-pack-export.js';
import { updateUiMemory, useUiMemory } from './ui-memory.js';
import {
  CLIENT_INTERVIEW_RUBRIC,
  SpecPackInterviewScoring,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import { interviewGates } from './interview-gates.js';
import { clientResult, keepInterviewNotes, tutorResult } from './review-own-flows.js';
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
  security: {
    eyebrow: 'Before you go live',
    title: 'Find the flaws attackers look for, and get ready to launch',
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
  onReturnToLesson = () => undefined,
  focusTool,
}: {
  api: SpecPackApi;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
  onCompleted: () => void;
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  onOpenLesson: (lessonId: string) => void;
  /** Return from a lab's lesson practice to the lesson step it came from. */
  onReturnToLesson?: (lessonId: string, sectionId: string | null) => void;
  /**
   * A tool to open, for example from a lesson. With `practice`, a lab starts the lesson's
   * practice rounds and offers the way back to the lesson.
   */
  focusTool?: {
    toolId: SpecPackToolId;
    request: number;
    practice?: { lessonId: string; lessonTitle: string; sectionId: string | null };
  };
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
  // In a work area whose tools are all labs: the lab on its own page, or null for the list.
  const [openToolId, setOpenToolId] = useState<SpecPackToolId | null>(null);
  const openTool = useCallback((toolId: SpecPackToolId): void => {
    const tab = LAB_PROMPTING_TABS[toolId];
    if (tab) updateUiMemory({ promptingToolTab: tab });
    setOpenToolId(toolId);
  }, []);
  const openPhase = (id: SpecPackPhaseId | null): void => {
    setOpenToolId(null);
    if (id !== null) {
      setActivePhase(id);
      memory.update({ specPackPhase: id });
    }
    setPhaseOpen(id !== null);
    document.getElementById('v-spec-pack')?.scrollIntoView?.({ block: 'start' });
  };
  const toolUnlocked = useCallback(
    (toolId: SpecPackToolId): boolean =>
      isCourseResourceUnlocked(lessonProgress, catalog, SPEC_PACK_TOOL_UNLOCKS[toolId]),
    [catalog, lessonProgress],
  );
  const toolAccess = useMemo<SpecPackToolAccess>(
    () => ({
      isUnlocked: toolUnlocked,
      isReached: (target) => isCourseResourceUnlocked(lessonProgress, catalog, target),
      lessonTitle: (toolId) =>
        findUnlockLesson(catalog, specPackToolLesson(toolId, toolUnlocked(toolId)))?.title ?? null,
      openLesson: (toolId) => {
        const lesson = findUnlockLesson(catalog, specPackToolLesson(toolId, toolUnlocked(toolId)));
        if (lesson) onOpenLesson(lesson.id);
      },
    }),
    [catalog, lessonProgress, onOpenLesson, toolUnlocked],
  );

  // Open the requested tool: its lab page when it has one, otherwise its work area,
  // scrolled to the tool. A lesson's practice starts once the Spec Pack has loaded.
  const [focusedTool, setFocusedTool] = useState<SpecPackToolId | null>(null);
  const handledFocusRequest = useRef<number | null>(null);
  useEffect(() => {
    if (!focusedTool || loadStatus !== 'ready') return;
    const element = document.getElementById(specPackToolAnchor(focusedTool));
    element?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    element?.classList.add('focused');
    const timer = window.setTimeout(() => {
      element?.classList.remove('focused');
      setFocusedTool(null);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [focusedTool, loadStatus, activePhase]);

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

  // The save above waits for a pause in typing. Leaving the Spec Pack or closing the window
  // inside that pause cancelled it and lost the last change: save it at once instead.
  const unsavedRef = useRef(false);
  unsavedRef.current =
    loadStatus === 'ready' && (saveStatus === 'dirty' || saveStatus === 'saving');
  useEffect(() => {
    // Leaving the screen: the app keeps running, so the queued save can finish.
    const flushOnLeave = () => {
      if (!unsavedRef.current) return;
      unsavedRef.current = false;
      void persist(contentRef.current);
    };
    // Closing the window: the app quits and closes its database, so a save sent while the
    // page unloads can be lost. Hold this close, save, then close once the save has landed.
    // (In Electron a cancelled beforeunload stops the close without a dialog.)
    const holdCloseToSave = (event: BeforeUnloadEvent) => {
      if (!unsavedRef.current) return;
      unsavedRef.current = false;
      event.preventDefault();
      event.returnValue = '';
      void saveSpecPack(api, contentRef.current)
        .catch(() => undefined)
        .finally(() => window.close());
    };
    window.addEventListener('beforeunload', holdCloseToSave);
    return () => {
      window.removeEventListener('beforeunload', holdCloseToSave);
      flushOnLeave();
    };
  }, [api, persist]);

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

  useEffect(() => {
    if (!focusTool || loadStatus !== 'ready') return;
    if (handledFocusRequest.current === focusTool.request) return;
    handledFocusRequest.current = focusTool.request;
    const tool = SPEC_PACK_TOOLS.find(({ id }) => id === focusTool.toolId);
    if (!tool) return;
    setActivePhase(tool.phase);
    memory.update({ specPackPhase: tool.phase });
    setPhaseOpen(true);
    if (!labFor(tool.id)) {
      setOpenToolId(null);
      setFocusedTool(tool.id);
      return;
    }
    openTool(tool.id);
    const practice = focusTool.practice;
    if (!practice) return;
    // Keep an existing practice for the same lesson, so its rounds and result carry on.
    const current = readLessonPractice(contentRef.current.toolSessions[tool.id]);
    if (current?.lessonId === practice.lessonId) return;
    const started: LabLessonPractice = {
      ...practice,
      rounds: LAB_ROUNDS_FOR_LESSON,
      target: LAB_TARGET_SCORE,
      startedAt: new Date().toISOString(),
    };
    updateToolField(tool.id, 'labLessonPractice', JSON.stringify(started));
    // memory.update is a stable module function.
  }, [focusTool, loadStatus, openTool, updateToolField]);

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

  const handleExport = async (): Promise<void> => {
    setExportMessage(null);
    setExportError(null);
    const { files, secretWarnings } = buildSpecPackExport(content);
    if (!files.length) {
      setExportError(
        'Nothing to export yet. Write your manifesto, a prompt or a planning document first.',
      );
      return;
    }
    try {
      const result = await exportSpecPack(api, content.projectName, files);
      setExportMessage(
        result.status === 'exported'
          ? `Exported ${result.count} files to ${result.folder}.${
              secretWarnings.length
                ? ` Check ${secretWarnings.join(', ')} before sharing: ${secretWarnings.length > 1 ? 'they' : 'it'} may hold a key, password or token.`
                : ''
            }`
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

    const gates = interviewGates(content);
    const allOutputsComplete = gates.allOutputsComplete;
    const reviewComplete = gates.hasReview;
    const summaryComplete = gates.hasGeneratedSummary;
    const tutorPassed = gates.tutorPassed;
    const clientPassed = gates.clientPassed;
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

  // Work areas already rebuilt as labs show a tool list and one lab at a time.
  const phaseIsLabs = SPEC_PACK_TOOLS.filter(({ phase }) => phase === activePhase).every(({ id }) =>
    Boolean(labFor(id)),
  );
  const openLab = openToolId ? labFor(openToolId) : undefined;

  const gates = interviewGates(content);
  const tutorVerdict =
    openLab?.toolId === 'tutor-interview' ? (
      <SpecPackInterviewScoring
        api={scorerApi}
        content={content}
        toolId="tutor-interview"
        rubric={TUTOR_INTERVIEW_RUBRIC}
        mode="interviewer"
        submission={gates.tutorSubmission}
        canScore={gates.canScore.tutor}
        disabledReason="Complete at least one Tutor question and answer before scoring."
        submitLabel="Finish interview and score"
        onChangeToolField={keepInterviewNotes(
          tutorResult,
          content.toolSessions['tutor-interview'] ?? {},
          updateToolField,
        )}
      />
    ) : null;
  const clientVerdict =
    openLab?.toolId === 'client-interview' ? (
      <SpecPackInterviewScoring
        api={scorerApi}
        content={content}
        toolId="client-interview"
        rubric={CLIENT_INTERVIEW_RUBRIC}
        mode="interviewee"
        submission={gates.clientSubmission}
        canScore={gates.canScore.client}
        disabledReason="Ask the client at least one question and receive a response before scoring."
        submitLabel="Finish interview and score"
        onChangeToolField={keepInterviewNotes(
          clientResult,
          content.toolSessions['client-interview'] ?? {},
          updateToolField,
        )}
      />
    ) : null;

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
      case 'prompting':
        return <PhaseFourTools {...toolProps} />;
      case 'workflow':
        return <PhaseFiveTools {...toolProps} />;
      case 'full-stack':
        return <PhaseSixTools {...toolProps} />;
      case 'security':
        return <PhaseSevenTools {...toolProps} />;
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
    }
  };

  // An open lab takes the whole screen, laid out like a lesson.
  if (phaseOpen && phaseIsLabs && openLab && loadStatus === 'ready' && activePhaseUnlocked) {
    return (
      <section className="view lab-view" id="v-spec-pack" aria-label="Spec Pack">
        {saveError && (
          <p className="spec-pack-messages" role="alert">
            {saveError}
          </p>
        )}
        <SpecPackLabPage
          lab={openLab}
          content={content}
          tutorApi={tutorApi}
          scorerApi={scorerApi}
          onChangeToolField={updateToolField}
          workspace={
            <SpecPackToolAccessProvider value={{ ...toolAccess, only: openLab.toolId }}>
              {renderPhase()}
            </SpecPackToolAccessProvider>
          }
          areaLabel={SPEC_PACK_PHASES.find(({ id }) => id === activePhase)!.label}
          lessonTitle={toolAccess.lessonTitle(openLab.toolId)}
          onBackToArea={() => setOpenToolId(null)}
          onOpenTeachingLesson={() => toolAccess.openLesson(openLab.toolId)}
          onReturnToLesson={onReturnToLesson}
          verdict={
            openLab.toolId === 'tutor-interview'
              ? tutorVerdict
              : openLab.toolId === 'client-interview'
                ? clientVerdict
                : undefined
          }
        />
      </section>
    );
  }

  return (
    <section className="view" id="v-spec-pack" aria-label="Spec Pack">
      {!(phaseOpen && openToolId) && (
        <header className="hd spec-pack-header">
          {phaseOpen ? (
            <>
              <button
                className="bt sm spec-pack-back"
                type="button"
                onClick={() => openPhase(null)}
              >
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
          {!phaseOpen && (
            <div className="spec-pack-stages">
              {SPEC_PACK_STAGES.map((stage, index) => {
                const stageTools = SPEC_PACK_TOOLS.filter(({ phase }) =>
                  (stage.phases as readonly SpecPackPhaseId[]).includes(phase),
                );
                const stageOutputs = SPEC_PACK_ARTIFACTS.filter(({ id }) =>
                  (stage.phases as readonly SpecPackPhaseId[]).includes(
                    SPEC_PACK_OUTPUT_PHASES[id],
                  ),
                );
                return (
                  <section className="spec-pack-stage" key={stage.id} aria-label={stage.title}>
                    <h2 className="spec-pack-stage-head">
                      <span className="spec-pack-stage-number" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="spec-pack-stage-title">{stage.title}</span>
                      <span className="mu sm">{specPackStageWeeks(stage.phases)}</span>
                      <span className="tag">
                        {stageTools.filter(({ id }) => toolUnlocked(id)).length} of{' '}
                        {stageTools.length} tools open
                      </span>
                      {stageOutputs.length > 0 && (
                        <span className="tag ac">
                          {stageOutputs.filter(({ id }) => content.outputs[id].trim()).length} of{' '}
                          {stageOutputs.length} outputs
                        </span>
                      )}
                    </h2>
                    <p className="sm mu spec-pack-stage-summary">{stage.summary}</p>
                    <nav className="spec-pack-phase-nav" aria-label={`${stage.title} work areas`}>
                      {stage.phases.map((id) => {
                        const label = SPEC_PACK_PHASES.find((phase) => phase.id === id)!.label;
                        const tools = SPEC_PACK_TOOLS.filter(({ phase }) => phase === id);
                        const open = tools.filter(({ id: toolId }) => toolUnlocked(toolId)).length;
                        const worked = tools.filter(({ id: toolId }) =>
                          content.toolSessions[toolId]?.result?.trim(),
                        ).length;
                        const outputs = SPEC_PACK_ARTIFACTS.filter(
                          ({ id: outputId }) => SPEC_PACK_OUTPUT_PHASES[outputId] === id,
                        );
                        const unlocked = open > 0;
                        const unlock = SPEC_PACK_PHASE_UNLOCKS[id];
                        const labsOnly = tools.every(({ id: toolId }) => Boolean(labFor(toolId)));
                        return (
                          <article
                            className={`pn spec-pack-area${unlocked ? '' : ' locked'}`}
                            key={id}
                          >
                            <div className="ph spec-pack-area-head">
                              <button
                                className="spec-pack-phase-card"
                                type="button"
                                aria-label={
                                  unlocked ? label : `${label}, locked until its lesson is passed`
                                }
                                onClick={() => openPhase(id)}
                              >
                                <span className="spec-pack-phase-card-name">{label}</span>
                                <span className="spec-pack-phase-card-goal">
                                  {phasePresentation[id].title}
                                </span>
                                <span className={`tag${unlocked ? ' ok' : ' lock'}`}>
                                  {unlocked ? `${open} of ${tools.length} open` : 'Locked'}
                                </span>
                              </button>
                              {/* One segment per tool: the Spec Pack's own progress mark. */}
                              <div className="spec-pack-area-meter">
                                <span className="spec-pack-segments" aria-hidden="true">
                                  {tools.map(({ id: toolId }) => (
                                    <i
                                      key={toolId}
                                      className={
                                        content.toolSessions[toolId]?.result?.trim()
                                          ? 'work'
                                          : toolUnlocked(toolId)
                                            ? 'open'
                                            : ''
                                      }
                                    />
                                  ))}
                                </span>
                                <span className="mu sm">
                                  {worked} of {tools.length} with work
                                </span>
                              </div>
                            </div>
                            <div className="pb spec-pack-area-body">
                              <ul className="spec-pack-area-tools" aria-label={`${label} tools`}>
                                {tools.map(({ id: toolId, title }) => {
                                  const toolOpen = toolUnlocked(toolId);
                                  const hasWork = Boolean(
                                    content.toolSessions[toolId]?.result?.trim(),
                                  );
                                  const target = SPEC_PACK_TOOL_UNLOCKS[toolId];
                                  return (
                                    <li key={toolId}>
                                      <button
                                        className={`spec-pack-area-tool${toolOpen ? '' : ' lock'}`}
                                        type="button"
                                        disabled={!toolOpen}
                                        onClick={() => {
                                          openPhase(id);
                                          if (labsOnly) openTool(toolId);
                                        }}
                                      >
                                        <span
                                          className={`dot${hasWork ? ' ac' : toolOpen ? ' tu' : ''}`}
                                          aria-hidden="true"
                                        />
                                        <span className="spec-pack-area-tool-name">{title}</span>
                                        <span
                                          className={`tag${hasWork ? ' ok' : toolOpen ? '' : ' lock'}`}
                                        >
                                          {hasWork
                                            ? '✓ Work saved'
                                            : toolOpen
                                              ? 'Not started'
                                              : `Week ${target.week} · Day ${target.day}`}
                                        </span>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                              <footer className="spec-pack-area-foot">
                                {outputs.length > 0 && (
                                  <span className="spec-pack-phase-card-outputs">
                                    <span className="lbl">Writes</span>
                                    {outputs.map((output) => (
                                      <span
                                        key={output.id}
                                        className={content.outputs[output.id].trim() ? 'done' : ''}
                                      >
                                        {content.outputs[output.id].trim() ? '✓ ' : ''}
                                        {output.title}
                                      </span>
                                    ))}
                                  </span>
                                )}
                                <span className="spec-pack-phase-card-unlock">
                                  {unlocked ? 'First tool opened after' : 'Opens after'} Week{' '}
                                  {unlock.week} · Day {unlock.day}
                                </span>
                              </footer>
                            </div>
                          </article>
                        );
                      })}
                    </nav>
                  </section>
                );
              })}
            </div>
          )}
        </header>
      )}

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
                {!(phaseIsLabs && openLab) && (
                  <div className="spec-pack-phase-toolbar">
                    <span className="mu">
                      {SPEC_PACK_TOOLS.filter((tool) => tool.phase === activePhase).length} tools
                    </span>
                    <button
                      className="bt sm"
                      type="button"
                      title="Your manifesto, rules file, prompts, planning documents and build plans, as ready files"
                      onClick={() => void handleExport()}
                    >
                      Export files
                    </button>
                  </div>
                )}
                {phaseIsLabs ? (
                  <SpecPackToolList
                    phase={activePhase}
                    content={content}
                    access={toolAccess}
                    onOpenTool={openTool}
                  />
                ) : (
                  <SpecPackToolAccessProvider value={toolAccess}>
                    {renderPhase()}
                  </SpecPackToolAccessProvider>
                )}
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
