import { useEffect, useReducer, useRef, useState, type RefObject } from 'react';
import type { AiRole } from '@learn-to-vibe-code/shared';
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
import type { SettingsScreenApi } from './settings-preferences.js';
import { initialKeyStatuses, type KeyStatusSummary } from './key-status.js';
import { ScorerScreen } from './ScorerScreen.js';
import type { ScorerTestApi } from './scorer-test.js';
import { TutorPanel } from './TutorPanel.js';
import type { TutorTestApi } from './tutor-test.js';

export type VersionStatus =
  { status: 'loading' } | { status: 'ready'; version: string } | { status: 'error' };

interface AppFrameProps {
  state: FrameState;
  version: VersionStatus;
  settingsApi: SettingsScreenApi;
  scorerApi: ScorerTestApi;
  tutorApi: TutorTestApi;
  keyStatuses: Record<AiRole, KeyStatusSummary>;
  onSelectNavigation: (item: NavigationItem) => void;
  onTogglePane: (pane: PaneName, trigger: HTMLElement) => void;
  onToggleCommandPalette: (trigger: HTMLElement) => void;
  onDismissOverlay: () => void;
  rootRef?: RefObject<HTMLDivElement | null>;
}

const navigation: { item: NavigationItem; label: string; icon: NavigationItem }[] = [
  { item: 'workspace', label: 'Workspace', icon: 'workspace' },
  { item: 'curriculum', label: 'Course', icon: 'curriculum' },
  { item: 'tools', label: 'Tools', icon: 'tools' },
  { item: 'settings', label: 'Settings', icon: 'settings' },
];

const NavigationIcon = ({ item }: { item: NavigationItem }) => {
  const paths: Record<NavigationItem, string> = {
    workspace: 'M3 11l9-8 9 8M5 10v10h14V10',
    curriculum: 'M4 6h16M4 12h16M4 18h10',
    tools: 'M6 3h9l4 4v14H6zM14 3v5h5',
    settings: 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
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
      {item === 'settings' && <circle cx="12" cy="12" r="3" />}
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
  disabled?: boolean;
  run?: () => void;
}

const comingSoonScreens = [
  'First-run setup',
  'Home',
  'Curriculum map',
  'Lesson workspace',
  'Scorer result',
  'Phase 1 · Mindset',
  'Phase 2 · Web and terminal',
  'Phase 2 · Git, debug, data',
  'Phase 3 · Pipeline, stories, MVP',
  'Phase 3 · Data and wireframes',
  'Phase 3 · Stack explorer',
  'Phase 3 · Interview and Spec Pack',
  'Phase 4 · Prompting',
  'Phase 5 · Workflow',
  'Phase 6 · Full-stack',
  'Phase 7 · Security',
  'Phase 8 · Tangles',
  'Phase 9 · Hosting and shipping',
  'Phase 10 · Capstone',
  'Cross-cutting tools',
  'Command palette and shortcuts',
];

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
    ...comingSoonScreens.map((label) => ({
      group: 'Screens' as const,
      label,
      disabled: true,
    })),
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
    {
      group: 'Actions',
      label: 'Save checkpoint',
      shortcut: 'Ctrl S',
      disabled: true,
    },
    {
      group: 'Actions',
      label: 'Submit for scoring',
      shortcut: 'Ctrl Enter',
      disabled: true,
    },
    {
      group: 'Actions',
      label: 'Toggle focus mode',
      disabled: true,
    },
    {
      group: 'Actions',
      label: 'Show all shortcuts',
      shortcut: 'Ctrl /',
      disabled: true,
    },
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
    if (entry && !entry.disabled) {
      entry.run?.();
      if (entry.group === 'Screens') onDismiss();
    }
  };

  const groups = Array.from(new Set(filteredEntries.map((entry) => entry.group)));
  let visibleIndex = -1;

  return (
    <div
      id="pal"
      className="on"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div className="palbox">
        <input
          ref={inputRef}
          id="palIn"
          className="in"
          type="search"
          value={query}
          placeholder="Search screens, tools and actions…"
          aria-label="Search"
          autoComplete="off"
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
        <div id="palList" role="listbox">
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
                      <div
                        key={`${entry.group}-${entry.label}`}
                        className={`pi${selected ? ' sel' : ''}${entry.disabled ? ' lock' : ''}`}
                        role="option"
                        aria-selected={selected}
                        aria-disabled={entry.disabled || undefined}
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => {
                          if (entry.disabled) return;
                          entry.run?.();
                          if (entry.group === 'Screens') onDismiss();
                        }}
                      >
                        <span className="sp">{entry.label}</span>
                        {entry.disabled && <span className="tag lock">Coming later</span>}
                        {entry.shortcut && <span className="kb">{entry.shortcut}</span>}
                      </div>
                    );
                  })}
              </div>
            ))
          )}
        </div>
        <div className="ft">
          <span>↑↓ move · Enter open · Esc close</span>
          <span className="kb">Ctrl K</span>
        </div>
      </div>
    </div>
  );
};

