import { useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type AiRole,
  type KeyTestResponse,
  type MaskedKey,
} from '@learn-to-vibe-code/shared';

type KeyStatus = 'unchecked' | 'testing' | KeyTestResponse['status'];
type KeyAction = 'idle' | 'saving' | 'removing';

interface KeyState {
  value: string;
  masked: MaskedKey | null;
  status: KeyStatus;
  message: string | null;
  action: KeyAction;
  error: string | null;
}

const initialKeyState = (): Record<AiRole, KeyState> => ({
  tutor: {
    value: '',
    masked: null,
    status: 'unchecked',
    message: null,
    action: 'idle',
    error: null,
  },
  scorer: {
    value: '',
    masked: null,
    status: 'unchecked',
    message: null,
    action: 'idle',
    error: null,
  },
});

export const getKeyStatusPresentation = (status: KeyStatus) => {
  switch (status) {
    case 'unchecked':
      return {
        label: 'Not checked',
        tone: 'ac',
        message: 'Test to check whether a key is saved.',
      };
    case 'testing':
      return { label: 'Testing', tone: 'ac', message: 'Checking the saved key…' };
    case 'valid':
      return { label: 'Connected', tone: 'ok', message: 'Connection verified.' };
    case 'missing_key':
      return {
        label: 'No key',
        tone: 'ac',
        message: SAFE_AI_ERROR_MESSAGES.missing_key,
      };
    case 'invalid_key':
      return {
        label: 'Rejected',
        tone: 'er',
        message: SAFE_AI_ERROR_MESSAGES.invalid_key,
      };
    case 'rate_limited':
      return {
        label: 'Rate limited',
        tone: 'ac',
        message: SAFE_AI_ERROR_MESSAGES.rate_limited,
      };
    case 'offline':
      return {
        label: 'Offline',
        tone: 'er',
        message: SAFE_AI_ERROR_MESSAGES.offline,
      };
    case 'provider_error':
      return {
        label: 'Provider error',
        tone: 'er',
        message: SAFE_AI_ERROR_MESSAGES.provider_error,
      };
  }
};

const roleName = (role: AiRole): string => (role === 'tutor' ? 'Tutor' : 'Scorer');

