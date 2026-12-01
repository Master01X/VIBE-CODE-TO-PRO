import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import type { LessonTabId } from '@learn-to-vibe-code/shared';
import type { LessonCheckpointSummary, LessonWorkspaceModel } from './useLessonWorkspace.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { FieldTipsPanel } from './FieldTipsPanel.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  type ToolTabId,
} from './course-resource-unlocks.js';
import {
  emptyToolsData,
  readToolsData,
  scanForSecrets,
  TOOL_STORAGE_KEY,
  writeToolsData,
  type Flashcard,
  type GraveyardFeature,
  type PromptNote,
  type PromptResult,
  type RetirementChoice,
  type ToolsData,
} from './tool-storage.js';
import './tools-screen.css';

const TOOL_TAB_STORAGE_KEY = 'learn-to-vibe-code:tools:active-tab:v1';

const levelMilestones = [
  { level: 1, title: 'Prompter', throughWeek: 3, description: 'Complete Phases 1 and 2.' },
  { level: 2, title: 'Builder', throughWeek: 4, description: 'Pass the Version 0.1 build block.' },
  {
    level: 3,
    title: 'Architect',
    throughWeek: 8,
    description: 'Pass the spec and full-stack blocks.',
  },
  { level: 4, title: 'Guardian', throughWeek: 9, description: 'Pass the security block.' },
  { level: 5, title: 'Untangler', throughWeek: 10, description: 'Pass the rescue block.' },
  { level: 6, title: 'Shipper', throughWeek: 11, description: 'Pass the launch block.' },
  { level: 7, title: 'Pro', throughWeek: 12, description: 'Pass the capstone block.' },
];

const makeId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const formatDate = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
};

const getSavedTab = (): { tab: ToolTabId; error: string | null } => {
  if (typeof window === 'undefined') return { tab: 'checkpoints', error: null };
  try {
    const saved = window.localStorage.getItem(TOOL_TAB_STORAGE_KEY);
    return {
      tab: COURSE_TOOL_TABS.some((item) => item.id === saved)
        ? (saved as ToolTabId)
        : 'checkpoints',
      error: null,
    };
  } catch {
    return { tab: 'checkpoints', error: 'The selected tool could not be restored.' };
  }
};

