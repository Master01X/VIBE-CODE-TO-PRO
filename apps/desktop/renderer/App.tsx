import { useEffect, useReducer, useRef, useState, type RefObject } from 'react';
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
import { ScorerScreen } from './ScorerScreen.js';
import type { ScorerTestApi } from './scorer-test.js';
import { TutorPanel } from './TutorPanel.js';
import type { TutorTestApi } from './tutor-test.js';
import { LessonBrief } from './LessonBrief.js';
import { LessonPlayer } from './LessonPlayer.js';
import { useLessonWorkspace, type LessonWorkspaceModel } from './useLessonWorkspace.js';

export type VersionStatus =
  { status: 'loading' } | { status: 'ready'; version: string } | { status: 'error' };

interface AppFrameProps {
  state: FrameState;
  version: VersionStatus;
  settingsApi: SettingsScreenApi;
  scorerApi: ScorerTestApi;
  tutorApi: TutorTestApi;
  onSelectNavigation: (item: NavigationItem) => void;
  onTogglePane: (pane: PaneName, trigger: HTMLElement) => void;
  onDismissOverlay: () => void;
  lessonWorkspace?: LessonWorkspaceModel;
  rootRef?: RefObject<HTMLDivElement | null>;
}

const navigation: { item: NavigationItem; label: string; icon: string }[] = [
  { item: 'workspace', label: 'Workspace', icon: '⌂' },
  { item: 'curriculum', label: 'Curriculum', icon: '▤' },
  { item: 'tools', label: 'Tools', icon: '⌘' },
  { item: 'settings', label: 'Settings', icon: '⚙' },
];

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
    className="bt pane-control"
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

const AppFrame = ({
  state,
  version,
  settingsApi,
  scorerApi,
  tutorApi,
  onSelectNavigation,
  onTogglePane,
  onDismissOverlay,
  lessonWorkspace,
  rootRef,
}: AppFrameProps) => {
  const modalPane = state.narrow ? state.openPane : null;
  const title =
    navigation.find((entry) => entry.item === state.activeNavigation)?.label ?? 'Workspace';
  const selectedIsWorkspace = state.activeNavigation === 'workspace';
  const selectedIsSettings = state.activeNavigation === 'settings';
  const selectedIsTools = state.activeNavigation === 'tools';
  const briefVisible = state.narrow ? state.openPane === 'brief' : state.briefVisible;
  const tutorVisible = state.narrow ? state.openPane === 'tutor' : state.tutorVisible;

  return (
    <div className="app" id="app" ref={rootRef}>
      <header className="tb" inert={modalPane !== null}>
        <div className="toolbar-brand">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span className="toolbar-name">Learn to Vibe Code</span>
        </div>
        <div className="toolbar-spacer" />
        <div className="pane-controls">
          <PaneToggle pane="brief" expanded={briefVisible} onToggle={onTogglePane} />
          <PaneToggle pane="tutor" expanded={tutorVisible} onToggle={onTogglePane} />
        </div>
      </header>

      <div className="bd">
        <nav className="rail" aria-label="Workspace navigation" inert={modalPane !== null}>
          {navigation.map((entry) => (
            <button
              key={entry.item}
              type="button"
              className={`ri${entry.item === state.activeNavigation ? ' on' : ''}`}
              aria-label={entry.label}
              aria-current={entry.item === state.activeNavigation ? 'page' : undefined}
              title={entry.label}
              onClick={() => onSelectNavigation(entry.item)}
            >
              <span aria-hidden="true">{entry.icon}</span>
            </button>
          ))}
        </nav>

        <aside
          id="brief-panel"
          className={`side nf${briefVisible ? '' : ' off'}${state.openPane === 'brief' ? ' open' : ''}`}
          role={modalPane === 'brief' ? 'dialog' : 'complementary'}
          aria-label="Brief"
          aria-modal={modalPane === 'brief' ? true : undefined}
          aria-hidden={!briefVisible}
        >
          <div className="pane-heading">
            <h2 className="lbl" id="brief-heading">
              Brief
            </h2>
            <span className="kb">Ctrl B</span>
            {modalPane === 'brief' && (
              <button
                type="button"
                className="icon-button"
                aria-label="Close Brief pane"
                onClick={onDismissOverlay}
              >
                ×
              </button>
            )}
          </div>
          {selectedIsWorkspace && lessonWorkspace ? (
            <LessonBrief workspace={lessonWorkspace} />
          ) : (
            <div className="empty-panel">
              <span className="empty-mark" aria-hidden="true">
                B
              </span>
              <h3>No lesson selected</h3>
              <p className="mu">
                A lesson brief will show its goals, key ideas, and checkpoints here.
              </p>
            </div>
          )}
        </aside>

        <main className="workspace" aria-label="Workspace" inert={modalPane !== null}>
          <div className="workspace-heading">
            <div className="workspace-title">
              <span className="lbl">Learn at your pace</span>
              <h1 className="h1">{title}</h1>
            </div>
            <div className="workspace-pane-controls">
              <PaneToggle pane="brief" expanded={briefVisible} onToggle={onTogglePane} />
              <PaneToggle pane="tutor" expanded={tutorVisible} onToggle={onTogglePane} />
            </div>
          </div>
          <section
            className={`workspace-canvas${selectedIsWorkspace ? ' lesson-canvas' : ''}${selectedIsSettings ? ' settings-canvas' : ''}${selectedIsTools ? ' scorer-canvas' : ''}`}
            aria-label={`${title} area`}
          >
            {selectedIsWorkspace ? (
              lessonWorkspace ? (
                <LessonPlayer workspace={lessonWorkspace} />
              ) : (
                <>
                  <h2 className="h1">Your workspace is ready</h2>
                  <p className="mu">
                    Select a lesson to see its brief, work through it here, and ask the Tutor for
                    guidance.
                  </p>
                  <p className="workspace-note">
                    Lesson content and learning services will appear in a later milestone.
                  </p>
                </>
              )
            ) : selectedIsSettings ? (
              <SettingsScreen api={settingsApi} />
            ) : selectedIsTools ? (
              <ScorerScreen api={scorerApi} />
            ) : (
              <>
                <h2 className="h1">{title}</h2>
                <p className="mu">This area will be available in a later milestone.</p>
              </>
            )}
          </section>
        </main>

        <aside
          id="tutor-panel"
          className={`side nf${tutorVisible ? '' : ' off'}${state.openPane === 'tutor' ? ' open' : ''}`}
          role={modalPane === 'tutor' ? 'dialog' : 'complementary'}
          aria-label="Tutor"
          aria-modal={modalPane === 'tutor' ? true : undefined}
          aria-hidden={!tutorVisible}
        >
          <div className="pane-heading">
            <span className="tutor-indicator" aria-hidden="true" />
            <h2 className="pane-title" id="tutor-heading">
              Tutor
            </h2>
            <span className="sp" />
            <span className="tag tu">Coach</span>
            {modalPane === 'tutor' && (
              <button
                type="button"
                className="icon-button"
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
            type="button"
            className="pane-backdrop"
            aria-label={`Close ${modalPane === 'brief' ? 'Brief' : 'Tutor'} pane`}
            onClick={onDismissOverlay}
          />
        )}
      </div>

      <footer className="sbar" aria-label="Application status">
        <span className="status-product">
          <span className="status-dot" aria-hidden="true" />
          Local desktop
        </span>
        <span className="status-spacer" />
        {version.status === 'ready' ? (
          <span className="version-text">Version {version.version}</span>
        ) : version.status === 'error' ? (
          <span className="version-error" role="alert">
            App version unavailable
          </span>
        ) : (
          <span className="version-text" role="status" aria-live="polite">
            Checking app version…
          </span>
        )}
      </footer>
    </div>
  );
};

