import { useEffect, useReducer, useState, type FormEvent } from 'react';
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
import type { KeyStatusSummary } from './key-status.js';
import {
  backupStatusIsError,
  backupStatusMessage,
  runBackupExport,
  runBackupImport,
  type BackupActionStatus,
} from './settings-backup.js';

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
}: {
  readonly api: KeySettingsApi;
  readonly role: AiRole;
  readonly label: string;
  readonly tone: 'tu' | 'ac';
  readonly usage: UsageMeter | null;
  readonly onStatusChange: (role: AiRole, status: KeyStatusSummary) => void;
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
  ['settings-keys-models', 'AI Keys and Models', ['settings-keys', 'settings-models']],
  ['settings-usage', 'Usage', ['settings-usage']],
  ['settings-workspace', 'Workspace', ['settings-workspace']],
  ['settings-shortcuts', 'Shortcuts and input', ['settings-shortcuts']],
  ['settings-appearance', 'Appearance and accessibility', ['settings-appearance']],
  ['settings-data', 'Data', ['settings-data']],
  ['settings-updates', 'Updates', ['settings-updates']],
] as const;

type SettingsSectionId = (typeof sections)[number][0];

const ComingLater = ({ label }: { readonly label: string }) => (
  <div className="r" aria-disabled="true">
    <button className="tg lock" type="button" disabled aria-label={`${label}: Coming later`} />
    <span className="sp">{label}</span>
    <span className="tag lock">Coming later</span>
  </div>
);

export const SettingsScreen = ({
  api,
  onKeyStatusChange,
}: {
  readonly api: SettingsScreenApi;
  readonly onKeyStatusChange: (role: AiRole, status: KeyStatusSummary) => void;
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('settings-keys-models');
  const [usage, setUsage] = useState<UsageMeter | null>(null);

  useEffect(() => {
    const targetId = activeSection === 'settings-keys-models' ? 'settings-keys' : activeSection;
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeSection]);

  return (
    <div className="bd">
      <aside className="inline-width-240px-flex-none-border-rig-e3878f369a" aria-label="Settings">
        <h1 className="h1 inline-padding-0-10px-12px-bd51689fe4">Settings</h1>
        <nav className="settings-sections" aria-label="Settings sections">
          {sections.map(([id, label, panelIds]) => (
            <button
              key={id}
              className={`ni${activeSection === id ? ' on' : ''}`}
              type="button"
              aria-controls={panelIds.join(' ')}
              aria-current={activeSection === id ? 'location' : undefined}
              onClick={() => setActiveSection(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main
        className="inline-flex-1-min-width-0-padding-24px--91492cb3e6"
        aria-label="Selected settings category"
      >
        <div
          className="settings-category"
          id="settings-keys"
          hidden={activeSection !== 'settings-keys-models'}
        >
          <div className="g2">
            {roles.map((entry) => (
              <RoleKeySettings
                key={entry.role}
                api={api}
                {...entry}
                usage={usage}
                onStatusChange={onKeyStatusChange}
              />
            ))}
          </div>
        </div>
        <SettingsPreferences api={api} activeSection={activeSection} onUsageLoaded={setUsage} />
        <div
          className="settings-category"
          id="settings-workspace"
          hidden={activeSection !== 'settings-workspace'}
        >
          <div className="g2">
            <section className="pn">
              <div className="ph">
                <span>Workspace</span>
                <span className="tag lock">Coming later</span>
              </div>
              <div className="pb">
                <ComingLater label="Workspace folder" />
                <ComingLater label="Confirm destructive commands" />
                <ComingLater label="Block paths outside the workspace" />
              </div>
            </section>
          </div>
        </div>
        <div
          className="settings-category"
          id="settings-shortcuts"
          hidden={activeSection !== 'settings-shortcuts'}
        >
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
              <ComingLater label="Submit for scoring" />
              <ComingLater label="Vim-style keys in editors" />
            </div>
          </section>
        </div>
        <div
          className="settings-category"
          id="settings-appearance"
          hidden={activeSection !== 'settings-appearance'}
        >
          <section className="pn">
            <div className="ph">
              <span>Appearance and accessibility</span>
            </div>
            <div className="pb">
              <ComingLater label="Theme" />
              <ComingLater label="Text size" />
              <ComingLater label="Reduced motion preference" />
              <ComingLater label="Screen-reader preferences" />
            </div>
          </section>
        </div>
        <div
          className="settings-category"
          id="settings-data"
          hidden={activeSection !== 'settings-data'}
        >
          <section className="pn">
            <div className="ph">
              <span>Data</span>
              <span className="tag ok">Local only</span>
            </div>
            <div className="pb">
              <SettingsBackup api={api} />
              <ComingLater label="Share anonymous usage data" />
              <ComingLater label="Delete all app data" />
              <span className="mu sm">No telemetry is sent by this app.</span>
            </div>
          </section>
        </div>
        <div
          className="settings-category"
          id="settings-updates"
          hidden={activeSection !== 'settings-updates'}
        >
          <section className="pn">
            <div className="ph">
              <span>Updates</span>
              <span className="tag lock">Coming later</span>
            </div>
            <div className="pb">
              <ComingLater label="Check for updates" />
              <p className="mu sm">
                The application version is shown in the status bar. Update controls are not
                available in this build.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
