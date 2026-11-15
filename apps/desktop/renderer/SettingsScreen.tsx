import { useReducer, useState, type FormEvent } from 'react';
import type { AiRole } from '@learn-to-vibe-code/shared';
import {
  initialKeyRoleState,
  isKeyOperationBusy,
  keyRoleReducer,
  keyStatusMessage,
  keyStatusTone,
  removeRoleKey,
  saveRoleKey,
  testRoleKey,
  type KeySettingsApi,
} from './key-settings.js';
import { SettingsPreferences } from './SettingsPreferences.js';
import type { SettingsScreenApi } from './settings-preferences.js';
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
  readonly description: string;
}[] = [
  {
    role: 'tutor',
    label: 'Tutor',
    description: 'Uses its key to answer learning questions.',
  },
  {
    role: 'scorer',
    label: 'Scorer',
    description: 'Uses its key to evaluate submitted work.',
  },
];

const RoleKeySettings = ({
  api,
  role,
  label,
  description,
}: {
  readonly api: KeySettingsApi;
  readonly role: AiRole;
  readonly label: string;
  readonly description: string;
}) => {
  const [state, dispatch] = useReducer(keyRoleReducer, initialKeyRoleState);
  const busy = isKeyOperationBusy(state.status);
  const feedbackIsError =
    state.status === 'invalid_key' ||
    state.status === 'offline' ||
    state.status === 'provider_error' ||
    state.status === 'error';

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
      const status = await testRoleKey(api, role);
      dispatch({ type: 'test-finished', status });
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
    <section className="card settings-role" aria-labelledby={`${role}-settings-title`}>
      <header className="settings-role-heading">
        <div>
          <h3 id={`${role}-settings-title`}>{label}</h3>
          <p className="mu sm">{description}</p>
        </div>
        <span
          className={`tag${keyStatusTone(state.status) ? ` ${keyStatusTone(state.status)}` : ''}`}
        >
          {state.status === 'valid'
            ? 'Connected'
            : state.maskedKey
              ? 'Key saved'
              : state.status === 'missing_key'
                ? 'No key'
                : 'Not checked'}
        </span>
      </header>

      <form className="settings-key-form" onSubmit={(event) => void saveKey(event)}>
        <label className="settings-key-label" htmlFor={`${role}-api-key`}>
          {label} API key
        </label>
        <input
          id={`${role}-api-key`}
          className="in"
          type="password"
          autoComplete="new-password"
          spellCheck={false}
          value={state.draft}
          disabled={busy}
          onChange={(event) =>
            dispatch({ type: 'draft-changed', value: event.currentTarget.value })
          }
          aria-describedby={`${role}-key-help`}
        />
        <p id={`${role}-key-help`} className="mu sm">
          Only the last four characters are shown after saving.
        </p>
        <div className="settings-key-actions">
          <button
            type="submit"
            className="bt pr"
            disabled={busy || state.draft.trim().length === 0}
          >
            Save key
          </button>
          <button type="button" className="bt" disabled={busy} onClick={() => void testKey()}>
            Test connection
          </button>
          <button type="button" className="bt er" disabled={busy} onClick={() => void removeKey()}>
            Remove key
          </button>
        </div>
      </form>

      {state.maskedKey && (
        <p className="settings-key-mask">
          Stored key ends in <code className="mono">{state.maskedKey.lastFour}</code>
        </p>
      )}
      {state.maskedKey?.prefixWarning === 'unrecognized_prefix' && (
        <p className="settings-prefix-warning mu sm">
          This key does not use the expected NVIDIA prefix and may be rejected.
        </p>
      )}
      <p
        className="settings-key-feedback"
        role={feedbackIsError ? 'alert' : 'status'}
        aria-live="polite"
      >
        {keyStatusMessage(state.status)}
      </p>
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
    <section className="card settings-role" aria-labelledby="settings-backup-title">
      <header className="settings-role-heading">
        <div>
          <h3 id="settings-backup-title">Local backup</h3>
          <p className="mu sm">Export or restore saved learning data on this device.</p>
        </div>
      </header>
      <div className="settings-key-actions">
        <button type="button" className="bt pr" disabled={busy} onClick={() => void run('export')}>
          {busy ? 'Working…' : 'Export backup'}
        </button>
        <button type="button" className="bt" disabled={busy} onClick={() => void run('import')}>
          Import backup
        </button>
      </div>
      {status !== null && (
        <p
          className={`settings-key-feedback${isError ? ' settings-preferences-error' : ''}`}
          role={isError ? 'alert' : 'status'}
          aria-live="polite"
        >
          {backupStatusMessage(status)}
        </p>
      )}
    </section>
  );
};

export const SettingsScreen = ({ api }: { readonly api: SettingsScreenApi }) => (
  <div className="settings-screen">
    <header className="settings-intro">
      <h2 className="h1">AI connections</h2>
      <p className="mu">
        Add separate keys for Tutor and Scorer. Keys are stored in the local app vault.
      </p>
      <p className="mu sm">Connection tests count toward your usage limits.</p>
    </header>
    <SettingsPreferences api={api} />
    <SettingsBackup api={api} />
    {roles.map((entry) => (
      <RoleKeySettings key={entry.role} api={api} {...entry} />
    ))}
  </div>
);
