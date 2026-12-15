import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import type { LessonTabId } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { CheckpointPanel } from './CheckpointPanel.js';
import { NotebookPanel } from './NotebookPanel.js';
import { PromptNotepad } from './PromptNotepad.js';
import { SecretsScanner } from './SecretsScanner.js';
import { TOOLS_DATA_CHANGED_EVENT } from './QuickActions.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  type ToolTabId,
} from './course-resource-unlocks.js';
import {
  emptyToolsData,
  readToolsData,
  TOOL_STORAGE_KEY,
  writeToolsData,
  type Flashcard,
  type GraveyardFeature,
  type RetirementChoice,
  type ToolsData,
} from './tool-storage.js';
import './tools-screen.css';

/** One line on what each tool is for, shown beside its content or lock state. */
const TOOL_DESCRIPTIONS: Record<ToolTabId, string> = {
  checkpoints: 'Save known-good states of your lesson work and compare or restore them later.',
  notepad: 'Draft prompts before sending them, with a done checklist for each one.',
  graveyard: 'Plan the removal of retired builds and features so they stop costing you.',
  'spec-pack': 'Explore the work areas. Each one opens after you pass the lesson that teaches it.',
  secrets: 'Scan text locally for keys and secrets before it goes into an AI prompt or a commit.',
  notes: 'Keep research logs, review exercises and any other notes, separate from lessons.',
  flashcards: 'Turn key terms and quiz facts into cards you can review.',
};

const makeId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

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
  // null shows every tool; choosing one opens it on its own page with a way back.
  const [activeTab, setActiveTab] = useState<ToolTabId | null>(initialTab ?? null);
  const [storageError, setStorageError] = useState(stored.error);

  useEffect(() => {
    if (stored.error || storageError) return;
    const error = writeToolsData(data);
    if (error) setStorageError(error);
  }, [data, storageError, stored.error]);

  useEffect(() => {
    if (initialTab !== undefined) setActiveTab(initialTab);
  }, [initialTab]);

  // A quick action (the + button) saved a note or prompt: pick it up.
  useEffect(() => {
    const reload = (): void => {
      const latest = readToolsData();
      if (!latest.error) setData(latest.data);
    };
    window.addEventListener(TOOLS_DATA_CHANGED_EVENT, reload);
    return () => window.removeEventListener(TOOLS_DATA_CHANGED_EVENT, reload);
  }, []);

  const recoverStorage = (): void => {
    try {
      window.localStorage.removeItem(TOOL_STORAGE_KEY);
      setData(emptyToolsData());
      setStorageError(null);
    } catch {
      setStorageError('Saved tool data could not be cleared.');
    }
  };

  const chooseTab = (tab: ToolTabId | null): void => {
    setActiveTab(tab);
    document.getElementById('v-cross')?.scrollIntoView?.({ block: 'start' });
  };
  const activeTool = COURSE_TOOL_TABS.find((tab) => tab.id === activeTab);
  const activeToolUnlocked =
    activeTool !== undefined &&
    isCourseResourceUnlocked(workspace.lessonProgress, workspace.catalog, activeTool.unlock);

  return (
    <section
      className={`view${activeTab === 'notes' ? ' tools-fit' : ''}`}
      id="v-cross"
      aria-label="Cross-cutting tools"
    >
      {activeTool ? (
        <header className="hd tools-open-head">
          <button className="bt sm" type="button" onClick={() => chooseTab(null)}>
            ← All tools
          </button>
          <h1 className="h1">{activeTool.label}</h1>
        </header>
      ) : (
        <header className="hd">
          <span className="lbl">Your working kit</span>
          <h1 className="h1">Tools</h1>
        </header>
      )}
      <div className="tools-screen-body">
        {storageError && (
          <p className="sm er tools-storage-error" role="alert">
            {storageError}
            <button className="bt sm" type="button" onClick={recoverStorage}>
              Clear saved tool data
            </button>
          </p>
        )}
        {!activeTool && (
          <nav className="tools-tabs" aria-label="Tools">
            {COURSE_TOOL_TABS.map((tab) => {
              const unlocked = isCourseResourceUnlocked(
                workspace.lessonProgress,
                workspace.catalog,
                tab.unlock,
              );
              return (
                <button
                  key={tab.id}
                  className={`tools-tab tools-card${unlocked ? '' : ' locked'}`}
                  type="button"
                  aria-label={
                    unlocked ? tab.label : `${tab.label}, locked until its lesson is passed`
                  }
                  onClick={() => (tab.id === 'spec-pack' ? onOpenSpecPack() : chooseTab(tab.id))}
                >
                  <span className="tools-card-head">
                    <span className="tools-card-name">{tab.label}</span>
                    <span className={`tag${unlocked ? ' ok' : ' lock'}`}>
                      {unlocked ? 'Open' : 'Locked'}
                    </span>
                  </span>
                  <span className="tools-card-desc">{TOOL_DESCRIPTIONS[tab.id]}</span>
                  <span className="tools-card-unlock">
                    {tab.unlock === null
                      ? 'Always available'
                      : unlocked
                        ? `Unlocked after Week ${tab.unlock.week} · Day ${tab.unlock.day}`
                        : `Unlocks after Week ${tab.unlock.week} · Day ${tab.unlock.day}`}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
        {activeTool && (
          <section className="pn tools-panel full" aria-label={activeTool.label}>
            <div className="ph">
              <span className="mu sm">{TOOL_DESCRIPTIONS[activeTool.id]}</span>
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
              {activeTab === 'notes' && (
                <span className="tag ac">
                  {data.notebook.length} {data.notebook.length === 1 ? 'note' : 'notes'}
                </span>
              )}
              {activeTab === 'secrets' && <span className="tag">Local scan</span>}
            </div>
            <div className="pb tools-panel-body">
              {!activeToolUnlocked && activeTool.unlock ? (
                <div className="tools-locked">
                  <CourseResourceLock
                    title={activeTool.label}
                    target={activeTool.unlock}
                    catalog={workspace.catalog}
                    onOpenLesson={onOpenLesson}
                    compact
                  />
                </div>
              ) : (
                <>
                  {activeTab === 'checkpoints' && (
                    <CheckpointPanel
                      workspace={workspace}
                      onOpenWorkspace={onOpenWorkspace}
                      data={data}
                      setData={setData}
                      storageError={storageError}
                    />
                  )}
                  {activeTab === 'notepad' && (
                    <PromptNotepad
                      data={data}
                      setData={setData}
                      checkpoints={workspace.checkpoints}
                      storageError={storageError}
                      makeId={makeId}
                    />
                  )}
                  {activeTab === 'graveyard' && (
                    <BuildGraveyard data={data} setData={setData} storageError={storageError} />
                  )}
                  {activeTab === 'secrets' && <SecretsScanner />}
                  {activeTab === 'notes' && (
                    <NotebookPanel
                      data={data}
                      setData={setData}
                      storageError={storageError}
                      makeId={makeId}
                      lessonTitle={
                        workspace.lesson
                          ? `Week ${workspace.lesson.week} · Day ${workspace.lesson.day}`
                          : null
                      }
                      onOpenLessonNotes={() => onOpenLessonTab('notes')}
                    />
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
                </>
              )}
            </div>
          </section>
        )}
      </div>
    </section>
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
