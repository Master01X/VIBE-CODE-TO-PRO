import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import type { AiRole, UsageMeter } from '@learn-to-vibe-code/shared';
import {
  initialKeyRoleState,
  isKeyOperationBusy,
  keyRoleReducer,
  keyStatusLabel,
  keyStatusMessage,
  keyStatusTone,
  removeRoleKey,
  saveRoleKey,
  testRoleKey,
  type KeySettingsApi,
} from './key-settings.js';
import { SettingsPreferences } from './SettingsPreferences.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import { LessonVoiceSettings } from './LessonVoiceSettings.js';
import { AudioSettings } from './AudioSettings.js';
import { PhoneLinkSettings } from './PhoneLinkSettings.js';
import { useAppearanceSettings } from './appearance-settings.js';
import type { KeyStatusSummary } from './key-status.js';
import {
  backupStatusIsError,
  backupStatusMessage,
  runBackupExport,
  runBackupImport,
  type BackupActionStatus,
} from './settings-backup.js';
import { fetchAppVersion } from './app-version.js';
import {
  checkForUpdates,
  DOWNLOAD_ERRORS,
  openUpdateUrl,
  updateCheckMessage,
  type UpdateCheckResult,
} from './settings-updates.js';
import { SHOW_INTRO_EVENT } from './BeginnerIntro.js';
import { downloadPercent, InstallUpdateButton, useUpdateStatus } from './UpdateNotice.js';

const roles: {
  readonly role: AiRole;
  readonly label: string;
  readonly tone: 'tu' | 'ac';
}[] = [
  {
    role: 'tutor',
    label: 'Tutor',
    tone: 'tu',
  },
  {
    role: 'scorer',
    label: 'Scorer',
    tone: 'ac',
  },
];

