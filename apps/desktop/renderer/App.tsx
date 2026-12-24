import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from 'react';
import type { AiRole, LessonTabId, SpecPackToolId } from '@learn-to-vibe-code/shared';
import { interviewAccess } from './final-interview.js';
import { FinalInterviewScreen } from './FinalInterviewScreen.js';
import { loadWeeklyTestPasses } from './weekly-test-storage.js';
import { VoiceScreen, type VoiceChatApi, type VoiceSize } from './VoiceChat.js';
import { useReviewWeek } from './useReviewWeek.js';
import { BeginnerIntro, introSeen, isNewLearner, SHOW_INTRO_EVENT } from './BeginnerIntro.js';
import { isUpdateLive, UpdateNotice, useUpdateStatus } from './UpdateNotice.js';
import { fetchAppVersion } from './app-version.js';
import {
  initialFrameState,
  shortcutAction,
  transitionFrame,
  type FrameState,
  type NavigationItem,
  type PaneName,
} from './frame-state.js';
import { SettingsScreen } from './SettingsScreen.js';
import { useAppearanceSettings } from './appearance-settings.js';
import { HomeScreen } from './HomeScreen.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import { initialKeyStatuses, type KeyStatusSummary } from './key-status.js';
import './lesson-player.css';
import { LessonBrief } from './LessonBrief.js';
import { LessonPlayer, type LessonPracticeTarget } from './LessonPlayer.js';
import { useLessonWorkspace, type LessonWorkspaceModel } from './useLessonWorkspace.js';
import {
  CurriculumScreen,
  curriculumPhases,
  formatScheduledWeeks,
  phaseScheduledWeeks,
  type CurriculumPhaseId,
} from './CurriculumScreen.js';
import { ToolsScreen } from './ToolsScreen.js';
import { SpecPackScreen } from './SpecPackScreen.js';
import { ResourcesScreen } from './ResourcesScreen.js';
import { QuickActions, QuickActionsButton } from './QuickActions.js';
import type { SpecPackApi } from './spec-pack-api.js';
import { ScorerScreen } from './ScorerScreen.js';
import type { ScorerTestApi } from './scorer-test.js';
import { TutorPanel } from './TutorPanel.js';
import { WeeklyTestScreen } from './WeeklyTestScreen.js';
import { WeekReviewScreen } from './WeekReviewScreen.js';
import { OPEN_WEEKLY_TEST_EVENT } from './WeeklyTestNotice.js';
import { noteLessonOpened, useWeeklyTests } from './weekly-test-session.js';
import type { TutorTestApi } from './tutor-test.js';
import { PaneDivider } from './PaneDivider.js';
import { useUiMemory } from './ui-memory.js';
import { getCourseUnlocksForLesson, type ToolTabId } from './course-resource-unlocks.js';
import { lessonPositionLabel } from './lesson-progress.js';

export type VersionStatus =
  { status: 'loading' } | { status: 'ready'; version: string } | { status: 'error' };

interface AppFrameProps {
  state: FrameState;
  version: VersionStatus;
  lessonWorkspace: LessonWorkspaceModel;
  settingsApi: SettingsScreenApi;
  scorerApi: ScorerTestApi;
  specPackApi: SpecPackApi;
  tutorApi: TutorTestApi;
  voiceApi?: VoiceChatApi;
  keyStatuses: Record<AiRole, KeyStatusSummary>;
  onSelectNavigation: (item: NavigationItem) => void;
  onTogglePane: (pane: PaneName, trigger: HTMLElement) => void;
  onToggleCommandPalette: (trigger: HTMLElement) => void;
  onDismissOverlay: () => void;
  onKeyStatusChange: (role: AiRole, status: KeyStatusSummary) => void;
  rootRef?: RefObject<HTMLDivElement | null>;
}

/** Where the course starts, and the tour ends. */
const FIRST_LESSON_ID = 'week-1-day-1';
const navigation: { item: NavigationItem; label: string; icon: NavigationIconItem }[] = [
  { item: 'home', label: 'Home', icon: 'home' },
  { item: 'workspace', label: 'Workspace', icon: 'workspace' },
  { item: 'curriculum', label: 'Course', icon: 'curriculum' },
  { item: 'tools', label: 'Tools', icon: 'tools' },
  { item: 'spec-pack', label: 'Spec Pack', icon: 'spec-pack' },
  { item: 'resources', label: 'Resources', icon: 'resources' },
  { item: 'interview', label: 'Final interview', icon: 'interview' },
  { item: 'settings', label: 'Settings', icon: 'settings' },
];

/** The weekly test has no menu entry: it opens from its week on the course map. */
type NavigationIconItem =
  Exclude<NavigationItem, 'weekly-test' | 'week-review'> | 'home' | 'lesson' | 'spec';

const railNavigation: {
  label: string;
  icon: NavigationIconItem;
  item: NavigationItem;
}[] = [
  { label: 'Home', icon: 'home', item: 'home' },
  { label: 'Course', icon: 'curriculum', item: 'curriculum' },
  { label: 'Lesson', icon: 'lesson', item: 'workspace' },
  { label: 'Tools', icon: 'tools', item: 'tools' },
  { label: 'Spec Pack', icon: 'spec', item: 'spec-pack' },
  { label: 'Resources', icon: 'resources', item: 'resources' },
  { label: 'Interview', icon: 'interview', item: 'interview' },
];

