import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_AI_USAGE_LIMITS,
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type AiRole,
  type KeyTestResponse,
  type MaskedKey,
  type RoleUsageLimits,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';

const MODEL_OPTIONS = [
  {
    id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    name: 'Nemotron 3.5 Super VL 120B A12B',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    name: 'Nemotron 3.5 Lightning 30B A3B',
  },
] as const;

const DEFAULT_MODELS = {
  tutor: MODEL_OPTIONS[0].id,
  scorer: MODEL_OPTIONS[1].id,
} as const;

type KeyStatus = 'unchecked' | 'testing' | KeyTestResponse['status'];
type KeyAction = 'idle' | 'saving' | 'removing';
type ResourceStatus = 'loading' | 'ready' | 'error';
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface KeyState {
  value: string;
  masked: MaskedKey | null;
  status: KeyStatus;
  message: string | null;
  action: KeyAction;
  error: string | null;
}

export interface RoleLimitDraft {
  dailyRequestCap: string;
  dailyTokenCap: string;
  perMinuteRequestLimit: string;
  unlimitedDailyRequestCap: boolean;
  unlimitedDailyTokenCap: boolean;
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

const limitToDraft = (limits: RoleUsageLimits): RoleLimitDraft => ({
  dailyRequestCap: limits.dailyRequestCap?.toString() ?? '',
  dailyTokenCap: limits.dailyTokenCap?.toString() ?? '',
  perMinuteRequestLimit: limits.perMinuteRequestLimit.toString(),
  unlimitedDailyRequestCap: limits.dailyRequestCap === null,
  unlimitedDailyTokenCap: limits.dailyTokenCap === null,
});

const defaultLimitDrafts = (): Record<AiRole, RoleLimitDraft> => ({
  tutor: limitToDraft(DEFAULT_AI_USAGE_LIMITS.tutor),
  scorer: limitToDraft(DEFAULT_AI_USAGE_LIMITS.scorer),
});

const parseNonnegativeInteger = (value: string): number | null => {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

export const parseRoleLimitDraft = (draft: RoleLimitDraft): RoleUsageLimits | null => {
  const dailyRequestCap = draft.unlimitedDailyRequestCap
    ? null
    : parseNonnegativeInteger(draft.dailyRequestCap);
  const dailyTokenCap = draft.unlimitedDailyTokenCap
    ? null
    : parseNonnegativeInteger(draft.dailyTokenCap);
  const perMinuteRequestLimit = parseNonnegativeInteger(draft.perMinuteRequestLimit);

  if (
    (!draft.unlimitedDailyRequestCap && dailyRequestCap === null) ||
    (!draft.unlimitedDailyTokenCap && dailyTokenCap === null) ||
    perMinuteRequestLimit === null ||
    perMinuteRequestLimit < 1
  ) {
    return null;
  }

  return { dailyRequestCap, dailyTokenCap, perMinuteRequestLimit };
};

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

const keyTestStatus = (response: KeyTestResponse): KeyStatus => response.status;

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

const formatCount = (value: number): string => value.toLocaleString('en-US');

const UsageRoleCard = ({ role, usage }: { role: AiRole; usage: UsageMeter }) => {
  const name = roleName(role);
  const totals = usage.byRole[role];
  const limits = usage.limits[role];
  const tokens = totals.inputTokens + totals.outputTokens;
  const tokenProgress =
    limits.dailyTokenCap === null || limits.dailyTokenCap === 0
      ? 0
      : Math.min(100, (tokens / limits.dailyTokenCap) * 100);
  const requestCap =
    limits.dailyRequestCap === null ? 'No limit' : formatCount(limits.dailyRequestCap);
  const tokenCap = limits.dailyTokenCap === null ? 'No limit' : formatCount(limits.dailyTokenCap);

  return (
    <article className="settings-card usage-card">
      <h3>{name}</h3>
      <div className="settings-usage-row">
        <span>Requests today</span>
        <strong>
          {formatCount(totals.requests)} / {requestCap}
        </strong>
      </div>
      <div className="bar settings-usage-bar" aria-hidden="true">
        <i style={{ width: `${tokenProgress}%` }} />
      </div>
      <div className="settings-usage-row">
        <span>Tokens today</span>
        <strong>
          {formatCount(tokens)} / {tokenCap}
        </strong>
      </div>
      <div className="settings-usage-row settings-usage-subtle">
        <span>Requests this minute</span>
        <strong>
          {formatCount(totals.requestsThisMinute)} / {formatCount(limits.perMinuteRequestLimit)}
        </strong>
      </div>
    </article>
  );
};

const ModelSelect = ({
  role,
  value,
  disabled,
  onChange,
}: {
  role: AiRole;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) => {
  const name = roleName(role);
  const options = MODEL_OPTIONS.some((model) => model.id === value)
    ? MODEL_OPTIONS
    : [{ id: value, name: `Saved model: ${value}` }, ...MODEL_OPTIONS];

  return (
    <div className="settings-field">
      <label className="settings-label" htmlFor={`${role}-model`}>
        {name} model
      </label>
      <select
        id={`${role}-model`}
        className="in settings-select"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {options.map((model) => (
          <option value={model.id} key={model.id}>
            {model.name}
          </option>
        ))}
      </select>
    </div>
  );
};

const LimitField = ({
  role,
  label,
  minimum,
  allowsUnlimited,
  value,
  unlimited,
  disabled,
  onChange,
  onToggleUnlimited,
}: {
  role: AiRole;
  label: string;
  minimum: number;
  allowsUnlimited: boolean;
  value: string;
  unlimited: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onToggleUnlimited: (unlimited: boolean) => void;
}) => {
  const id = `${role}-${label.replaceAll(' ', '-').toLowerCase()}`;

  return (
    <div className="settings-limit-field">
      <label className="settings-label" htmlFor={id}>
        {label}
      </label>
      <input
        className="in"
        id={id}
        type="number"
        min={minimum}
        step={1}
        value={unlimited ? '' : value}
        disabled={disabled || unlimited}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {allowsUnlimited && (
        <label className="settings-unlimited">
          <input
            type="checkbox"
            checked={unlimited}
            disabled={disabled}
            onChange={(event) => onToggleUnlimited(event.currentTarget.checked)}
          />
          No daily cap
        </label>
      )}
    </div>
  );
};

export const SettingsPage = () => {
  const [keys, setKeys] = useState<Record<AiRole, KeyState>>(initialKeyState);
  const [models, setModels] = useState<Record<AiRole, string>>({ ...DEFAULT_MODELS });
  const [limits, setLimits] = useState<Record<AiRole, RoleLimitDraft>>(defaultLimitDrafts);
  const [settingsStatus, setSettingsStatus] = useState<ResourceStatus>('loading');
  const [usageStatus, setUsageStatus] = useState<ResourceStatus>('loading');
  const [usage, setUsage] = useState<UsageMeter | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [usageError, setUsageError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setSettingsStatus('loading');
    setUsageStatus('loading');
    setSettingsError(null);
    setUsageError(null);

    const api = window.learnToVibeCode;
    const settingsRequest = Promise.resolve().then(() =>
      api.getSettings({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
    );
    const usageRequest = Promise.resolve().then(() =>
      api.getUsage({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
    );
    const [settingsResult, usageResult] = await Promise.allSettled([settingsRequest, usageRequest]);

    if (settingsResult.status === 'fulfilled') {
      const settings = settingsResult.value.payload;
      setModels(settings.models);
      setLimits({
        tutor: limitToDraft(settings.usageLimits.tutor),
        scorer: limitToDraft(settings.usageLimits.scorer),
      });
      setSettingsStatus('ready');
    } else {
      setSettingsError('Settings could not be loaded. Try again.');
      setSettingsStatus('error');
    }

    if (usageResult.status === 'fulfilled') {
      setUsage(usageResult.value.payload);
      setUsageStatus('ready');
    } else {
      setUsageError('Usage could not be loaded. Try again.');
      setUsageStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
      const status = keyTestStatus(response.payload);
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

  const setLimit = (role: AiRole, patch: Partial<RoleLimitDraft>): void => {
    setLimits((previous) => ({
      ...previous,
      [role]: { ...previous[role], ...patch },
    }));
    setSaveStatus('idle');
    setSaveError(null);
  };

  const saveSettings = async (): Promise<void> => {
    const tutorLimits = parseRoleLimitDraft(limits.tutor);
    const scorerLimits = parseRoleLimitDraft(limits.scorer);
    if (!tutorLimits || !scorerLimits) {
      setSaveStatus('error');
      setSaveError('Enter whole-number caps. Requests per minute must be at least 1.');
      return;
    }

    setSaveStatus('saving');
    setSaveError(null);
    try {
      const response = await window.learnToVibeCode.updateSettings({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          models,
          usageLimits: { tutor: tutorLimits, scorer: scorerLimits },
        },
      });
      setModels(response.payload.models);
      setLimits({
        tutor: limitToDraft(response.payload.usageLimits.tutor),
        scorer: limitToDraft(response.payload.usageLimits.scorer),
      });
      setUsage((previous) =>
        previous ? { ...previous, limits: response.payload.usageLimits } : previous,
      );
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
      setSaveError('Settings could not be saved. Try again.');
    }
  };

  const refreshUsage = async (): Promise<void> => {
    setUsageStatus('loading');
    setUsageError(null);
    try {
      const response = await window.learnToVibeCode.getUsage({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {},
      });
      setUsage(response.payload);
      setUsageStatus('ready');
    } catch {
      setUsageError('Usage could not be refreshed. Try again.');
      setUsageStatus('error');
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
        <p className="mu">Manage AI connections and local usage limits.</p>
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

      <section className="settings-section" aria-labelledby="settings-models-heading">
        <div className="settings-section-heading">
          <div>
            <h2 id="settings-models-heading">Models and limits</h2>
            <p className="mu">Choose a verified model and set separate limits for each role.</p>
          </div>
        </div>

        {settingsStatus === 'loading' && (
          <p className="settings-feedback" role="status">
            Loading settings…
          </p>
        )}
        {settingsStatus === 'error' && (
          <div className="settings-error-block" role="alert">
            <p>{settingsError}</p>
            <button type="button" className="bt sm" onClick={() => void loadData()}>
              Retry
            </button>
          </div>
        )}

        <div className="settings-card-grid">
          {(['tutor', 'scorer'] as const).map((role) => (
            <article className="settings-card" key={role}>
              <h3>{roleName(role)}</h3>
              <ModelSelect
                role={role}
                value={models[role]}
                disabled={settingsStatus !== 'ready' || saveStatus === 'saving'}
                onChange={(value) => {
                  setModels((previous) => ({ ...previous, [role]: value }));
                  setSaveStatus('idle');
                  setSaveError(null);
                }}
              />
              <div className="settings-limit-grid">
                <LimitField
                  role={role}
                  label="Daily request cap"
                  minimum={0}
                  allowsUnlimited
                  value={limits[role].dailyRequestCap}
                  unlimited={limits[role].unlimitedDailyRequestCap}
                  disabled={settingsStatus !== 'ready' || saveStatus === 'saving'}
                  onChange={(value) => setLimit(role, { dailyRequestCap: value })}
                  onToggleUnlimited={(unlimited) =>
                    setLimit(role, {
                      unlimitedDailyRequestCap: unlimited,
                      dailyRequestCap:
                        !unlimited && limits[role].dailyRequestCap === ''
                          ? (DEFAULT_AI_USAGE_LIMITS[role].dailyRequestCap?.toString() ?? '100')
                          : limits[role].dailyRequestCap,
                    })
                  }
                />
                <LimitField
                  role={role}
                  label="Daily token cap"
                  minimum={0}
                  allowsUnlimited
                  value={limits[role].dailyTokenCap}
                  unlimited={limits[role].unlimitedDailyTokenCap}
                  disabled={settingsStatus !== 'ready' || saveStatus === 'saving'}
                  onChange={(value) => setLimit(role, { dailyTokenCap: value })}
                  onToggleUnlimited={(unlimited) =>
                    setLimit(role, {
                      unlimitedDailyTokenCap: unlimited,
                      dailyTokenCap:
                        !unlimited && limits[role].dailyTokenCap === ''
                          ? (DEFAULT_AI_USAGE_LIMITS[role].dailyTokenCap?.toString() ?? '100000')
                          : limits[role].dailyTokenCap,
                    })
                  }
                />
                <LimitField
                  role={role}
                  label="Requests per minute"
                  minimum={1}
                  allowsUnlimited={false}
                  value={limits[role].perMinuteRequestLimit}
                  unlimited={false}
                  disabled={settingsStatus !== 'ready' || saveStatus === 'saving'}
                  onChange={(value) => setLimit(role, { perMinuteRequestLimit: value })}
                  onToggleUnlimited={() => undefined}
                />
              </div>
            </article>
          ))}
        </div>
        <div className="settings-actions settings-save-row">
          <button
            type="button"
            className="bt pr"
            onClick={() => void saveSettings()}
            disabled={settingsStatus !== 'ready' || saveStatus === 'saving'}
          >
            {saveStatus === 'saving' ? 'Saving…' : 'Save settings'}
          </button>
          {saveStatus === 'saved' && (
            <span className="settings-feedback ok" role="status">
              Settings saved.
            </span>
          )}
          {saveError && (
            <span className="settings-feedback er" role="alert">
              {saveError}
            </span>
          )}
        </div>
      </section>

      <section className="settings-section" aria-labelledby="settings-usage-heading">
        <div className="settings-section-heading">
          <div>
            <h2 id="settings-usage-heading">Usage today</h2>
            <p className="mu">{usage ? `Counts for ${usage.date}.` : 'Daily counts by role.'}</p>
          </div>
          <button
            type="button"
            className="bt sm"
            onClick={() => void refreshUsage()}
            disabled={usageStatus === 'loading'}
          >
            {usageStatus === 'loading' ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
        {usageStatus === 'loading' && (
          <p className="settings-feedback" role="status">
            Loading usage…
          </p>
        )}
        {usageStatus === 'error' && (
          <p className="settings-feedback er" role="alert">
            {usageError}
          </p>
        )}
        {usage && (
          <div className="settings-card-grid">
            <UsageRoleCard role="tutor" usage={usage} />
            <UsageRoleCard role="scorer" usage={usage} />
          </div>
        )}
        <p className="mu settings-cost-note">Cost estimates are unavailable for these models.</p>
      </section>
    </div>
  );
};