const RoleKeySettings = ({
  api,
  role,
  label,
  tone,
  usage,
  onStatusChange,
  onKeyChanged,
}: {
  readonly api: KeySettingsApi;
  readonly role: AiRole;
  readonly label: string;
  readonly tone: 'tu' | 'ac';
  readonly usage: UsageMeter | null;
  readonly onStatusChange: (role: AiRole, status: KeyStatusSummary) => void;
  readonly onKeyChanged: () => void;
}) => {
  const [state, dispatch] = useReducer(keyRoleReducer, initialKeyRoleState);
  const busy = isKeyOperationBusy(state.status);
  const feedbackIsError =
    state.status === 'invalid_key' ||
    state.status === 'offline' ||
    state.status === 'provider_error' ||
    state.status === 'error';

  useEffect(() => {
    onStatusChange(role, {
      label: keyStatusLabel(state.status, state.maskedKey !== null),
      tone: keyStatusTone(state.status),
    });
  }, [onStatusChange, role, state.maskedKey, state.status]);

  const saveKey = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (busy || state.draft.trim().length === 0) return;

    dispatch({ type: 'operation-started', operation: 'save' });
    try {
      const maskedKey = await saveRoleKey(api, role, state.draft);
      dispatch({ type: 'save-succeeded', maskedKey });
      onKeyChanged();
    } catch {
      dispatch({ type: 'save-failed' });
    }
  };

  const testKey = async (): Promise<void> => {
    if (busy) return;

    dispatch({ type: 'operation-started', operation: 'test' });
    try {
      const result = await testRoleKey(api, role);
      dispatch({ type: 'test-finished', ...result });
    } catch {
      dispatch({ type: 'test-failed' });
    }
  };

  const removeKey = async (): Promise<void> => {
    if (busy) return;

    dispatch({ type: 'operation-started', operation: 'remove' });
    try {
      await removeRoleKey(api, role);
      dispatch({ type: 'remove-succeeded' });
      onKeyChanged();
    } catch {
      dispatch({ type: 'remove-failed' });
    }
  };

  return (
    <section className="pn" aria-labelledby={`${role}-settings-title`}>
      <div className="ph">
        <span className="r">
          <span className={`dot ${tone}`} aria-hidden="true" />
          <span id={`${role}-settings-title`}>{label} key</span>
        </span>
        <span
          className={`tag${keyStatusTone(state.status) ? ` ${keyStatusTone(state.status)}` : ''}`}
        >
          {keyStatusLabel(state.status, state.maskedKey !== null)}
        </span>
      </div>

      <form className="pb" onSubmit={(event) => void saveKey(event)}>
        <input
          id={`${role}-api-key`}
          className="in mono"
          type="password"
          autoComplete="new-password"
          spellCheck={false}
          aria-label={`${label} API key`}
          placeholder="Paste key here"
          value={state.draft}
          disabled={busy}
          onChange={(event) =>
            dispatch({ type: 'draft-changed', value: event.currentTarget.value })
          }
          aria-describedby={`${role}-key-help`}
        />
        <p id={`${role}-key-help`} className="mu sm">
          {role === 'tutor'
            ? 'Stored with Windows protection. Shown masked. Never in logs, exports or backups.'
            : 'Calls come from the local background process, not the interface layer.'}
        </p>
        <div className="r wr">
          <button
            type="submit"
            className="bt pr"
            disabled={busy || state.draft.trim().length === 0}
          >
            {state.maskedKey ? 'Replace' : 'Save key'}
          </button>
          <button type="button" className="bt" disabled={busy} onClick={() => void testKey()}>
            Test connection
          </button>
          <button
            type="button"
            className="bt gh er"
            disabled={busy}
            onClick={() => void removeKey()}
          >
            Remove
          </button>
        </div>
        {state.maskedKey && (
          <p className="mu sm">
            Stored key ends in <code className="mono">{state.maskedKey.lastFour}</code>
          </p>
        )}
        {state.maskedKey?.prefixWarning === 'unrecognized_prefix' && (
          <p className="mu sm" role="status">
            This key does not use the expected NVIDIA prefix and may be rejected.
          </p>
        )}
        {state.status !== 'unchecked' && (
          <p
            className={`sm${feedbackIsError ? ' er' : ' mu'}`}
            role={feedbackIsError ? 'alert' : 'status'}
            aria-live="polite"
          >
            {keyStatusMessage(state.status, state.diagnosticCode)}
          </p>
        )}
      </form>
      {usage !== null && (
        <div className="ft">
          <span>{label} usage today</span>
          <span className="mono">
            {usage.byRole[role].requests} requests ·{' '}
            {(usage.byRole[role].inputTokens + usage.byRole[role].outputTokens).toLocaleString()}{' '}
            tokens
          </span>
        </div>
      )}
    </section>
  );
};

const SettingsBackup = ({ api }: { readonly api: SettingsScreenApi }) => {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<BackupActionStatus | null>(null);

  const run = async (action: 'export' | 'import'): Promise<void> => {
    if (busy) return;

    setBusy(true);
    setStatus(null);
    try {
      setStatus(action === 'export' ? await runBackupExport(api) : await runBackupImport(api));
    } finally {
      setBusy(false);
    }
  };

  const isError = status !== null && backupStatusIsError(status);

  return (
    <>
      <p className="mu sm">Exports never include API keys.</p>
      <div className="r wr">
        <button type="button" className="bt" disabled={busy} onClick={() => void run('export')}>
          {busy ? 'Working…' : 'Export backup'}
        </button>
        <button type="button" className="bt" disabled={busy} onClick={() => void run('import')}>
          Import backup
        </button>
      </div>
      {status !== null && (
        <p
          className={`sm${isError ? ' er' : ' mu'}`}
          role={isError ? 'alert' : 'status'}
          aria-live="polite"
        >
          {backupStatusMessage(status)}
        </p>
      )}
    </>
  );
};