const KeyCard = ({
  role,
  state,
  onChange,
  onSave,
  onTest,
  onRemove,
}: {
  role: AiRole;
  state: KeyState;
  onChange: (value: string) => void;
  onSave: () => void;
  onTest: () => void;
  onRemove: () => void;
}) => {
  const name = roleName(role);
  const presentation = getKeyStatusPresentation(state.status);
  const feedbackMessage =
    state.message ?? (state.status === 'unchecked' ? presentation.message : null);
  const busy = state.action !== 'idle' || state.status === 'testing';

  return (
    <article className="settings-card key-card" aria-labelledby={`${role}-key-heading`}>
      <div className="settings-card-heading">
        <div>
          <h3 id={`${role}-key-heading`}>{name} API key</h3>
          {state.masked ? (
            <p className="settings-mask">Saved key ends in {state.masked.lastFour}.</p>
          ) : (
            <p className="mu">Your key stays encrypted on this device.</p>
          )}
        </div>
        <span className={`tag ${presentation.tone}`}>{presentation.label}</span>
      </div>

      {state.masked?.prefixWarning && (
        <p className="settings-warning" role="note">
          This key has an unrecognized prefix. Check that you copied the right key.
        </p>
      )}

      <label className="settings-label" htmlFor={`${role}-api-key`}>
        Enter a new {name} key
      </label>
      <input
        id={`${role}-api-key`}
        className="in settings-key-input"
        type="password"
        value={state.value}
        onChange={(event) => onChange(event.currentTarget.value)}
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={`${role}-key-hint`}
      />
      <p className="mu settings-help" id={`${role}-key-hint`}>
        The full key is sent only to the local app process and is never shown again after saving.
      </p>

      <div className="settings-actions">
        <button
          type="button"
          className="bt pr"
          onClick={onSave}
          disabled={busy || state.value.length < 8}
        >
          {state.action === 'saving' ? 'Saving…' : 'Save key'}
        </button>
        <button type="button" className="bt" onClick={onTest} disabled={busy}>
          {state.status === 'testing' ? 'Testing…' : 'Test key'}
        </button>
        <button
          type="button"
          className="bt er"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Remove ${name} key`}
        >
          {state.action === 'removing' ? 'Removing…' : 'Remove'}
        </button>
      </div>

      {feedbackMessage && (
        <p
          className={`settings-feedback ${presentation.tone}`}
          role={
            state.status === 'invalid_key' ||
            state.status === 'rate_limited' ||
            state.status === 'offline' ||
            state.status === 'provider_error'
              ? 'alert'
              : 'status'
          }
          aria-live="polite"
        >
          {feedbackMessage}
        </p>
      )}
      {state.error && (
        <p className="settings-feedback er" role="alert">
          {state.error}
        </p>
      )}
    </article>
  );
};

export const SettingsPage = () => {
  const [keys, setKeys] = useState<Record<AiRole, KeyState>>(initialKeyState);

  const updateKey = (role: AiRole, patch: Partial<KeyState>): void => {
    setKeys((previous) => ({
      ...previous,
      [role]: { ...previous[role], ...patch },
    }));
  };

  const saveKey = async (role: AiRole): Promise<void> => {
    const value = keys[role].value;
    if (value.length < 8) return;
    updateKey(role, { action: 'saving', error: null, message: null });
    try {
      const response = await window.learnToVibeCode.setKey({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { role, key: value },
      });
      updateKey(role, {
        value: '',
        masked: response.payload,
        status: 'unchecked',
        message: 'Key saved. Test it to verify the connection.',
        action: 'idle',
      });
    } catch {
      updateKey(role, {
        action: 'idle',
        error: 'The key could not be saved. Check it and try again.',
      });
    }
  };

  const testKey = async (role: AiRole): Promise<void> => {
    updateKey(role, { status: 'testing', message: null, error: null });
    try {
      const response = await window.learnToVibeCode.testKey({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { role },
      });
      const status = response.payload.status;
      updateKey(role, {
        status,
        message: getKeyStatusPresentation(status).message,
      });
    } catch {
      updateKey(role, {
        status: 'provider_error',
        message: getKeyStatusPresentation('provider_error').message,
      });
    }
  };

  const removeKey = async (role: AiRole): Promise<void> => {
    updateKey(role, { action: 'removing', error: null, message: null });
    try {
      const response = await window.learnToVibeCode.removeKey({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { role },
      });
      updateKey(role, {
        value: '',
        masked: null,
        status: 'missing_key',
        message: response.payload.removed ? 'Saved key removed.' : 'No saved key was found.',
        action: 'idle',
      });
    } catch {
      updateKey(role, {
        action: 'idle',
        error: 'The key could not be removed. Try again.',
      });
    }
  };

  return (
    <div className="settings-page" aria-labelledby="settings-heading">
      <header className="settings-page-header">
        <div>
          <span className="lbl">Preferences</span>
          <h2 className="h1" id="settings-heading">
            Settings
          </h2>
        </div>
        <p className="mu">Manage AI connections.</p>
      </header>

      <section className="settings-section" aria-labelledby="settings-keys-heading">
        <div className="settings-section-heading">
          <div>
            <h2 id="settings-keys-heading">AI connections</h2>
            <p className="mu">
              Keys are stored encrypted on this device. Test a key only when you choose to.
            </p>
          </div>
        </div>
        <div className="settings-card-grid">
          {(['tutor', 'scorer'] as const).map((role) => (
            <KeyCard
              key={role}
              role={role}
              state={keys[role]}
              onChange={(value) => updateKey(role, { value, error: null })}
              onSave={() => void saveKey(role)}
              onTest={() => void testKey(role)}
              onRemove={() => void removeKey(role)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