/** The side menu mirrors the app: where you learn, the course phases on the 22-week schedule, and the tools. */
const sideMenuGroups: {
  label: string;
  entries: {
    label: string;
    meta?: string;
    item: NavigationItem;
    phase?: CurriculumPhaseId;
  }[];
}[] = [
  {
    label: 'Learn',
    entries: [
      { label: 'Home', item: 'home' },
      { label: 'Course map', item: 'curriculum' },
      { label: 'Lesson workspace', item: 'workspace' },
      { label: 'Scorer result', item: 'scorer' },
    ],
  },
  {
    label: 'Course phases',
    entries: curriculumPhases.map((phase) => {
      const weeks = phaseScheduledWeeks(phase.weeks);
      return {
        label: `${phase.id} · ${phase.title}`,
        ...(weeks.length > 0 ? { meta: `Wk ${formatScheduledWeeks(weeks)}` } : {}),
        item: 'curriculum' as const,
        phase: phase.id,
      };
    }),
  },
  {
    label: 'Tools',
    entries: [
      { label: 'Tools', item: 'tools' },
      { label: 'Spec Pack', item: 'spec-pack' },
      { label: 'Resources', item: 'resources' },
      { label: 'Final interview', item: 'interview' },
    ],
  },
];

const NavigationIcon = ({ item }: { item: NavigationIconItem }) => {
  if (item === 'settings') {
    return <span className="settings-menu-icon" aria-hidden="true" />;
  }

  const paths: Record<Exclude<NavigationIconItem, 'settings'>, string> = {
    workspace: 'M3 11l9-8 9 8M5 10v10h14V10',
    curriculum: 'M4 6h16M4 12h16M4 18h10',
    tools: 'M6 3h9l4 4v14H6zM14 3v5h5',
    scorer: 'M6 3h9l4 4v14H6zM14 3v5h5',
    home: 'M3 11l9-8 9 8M5 10v10h14V10',
    lesson: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v16.5M8 7h8M8 11h8',
    spec: 'M12 3 21 8v8l-9 5-9-5V8zM12 12 3 8M12 12l9-4M12 12v9',
    interview:
      'M5 7.5h14A1.5 1.5 0 0 1 20.5 9v9.5A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 5 7.5zM8.5 7.5V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5v2M3.5 13h17M12 11.8v2.4',
    resources: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    'spec-pack': 'M12 3 21 8v8l-9 5-9-5V8zM12 12 3 8M12 12l9-4M12 12v9',
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[item]} />
    </svg>
  );
};

const PaneToggle = ({
  pane,
  expanded,
  onToggle,
}: {
  pane: PaneName;
  expanded: boolean;
  onToggle: (pane: PaneName, trigger: HTMLElement) => void;
}) => (
  <button
    type="button"
    className="bt"
    aria-label={`${expanded ? 'Hide' : 'Show'} ${pane === 'brief' ? 'Brief' : 'Tutor'} pane`}
    aria-expanded={expanded}
    aria-controls={`${pane}-panel`}
    onClick={(event) => onToggle(pane, event.currentTarget)}
  >
    {pane === 'brief' ? 'Brief' : 'Tutor'}
    <span className="kb" aria-hidden="true">
      {pane === 'brief' ? 'Ctrl B' : 'Ctrl J'}
    </span>
  </button>
);

const StatusChip = ({ role, status }: { role: 'Tutor' | 'Scorer'; status: KeyStatusSummary }) => (
  <span className={`tag topchip${status.tone ? ` ${status.tone}` : ''}`}>
    <span className={`dot${status.tone ? ` ${status.tone}` : ''}`} aria-hidden="true" />
    {role} {status.label}
  </span>
);

interface PaletteEntry {
  group: 'Screens' | 'Actions';
  label: string;
  shortcut?: string;
  run: () => void;
}