export const ToolsScreen = ({
  workspace,
  onOpenWorkspace,
  onOpenLessonTab,
  onOpenSpecPack,
  onOpenLesson,
  initialTab,
}: {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
  onOpenLessonTab: (tab: LessonTabId) => void;
  onOpenSpecPack: () => void;
  onOpenLesson: (lessonId: string) => void;
  initialTab?: ToolTabId;
}) => {
  const [stored] = useState(readToolsData);
  const [data, setData] = useState(stored.data);
  const [activeTabState] = useState(getSavedTab);
  const [activeTab, setActiveTab] = useState(initialTab ?? activeTabState.tab);
  const [storageError, setStorageError] = useState(stored.error ?? activeTabState.error);

  useEffect(() => {
    if (stored.error || storageError) return;
    const error = writeToolsData(data);
    if (error) setStorageError(error);
  }, [data, storageError, stored.error]);

  useEffect(() => {
    if (activeTabState.error || storageError) return;
    try {
      window.localStorage.setItem(TOOL_TAB_STORAGE_KEY, activeTab);
    } catch {
      setStorageError('The selected tool could not be saved.');
    }
  }, [activeTab, activeTabState.error, storageError]);

  useEffect(() => {
    if (initialTab !== undefined) setActiveTab(initialTab);
  }, [initialTab]);

  const recoverStorage = (): void => {
    try {
      window.localStorage.removeItem(TOOL_STORAGE_KEY);
      setData(emptyToolsData());
      setStorageError(null);
    } catch {
      setStorageError('Saved tool data could not be cleared.');
    }
  };

  const chooseTab = (tab: ToolTabId): void => setActiveTab(tab);
  const activeTool = COURSE_TOOL_TABS.find((tab) => tab.id === activeTab);
  const activeToolUnlocked =
    activeTool !== undefined &&
    isCourseResourceUnlocked(workspace.lessonProgress, workspace.catalog, activeTool.unlock);

  return (
    <section className="view" id="v-cross" aria-label="Cross-cutting tools">
      <header className="hd">
        <span className="lbl">Your working kit</span>
        <h1 className="h1">Tools</h1>
      </header>
      <div className="tools-screen-body">
        {storageError && (
          <p className="sm er tools-storage-error" role="alert">
            {storageError}
            <button className="bt sm" type="button" onClick={recoverStorage}>
              Clear saved tool data
            </button>
          </p>
        )}
        <nav className="tools-tabs" role="tablist" aria-label="Tools">
          {COURSE_TOOL_TABS.map((tab) => {
            const unlocked = isCourseResourceUnlocked(
              workspace.lessonProgress,
              workspace.catalog,
              tab.unlock,
            );
            return (
              <button
                key={tab.id}
                className={`tab tools-tab${activeTab === tab.id ? ' on' : ''}`}
                id={`tools-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls="tools-panel"
                aria-label={
                  unlocked ? tab.label : `${tab.label}, locked until its lesson is passed`
                }
                onClick={() => chooseTab(tab.id)}
              >
                {tab.label}
                {!unlocked && <span className="tag lock">Locked</span>}
              </button>
            );
          })}
        </nav>
        <section
          className="pn tools-panel"
          id="tools-panel"
          role="tabpanel"
          aria-labelledby={`tools-tab-${activeTab}`}
          tabIndex={0}
        >
          <div className="ph">
            <h2 className="h2">{activeTool?.label}</h2>
            {activeTab === 'checkpoints' && (
              <span className="tag ac">{workspace.checkpoints.length} saved</span>
            )}
            {activeTab === 'notepad' && (
              <span className="tag ac">{data.prompts.length} prompts</span>
            )}
            {activeTab === 'graveyard' && (
              <span className="tag ac">{data.graveyard.length} features tracked</span>
            )}
            {activeTab === 'flashcards' && (
              <span className="tag ac">{data.flashcards.length} cards</span>
            )}
            {activeTab === 'secrets' && <span className="tag">Local scan</span>}
            {activeTab === 'field-tips' && <span className="tag">Open anytime</span>}
          </div>
          <div className="pb tools-panel-body">
            {!activeToolUnlocked && activeTool?.unlock ? (
              <CourseResourceLock
                title={activeTool.label}
                target={activeTool.unlock}
                catalog={workspace.catalog}
                onOpenLesson={onOpenLesson}
              />
            ) : (
              <>
                {activeTab === 'checkpoints' && (
                  <CheckpointPanel workspace={workspace} onOpenWorkspace={onOpenWorkspace} />
                )}
                {activeTab === 'notepad' && (
                  <PromptNotepad
                    data={data}
                    setData={setData}
                    checkpoints={workspace.checkpoints}
                    storageError={storageError}
                  />
                )}
                {activeTab === 'graveyard' && (
                  <BuildGraveyard data={data} setData={setData} storageError={storageError} />
                )}
                {activeTab === 'spec-pack' && (
                  <>
                    <p className="mu">
                      Explore the work areas. Each one opens after you pass the lesson that teaches
                      it.
                    </p>
                    <div className="r">
                      <span className="sp" />
                      <button className="bt sm pr" type="button" onClick={onOpenSpecPack}>
                        Open Spec Pack
                      </button>
                    </div>
                  </>
                )}
                {activeTab === 'secrets' && <SecretsScanner />}
                {activeTab === 'notes' && (
                  <>
                    <p className="mu">Open the current lesson’s saved notes.</p>
                    <div className="r">
                      <span className="sp" />
                      <button
                        className="bt sm"
                        type="button"
                        onClick={() => onOpenLessonTab('notes')}
                      >
                        Open lesson notes
                      </button>
                    </div>
                  </>
                )}
                {activeTab === 'flashcards' && (
                  <FlashcardPanel
                    data={data}
                    setData={setData}
                    storageError={storageError}
                    lessonHasQuiz={Boolean(
                      workspace.lesson?.quizQuestions?.length ||
                      workspace.lesson?.sections.some((section) => section.kind === 'quiz'),
                    )}
                    onOpenLessonTab={onOpenLessonTab}
                  />
                )}
                {activeTab === 'progress' && <ProgressPanel workspace={workspace} />}
                {activeTab === 'field-tips' && (
                  <FieldTipsPanel
                    catalog={workspace.catalog}
                    lessonProgress={workspace.lessonProgress}
                    onOpenLesson={onOpenLesson}
                  />
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </section>
  );
};

const CheckpointPanel = ({
  workspace,
  onOpenWorkspace,
}: {
  workspace: LessonWorkspaceModel;
  onOpenWorkspace: () => void;
}) => {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');
  const hasCurrentLesson =
    workspace.lesson !== null && workspace.playerState?.activeLessonId === workspace.lesson.id;

  useEffect(() => {
    if (!workspace.checkpoints.length) {
      setLeftId('');
      setRightId('');
      return;
    }
    setLeftId((current) =>
      workspace.checkpoints.some((checkpoint) => checkpoint.id === current)
        ? current
        : (workspace.checkpoints.at(-2)?.id ?? workspace.checkpoints[0]?.id ?? ''),
    );
    setRightId((current) =>
      workspace.checkpoints.some((checkpoint) => checkpoint.id === current)
        ? current
        : (workspace.checkpoints.at(-1)?.id ?? ''),
    );
  }, [workspace.checkpoints]);

  const createCheckpoint = async (): Promise<void> => {
    setPending(true);
    setMessage(null);
    try {
      const saved = await workspace.createCheckpoint();
      setMessage(saved ? 'Checkpoint saved.' : 'The checkpoint could not be created.');
    } finally {
      setPending(false);
    }
  };

  const restoreCheckpoint = async (checkpoint: LessonCheckpointSummary): Promise<void> => {
    if (
      !window.confirm(
        `Restore checkpoint ${checkpoint.sequence}? Current lesson progress will be replaced.`,
      )
    ) {
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      const restored = await workspace.restoreCheckpoint(checkpoint.id);
      setMessage(
        restored
          ? `Restored checkpoint ${checkpoint.sequence}.`
          : 'The checkpoint could not be restored.',
      );
    } finally {
      setPending(false);
    }
  };

  const left = workspace.checkpoints.find((checkpoint) => checkpoint.id === leftId);
  const right = workspace.checkpoints.find((checkpoint) => checkpoint.id === rightId);
  const differences =
    left && right
      ? Object.keys({ ...left.state, ...right.state }).filter(
          (key) =>
            JSON.stringify(left.state[key as keyof typeof left.state]) !==
            JSON.stringify(right.state[key as keyof typeof right.state]),
        )
      : [];

  if (!hasCurrentLesson) {
    return (
      <>
        <p className="mu">Open a lesson to create, compare, or restore its saved checkpoints.</p>
        <div className="r">
          <span className="sp" />
          <button className="bt sm" type="button" onClick={onOpenWorkspace}>
            Open lesson workspace
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="tools-column">
      <div className="r wr">
        <span className="dot ac" aria-hidden="true" />
        <strong>{workspace.lesson?.title}</strong>
      </div>
      {workspace.checkpointError && (
        <p className="sm er" role="alert">
          {workspace.checkpointError}
        </p>
      )}
      {message && (
        <p className={`sm${message.includes('could not') ? ' er' : ' ok'}`} role="status">
          {message}
        </p>
      )}
      <div className="r">
        <span className="sm mu">Restoring replaces the current lesson state.</span>
        <span className="sp" />
        <button
          className="bt sm pr"
          type="button"
          disabled={pending || Boolean(workspace.checkpointError)}
          onClick={() => void createCheckpoint()}
        >
          {pending ? 'Working…' : 'Create checkpoint'}
        </button>
      </div>
      {workspace.checkpoints.length === 0 ? (
        <p className="mu">No checkpoints saved for this lesson yet.</p>
      ) : (
        <>
          <div className="checkpoint-list" aria-label="Saved checkpoints">
            {workspace.checkpoints.map((checkpoint) => (
              <article className="checkpoint-row" key={checkpoint.id}>
                <div>
                  <strong>Checkpoint {checkpoint.sequence}</strong>
                  <span className="sm mu">{formatDate(checkpoint.createdAt)}</span>
                </div>
                <button
                  className="bt sm"
                  type="button"
                  disabled={pending}
                  onClick={() => void restoreCheckpoint(checkpoint)}
                >
                  Restore
                </button>
              </article>
            ))}
          </div>
          {workspace.checkpoints.length > 1 && (
            <section className="checkpoint-compare" aria-label="Compare checkpoints">
              <h3 className="h2">Compare two checkpoints</h3>
              <div className="checkpoint-selects">
                <label>
                  Earlier
                  <select
                    className="in"
                    value={leftId}
                    onChange={(event) => setLeftId(event.currentTarget.value)}
                  >
                    {workspace.checkpoints.map((checkpoint) => (
                      <option key={checkpoint.id} value={checkpoint.id}>
                        #{checkpoint.sequence} · {formatDate(checkpoint.createdAt)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Later
                  <select
                    className="in"
                    value={rightId}
                    onChange={(event) => setRightId(event.currentTarget.value)}
                  >
                    {workspace.checkpoints.map((checkpoint) => (
                      <option key={checkpoint.id} value={checkpoint.id}>
                        #{checkpoint.sequence} · {formatDate(checkpoint.createdAt)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {left?.id === right?.id ? (
                <p className="sm mu">Choose two different checkpoints to compare.</p>
              ) : differences.length === 0 ? (
                <p className="sm ok">These checkpoints contain the same lesson state.</p>
              ) : (
                <dl className="checkpoint-diff">
                  {differences.map((key) => (
                    <div className="checkpoint-diff-row" key={key}>
                      <dt>{key}</dt>
                      <dd>{JSON.stringify(left?.state[key as keyof typeof left.state])}</dd>
                      <dd>{JSON.stringify(right?.state[key as keyof typeof right.state])}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

const PromptNotepad = ({
  data,
  setData,
  checkpoints,
  storageError,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  checkpoints: LessonCheckpointSummary[];
  storageError: string | null;
}) => {
  const [draft, setDraft] = useState('');
  const [checkpointId, setCheckpointId] = useState('');
  const [copyError, setCopyError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [accountabilityId, setAccountabilityId] = useState<string | null>(null);
  const latestPrompt = data.prompts[0];

  const addPrompt = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || storageError) return;
    const number = Math.max(0, ...data.prompts.map((prompt) => prompt.number)) + 1;
    const prompt: PromptNote = {
      id: makeId(),
      number,
      createdAt: new Date().toISOString(),
      text,
      result: 'not-tested',
      checkpointId: checkpointId || null,
      output: '',
    };
    setData((current) => ({ ...current, prompts: [prompt, ...current.prompts] }));
    setDraft('');
    setCheckpointId('');
  };

  const copyText = async (text: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyError(null);
    } catch {
      setCopyError('Clipboard access was denied. Select and copy the text manually.');
    }
  };

  const updatePrompt = (id: string, update: Partial<PromptNote>): void => {
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((prompt) =>
        prompt.id === id ? { ...prompt, ...update } : prompt,
      ),
    }));
  };

  const parseChecklist = (text: string): string[] => {
    const match = /done\s+when\s*:\s*([\s\S]*)/i.exec(text);
    if (!match?.[1]) return [];
    return match[1]
      .split(/\r?\n|[,;]+/)
      .map((item) => item.replace(/^[\s-*•]+/, '').trim())
      .filter(Boolean);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'c' && latestPrompt) {
        event.preventDefault();
        void navigator.clipboard
          .writeText(latestPrompt.text)
          .then(() => setCopyError(null))
          .catch(() =>
            setCopyError('Clipboard access was denied. Select and copy the text manually.'),
          );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [latestPrompt]);

  return (
    <div className="tools-column">
      <p className="sm mu">
        Draft prompts here, record the result, and compare the AI’s output with your “Done when”
        list. Ctrl+Shift+C copies the newest prompt.
      </p>
      <form className="tool-form" onSubmit={addPrompt}>
        <label>
          New prompt
          <textarea
            className="in"
            maxLength={10_000}
            required
            rows={4}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            placeholder="Describe one change. Add a Done when: checklist for important work."
          />
        </label>
        {checkpoints.length > 0 && (
          <label>
            Link a checkpoint
            <select
              className="in"
              value={checkpointId}
              onChange={(event) => setCheckpointId(event.currentTarget.value)}
            >
              <option value="">No checkpoint</option>
              {checkpoints.map((checkpoint) => (
                <option key={checkpoint.id} value={checkpoint.id}>
                  Checkpoint {checkpoint.sequence} · {formatDate(checkpoint.createdAt)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="r">
          <span className="sm mu">Prompts stay on this device.</span>
          <span className="sp" />
          <button className="bt sm pr" type="submit" disabled={Boolean(storageError)}>
            Save prompt
          </button>
        </div>
      </form>
      {copyError && (
        <p className="sm er" role="alert">
          {copyError}
        </p>
      )}
      {data.prompts.length === 0 ? (
        <p className="mu">Your prompt history will appear here.</p>
      ) : (
        <div className="prompt-list">
          {data.prompts.map((prompt) => {
            const criteria = parseChecklist(prompt.text);
            const checkpoint = checkpoints.find((item) => item.id === prompt.checkpointId);
            const checked = accountabilityId === prompt.id;
            const results = criteria.map((criterion) => ({
              criterion,
              found: prompt.output.toLowerCase().includes(criterion.toLowerCase()),
            }));
            return (
              <article className="prompt-entry" key={prompt.id}>
                <div className="prompt-entry-heading">
                  <strong>P-{String(prompt.number).padStart(3, '0')}</strong>
                  <span className="sm mu">{formatDate(prompt.createdAt)}</span>
                  <span className="sp" />
                  <span
                    className={`tag ${prompt.result === 'worked' ? 'ok' : prompt.result === 'failed' ? 'er' : 'ac'}`}
                  >
                    {prompt.result === 'partly'
                      ? 'partly worked'
                      : prompt.result === 'not-tested'
                        ? 'not tested'
                        : prompt.result}
                  </span>
                  {checkpoint && <span className="tag">Checkpoint {checkpoint.sequence}</span>}
                </div>
                <p className="prompt-entry-text">{prompt.text}</p>
                <div className="r wr">
                  <label>
                    Result
                    <select
                      className="in"
                      value={prompt.result}
                      onChange={(event) =>
                        updatePrompt(prompt.id, {
                          result: event.currentTarget.value as PromptResult,
                        })
                      }
                    >
                      <option value="not-tested">Not tested</option>
                      <option value="worked">Worked</option>
                      <option value="partly">Partly worked</option>
                      <option value="failed">Failed</option>
                    </select>
                  </label>
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copyText(prompt.text)}
                  >
                    Copy prompt
                  </button>
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => setSelectedId(selectedId === prompt.id ? null : prompt.id)}
                  >
                    {selectedId === prompt.id ? 'Hide output' : 'Add AI output'}
                  </button>
                  <button
                    className="bt sm pr"
                    type="button"
                    onClick={() => setAccountabilityId(checked ? null : prompt.id)}
                  >
                    Checklist check
                  </button>
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() =>
                      setData((current) => ({
                        ...current,
                        prompts: current.prompts.filter((item) => item.id !== prompt.id),
                      }))
                    }
                  >
                    Delete prompt
                  </button>
                </div>
                {selectedId === prompt.id && (
                  <label className="prompt-output">
                    Paste the AI’s output here to check it
                    <textarea
                      className="in"
                      rows={4}
                      maxLength={20_000}
                      value={prompt.output}
                      onChange={(event) =>
                        updatePrompt(prompt.id, { output: event.currentTarget.value })
                      }
                    />
                  </label>
                )}
                {checked && (
                  <div className="accountability-results" role="status">
                    {criteria.length === 0 ? (
                      <p className="sm mu">
                        Add “Done when:” to the prompt to create checklist items.
                      </p>
                    ) : !prompt.output.trim() ? (
                      <p className="sm mu">
                        Paste the AI’s output above; matching is local and checks each item
                        literally.
                      </p>
                    ) : (
                      <>
                        <p className="sm mu">Checklist matches in the pasted output</p>
                        {results.map((result) => (
                          <p className={`sm${result.found ? ' ok' : ' er'}`} key={result.criterion}>
                            {result.found ? 'Found' : 'Not found'}: {result.criterion}
                          </p>
                        ))}
                      </>
                    )}
                    <button
                      className="bt sm"
                      type="button"
                      onClick={() =>
                        void copyText(
                          `Re-read this prompt and output. List each Done when item, say whether it was followed, and fix only items that were skipped.\n\nPrompt:\n${prompt.text}`,
                        )
                      }
                    >
                      Copy accountability request
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

const graveyardChecks = [
  {
    id: 'references',
    label: 'Routes, imports, and references are removed or intentionally retained.',
  },
  { id: 'styles-dependencies', label: 'Styles, packages, and build configuration are checked.' },
  {
    id: 'data-secrets',
    label: 'Database tables, stored data, and environment variables are checked.',
  },
  {
    id: 'verify',
    label: 'App runs, tests pass, diff is reviewed, and removal is committed alone.',
  },
];

const retirementPrompt = (feature: GraveyardFeature): string => {
  const action =
    feature.decision === 'archive'
      ? `Archive the feature outside the project at ${feature.archivePath || '[choose an archive location]'}.`
      : feature.decision === 'delete'
        ? 'Prepare a complete removal plan; do not delete anything until I approve the inventory.'
        : 'Keep the feature. Do not remove or alter its behavior.';
  return [
    `I am retiring the "${feature.name}" feature.`,
    'First inventory every related file, import, route, style, test, database table, dependency, and environment variable.',
    action,
    'Show the proposed changes and risks before applying them. Do not touch unrelated features or data.',
    'After approval, update references and tests, run the relevant checks, and report any remaining references.',
  ].join('\n');
};

const BuildGraveyard = ({
  data,
  setData,
  storageError,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
}) => {
  const [name, setName] = useState('');
  const [decision, setDecision] = useState<RetirementChoice>('archive');
  const [archivePath, setArchivePath] = useState('');
  const [copyError, setCopyError] = useState<string | null>(null);

  const addFeature = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const featureName = name.trim();
    if (!featureName || storageError) return;
    const feature: GraveyardFeature = {
      id: makeId(),
      name: featureName,
      decision,
      archivePath: decision === 'archive' ? archivePath.trim() : '',
      checks: [],
    };
    setData((current) => ({ ...current, graveyard: [feature, ...current.graveyard] }));
    setName('');
    setArchivePath('');
  };

  const toggleCheck = (featureId: string, checkId: string): void => {
    setData((current) => ({
      ...current,
      graveyard: current.graveyard.map((feature) => {
        if (feature.id !== featureId) return feature;
        const checks = feature.checks.includes(checkId)
          ? feature.checks.filter((item) => item !== checkId)
          : [...feature.checks, checkId];
        return { ...feature, checks };
      }),
    }));
  };

  const copyPrompt = async (feature: GraveyardFeature): Promise<void> => {
    try {
      await navigator.clipboard.writeText(retirementPrompt(feature));
      setCopyError(null);
    } catch {
      setCopyError('Clipboard access was denied. Select and copy the removal prompt manually.');
    }
  };

  return (
    <div className="tools-column">
      <p className="sm mu">
        Plan a safe retirement; this tool does not delete or move project files.
      </p>
      <form className="tool-form graveyard-form" onSubmit={addFeature}>
        <label>
          Feature to retire
          <input
            className="in"
            maxLength={120}
            required
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        </label>
        <label>
          Decision
          <select
            className="in"
            value={decision}
            onChange={(event) => setDecision(event.currentTarget.value as RetirementChoice)}
          >
            <option value="archive">Archive</option>
            <option value="delete">Delete after approval</option>
            <option value="keep">Keep</option>
          </select>
        </label>
        {decision === 'archive' && (
          <label>
            Archive location
            <input
              className="in"
              maxLength={300}
              required
              value={archivePath}
              onChange={(event) => setArchivePath(event.currentTarget.value)}
              placeholder="Outside the project folder"
            />
          </label>
        )}
        <button className="bt sm pr" type="submit" disabled={Boolean(storageError)}>
          Add retirement plan
        </button>
      </form>
      {copyError && (
        <p className="sm er" role="alert">
          {copyError}
        </p>
      )}
      {data.graveyard.length === 0 ? (
        <p className="mu">Retired features and cleanup checks will appear here.</p>
      ) : (
        <div className="graveyard-list">
          {data.graveyard.map((feature) => {
            const ready =
              feature.decision === 'keep' ||
              graveyardChecks.every((item) => feature.checks.includes(item.id));
            return (
              <article className="graveyard-entry" key={feature.id}>
                <div className="graveyard-heading">
                  <span className={`tag${ready ? ' ok' : ' er'}`}>
                    {ready ? 'Reviewed' : feature.decision}
                  </span>
                  <strong>{feature.name}</strong>
                  {feature.decision === 'archive' && feature.archivePath && (
                    <span className="sm mu">{feature.archivePath}</span>
                  )}
                  <span className="sp" />
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() =>
                      setData((current) => ({
                        ...current,
                        graveyard: current.graveyard.filter((item) => item.id !== feature.id),
                      }))
                    }
                  >
                    Remove plan
                  </button>
                </div>
                <div className="r">
                  <button
                    className="bt sm pr"
                    type="button"
                    onClick={() => void copyPrompt(feature)}
                  >
                    Copy removal prompt
                  </button>
                  <span className="sm mu">
                    {feature.decision === 'keep'
                      ? 'Feature retained; no cleanup required.'
                      : `${feature.checks.length} of ${graveyardChecks.length} checks complete.`}
                  </span>
                </div>
                {feature.decision !== 'keep' && (
                  <div className="graveyard-checks">
                    {graveyardChecks.map((item) => (
                      <label key={item.id}>
                        <input
                          type="checkbox"
                          checked={feature.checks.includes(item.id)}
                          onChange={() => toggleCheck(feature.id, item.id)}
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SecretsScanner = () => {
  const [source, setSource] = useState('');
  const [result, setResult] = useState<ReturnType<typeof scanForSecrets> | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const scan = (): void => setResult(scanForSecrets(source));
  const copyRedacted = async (): Promise<void> => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.redactedText);
      setCopyError(null);
    } catch {
      setCopyError('Clipboard access was denied. Select and copy the redacted text manually.');
    }
  };

  return (
    <div className="tools-column">
      <p className="sm mu">
        Scan pasted text on this device. The scanner does not upload or save the text. It can miss
        secrets and can flag examples; review every result.
      </p>
      <label>
        Code or configuration to scan
        <textarea
          className="in secrets-input"
          maxLength={50_000}
          rows={9}
          value={source}
          onChange={(event) => {
            setSource(event.currentTarget.value);
            setResult(null);
          }}
          placeholder={
            'Paste a snippet here. Do not paste credentials you cannot safely expose to this local app.'
          }
        />
      </label>
      <div className="r">
        <span className="sm mu">No text is stored after leaving this screen.</span>
        <span className="sp" />
        <button className="bt sm pr" type="button" disabled={!source.trim()} onClick={scan}>
          Scan text
        </button>
      </div>
      {result && (
        <div className="secret-results" role="status">
          <h3 className="h2">
            {result.findings.length === 0
              ? 'No likely secrets found'
              : `${result.findings.length} possible secret${result.findings.length === 1 ? '' : 's'} found`}
          </h3>
          {result.findings.length > 0 && (
            <ul>
              {result.findings.map((finding, index) => (
                <li key={`${finding.line}-${finding.label}-${index}`}>
                  Line {finding.line}: {finding.label}
                </li>
              ))}
            </ul>
          )}
          {result.findings.length > 0 && (
            <>
              <label>
                Redacted copy
                <textarea className="in" rows={6} readOnly value={result.redactedText} />
              </label>
              <button className="bt sm" type="button" onClick={() => void copyRedacted()}>
                Copy redacted text
              </button>
            </>
          )}
        </div>
      )}
      {copyError && (
        <p className="sm er" role="alert">
          {copyError}
        </p>
      )}
    </div>
  );
};

const FlashcardPanel = ({
  data,
  setData,
  storageError,
  lessonHasQuiz,
  onOpenLessonTab,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
  lessonHasQuiz: boolean;
  onOpenLessonTab: (tab: LessonTabId) => void;
}) => {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const current = data.flashcards[index];

  useEffect(() => {
    if (index >= data.flashcards.length) setIndex(Math.max(0, data.flashcards.length - 1));
  }, [data.flashcards.length, index]);

  const addCard = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!front.trim() || !back.trim() || storageError) return;
    const card: Flashcard = {
      id: makeId(),
      front: front.trim(),
      back: back.trim(),
      reviewCount: 0,
    };
    setData((currentData) => ({ ...currentData, flashcards: [...currentData.flashcards, card] }));
    setFront('');
    setBack('');
    setIndex(data.flashcards.length);
    setRevealed(false);
    setAnswer('');
    setFeedback(null);
  };

  const move = (offset: number): void => {
    if (!data.flashcards.length) return;
    setIndex(
      (currentIndex) => (currentIndex + offset + data.flashcards.length) % data.flashcards.length,
    );
    setRevealed(false);
    setAnswer('');
    setFeedback(null);
  };

  const checkAnswer = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!current) return;
    const normalize = (value: string): string =>
      value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
    const correct = normalize(answer) === normalize(current.back);
    setFeedback(correct ? 'Correct.' : 'Not quite. Review the answer, then try again.');
    if (correct) {
      setData((currentData) => ({
        ...currentData,
        flashcards: currentData.flashcards.map((card) =>
          card.id === current.id ? { ...card, reviewCount: card.reviewCount + 1 } : card,
        ),
      }));
    }
  };

  const deleteCard = (card: Flashcard): void => {
    setData((currentData) => ({
      ...currentData,
      flashcards: currentData.flashcards.filter((item) => item.id !== card.id),
    }));
    setRevealed(false);
    setAnswer('');
    setFeedback(null);
  };

  return (
    <div className="tools-column flashcard-layout">
      <form className="tool-form flashcard-form" onSubmit={addCard}>
        <h3 className="h2">Make a quick card</h3>
        <label>
          Front · question or concept
          <textarea
            className="in"
            rows={2}
            maxLength={500}
            required
            value={front}
            onChange={(event) => setFront(event.currentTarget.value)}
          />
        </label>
        <label>
          Back · answer or explanation
          <textarea
            className="in"
            rows={2}
            maxLength={1_000}
            required
            value={back}
            onChange={(event) => setBack(event.currentTarget.value)}
          />
        </label>
        <button className="bt sm pr" type="submit" disabled={Boolean(storageError)}>
          Add card
        </button>
        {lessonHasQuiz && (
          <button className="bt sm" type="button" onClick={() => onOpenLessonTab('quiz')}>
            Open lesson quiz
          </button>
        )}
      </form>
      <section className="flashcard-study" aria-label="Study cards">
        <div className="r">
          <strong>Quick review</strong>
          <span className="sp" />
          {current && (
            <span className="tag">
              {index + 1} of {data.flashcards.length}
            </span>
          )}
        </div>
        {!current ? (
          <p className="mu">Add at least one card to begin a review.</p>
        ) : (
          <>
            <div className="flashcard-face">
              <span className="lbl">{revealed ? 'Answer' : 'Question'}</span>
              <p>{revealed ? current.back : current.front}</p>
              <button
                className="bt sm"
                type="button"
                onClick={() => setRevealed((value) => !value)}
              >
                {revealed ? 'Show question' : 'Flip card'}
              </button>
            </div>
            <form className="flashcard-answer" onSubmit={checkAnswer}>
              <label>
                Quick quiz · type the answer
                <input
                  className="in"
                  value={answer}
                  onChange={(event) => setAnswer(event.currentTarget.value)}
                />
              </label>
              <button className="bt sm pr" type="submit" disabled={!answer.trim()}>
                Check answer
              </button>
            </form>
            {feedback && (
              <p className={`sm${feedback === 'Correct.' ? ' ok' : ' er'}`} role="status">
                {feedback}
              </p>
            )}
            <div className="r">
              <span className="sm mu">Correct reviews: {current.reviewCount}</span>
              <span className="sp" />
              <button className="bt sm" type="button" onClick={() => move(-1)}>
                Previous
              </button>
              <button className="bt sm" type="button" onClick={() => move(1)}>
                Next
              </button>
              <button className="bt sm" type="button" onClick={() => deleteCard(current)}>
                Delete card
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

const ProgressPanel = ({ workspace }: { workspace: LessonWorkspaceModel }) => {
  const passedById = useMemo(
    () => new Map(workspace.lessonProgress.map((entry) => [entry.lessonId, entry.passed])),
    [workspace.lessonProgress],
  );
  const passedCount = workspace.lessonProgress.filter((entry) => entry.passed).length;
  const coursePercent =
    workspace.catalog.length > 0 ? Math.round((passedCount / workspace.catalog.length) * 100) : 0;
  const completedThroughWeek = (week: number): boolean => {
    const requiredLessons = workspace.catalog.filter((lesson) => lesson.week <= week);
    return (
      requiredLessons.length > 0 &&
      requiredLessons.every((lesson) => passedById.get(lesson.id) === true)
    );
  };
  const currentLevel = levelMilestones
    .filter((milestone) => completedThroughWeek(milestone.throughWeek))
    .at(-1);
  const nextLevel = levelMilestones.find(
    (milestone) => !completedThroughWeek(milestone.throughWeek),
  );

  return (
    <div className="tools-column">
      {workspace.lessonProgressError && (
        <div className="sm er" role="alert">
          <p>{workspace.lessonProgressError}</p>
          <button className="bt sm" type="button" onClick={workspace.refreshLessonProgress}>
            Retry progress
          </button>
        </div>
      )}
      {workspace.catalog.length === 0 || workspace.lessonProgressError ? (
        <p className="mu">Course progress is unavailable until lesson scores can be loaded.</p>
      ) : (
        <>
          <div className="progress-summary">
            <div>
              <span className="lbl">Course progress</span>
              <strong>
                {passedCount} / {workspace.catalog.length} passed
              </strong>
            </div>
            <div>
              <span className="lbl">Current level</span>
              <strong>
                {currentLevel
                  ? `${currentLevel.level} · ${currentLevel.title}`
                  : 'No level unlocked yet'}
              </strong>
            </div>
            <span className="tag ac">{coursePercent}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Course progress"
            aria-valuenow={coursePercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${coursePercent}%` }} />
          </div>
          {nextLevel && (
            <p className="sm mu">
              Next: Level {nextLevel.level} {nextLevel.title} — {nextLevel.description}
            </p>
          )}
          <div className="level-list" aria-label="Progression levels">
            {levelMilestones.map((milestone) => {
              const unlocked = completedThroughWeek(milestone.throughWeek);
              const current = currentLevel?.level === milestone.level;
              return (
                <div className={`level-row${current ? ' current' : ''}`} key={milestone.level}>
                  <span className={`tag${unlocked ? ' ok' : ''}`}>
                    {milestone.level} · {milestone.title}
                  </span>
                  <span className="sm">{milestone.description}</span>
                  <span className={`sm${unlocked ? ' ok' : ' mu'}`}>
                    {unlocked ? 'Unlocked' : `Pass through Week ${milestone.throughWeek}`}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="sm mu">
            Levels use passed lesson scores as progress evidence. External launch or portfolio
            evidence is not tracked by this dashboard.
          </p>
        </>
      )}
    </div>
  );
};