const sections = [
  ['settings-keys', 'AI keys and models'],
  ['settings-usage', 'Usage'],
  ['settings-workspace', 'Workspace'],
  ['settings-shortcuts', 'Shortcuts and input'],
  ['settings-appearance', 'Appearance and accessibility'],
  ['settings-audio', 'Audio'],
  ['settings-data', 'Data'],
  ['settings-voice', 'Lesson voice'],
  ['settings-phone', 'Phone app'],
  ['settings-updates', 'Updates'],
] as const;

type SettingsSectionId = (typeof sections)[number][0];

/** What the new version brings, in short, with a link to the full notes. */
const ReleaseSummary = ({
  result,
  onOpenNotes,
}: {
  readonly result: Extract<UpdateCheckResult, { status: 'update_available' }>;
  readonly onOpenNotes: () => void;
}) => (
  <section
    className="settings-update-summary"
    aria-label={`What’s new in v${result.latestVersion}`}
  >
    <h3 className="lbl">What’s new in v{result.latestVersion}</h3>
    {result.summary.length === 0 && (
      <p className="mu sm">This release has no summary. The full notes are on GitHub.</p>
    )}
    {result.summary.map((section) => (
      <div key={section.title}>
        <h4>{section.title}</h4>
        <ul>
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    ))}
    <button type="button" className="bt sm" onClick={onOpenNotes}>
      Read the full notes
    </button>
  </section>
);