const CommandPalette = ({
  activeNavigation,
  onSelectNavigation,
  onTogglePane,
  onDismiss,
}: {
  activeNavigation: NavigationItem;
  onSelectNavigation: (item: NavigationItem) => void;
  onTogglePane: (pane: PaneName, trigger: HTMLElement) => void;
  onDismiss: () => void;
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const entries: PaletteEntry[] = [
    ...navigation.map((entry) => ({
      group: 'Screens' as const,
      label: entry.label,
      run: () => onSelectNavigation(entry.item),
    })),
    {
      group: 'Screens',
      label: 'Scorer result',
      run: () => onSelectNavigation('scorer'),
    },
    ...(activeNavigation === 'workspace'
      ? [
          {
            group: 'Actions' as const,
            label: 'Toggle Brief pane',
            shortcut: 'Ctrl B',
            run: () => {
              const trigger = document.getElementById('palBtn');
              if (trigger) onTogglePane('brief', trigger);
            },
          },
          {
            group: 'Actions' as const,
            label: 'Toggle Tutor pane',
            shortcut: 'Ctrl J',
            run: () => {
              const trigger = document.getElementById('palBtn');
              if (trigger) onTogglePane('tutor', trigger);
            },
          },
        ]
      : []),
  ];
  const filteredEntries = entries.filter((entry) =>
    entry.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => setSelectedIndex(0), [query]);

  const runSelected = (): void => {
    const entry = filteredEntries[selectedIndex];
    if (entry) {
      entry.run();
      if (entry.group === 'Screens') onDismiss();
    }
  };

  const groups = Array.from(new Set(filteredEntries.map((entry) => entry.group)));
  let visibleIndex = -1;

  return (
    <div
      id="pal"
      className="on"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div className="palbox" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          id="palIn"
          className="in"
          type="search"
          value={query}
          placeholder="Search screens and tools"
          aria-label="Search screens and tools"
          aria-controls="palList"
          onChange={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              onDismiss();
            } else if (event.key === 'ArrowDown' && filteredEntries.length > 0) {
              event.preventDefault();
              setSelectedIndex((index) => (index + 1) % filteredEntries.length);
            } else if (event.key === 'ArrowUp' && filteredEntries.length > 0) {
              event.preventDefault();
              setSelectedIndex(
                (index) => (index - 1 + filteredEntries.length) % filteredEntries.length,
              );
            } else if (event.key === 'Enter') {
              event.preventDefault();
              runSelected();
            }
          }}
        />
        <div id="palList" role="listbox" aria-label="Screens and actions">
          {groups.length === 0 ? (
            <p className="mu sm" role="status">
              No matching screens or actions.
            </p>
          ) : (
            groups.map((group) => (
              <div key={group}>
                <div className="pg">{group}</div>
                {filteredEntries
                  .filter((entry) => entry.group === group)
                  .map((entry) => {
                    visibleIndex += 1;
                    const index = visibleIndex;
                    const selected = index === selectedIndex;
                    return (
                      <button
                        key={`${entry.group}-${entry.label}`}
                        type="button"
                        className={`pi${selected ? ' sel' : ''}`}
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => {
                          entry.run();
                          if (entry.group === 'Screens') onDismiss();
                        }}
                      >
                        <span className="sp">{entry.label}</span>
                        {entry.shortcut && <span className="kb">{entry.shortcut}</span>}
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const AppFrame = ({
  state,
  version,
  lessonWorkspace,
  settingsApi,
  scorerApi,
  specPackApi,
  tutorApi,
  voiceApi,
  keyStatuses,
  onSelectNavigation,
  onTogglePane,
  onToggleCommandPalette,
  onDismissOverlay,
  onKeyStatusChange,
  rootRef,
}: AppFrameProps) => {
  const memory = useUiMemory();
  const appearance = useAppearanceSettings();
  const [screenAnnouncement, setScreenAnnouncement] = useState('');
  const [unlockNotice, setUnlockNotice] = useState<{
    lessonTitle: string;
    resources: string[];
  } | null>(null);
  const previousPassedLessons = useRef<Set<string> | null>(null);
  const [sideWide, setSideWide] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [voiceSize, setVoiceSize] = useState<VoiceSize>('full');
  const voiceToggle = useRef<HTMLButtonElement>(null);
  const [requestedToolTab, setRequestedToolTab] = useState<ToolTabId | undefined>();
  const [specPackFocus, setSpecPackFocus] = useState<
    { toolId: SpecPackToolId; request: number; practice?: LessonPracticeTarget } | undefined
  >();
  const [testWeek, setTestWeek] = useState(1);
  const [mapWeek, setMapWeek] = useState<number | null>(null);
  const testRunning = useWeeklyTests().current !== null;
  const previousNavigation = useRef(state.activeNavigation);
  const curriculumPhase = memory.memory.curriculumPhase;
  const selectedNavigation = navigation.find((entry) => entry.item === state.activeNavigation);
  const title =
    selectedNavigation?.label ??
    (state.activeNavigation === 'scorer'
      ? 'Scorer result'
      : state.activeNavigation === 'weekly-test'
        ? `Week ${testWeek} test`
        : state.activeNavigation === 'week-review'
          ? `Week ${testWeek} review`
          : 'Workspace');
  const selectedIsHome = state.activeNavigation === 'home';
  const selectedIsWorkspace = state.activeNavigation === 'workspace';
  const selectedIsSettings = state.activeNavigation === 'settings';
  const { status: updateStatus } = useUpdateStatus(settingsApi);
  const updateLive = isUpdateLive(updateStatus);
  const settingsLabel = updateLive ? 'Settings, a new version is available' : 'Settings';
  const selectedIsTools = state.activeNavigation === 'tools';
  const selectedIsScorer = state.activeNavigation === 'scorer';
  const selectedIsSpecPack = state.activeNavigation === 'spec-pack';
  const modalPane = selectedIsWorkspace && state.narrow ? state.openPane : null;
  const briefVisible =
    selectedIsWorkspace && (state.narrow ? state.openPane === 'brief' : state.briefVisible);
  const tutorVisible =
    selectedIsWorkspace && (state.narrow ? state.openPane === 'tutor' : state.tutorVisible);
  const voiceShown =
    voiceOpen && !testRunning && selectedIsWorkspace && (voiceSize === 'bar' || modalPane === null);
  const reviewWeek = useReviewWeek(lessonWorkspace.lesson, lessonWorkspace.catalog);
  const lessonPane = state.narrow ? (state.openPane ?? 'work') : 'work';

  useEffect(() => {
    document.body.classList.toggle('wide', sideWide);
    document.body.classList.toggle('menu', menuOpen);
    return () => {
      document.body.classList.remove('wide', 'menu');
    };
  }, [menuOpen, sideWide]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = appearance.preferences.theme;
    root.dataset.textSize = appearance.preferences.textSize;
    root.dataset.reducedMotion = String(appearance.preferences.reduceMotion);
  }, [appearance.preferences]);

  useEffect(() => {
    if (!appearance.preferences.announceScreenChanges) {
      setScreenAnnouncement('');
      return;
    }

    setScreenAnnouncement(
      state.activeNavigation === 'workspace' && lessonWorkspace.lesson !== null
        ? `Lesson workspace: ${lessonWorkspace.lesson.title}`
        : `${title} screen`,
    );
  }, [
    appearance.preferences.announceScreenChanges,
    lessonWorkspace.lesson?.title,
    state.activeNavigation,
    title,
  ]);

  useEffect(() => {
    const previous = previousNavigation.current;
    previousNavigation.current = state.activeNavigation;
    if (previous === 'spec-pack' && state.activeNavigation !== 'spec-pack') {
      lessonWorkspace.refreshLessonProgress();
    }
  }, [lessonWorkspace.refreshLessonProgress, state.activeNavigation]);

  // A new learner, with nothing handed in yet, sees the tour once. Settings can show it again.
  const noProgressYet =
    lessonWorkspace.lessonProgressStatus === 'ready' &&
    isNewLearner(lessonWorkspace.lessonProgress);
  useEffect(() => {
    if (noProgressYet && !introSeen()) setIntroOpen(true);
  }, [noProgressYet]);
  useEffect(() => {
    const show = (): void => setIntroOpen(true);
    window.addEventListener(SHOW_INTRO_EVENT, show);
    return () => window.removeEventListener(SHOW_INTRO_EVENT, show);
  }, []);

  useEffect(() => {
    if (lessonWorkspace.lessonProgressStatus !== 'ready') return;
    const passedLessons = new Set(
      lessonWorkspace.lessonProgress.filter((entry) => entry.passed).map((entry) => entry.lessonId),
    );
    const previous = previousPassedLessons.current;
    previousPassedLessons.current = passedLessons;
    if (previous === null) return;
    const newlyPassed = [...passedLessons].find((lessonId) => !previous.has(lessonId));
    if (newlyPassed === undefined) return;

    const lesson = lessonWorkspace.catalog.find((entry) => entry.id === newlyPassed);
    if (!lesson) return;
    const orderedCatalog = [...lessonWorkspace.catalog].sort(
      (left, right) => left.week - right.week || left.day - right.day,
    );
    const lessonIndex = orderedCatalog.findIndex((entry) => entry.id === newlyPassed);
    const nextLesson = orderedCatalog[lessonIndex + 1];
    const resources = getCourseUnlocksForLesson(newlyPassed, lessonWorkspace.catalog);
    if (nextLesson) resources.unshift(`Course · ${nextLesson.title}`);
    setUnlockNotice({ lessonTitle: lesson.title, resources });
  }, [
    lessonWorkspace.catalog,
    lessonWorkspace.lessonProgress,
    lessonWorkspace.lessonProgressStatus,
  ]);

  useEffect(() => {
    if (!selectedIsWorkspace) setVoiceOpen(false);
  }, [selectedIsWorkspace]);

  useEffect(() => {
    if (!menuOpen) return;
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [menuOpen]);

  const hasUnlockNotice = unlockNotice !== null;
  useEffect(() => {
    if (!hasUnlockNotice) return;
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setUnlockNotice(null);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [hasUnlockNotice]);

  const selectNavigation = (item: NavigationItem, phase?: CurriculumPhaseId): void => {
    if (item !== 'tools') setRequestedToolTab(undefined);
    setMapWeek(null);
    setMenuOpen(false);
    if (item === 'curriculum' && phase !== undefined) memory.update({ curriculumPhase: phase });
    onSelectNavigation(item);
  };

  const openWeeklyTest = (week: number): void => {
    setTestWeek(week);
    selectNavigation('weekly-test');
  };

  const openWeekReview = (week: number): void => {
    setTestWeek(week);
    selectNavigation('week-review');
  };

  // The Tutor and Lab Guide link back to the test that turned them off.
  useEffect(() => {
    const open = (event: Event): void => {
      setTestWeek((event as CustomEvent<number>).detail);
      onSelectNavigation('weekly-test');
    };
    window.addEventListener(OPEN_WEEKLY_TEST_EVENT, open);
    return () => window.removeEventListener(OPEN_WEEKLY_TEST_EVENT, open);
  }, [onSelectNavigation]);

  // After a failed test, opening one of the lessons it named unlocks the retake.
  const openLessonId = selectedIsWorkspace ? lessonWorkspace.lesson?.id : undefined;
  useEffect(() => {
    if (openLessonId) noteLessonOpened(openLessonId);
  }, [openLessonId]);

  const openCourseLesson = (lessonId: string): void => {
    void lessonWorkspace.selectLesson(lessonId).then((opened) => {
      if (opened) selectNavigation('workspace');
    });
  };

  const openSpecPackTool = (toolId: SpecPackToolId, practice?: LessonPracticeTarget): void => {
    setSpecPackFocus({ toolId, request: Date.now(), ...(practice ? { practice } : {}) });
    selectNavigation('spec-pack');
  };

  // Back from a lab's lesson practice: the lesson reopens where it was left, with fresh
  // Spec Pack results for its practice items.
  const returnToLesson = (lessonId: string): void => {
    lessonWorkspace.refreshLessonProgress();
    openCourseLesson(lessonId);
  };

  const openTools = (tab?: ToolTabId): void => {
    setRequestedToolTab(tab);
    selectNavigation('tools');
  };

  const openWorkspaceAt = (tab?: LessonTabId): void => {
    const playerState = lessonWorkspace.playerState;
    if (
      tab &&
      playerState &&
      lessonWorkspace.lesson &&
      playerState.activeLessonId === lessonWorkspace.lesson.id
    ) {
      lessonWorkspace.updatePlayerState({ ...playerState, activeTab: tab });
    }
    selectNavigation('workspace');
  };

  return (
    <div
      className="app"
      id="shell"
      ref={rootRef}
      data-theme={appearance.preferences.theme}
      data-text-size={appearance.preferences.textSize}
      data-reduced-motion={appearance.preferences.reduceMotion}
    >
      <header className="top" inert={modalPane !== null || state.commandPaletteOpen}>
        <button
          className="ri menubtn"
          id="menuBtn"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-controls="side"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <b className="ac" aria-hidden="true">
          ▌
        </b>
        <b>Learn to Vibe Code</b>
        <span className="bc">
          <span>/</span>
          <span>{title}</span>
        </span>
        <span className="sp" />
        <StatusChip role="Tutor" status={keyStatuses.tutor} />
        <StatusChip role="Scorer" status={keyStatuses.scorer} />
        <button
          className="bt"
          id="palBtn"
          type="button"
          aria-label="Search screens and tools"
          aria-haspopup="dialog"
          aria-expanded={state.commandPaletteOpen}
          onClick={(event) => onToggleCommandPalette(event.currentTarget)}
        >
          Search <span className="lg">screens and tools</span> <span className="kb">Ctrl K</span>
        </button>
        {selectedIsWorkspace && (
          <div className="r">
            <PaneToggle pane="brief" expanded={briefVisible} onToggle={onTogglePane} />
            <PaneToggle pane="tutor" expanded={tutorVisible} onToggle={onTogglePane} />
            {voiceApi && lessonWorkspace.lesson && (
              <button
                ref={voiceToggle}
                className={`bt voice-toggle${voiceShown ? ' on' : ''}`}
                type="button"
                aria-pressed={voiceShown}
                disabled={testRunning}
                title={testRunning ? 'Off while a weekly test is in progress' : undefined}
                onClick={() => setVoiceOpen(!voiceShown)}
              >
                <i aria-hidden="true" />
                Talk to Tutor
              </button>
            )}
          </div>
        )}
      </header>

      <div className="mid">
        <aside
          id="side"
          aria-label="Side menu"
          inert={modalPane !== null || state.commandPaletteOpen}
        >
          <nav id="rail" aria-label="Main sections">
            {railNavigation.map((entry) => (
              <button
                key={entry.label}
                className={`rb${entry.item === state.activeNavigation ? ' on' : ''}`}
                type="button"
                data-go={entry.item}
                aria-label={entry.label}
                aria-current={entry.item === state.activeNavigation ? 'page' : undefined}
                title={entry.label}
                onClick={() => selectNavigation(entry.item)}
              >
                <NavigationIcon item={entry.icon} />
              </button>
            ))}
            <span className="sp" />
            <QuickActionsButton variant="rail" />
            <button
              className="rb"
              id="railExpand"
              type="button"
              aria-label="Show all screens"
              title="Show all screens"
              aria-expanded={sideWide}
              aria-controls="sideNav"
              onClick={() => setSideWide(true)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
            </button>
            <button
              className={`rb${selectedIsSettings ? ' on' : ''}`}
              type="button"
              data-go="settings"
              aria-label={settingsLabel}
              aria-current={selectedIsSettings ? 'page' : undefined}
              title={settingsLabel}
              onClick={() => selectNavigation('settings')}
            >
              <NavigationIcon item="settings" />
              {updateLive && <i className="update-dot" aria-hidden="true" />}
            </button>
          </nav>
          <div className="sh">
            <button
              className="bt btcollapse"
              type="button"
              aria-label="Collapse menu to icons"
              onClick={() => setSideWide(false)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
              <span className="mu">Collapse to icons</span>
            </button>
            <button
              className="bt"
              type="button"
              id="sideSearch"
              onClick={(event) => onToggleCommandPalette(event.currentTarget)}
            >
              <span className="mu">Jump to…</span>
              <span className="kb">Ctrl K</span>
            </button>
          </div>
          <nav id="sideNav" aria-label="All screens">
            {sideMenuGroups.flatMap((group) => [
              <div className="sg" key={group.label}>
                {group.label}
              </div>,
              ...group.entries.map((entry) => {
                const active =
                  entry.item === state.activeNavigation &&
                  (entry.item !== 'curriculum' || (entry.phase ?? null) === curriculumPhase);
                return (
                  <button
                    key={entry.label}
                    className={`sl${active ? ' on' : ''}`}
                    type="button"
                    data-go={entry.item}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => selectNavigation(entry.item, entry.phase)}
                  >
                    <span className="sp">{entry.label}</span>
                    {entry.meta && <span className="mu sm">{entry.meta}</span>}
                  </button>
                );
              }),
            ])}
          </nav>
          <div className="sf">
            <QuickActionsButton variant="side" />
            <button
              className="sl"
              type="button"
              data-go="settings"
              aria-label={settingsLabel}
              onClick={() => selectNavigation('settings')}
            >
              <NavigationIcon item="settings" />
              Settings
              {updateLive && <i className="update-dot" aria-hidden="true" />}
            </button>
          </div>
        </aside>
        <div id="scrim" aria-hidden="true" onClick={() => setMenuOpen(false)} />
        <BeginnerIntro
          open={introOpen}
          keyReady={keyStatuses.tutor.tone === 'ok' && keyStatuses.scorer.tone === 'ok'}
          onClose={() => setIntroOpen(false)}
          onStartLesson={() => openCourseLesson(FIRST_LESSON_ID)}
          onAddKey={() => selectNavigation('settings')}
        />
        <main
          id="stage"
          className={selectedIsWorkspace ? 'workspace-stage' : undefined}
          aria-label={`${title} screen`}
          inert={modalPane !== null || state.commandPaletteOpen}
        >
          {unlockNotice && (
            <section className="pn course-unlock-notice" aria-label="Course resources unlocked">
              <div className="pb">
                <p className="course-unlock-copy" role="status" aria-live="polite">
                  <strong>Congratulations!</strong> You passed {unlockNotice.lessonTitle}.
                  {unlockNotice.resources.length > 0
                    ? ` Unlocked: ${unlockNotice.resources.join(', ')}.`
                    : ' Your course progress is saved.'}
                </p>
                <div className="course-unlock-actions">
                  <button className="bt sm" type="button" onClick={() => selectNavigation('tools')}>
                    Open Tools
                  </button>
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => selectNavigation('spec-pack')}
                  >
                    Open Spec Pack
                  </button>
                  <button
                    className="bt sm"
                    type="button"
                    aria-label="Dismiss lesson unlock message"
                    onClick={() => setUnlockNotice(null)}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </section>
          )}
          {selectedIsHome ? (
            <HomeScreen
              workspace={lessonWorkspace}
              onOpenWorkspace={() => selectNavigation('workspace')}
              onOpenCurriculum={() => selectNavigation('curriculum')}
              onOpenTool={(tab) => openTools(tab)}
              onOpenLesson={openCourseLesson}
            />
          ) : selectedIsWorkspace ? (
            <section className="view" id="v-home" aria-label="Workspace">
              {voiceApi && lessonWorkspace.lesson && (
                <VoiceScreen
                  key={lessonWorkspace.lesson.id}
                  open={voiceShown}
                  size={voiceSize}
                  onResize={setVoiceSize}
                  api={voiceApi}
                  tutorApi={tutorApi}
                  lesson={lessonWorkspace.lesson}
                  weekLessons={reviewWeek}
                  onCopyToNotes={(note) => {
                    const { playerState, updatePlayerState } = lessonWorkspace;
                    if (!playerState) return;
                    const notes = playerState.notes?.trimEnd();
                    updatePlayerState({
                      ...playerState,
                      notes: notes ? `${notes}\n\n${note}` : note,
                    });
                  }}
                  onClose={() => {
                    setVoiceOpen(false);
                    voiceToggle.current?.focus();
                  }}
                />
              )}
              <div
                className={`lesson bd${briefVisible ? '' : ' nobrief'}`}
                data-pane={lessonPane}
                inert={voiceShown && voiceSize === 'full'}
              >
                <aside
                  id="brief-panel"
                  className={`side nf${briefVisible ? '' : ' off'}${modalPane === 'brief' ? ' open' : ''}`}
                  role={modalPane === 'brief' ? 'dialog' : 'complementary'}
                  aria-label="Brief"
                  aria-modal={modalPane === 'brief' ? true : undefined}
                  aria-hidden={!briefVisible}
                >
                  <div className="ph">
                    <span>Brief</span>
                    <span className="kb">Ctrl B</span>
                    {modalPane === 'brief' && (
                      <button
                        className="bt sm"
                        type="button"
                        aria-label="Close Brief pane"
                        onClick={onDismissOverlay}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <div className="pb">
                    <LessonBrief workspace={lessonWorkspace} />
                  </div>
                </aside>
                {briefVisible && !state.narrow && <PaneDivider pane="brief" label="Brief" />}
                <main aria-label="Workspace" inert={modalPane !== null}>
                  <div className="panesw" role="tablist" aria-label="Workspace panes">
                    <button
                      className="bt"
                      type="button"
                      role="tab"
                      aria-selected={lessonPane === 'work'}
                      onClick={onDismissOverlay}
                    >
                      Work
                    </button>
                    <button
                      className="bt"
                      type="button"
                      role="tab"
                      aria-selected={lessonPane === 'brief'}
                      onClick={(event) => onTogglePane('brief', event.currentTarget)}
                    >
                      Brief
                    </button>
                    <button
                      className="bt"
                      type="button"
                      role="tab"
                      aria-selected={lessonPane === 'tutor'}
                      onClick={(event) => onTogglePane('tutor', event.currentTarget)}
                    >
                      Tutor
                    </button>
                  </div>
                  <section className="pn lesson-workspace-panel">
                    <LessonPlayer
                      workspace={lessonWorkspace}
                      onOpenSpecPackTool={openSpecPackTool}
                    />
                  </section>
                </main>
                {tutorVisible && !state.narrow && <PaneDivider pane="tutor" label="Tutor" />}
                <aside
                  id="tutor-panel"
                  className={`side nf${tutorVisible ? '' : ' off'}${modalPane === 'tutor' ? ' open' : ''}`}
                  role={modalPane === 'tutor' ? 'dialog' : 'complementary'}
                  aria-label="Tutor"
                  aria-modal={modalPane === 'tutor' ? true : undefined}
                  aria-hidden={!tutorVisible}
                >
                  <div className="ph">
                    <span className="r">
                      <span className="dot tu" aria-hidden="true" />
                      <span>Tutor</span>
                    </span>
                    <span className="sp" />
                    <span className="tag tu">Coach</span>
                    {modalPane === 'tutor' && (
                      <button
                        className="bt sm"
                        type="button"
                        aria-label="Close Tutor pane"
                        onClick={onDismissOverlay}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <TutorPanel
                    key={lessonWorkspace.lesson?.id ?? 'no-selected-lesson'}
                    api={tutorApi}
                    lesson={lessonWorkspace.lesson}
                  />
                </aside>
                {modalPane !== null && (
                  <button
                    className="pane-backdrop"
                    type="button"
                    aria-label={`Close ${modalPane === 'brief' ? 'Brief' : 'Tutor'} pane`}
                    onClick={onDismissOverlay}
                  />
                )}
              </div>
            </section>
          ) : selectedIsSettings ? (
            <section className="view" id="v-settings" aria-label="Settings">
              <SettingsScreen
                api={settingsApi}
                onKeyStatusChange={onKeyStatusChange}
                updateLive={updateLive}
              />
            </section>
          ) : selectedIsTools ? (
            <ToolsScreen
              workspace={lessonWorkspace}
              onOpenWorkspace={() => openWorkspaceAt()}
              onOpenLessonTab={openWorkspaceAt}
              onOpenSpecPack={() => selectNavigation('spec-pack')}
              onOpenLesson={openCourseLesson}
              {...(requestedToolTab === undefined ? {} : { initialTab: requestedToolTab })}
            />
          ) : selectedIsScorer ? (
            <section className="view" id="v-score" aria-label="Scorer result">
              <ScorerScreen api={scorerApi} />
            </section>
          ) : selectedIsSpecPack ? (
            <SpecPackScreen
              api={specPackApi}
              tutorApi={tutorApi}
              scorerApi={scorerApi}
              onCompleted={lessonWorkspace.refreshLessonProgress}
              catalog={lessonWorkspace.catalog}
              lessonProgress={lessonWorkspace.lessonProgress}
              onOpenLesson={openCourseLesson}
              onReturnToLesson={returnToLesson}
              {...(specPackFocus === undefined ? {} : { focusTool: specPackFocus })}
            />
          ) : state.activeNavigation === 'resources' ? (
            <ResourcesScreen />
          ) : state.activeNavigation === 'interview' && voiceApi ? (
            <FinalInterviewScreen
              voiceApi={voiceApi}
              tutorApi={tutorApi}
              scorerApi={scorerApi}
              catalog={lessonWorkspace.catalog}
              access={interviewAccess(
                lessonWorkspace.catalog,
                lessonWorkspace.lessonProgress,
                loadWeeklyTestPasses(),
              )}
              onOpenLesson={openCourseLesson}
            />
          ) : state.activeNavigation === 'weekly-test' ? (
            <WeeklyTestScreen
              key={testWeek}
              week={testWeek}
              catalog={lessonWorkspace.catalog}
              onBack={() => {
                selectNavigation('curriculum');
                setMapWeek(testWeek);
              }}
              onOpenLesson={openCourseLesson}
            />
          ) : state.activeNavigation === 'week-review' ? (
            <WeekReviewScreen
              key={testWeek}
              week={testWeek}
              catalog={lessonWorkspace.catalog}
              onBack={() => {
                selectNavigation('curriculum');
                setMapWeek(testWeek);
              }}
              onOpenTest={openWeeklyTest}
              onOpenLesson={openCourseLesson}
            />
          ) : (
            <CurriculumScreen
              workspace={lessonWorkspace}
              selectedPhase={curriculumPhase}
              focusWeek={mapWeek}
              onOpenReview={openWeekReview}
              onOpenTest={openWeeklyTest}
              onOpenWorkspace={() => selectNavigation('workspace')}
              onOpenSettings={() => selectNavigation('settings')}
            />
          )}
        </main>
      </div>

      <footer className="sbar" aria-label="Application status" inert={state.commandPaletteOpen}>
        {memory.error && (
          <span className="sm er" role="alert">
            {memory.error}
          </span>
        )}
        <span className="r">
          <span className="dot ok" aria-hidden="true" />
          All data stays on this PC
        </span>
        <span className="sp" />
        <UpdateNotice api={settingsApi} status={updateStatus} />
        {version.status === 'ready' ? (
          <span>Version {version.version}</span>
        ) : version.status === 'error' ? (
          <span role="alert">App version unavailable</span>
        ) : (
          <span role="status" aria-live="polite">
            Checking app version…
          </span>
        )}
      </footer>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {screenAnnouncement}
      </div>

      <nav id="bnav" aria-label="Quick navigation">
        {navigation.map((entry) => (
          <button
            key={entry.item}
            className={entry.item === state.activeNavigation ? 'on' : ''}
            type="button"
            data-go={entry.item}
            aria-current={entry.item === state.activeNavigation ? 'page' : undefined}
            aria-label={entry.label}
            title={entry.label}
            onClick={() => selectNavigation(entry.item)}
          >
            <NavigationIcon item={entry.icon} />
            {entry.label}
          </button>
        ))}
      </nav>
      {state.commandPaletteOpen && (
        <CommandPalette
          activeNavigation={state.activeNavigation}
          onSelectNavigation={selectNavigation}
          onTogglePane={onTogglePane}
          onDismiss={onDismissOverlay}
        />
      )}
      <QuickActions
        contextLabel={
          state.activeNavigation === 'workspace' && lessonWorkspace.lesson
            ? `${lessonPositionLabel(lessonWorkspace.lesson)}: ${lessonWorkspace.lesson.title}`
            : (selectedNavigation?.label ?? '')
        }
        lessonOpen={
          lessonWorkspace.lesson !== null &&
          lessonWorkspace.playerState?.activeLessonId === lessonWorkspace.lesson.id
        }
        onCreateCheckpoint={lessonWorkspace.createCheckpoint}
      />
    </div>
  );
};

export const App = () => {
  const lessonWorkspace = useLessonWorkspace();
  const [frameState, dispatch] = useReducer(transitionFrame, initialFrameState);
  const [version, setVersion] = useState<VersionStatus>({ status: 'loading' });
  const [keyStatuses, setKeyStatuses] = useState(initialKeyStatuses);
  const rootRef = useRef<HTMLDivElement>(null);
  const focusTrigger = useRef<HTMLElement | null>(null);
  const onKeyStatusChange = useCallback((role: AiRole, status: KeyStatusSummary): void => {
    setKeyStatuses((current) => {
      const previous = current[role];
      return previous.label === status.label && previous.tone === status.tone
        ? current
        : { ...current, [role]: status };
    });
  }, []);

  useEffect(() => {
    let active = true;
    setVersion({ status: 'loading' });

    void fetchAppVersion(window.learnToVibeCode)
      .then((appVersion) => {
        if (active) setVersion({ status: 'ready', version: appVersion });
      })
      .catch(() => {
        if (active) setVersion({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const updateWidth = (): void => {
      dispatch({ type: 'set-narrow', narrow: root.clientWidth <= 1100 });
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(root);
    updateWidth();

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!frameState.narrow || frameState.openPane === null) return;

    const panel = rootRef.current?.querySelector<HTMLElement>(
      frameState.openPane === 'brief' ? '#brief-panel' : '#tutor-panel',
    );
    panel?.querySelector<HTMLElement>('.bt')?.focus();
  }, [frameState.narrow, frameState.openPane]);

  useEffect(() => {
    if (!frameState.commandPaletteOpen) return;
    rootRef.current?.querySelector<HTMLInputElement>('#palIn')?.focus();
  }, [frameState.commandPaletteOpen]);

  const dismissOverlay = (): void => {
    dispatch({ type: 'dismiss-overlay' });
    window.setTimeout(() => focusTrigger.current?.focus(), 0);
  };

  const togglePane = (pane: PaneName, trigger: HTMLElement): void => {
    if (frameState.narrow && frameState.openPane === pane) {
      dismissOverlay();
      return;
    }

    focusTrigger.current = trigger;
    dispatch({ type: 'toggle-pane', pane });
  };

  const toggleCommandPalette = (trigger: HTMLElement): void => {
    if (frameState.commandPaletteOpen) {
      dismissOverlay();
      return;
    }

    focusTrigger.current = trigger;
    dispatch({ type: 'toggle-command-palette' });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.key === 'Escape' &&
        (frameState.commandPaletteOpen || (frameState.narrow && frameState.openPane !== null))
      ) {
        event.preventDefault();
        dismissOverlay();
        return;
      }

      const dialogSelector = frameState.commandPaletteOpen
        ? '#pal'
        : frameState.narrow && frameState.openPane !== null
          ? frameState.openPane === 'brief'
            ? '#brief-panel'
            : '#tutor-panel'
          : null;
      if (event.key === 'Tab' && dialogSelector !== null) {
        const dialog = rootRef.current?.querySelector<HTMLElement>(dialogSelector);
        const focusable = dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
        return;
      }

      const action = shortcutAction({
        key: event.key,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
        targetIsEditable:
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)),
      });
      if (!action) return;
      if (action.type === 'toggle-pane' && frameState.activeNavigation !== 'workspace') {
        return;
      }

      event.preventDefault();
      if (action.type === 'toggle-command-palette') {
        if (frameState.commandPaletteOpen) {
          dismissOverlay();
        } else {
          focusTrigger.current = rootRef.current?.querySelector<HTMLElement>('#palBtn') ?? null;
          dispatch(action);
        }
        return;
      }

      if (frameState.narrow && action.type === 'toggle-pane') {
        const selector = `[aria-controls="${action.pane}-panel"]`;
        const currentTrigger =
          event.target instanceof HTMLElement ? event.target.closest<HTMLElement>(selector) : null;
        focusTrigger.current =
          currentTrigger ??
          rootRef.current?.querySelector<HTMLElement>(`.panesw ${selector}`) ??
          rootRef.current?.querySelector<HTMLElement>(`.top ${selector}`) ??
          null;
      }
      dispatch(action);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    frameState.activeNavigation,
    frameState.commandPaletteOpen,
    frameState.narrow,
    frameState.openPane,
  ]);

  return (
    <AppFrame
      state={frameState}
      version={version}
      lessonWorkspace={lessonWorkspace}
      settingsApi={window.learnToVibeCode}
      scorerApi={window.learnToVibeCode}
      specPackApi={window.learnToVibeCode}
      tutorApi={window.learnToVibeCode}
      voiceApi={window.learnToVibeCode}
      keyStatuses={keyStatuses}
      onSelectNavigation={(item) => dispatch({ type: 'select-navigation', item })}
      onTogglePane={togglePane}
      onToggleCommandPalette={toggleCommandPalette}
      onDismissOverlay={dismissOverlay}
      onKeyStatusChange={onKeyStatusChange}
      rootRef={rootRef}
    />
  );
};

export { AppFrame };