const AppFrame = ({
  state,
  version,
  settingsApi,
  scorerApi,
  tutorApi,
  keyStatuses,
  onSelectNavigation,
  onTogglePane,
  onToggleCommandPalette,
  onDismissOverlay,
  rootRef,
}: AppFrameProps) => {
  const [sideWide, setSideWide] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const selectedNavigation = navigation.find((entry) => entry.item === state.activeNavigation);
  const title = selectedNavigation?.label ?? 'Workspace';
  const selectedIsWorkspace = state.activeNavigation === 'workspace';
  const selectedIsSettings = state.activeNavigation === 'settings';
  const selectedIsTools = state.activeNavigation === 'tools';
  const modalPane = selectedIsWorkspace && state.narrow ? state.openPane : null;
  const briefVisible =
    selectedIsWorkspace && (state.narrow ? state.openPane === 'brief' : state.briefVisible);
  const tutorVisible =
    selectedIsWorkspace && (state.narrow ? state.openPane === 'tutor' : state.tutorVisible);
  const lessonPane = state.narrow ? (state.openPane ?? 'work') : 'work';

  useEffect(() => {
    document.body.classList.toggle('wide', sideWide);
    document.body.classList.toggle('menu', menuOpen);
    return () => {
      document.body.classList.remove('wide', 'menu');
    };
  }, [menuOpen, sideWide]);

  useEffect(() => {
    if (!menuOpen) return;
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [menuOpen]);

  const selectNavigation = (item: NavigationItem): void => {
    setMenuOpen(false);
    onSelectNavigation(item);
  };

  return (
    <div className="app" id="shell" ref={rootRef}>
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
            {navigation.map((entry) => (
              <button
                key={entry.item}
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
              aria-label="Settings"
              aria-current={selectedIsSettings ? 'page' : undefined}
              title="Settings"
              onClick={() => selectNavigation('settings')}
            >
              <NavigationIcon item="settings" />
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
            <div className="sg">Main</div>
            {navigation.map((entry) => (
              <button
                key={entry.item}
                className={`sl${entry.item === state.activeNavigation ? ' on' : ''}`}
                type="button"
                data-go={entry.item}
                aria-current={entry.item === state.activeNavigation ? 'page' : undefined}
                onClick={() => selectNavigation(entry.item)}
              >
                {entry.label}
              </button>
            ))}
          </nav>
          <div className="sf">
            <button
              className="sl"
              type="button"
              data-go="settings"
              onClick={() => selectNavigation('settings')}
            >
              <NavigationIcon item="settings" />
              Settings
            </button>
          </div>
        </aside>
        <div id="scrim" aria-hidden="true" onClick={() => setMenuOpen(false)} />
        <main
          id="stage"
          aria-label={`${title} screen`}
          inert={modalPane !== null || state.commandPaletteOpen}
        >
          {selectedIsWorkspace ? (
            <section className="view" id="v-home" aria-label="Workspace">
              <div className={`lesson bd${briefVisible ? '' : ' nobrief'}`} data-pane={lessonPane}>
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
                    <h2 className="h2">No lesson selected</h2>
                    <p className="mu">
                      A lesson brief will show its goals, key ideas, and checkpoints here.
                    </p>
                  </div>
                </aside>
                <main aria-label="Workspace" inert={modalPane !== null}>
                  <div className="hd">
                    <span className="lbl">Learn at your pace</span>
                    <h1 className="h1">Workspace</h1>
                  </div>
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
                  <section className="pn">
                    <div className="ph">
                      <span>Your workspace is ready</span>
                    </div>
                    <div className="pb">
                      <p className="mu">
                        Select a lesson to see its brief, work through it here, and ask the Tutor
                        for guidance.
                      </p>
                      <p className="mu sm">
                        Lesson content and learning services will appear in a later milestone.
                      </p>
                    </div>
                  </section>
                </main>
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
                  <TutorPanel api={tutorApi} />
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
              <SettingsScreen api={settingsApi} />
            </section>
          ) : selectedIsTools ? (
            <section className="view" id="v-tools" aria-label="Tools">
              <ScorerScreen api={scorerApi} />
            </section>
          ) : (
            <section className="view" id="v-curriculum" aria-label="Course">
              <div className="hd">
                <h1 className="h1">Course</h1>
              </div>
              <section className="pn">
                <div className="ph">
                  <span>Course</span>
                </div>
                <div className="pb">
                  <p className="mu">This area will be available in a later milestone.</p>
                </div>
              </section>
            </section>
          )}
        </main>
      </div>

      <footer className="sbar" aria-label="Application status" inert={state.commandPaletteOpen}>
        <span className="r">
          <span className="dot ok" aria-hidden="true" />
          Local desktop
        </span>
        <span className="sp" />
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

      <nav id="bnav" aria-label="Quick navigation">
        {navigation.map((entry) => (
          <button
            key={entry.item}
            className={entry.item === state.activeNavigation ? 'on' : ''}
            type="button"
            data-go={entry.item}
            aria-current={entry.item === state.activeNavigation ? 'page' : undefined}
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
    </div>
  );
};

export const App = () => {
  const [frameState, dispatch] = useReducer(transitionFrame, initialFrameState);
  const [version, setVersion] = useState<VersionStatus>({ status: 'loading' });
  const keyStatuses = initialKeyStatuses;
  const rootRef = useRef<HTMLDivElement>(null);
  const focusTrigger = useRef<HTMLElement | null>(null);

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
      settingsApi={window.learnToVibeCode}
      scorerApi={window.learnToVibeCode}
      tutorApi={window.learnToVibeCode}
      keyStatuses={keyStatuses}
      onSelectNavigation={(item) => dispatch({ type: 'select-navigation', item })}
      onTogglePane={togglePane}
      onToggleCommandPalette={toggleCommandPalette}
      onDismissOverlay={dismissOverlay}
      rootRef={rootRef}
    />
  );
};

export { AppFrame };