export const App = () => {
  const [frameState, dispatch] = useReducer(transitionFrame, initialFrameState);
  const [version, setVersion] = useState<VersionStatus>({ status: 'loading' });
  const lessonWorkspace = useLessonWorkspace();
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
      dispatch({ type: 'set-narrow', narrow: root.clientWidth <= 1000 });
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
    panel?.querySelector<HTMLElement>('.icon-button')?.focus();
  }, [frameState.narrow, frameState.openPane]);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && frameState.narrow && frameState.openPane !== null) {
        event.preventDefault();
        dismissOverlay();
        return;
      }

      if (event.key === 'Tab' && frameState.narrow && frameState.openPane !== null) {
        const panel = rootRef.current?.querySelector<HTMLElement>(
          frameState.openPane === 'brief' ? '#brief-panel' : '#tutor-panel',
        );
        const focusable = panel?.querySelectorAll<HTMLElement>(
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
      if (action) {
        event.preventDefault();
        if (frameState.narrow && action.type === 'toggle-pane') {
          const selector = `[aria-controls="${action.pane}-panel"]`;
          const currentTrigger =
            event.target instanceof HTMLElement
              ? event.target.closest<HTMLElement>(selector)
              : null;
          focusTrigger.current =
            currentTrigger ??
            rootRef.current?.querySelector<HTMLElement>(`.workspace-pane-controls ${selector}`) ??
            null;
        }
        dispatch(action);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [frameState.narrow, frameState.openPane]);

  return (
    <AppFrame
      state={frameState}
      version={version}
      settingsApi={window.learnToVibeCode}
      scorerApi={window.learnToVibeCode}
      tutorApi={window.learnToVibeCode}
      onSelectNavigation={(item) => dispatch({ type: 'select-navigation', item })}
      onTogglePane={togglePane}
      onDismissOverlay={dismissOverlay}
      lessonWorkspace={lessonWorkspace}
      rootRef={rootRef}
    />
  );
};

export { AppFrame };
