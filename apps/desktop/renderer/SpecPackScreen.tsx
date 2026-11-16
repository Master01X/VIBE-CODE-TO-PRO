import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  type SpecPackContent,
  type SpecPackPhaseId,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import type { SpecPackApi } from './spec-pack-api.js';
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
import { exportSpecPack, loadSpecPack, saveSpecPack } from './spec-pack-api.js';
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
    eyebrow: 'Phase 1 · Week 1 · Mindset and the AI mental model',
    title: 'Assumption Hunter, Hallucination Spotter, Manifesto Editor',
  },
  literacy: {
    eyebrow: 'Phase 2 · Weeks 2 to 3 · The web and the tools',
    title: 'Terminal, HTTP Explorer, Structure Explorer, Code Reader',
  },
  'developer-tools': {
    eyebrow: 'Phase 2 · Week 3 · Version control, debugging, data',
    title: 'Git Playground, Debug Lab, Data and API Lab',
  },
  pipeline: {
    eyebrow: 'Phase 3 · Structuring ideas · Sessions 1, 3, 4',
    title: 'Idea to Spec Pipeline, Stories and Flow Mapper, MVP Cutter',
  },
  'data-wireframes': {
    eyebrow: 'Phase 3 · Structuring ideas · Sessions 5 and 7',
    title: 'Data Modeler and Wireframe Board',
  },
  stack: {
    eyebrow: 'Phase 3 · Session 6 · Learn the landscape, then decide',
    title: 'Stack Primer, Stack Chooser, Architecture one-pager',
  },
  interview: {
    eyebrow: 'Phase 3 · Session 8 · The most live session of the week',
    title: 'Interview the AI, then the Week 4 Spec Pack review',
  },
  prompting: {
    eyebrow: 'Phase 4 · Week 5 · Prompting mastery',
    title: 'Prompt Anatomy Builder, Prompt Gauntlet, Rules File Editor, Prompt Library',
  },
  workflow: {
    eyebrow: 'Phase 5 · Week 6 · The vibe coding workflow',
    title: 'Build Loop Tracker, Diff Reviewer, Handoff Notes, Test Writer',
  },
  'full-stack': {
    eyebrow: 'Phase 6 · Full-stack building · Concept, plan, build with AI, review, harden',
    title: 'Components, API, Schema and migrations, Auth, Payments',
  },
};

type LoadStatus = 'loading' | 'ready' | 'error';
type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

const readableError = (error: unknown): string =>
  error instanceof Error ? error.message : 'The Spec Pack could not be saved.';

export const SpecPackScreen = ({ api }: { api: SpecPackApi }) => {
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [content, setContent] = useState<SpecPackContent>(emptyContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [activePhase, setActivePhase] = useState<SpecPackPhaseId>('interview');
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

  const updateContent = (update: (current: SpecPackContent) => SpecPackContent): void => {
    setContent((current) => {
      const next = update(current);
      contentRef.current = next;
      return next;
    });
    setSaveStatus('dirty');
    setSaveError(null);
    setExportMessage(null);
    setExportError(null);
  };

  useEffect(() => {
    if (loadStatus !== 'ready' || saveStatus !== 'dirty') return;
    const timer = window.setTimeout(() => {
      void persist(content);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [content, loadStatus, persist, saveStatus]);

  const updateToolField = (toolId: SpecPackToolId, field: string, value: string): void => {
    updateContent((current) => ({
      ...current,
      toolSessions: {
        ...current.toolSessions,
        [toolId]: { ...current.toolSessions[toolId], [field]: value },
      },
    }));
  };

  const updateOutput = (outputId: SpecPackOutputId, value: string): void => {
    updateContent((current) => ({
      ...current,
      outputs: { ...current.outputs, [outputId]: value },
    }));
  };

  const updateProjectName = (value: string): void => {
    updateContent((current) => ({ ...current, projectName: value }));
  };

  const handleExport = async (): Promise<void> => {
    setExportMessage(null);
    setExportError(null);
    try {
      const result = await exportSpecPack(api, content);
      setExportMessage(
        result === 'exported' ? 'Spec Pack exported as Markdown.' : 'Export cancelled.',
      );
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'The Spec Pack could not be exported.',
      );
    }
  };

  const toolProps = {
    content,
    onChangeToolField: updateToolField,
    onChangeOutput: updateOutput,
    onChangeProjectName: updateProjectName,
  };
  const completedOutputs = Object.values(content.outputs).filter((value) => value.trim()).length;
  const phaseInfo = phasePresentation[activePhase];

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
        return <PhaseThreeInterviewTools {...toolProps} onExport={() => void handleExport()} />;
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
        <span className="lbl">{phaseInfo.eyebrow}</span>
        <h1 className="h1">{phaseInfo.title}</h1>
        <nav className="spec-pack-phase-nav" aria-label="Spec Pack phases">
          {SPEC_PACK_PHASES.map(({ id, label }) => (
            <button
              className={`tab${activePhase === id ? ' on' : ''}`}
              type="button"
              key={id}
              aria-current={activePhase === id ? 'page' : undefined}
              aria-pressed={activePhase === id}
              onClick={() => setActivePhase(id)}
            >
              {label}
            </button>
          ))}
        </nav>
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
        <div className="spec-pack-phase-shell">
          <div className="spec-pack-phase-toolbar">
            <span className="mu">
              {SPEC_PACK_TOOLS.filter((tool) => tool.phase === activePhase).length} tools
            </span>
            <button className="bt sm" type="button" onClick={() => void handleExport()}>
              Export Spec Pack
            </button>
          </div>
          {renderPhase()}
        </div>
      )}
    </section>
  );
};
