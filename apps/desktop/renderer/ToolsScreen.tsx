import { useEffect, useState } from 'react';
import type { LessonTabId } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { BuildGraveyard } from './BuildGraveyard.js';
import { CheckpointPanel } from './CheckpointPanel.js';
import { FlashcardDeck } from './FlashcardDeck.js';
import { NotebookPanel } from './NotebookPanel.js';
import { PromptNotepad } from './PromptNotepad.js';
import { SecretsScanner } from './SecretsScanner.js';
import { TOOLS_DATA_CHANGED_EVENT } from './QuickActions.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  type ToolTabId,
} from './course-resource-unlocks.js';
import { emptyToolsData, readToolsData, TOOL_STORAGE_KEY, writeToolsData } from './tool-storage.js';
import './tools-screen.css';

/** One line on what each tool is for, shown beside its content or lock state. */
const TOOL_DESCRIPTIONS: Record<ToolTabId, string> = {
  checkpoints:
    'Save your lesson work at a good moment, see what changed since, and go back safely.',
  notepad:
    'Write a prompt, judge the reply against its own checks, and improve it as a new version.',
  graveyard: 'Retire a feature for good: find every mention, remove it, and prove it is gone.',
  'spec-pack': 'Explore the work areas. Each one opens after you pass the lesson that teaches it.',
  secrets: 'Scan text locally for keys and secrets before it goes into an AI prompt or a commit.',
  notes: 'Keep research logs, review exercises and any other notes, separate from lessons.',
  flashcards: 'Remember what you learn: short reviews that come back just before you forget.',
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
                <span className="tag ac">
                  {data.prompts.length} {data.prompts.length === 1 ? 'prompt' : 'prompts'}
                </span>
              )}
              {activeTab === 'graveyard' && (
                <span className="tag ac">
                  {data.graveyard.length} {data.graveyard.length === 1 ? 'feature' : 'features'}{' '}
                  tracked
                </span>
              )}
              {activeTab === 'flashcards' && (
                <span className="tag ac">
                  {data.flashcards.length} {data.flashcards.length === 1 ? 'card' : 'cards'}
                </span>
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
                    <BuildGraveyard
                      data={data}
                      setData={setData}
                      storageError={storageError}
                      makeId={makeId}
                    />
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
                    <FlashcardDeck
                      data={data}
                      setData={setData}
                      storageError={storageError}
                      makeId={makeId}
                      lesson={workspace.lesson}
                      quizAnswers={workspace.playerState?.quizAnswers}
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
