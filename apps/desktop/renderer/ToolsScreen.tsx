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
import { ToolsMenu } from './ToolsMenu.js';
import { TOOLS_DATA_CHANGED_EVENT } from './QuickActions.js';
import {
  COURSE_TOOL_TABS,
  isCourseResourceUnlocked,
  type ToolTabId,
} from './course-resource-unlocks.js';
import { emptyToolsData, readToolsData, TOOL_STORAGE_KEY, writeToolsData } from './tool-storage.js';
import './tools-screen.css';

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
      className={`view${activeTab !== null ? ' tools-fit' : ''}`}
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
          <ToolsMenu
            workspace={workspace}
            data={data}
            onOpen={(tab) => (tab === 'spec-pack' ? onOpenSpecPack() : chooseTab(tab))}
          />
        )}
        {activeTool && (
          <section className="pn tools-panel full" aria-label={activeTool.label}>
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