const UpdateSettings = ({
  api,
  active,
}: {
  readonly api: SettingsScreenApi;
  readonly active: boolean;
}) => {
  const [version, setVersion] = useState<string | null>(null);
  const [versionError, setVersionError] = useState(false);
  const [checkState, setCheckState] = useState<
    | { readonly status: 'idle' | 'checking' | 'error' }
    | { readonly status: 'result'; readonly result: UpdateCheckResult }
  >({ status: 'idle' });
  const [downloadError, setDownloadError] = useState(false);
  const { status: download, refresh: refreshDownload } = useUpdateStatus(active ? api : undefined);

  useEffect(() => {
    if (!active) return;
    let current = true;
    void fetchAppVersion(api)
      .then((appVersion) => {
        if (current) setVersion(appVersion);
      })
      .catch(() => {
        if (current) setVersionError(true);
      });
    return () => {
      current = false;
    };
  }, [active, api]);

  const checkUpdates = async (): Promise<void> => {
    if (checkState.status === 'checking') return;
    setCheckState({ status: 'checking' });
    setDownloadError(false);
    try {
      setCheckState({ status: 'result', result: await checkForUpdates(api) });
      refreshDownload();
    } catch {
      setCheckState({ status: 'error' });
    }
  };

  const openRelease = async (url: string): Promise<void> => {
    setDownloadError(false);
    try {
      await openUpdateUrl(api, url);
    } catch {
      setDownloadError(true);
    }
  };
  const checked = checkState.status === 'result' ? checkState.result : null;
  // A version found in the background is shown the same way as one the learner asked for.
  const release = checked?.status === 'update_available' ? checked : (download?.release ?? null);

  return (
    <div className="settings-category" id="settings-updates">
      <section className="pn">
        <div className="ph">
          <span>Check for updates</span>
          <span className="tag">Automatic</span>
        </div>
        <div className="pb settings-update-check">
          <p className="mu sm" role="status">
            {version !== null
              ? `Current version: v${version}`
              : versionError
                ? 'Current version could not be loaded.'
                : 'Loading current version…'}
          </p>
          <p className="mu sm">
            Vibely looks for a new version on GitHub when it starts, and downloads it while you
            work. Nothing is installed until you say so.
          </p>
          <button
            type="button"
            className={`bt${download?.state === 'ready' ? '' : ' pr'}`}
            disabled={checkState.status === 'checking'}
            onClick={() => void checkUpdates()}
          >
            {checkState.status === 'checking' ? 'Checking…' : 'Check for updates'}
          </button>
          {checkState.status === 'error' && (
            <p className="er sm" role="alert">
              Could not check for updates. Try again later.
            </p>
          )}
          {checked && checked.status !== 'update_available' && (
            <p
              className={`sm${checked.status === 'could_not_check' ? ' er' : ''}`}
              role={checked.status === 'could_not_check' ? 'alert' : 'status'}
            >
              {updateCheckMessage(checked)}
            </p>
          )}
          {release && (
            <div className="settings-update-result" aria-live="polite">
              <p className="sm" role="status">
                {updateCheckMessage(release)}
              </p>
              <ReleaseSummary
                result={release}
                onOpenNotes={() => void openRelease(release.releaseUrl)}
              />
              {(download?.state === 'idle' || download?.state === 'error') && (
                <button
                  type="button"
                  className="bt"
                  onClick={() => void openRelease(release.downloadUrl)}
                >
                  Download in the browser
                </button>
              )}
            </div>
          )}
          {download?.state === 'downloading' && (
            <div className="settings-update-download">
              <span className="sm">
                Downloading {download.version} in the background: {downloadPercent(download)}%
              </span>
              <progress
                aria-label="Update download"
                max={download.totalBytes}
                value={download.downloadedBytes}
              />
            </div>
          )}
          {download?.state === 'ready' && (
            <div className="settings-update-result">
              <p className="sm" role="status">
                Version {download.version} is downloaded and checked. Vibely saves your work, closes
                and opens the installer.
              </p>
              <InstallUpdateButton api={api} version={download.version} className="bt pr" />
            </div>
          )}
          {download?.state === 'error' && download.error && (
            <p className="er sm" role="alert">
              {DOWNLOAD_ERRORS[download.error]}
            </p>
          )}
          {downloadError && (
            <p className="er sm" role="alert">
              The release page could not be opened.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export const SettingsScreen = ({
  api,
  onKeyStatusChange,
  initialSection = 'settings-keys',
  updateLive = false,
}: {
  readonly api: SettingsScreenApi;
  readonly onKeyStatusChange: (role: AiRole, status: KeyStatusSummary) => void;
  readonly initialSection?: SettingsSectionId;
  /** Marks the Updates section, so the dot on the Settings button leads all the way there. */
  readonly updateLive?: boolean;
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(initialSection);
  const [usage, setUsage] = useState<UsageMeter | null>(null);
  const appearance = useAppearanceSettings();
  const panelsRef = useRef<HTMLElement>(null);
  const [modelRefreshRevision, setModelRefreshRevision] = useState(0);
  const [workspaceFolderPath, setWorkspaceFolderPath] = useState<string | null>(null);
  const [workspaceFolderStatus, setWorkspaceFolderStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [workspaceFolderBusy, setWorkspaceFolderBusy] = useState(false);
  const [workspaceFolderError, setWorkspaceFolderError] = useState<string | null>(null);
  const [workspaceFolderLoadAttempt, setWorkspaceFolderLoadAttempt] = useState(0);

  useEffect(() => {
    if (activeSection !== 'settings-workspace') return;

    let active = true;
    setWorkspaceFolderStatus('loading');
    setWorkspaceFolderError(null);
    void api
      .getWorkspaceFolder({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} })
      .then(({ payload }) => {
        if (!active) return;
        setWorkspaceFolderPath(payload.folderPath);
        setWorkspaceFolderStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setWorkspaceFolderStatus('error');
        setWorkspaceFolderError('The workspace folder could not be loaded. Try again.');
      });

    return () => {
      active = false;
    };
  }, [activeSection, api, workspaceFolderLoadAttempt]);

  const chooseWorkspaceFolder = async (): Promise<void> => {
    if (workspaceFolderBusy) return;
    setWorkspaceFolderBusy(true);
    setWorkspaceFolderError(null);
    try {
      const { payload } = await api.chooseWorkspaceFolder({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {},
      });
      if (payload.status === 'selected') {
        setWorkspaceFolderPath(payload.folderPath);
        setWorkspaceFolderStatus('ready');
      }
    } catch {
      setWorkspaceFolderError('The workspace folder could not be selected. Try again.');
    } finally {
      setWorkspaceFolderBusy(false);
    }
  };

  const clearWorkspaceFolder = async (): Promise<void> => {
    if (workspaceFolderBusy) return;
    setWorkspaceFolderBusy(true);
    setWorkspaceFolderError(null);
    try {
      const { payload } = await api.clearWorkspaceFolder({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {},
      });
      setWorkspaceFolderPath(payload.folderPath);
    } catch {
      setWorkspaceFolderError('The workspace folder could not be cleared. Try again.');
    } finally {
      setWorkspaceFolderBusy(false);
    }
  };

  return (
    <div className="bd">
      <aside className="inline-width-240px-flex-none-border-rig-e3878f369a" aria-label="Settings">
        <h1 className="h1 inline-padding-0-10px-12px-bd51689fe4">Settings</h1>
        <nav className="settings-sections" aria-label="Settings sections">
          {sections.map(([id, label]) => (
            <button
              key={id}
              className={`ni${activeSection === id ? ' on' : ''}`}
              type="button"
              aria-controls="settings-panels"
              aria-current={activeSection === id ? 'location' : undefined}
              aria-label={
                id === 'settings-updates' && updateLive
                  ? 'Updates, a new version is available'
                  : undefined
              }
              onClick={() => {
                setActiveSection(id);
                if (panelsRef.current) panelsRef.current.scrollTop = 0;
              }}
            >
              {label}
              {id === 'settings-updates' && updateLive && (
                <i className="update-dot" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>
      </aside>
      <main
        id="settings-panels"
        ref={panelsRef}
        className="inline-flex-1-min-width-0-padding-24px--91492cb3e6"
        aria-label="Settings panels"
      >
        {activeSection === 'settings-keys' && (
          <div className="settings-category" id="settings-keys">
            <div className="g2">
              {roles.map((entry) => (
                <RoleKeySettings
                  key={entry.role}
                  api={api}
                  {...entry}
                  usage={usage}
                  onStatusChange={onKeyStatusChange}
                  onKeyChanged={() => setModelRefreshRevision((revision) => revision + 1)}
                />
              ))}
            </div>
            <SettingsPreferences
              api={api}
              activeSection="settings-keys"
              onUsageLoaded={setUsage}
              modelRefreshRevision={modelRefreshRevision}
            />
          </div>
        )}
        {activeSection === 'settings-usage' && (
          <SettingsPreferences api={api} activeSection="settings-usage" onUsageLoaded={setUsage} />
        )}
        {activeSection === 'settings-workspace' && (
          <div className="settings-category" id="settings-workspace">
            <div className="g2">
              <section className="pn">
                <div className="ph">
                  <span>Workspace folder</span>
                  <span className="tag ok">Local only</span>
                </div>
                <div className="pb">
                  <p className="mu sm">
                    Choose where future project-file lessons should work. Current lessons and tools
                    do not read or write files in this folder yet.
                  </p>
                  {workspaceFolderStatus === 'loading' ? (
                    <p className="mu sm" role="status">
                      Loading workspace folder…
                    </p>
                  ) : workspaceFolderStatus === 'error' ? (
                    <button
                      type="button"
                      className="bt"
                      disabled={workspaceFolderBusy}
                      onClick={() => setWorkspaceFolderLoadAttempt((attempt) => attempt + 1)}
                    >
                      Retry
                    </button>
                  ) : workspaceFolderPath === null ? (
                    <p className="mu sm" role="status">
                      No folder selected.
                    </p>
                  ) : (
                    <p className="sm workspace-folder-path" aria-label="Selected workspace folder">
                      {workspaceFolderPath}
                    </p>
                  )}
                  {workspaceFolderError !== null && (
                    <p className="er sm" role="alert">
                      {workspaceFolderError}
                    </p>
                  )}
                  <div className="r wr">
                    <button
                      type="button"
                      className="bt pr"
                      disabled={
                        workspaceFolderBusy ||
                        workspaceFolderStatus === 'loading' ||
                        workspaceFolderStatus === 'error'
                      }
                      onClick={() => void chooseWorkspaceFolder()}
                    >
                      {workspaceFolderPath === null ? 'Choose folder' : 'Change folder'}
                    </button>
                    {workspaceFolderPath !== null && (
                      <button
                        type="button"
                        className="bt"
                        disabled={workspaceFolderBusy || workspaceFolderStatus !== 'ready'}
                        onClick={() => void clearWorkspaceFolder()}
                      >
                        Clear folder
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
        {activeSection === 'settings-shortcuts' && (
          <div className="settings-category" id="settings-shortcuts">
            <section className="pn">
              <div className="ph">
                <span>Shortcuts and input</span>
              </div>
              <div className="pb">
                <div className="r">
                  <span className="sp">Command palette</span>
                  <span className="kb">Ctrl K</span>
                </div>
                <div className="r">
                  <span className="sp">Focus Tutor</span>
                  <span className="kb">Ctrl J</span>
                </div>
                <div className="r">
                  <span className="sp">Toggle Brief</span>
                  <span className="kb">Ctrl B</span>
                </div>
              </div>
            </section>
          </div>
        )}
        {activeSection === 'settings-appearance' && (
          <div className="settings-category" id="settings-appearance">
            <section className="pn">
              <div className="ph">
                <span>Appearance and accessibility</span>
              </div>
              <div className="pb">
                <div className="r settings-preference-row">
                  <label className="sp" htmlFor="appearance-theme">
                    Theme
                  </label>
                  <select
                    className="in settings-preference-select"
                    id="appearance-theme"
                    value={appearance.preferences.theme}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (value === 'system' || value === 'dark' || value === 'light') {
                        appearance.update({ theme: value });
                      }
                    }}
                  >
                    <option value="system">System</option>
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                  </select>
                </div>
                <div className="r settings-preference-row">
                  <label className="sp" htmlFor="appearance-text-size">
                    Text size
                  </label>
                  <select
                    className="in settings-preference-select"
                    id="appearance-text-size"
                    value={appearance.preferences.textSize}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (value === 'small' || value === 'medium' || value === 'large') {
                        appearance.update({ textSize: value });
                      }
                    }}
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>
                <label className="r settings-preference-toggle">
                  <input
                    type="checkbox"
                    checked={appearance.preferences.reduceMotion}
                    onChange={(event) =>
                      appearance.update({ reduceMotion: event.currentTarget.checked })
                    }
                  />
                  <span className="sp">Reduce motion</span>
                </label>
                <label className="r settings-preference-toggle">
                  <input
                    type="checkbox"
                    checked={appearance.preferences.announceScreenChanges}
                    onChange={(event) =>
                      appearance.update({ announceScreenChanges: event.currentTarget.checked })
                    }
                  />
                  <span className="sp">Announce screen changes to screen readers</span>
                </label>
                {appearance.error !== null && (
                  <p className="er sm" role="alert">
                    {appearance.error}
                  </p>
                )}
                <button
                  type="button"
                  className="bt sm settings-intro-again"
                  onClick={() => window.dispatchEvent(new Event(SHOW_INTRO_EVENT))}
                >
                  Show the welcome tour again
                </button>
              </div>
            </section>
          </div>
        )}
        {activeSection === 'settings-data' && (
          <div className="settings-category" id="settings-data">
            <section className="pn">
              <div className="ph">
                <span>Data</span>
                <span className="tag ok">Local only</span>
              </div>
              <div className="pb">
                <SettingsBackup api={api} />
                <span className="mu sm">No telemetry is sent by this app.</span>
              </div>
            </section>
          </div>
        )}
        {activeSection === 'settings-audio' && <AudioSettings />}
        {activeSection === 'settings-voice' && <LessonVoiceSettings api={api} />}
        {activeSection === 'settings-phone' && <PhoneLinkSettings api={api} />}
        {activeSection === 'settings-updates' && <UpdateSettings api={api} active />}
      </main>
    </div>
  );
};
