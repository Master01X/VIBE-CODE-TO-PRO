import { useEffect, useState, type FocusEvent, type FormEvent, type WheelEvent } from 'react';
import {
  AI_MODEL_OPTIONS,
  type AiRole,
  type AiSettings,
  type SettingsUpdateRequest,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';
import {
  loadSettingsPreferences,
  loadModelCatalog,
  availableModelOptions,
  parseUsageLimitDraft,
  saveSettingsPreferences,
  stepNumberInputValue,
  usageLimitDraft,
  type SettingsPreferencesApi,
  type ModelCatalog,
  type UsageLimitDraft,
} from './settings-preferences.js';
import { useLargeRequestWarningSettings } from './request-warning-settings.js';

const roleLabels: Record<AiRole, string> = { tutor: 'Tutor', scorer: 'Scorer' };
const settingsRoles = ['tutor', 'scorer'] as const;
type ModelCatalogUiStatus = ModelCatalog['status'] | 'loading' | 'error';

interface ModelCatalogUiState {
  readonly status: ModelCatalogUiStatus;
  readonly modelIds: readonly string[];
}

const initialModelCatalogState: Record<AiRole, ModelCatalogUiState> = {
  tutor: { status: 'loading', modelIds: [] },
  scorer: { status: 'loading', modelIds: [] },
};

const modelCatalogMessage = (catalog: ModelCatalogUiState): string => {
  switch (catalog.status) {
    case 'loading':
      return 'Loading available models from NVIDIA…';
    case 'available':
      return catalog.modelIds.length === 0
        ? 'NVIDIA returned no available models.'
        : `${catalog.modelIds.length} models loaded from NVIDIA.`;
    case 'missing_key':
      return 'Save an NVIDIA API key to load available models.';
    case 'invalid_key':
      return 'The saved NVIDIA key was rejected. Check the key in Settings.';
    case 'rate_limited':
      return 'NVIDIA is rate limiting model requests. Try again shortly.';
    case 'offline':
      return 'NVIDIA could not be reached. Check the connection and try again.';
    case 'provider_error':
    case 'error':
      return 'Available models could not be loaded from NVIDIA. Try again.';
  }
};

const formatCap = (cap: number | null): string =>
  cap === null ? 'Unlimited' : cap.toLocaleString();

export const getUsageProgressPercent = (current: number, limit: number | null): number => {
  if (limit === null) return 0;
  if (limit <= 0) return current > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, (current / limit) * 100));
};

const handleNumberInputWheel = (
  event: WheelEvent<HTMLInputElement>,
  onValueChange: (value: string) => void,
): void => {
  if (event.deltaY === 0) return;
  event.preventDefault();
  const input = event.currentTarget;
  const step = Number(input.step);
  const nextValue = stepNumberInputValue(
    input.value,
    Number.isFinite(step) && step > 0 ? step : 1,
    input.min === '' ? null : Number(input.min),
    input.max === '' ? null : Number(input.max),
    event.deltaY < 0 ? 'increment' : 'decrement',
  );
  if (nextValue !== null) onValueChange(nextValue);
};

const RoleUsageMetrics = ({
  role,
  usage,
  limits,
}: {
  readonly role: AiRole;
  readonly usage: UsageMeter['byRole'][AiRole];
  readonly limits: AiSettings['usageLimits'][AiRole];
}) => (
  <>
    <dl className="settings-usage-metrics" aria-label={`${roleLabels[role]} usage`}>
      <div>
        <dt>Requests today</dt>
        <dd>
          {usage.requests} / {formatCap(limits.dailyRequestCap)}
        </dd>
      </div>
      <div>
        <dt>Tokens today</dt>
        <dd>
          {(usage.inputTokens + usage.outputTokens).toLocaleString()} /{' '}
          {formatCap(limits.dailyTokenCap)}
        </dd>
      </div>
      <div>
        <dt>Requests this minute</dt>
        <dd>
          {usage.requestsThisMinute} / {limits.perMinuteRequestLimit}
        </dd>
      </div>
    </dl>
    <p className="mu sm">
      Token counts are {usage.tokenCountsEstimated ? 'estimated' : 'reported by the provider'}.
    </p>
  </>
);

interface UsageLimitRowProps {
  readonly role: AiRole;
  readonly label: string;
  readonly inputId: string;
  readonly currentValue: number;
  readonly limit: number | null;
  readonly inputValue: string;
  readonly min: number;
  readonly step: number;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}

const UsageLimitRow = ({
  role,
  label,
  inputId,
  currentValue,
  limit,
  inputValue,
  min,
  step,
  disabled,
  onChange,
}: UsageLimitRowProps) => {
  const progress = getUsageProgressPercent(currentValue, limit);

  return (
    <div className="settings-usage-row">
      <div className="settings-usage-row-data">
        <div className="settings-usage-row-heading">
          <span>{label}</span>
          <span className="settings-usage-value">
            {currentValue.toLocaleString()} / {formatCap(limit)}
          </span>
        </div>
        <div
          className="settings-usage-track"
          role="progressbar"
          aria-label={`${roleLabels[role]} ${label.toLowerCase()}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={`${currentValue.toLocaleString()} of ${formatCap(limit)}`}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
      <label className="settings-usage-limit" htmlFor={inputId}>
        <span>Limit</span>
        <input
          id={inputId}
          className="in"
          aria-label={`${roleLabels[role]} ${label.toLowerCase()} limit`}
          type="number"
          min={min}
          step={step}
          value={inputValue}
          placeholder={limit === null ? 'Unlimited' : undefined}
          onChange={(event) => onChange(event.currentTarget.value)}
          onWheel={(event) => handleNumberInputWheel(event, onChange)}
          disabled={disabled}
          required={min > 0}
        />
      </label>
    </div>
  );
};

interface RoleDraft {
  readonly modelId: string;
  readonly limits: UsageLimitDraft;
  readonly validationError: string | null;
  readonly saveMessage: string | null;
}

type RoleDrafts = Record<AiRole, RoleDraft>;

const createRoleDrafts = (settings: AiSettings): RoleDrafts => ({
  tutor: {
    modelId: settings.models.tutor,
    limits: usageLimitDraft(settings.usageLimits.tutor),
    validationError: null,
    saveMessage: null,
  },
  scorer: {
    modelId: settings.models.scorer,
    limits: usageLimitDraft(settings.usageLimits.scorer),
    validationError: null,
    saveMessage: null,
  },
});

interface RolePreferencesProps {
  readonly role: AiRole;
  readonly settings: AiSettings;
  readonly usage: UsageMeter;
  readonly saving: boolean;
  readonly helpOpen: boolean;
  readonly onToggleHelp: () => void;
  readonly onSave: (update: SettingsUpdateRequest) => Promise<boolean>;
}

export const SettingsRolePreferences = ({
  role,
  settings,
  usage,
  saving,
  helpOpen,
  onToggleHelp,
  onSave,
}: RolePreferencesProps) => {
  const [modelId, setModelId] = useState(settings.models[role]);
  const [limits, setLimits] = useState<UsageLimitDraft>(() =>
    usageLimitDraft(settings.usageLimits[role]),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const modelListId = `${role}-supported-models`;
  const roleUsage = usage.byRole[role];
  const roleLimits = settings.usageLimits[role];
  const savedModel = settings.models[role];
  const savedDailyRequestCap = roleLimits.dailyRequestCap;
  const savedDailyTokenCap = roleLimits.dailyTokenCap;
  const savedPerMinuteRequestLimit = roleLimits.perMinuteRequestLimit;

  useEffect(() => {
    setModelId(savedModel);
    setLimits({
      dailyRequestCap: savedDailyRequestCap?.toString() ?? '',
      dailyTokenCap: savedDailyTokenCap?.toString() ?? '',
      perMinuteRequestLimit: savedPerMinuteRequestLimit.toString(),
    });
  }, [role, savedModel, savedDailyRequestCap, savedDailyTokenCap, savedPerMinuteRequestLimit]);

  useEffect(() => {
    if (saveMessage === null) return;
    const timeout = window.setTimeout(() => setSaveMessage(null), 1800);
    return () => window.clearTimeout(timeout);
  }, [saveMessage]);

  const updateLimit = (field: keyof UsageLimitDraft, value: string): void => {
    setLimits((current) => ({ ...current, [field]: value }));
    setValidationError(null);
    setSaveMessage(null);
  };

  const save = async (): Promise<void> => {
    if (saving) return;
    const model = modelId.trim();
    if (model.length === 0 || model.length > 200) {
      setValidationError('Enter a model ID between 1 and 200 characters.');
      return;
    }

    const parsedLimits = parseUsageLimitDraft(limits);
    if (!parsedLimits.success) {
      setValidationError(
        'Use whole numbers for caps. Leave daily caps blank for unlimited; requests per minute must be positive.',
      );
      return;
    }

    const savedLimits = usageLimitDraft(roleLimits);
    const hasChanges =
      model !== savedModel ||
      limits.dailyRequestCap.trim() !== savedLimits.dailyRequestCap ||
      limits.dailyTokenCap.trim() !== savedLimits.dailyTokenCap ||
      limits.perMinuteRequestLimit.trim() !== savedLimits.perMinuteRequestLimit;
    if (!hasChanges) return;

    setValidationError(null);
    setSaveMessage(null);
    const saved = await onSave({
      models: { [role]: model },
      usageLimits: { [role]: parsedLimits.limits },
    });
    if (saved) setSaveMessage('Saved');
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void save();
  };

  const saveOnBlur = (event: FocusEvent<HTMLFormElement>): void => {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
      void save();
    }
  };

  return (
    <section className="pn" aria-labelledby={`${role}-model-title`}>
      <div className="ph">
        <span id={`${role}-model-title`}>{roleLabels[role]} model and limits</span>
        {saveMessage && (
          <span className="tag ok" role="status" aria-live="polite">
            {saveMessage}
          </span>
        )}
      </div>
      <div className="pb">
        <form className="c" onSubmit={submit} onBlur={saveOnBlur}>
          <label className="lbl" htmlFor={`${role}-model`}>
            Model ID
          </label>
          <input
            id={`${role}-model`}
            className="in"
            type="text"
            list={modelListId}
            maxLength={200}
            value={modelId}
            onChange={(event) => {
              setModelId(event.currentTarget.value);
              setValidationError(null);
              setSaveMessage(null);
            }}
            disabled={saving}
            required
          />
          <datalist id={modelListId}>
            {AI_MODEL_OPTIONS[role].map((model) => (
              <option key={model.id} value={model.id} label={model.label} />
            ))}
          </datalist>
          <p className="mu sm">
            Choose a listed model or enter another model ID supported by NVIDIA.
          </p>
          {role === 'tutor' && (
            <>
              <button className="bt sm gh" type="button" onClick={onToggleHelp}>
                How to get a key
              </button>
              {helpOpen && (
                <p className="mu sm" role="status">
                  Create an NVIDIA API key, then paste it in the Tutor or Scorer key field above.
                  Keep the key private.
                </p>
              )}
            </>
          )}

          <RoleUsageMetrics role={role} usage={roleUsage} limits={roleLimits} />

          <div className="settings-limit-fields">
            <label htmlFor={`${role}-daily-request-cap`}>Daily request cap</label>
            <input
              id={`${role}-daily-request-cap`}
              className="in"
              type="number"
              min={0}
              step={1}
              value={limits.dailyRequestCap}
              placeholder="Unlimited"
              onChange={(event) => updateLimit('dailyRequestCap', event.currentTarget.value)}
              onWheel={(event) =>
                handleNumberInputWheel(event, (value) => updateLimit('dailyRequestCap', value))
              }
              disabled={saving}
            />
            <label htmlFor={`${role}-daily-token-cap`}>Daily token cap</label>
            <input
              id={`${role}-daily-token-cap`}
              className="in"
              type="number"
              min={0}
              step={1}
              value={limits.dailyTokenCap}
              placeholder="Unlimited"
              onChange={(event) => updateLimit('dailyTokenCap', event.currentTarget.value)}
              onWheel={(event) =>
                handleNumberInputWheel(event, (value) => updateLimit('dailyTokenCap', value))
              }
              disabled={saving}
            />
            <label htmlFor={`${role}-per-minute-limit`}>Requests per minute</label>
            <input
              id={`${role}-per-minute-limit`}
              className="in"
              type="number"
              min={1}
              step={1}
              value={limits.perMinuteRequestLimit}
              onChange={(event) => updateLimit('perMinuteRequestLimit', event.currentTarget.value)}
              onWheel={(event) =>
                handleNumberInputWheel(event, (value) =>
                  updateLimit('perMinuteRequestLimit', value),
                )
              }
              disabled={saving}
              required
            />
          </div>
          {validationError !== null && (
            <p className="er sm" role="alert">
              {validationError}
            </p>
          )}
        </form>
      </div>
    </section>
  );
};

export const SettingsPreferences = ({
  api,
  onUsageLoaded,
  activeSection,
  modelRefreshRevision = 0,
}: {
  readonly api: SettingsPreferencesApi;
  readonly onUsageLoaded: (usage: UsageMeter) => void;
  readonly activeSection: 'settings-keys' | 'settings-usage';
  readonly modelRefreshRevision?: number;
}) => {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [usage, setUsage] = useState<UsageMeter | null>(null);
  const [drafts, setDrafts] = useState<RoleDrafts | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [keyHelpOpen, setKeyHelpOpen] = useState(false);
  const [modelCatalog, setModelCatalog] =
    useState<Record<AiRole, ModelCatalogUiState>>(initialModelCatalogState);
  const [modelRefreshAttempt, setModelRefreshAttempt] = useState(0);
  const settingsLoaded = settings !== null;
  const requestWarning = useLargeRequestWarningSettings();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    void loadSettingsPreferences(api)
      .then((data) => {
        if (!active) return;
        setSettings(data.settings);
        setUsage(data.usage);
        onUsageLoaded(data.usage);
        setDrafts(createRoleDrafts(data.settings));
        setErrorMessage(null);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, loadAttempt, onUsageLoaded]);

  useEffect(() => {
    if (activeSection !== 'settings-keys' || loading || loadError || !settingsLoaded) return;

    let active = true;
    setModelCatalog({
      tutor: { status: 'loading', modelIds: [] },
      scorer: { status: 'loading', modelIds: [] },
    });
    const loadRoleCatalog = async (role: AiRole): Promise<ModelCatalogUiState> => {
      try {
        const catalog = await loadModelCatalog(api, role);
        return { status: catalog.status, modelIds: catalog.modelIds };
      } catch {
        return { status: 'error', modelIds: [] };
      }
    };
    void Promise.all([loadRoleCatalog('tutor'), loadRoleCatalog('scorer')]).then(
      ([tutor, scorer]) => {
        if (!active) return;
        setModelCatalog({ tutor, scorer });
      },
    );

    return () => {
      active = false;
    };
  }, [
    activeSection,
    api,
    loading,
    loadError,
    loadAttempt,
    modelRefreshAttempt,
    modelRefreshRevision,
    settingsLoaded,
  ]);

  const save = async (update: SettingsUpdateRequest): Promise<boolean> => {
    setSaving(true);
    setErrorMessage(null);
    try {
      const result = await saveSettingsPreferences(api, update);
      if (!result.success) {
        setErrorMessage(result.message);
        return false;
      }

      setSettings(result.settings);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const modelCatalogLoading = settingsRoles.some((role) => modelCatalog[role].status === 'loading');

  useEffect(() => {
    if (drafts === null) return;
    const timers = settingsRoles
      .filter((role) => drafts[role].saveMessage !== null)
      .map((role) =>
        window.setTimeout(
          () =>
            setDrafts((current) =>
              current === null
                ? current
                : { ...current, [role]: { ...current[role], saveMessage: null } },
            ),
          1800,
        ),
      );
    return () => timers.forEach(window.clearTimeout);
  }, [drafts]);

  const updateDraft = (role: AiRole, values: Partial<RoleDraft>): void => {
    setDrafts((current) =>
      current === null
        ? current
        : {
            ...current,
            [role]: {
              ...current[role],
              ...values,
              validationError: null,
              saveMessage: null,
            },
          },
    );
  };

  const updateLimit = (role: AiRole, field: keyof UsageLimitDraft, value: string): void => {
    setDrafts((current) =>
      current === null
        ? current
        : {
            ...current,
            [role]: {
              ...current[role],
              limits: { ...current[role].limits, [field]: value },
              validationError: null,
              saveMessage: null,
            },
          },
    );
  };

  const saveRole = async (role: AiRole): Promise<void> => {
    if (saving || settings === null || drafts === null) return;

    const draft = drafts[role];
    const model = draft.modelId.trim();
    if (model.length === 0 || model.length > 200) {
      updateDraft(role, { validationError: 'Enter a model ID between 1 and 200 characters.' });
      return;
    }

    const parsedLimits = parseUsageLimitDraft(draft.limits);
    if (!parsedLimits.success) {
      updateDraft(role, {
        validationError:
          'Use whole numbers for caps. Leave daily caps blank for unlimited; requests per minute must be positive.',
      });
      return;
    }

    const savedLimits = usageLimitDraft(settings.usageLimits[role]);
    const hasChanges =
      model !== settings.models[role] ||
      draft.limits.dailyRequestCap.trim() !== savedLimits.dailyRequestCap ||
      draft.limits.dailyTokenCap.trim() !== savedLimits.dailyTokenCap ||
      draft.limits.perMinuteRequestLimit.trim() !== savedLimits.perMinuteRequestLimit;
    if (!hasChanges) return;

    const saved = await save({
      models: { [role]: model },
      usageLimits: { [role]: parsedLimits.limits },
    });
    if (saved) {
      setDrafts((current) =>
        current === null
          ? current
          : {
              ...current,
              [role]: { ...current[role], validationError: null, saveMessage: 'Saved' },
            },
      );
    }
  };

  const submit = (role: AiRole, event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void saveRole(role);
  };

  const saveOnBlur = (role: AiRole, event: FocusEvent<HTMLFormElement>): void => {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
      void saveRole(role);
    }
  };

  return (
    <div className="settings-preferences">
      {activeSection === 'settings-keys' && (
        <div id="settings-models">
          <div className="g2 settings-model-grid">
            {loading && (
              <section className="pn">
                <div className="ph">
                  <span>Models</span>
                </div>
                <div className="pb">
                  <p className="mu" role="status" aria-live="polite">
                    Loading models…
                  </p>
                </div>
              </section>
            )}
            {!loading && loadError && (
              <section className="pn">
                <div className="ph">
                  <span>Models</span>
                </div>
                <div className="pb">
                  <p className="er" role="alert">
                    Settings could not be loaded.
                  </p>
                  <button
                    type="button"
                    className="bt"
                    onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                  >
                    Retry
                  </button>
                </div>
              </section>
            )}
            {errorMessage !== null && (
              <p className="er" role="alert">
                {errorMessage}
              </p>
            )}
            {!loading && !loadError && settings !== null && usage !== null && drafts !== null && (
              <section className="pn">
                <div className="ph">
                  <span>Models</span>
                  <div className="r wr">
                    <button
                      className="bt sm"
                      type="button"
                      disabled={modelCatalogLoading}
                      onClick={() => setModelRefreshAttempt((attempt) => attempt + 1)}
                    >
                      Refresh models
                    </button>
                    <button
                      className="bt sm gh"
                      type="button"
                      onClick={() => setKeyHelpOpen((open) => !open)}
                    >
                      How to get a key
                    </button>
                  </div>
                </div>
                <div className="pb">
                  <div className="settings-model-roles">
                    {settingsRoles.map((role) => {
                      const catalog = modelCatalog[role];
                      const options = availableModelOptions(role, catalog);
                      const statusIsError =
                        catalog.status === 'invalid_key' ||
                        catalog.status === 'rate_limited' ||
                        catalog.status === 'offline' ||
                        catalog.status === 'provider_error' ||
                        catalog.status === 'error';

                      return (
                        <form
                          className="settings-preferences-form"
                          key={role}
                          onSubmit={(event) => submit(role, event)}
                          onBlur={(event) => saveOnBlur(role, event)}
                        >
                          <label className="lbl" htmlFor={`${role}-model`}>
                            {roleLabels[role]} model
                          </label>
                          <input
                            id={`${role}-model`}
                            className="in"
                            type="text"
                            list={`${role}-supported-models`}
                            maxLength={200}
                            value={drafts[role].modelId}
                            onChange={(event) =>
                              updateDraft(role, { modelId: event.currentTarget.value })
                            }
                            disabled={saving}
                            required
                          />
                          <datalist id={`${role}-supported-models`}>
                            {options.map((model) => (
                              <option key={model.id} value={model.id} label={model.label} />
                            ))}
                          </datalist>
                          <p
                            className={statusIsError ? 'er sm' : 'mu sm'}
                            role={statusIsError ? 'alert' : 'status'}
                            aria-live="polite"
                          >
                            {modelCatalogMessage(catalog)}
                          </p>
                          {role === 'tutor' && keyHelpOpen && (
                            <p className="mu sm" role="status">
                              Create an NVIDIA API key, then paste it in the Tutor or Scorer key
                              field above. Keep the key private.
                            </p>
                          )}
                          {drafts[role].validationError !== null && (
                            <p className="er sm" role="alert">
                              {drafts[role].validationError}
                            </p>
                          )}
                          {drafts[role].saveMessage !== null && (
                            <span className="tag ok" role="status" aria-live="polite">
                              {drafts[role].saveMessage}
                            </span>
                          )}
                        </form>
                      );
                    })}
                  </div>
                  <p className="mu sm">
                    Coaching and scoring can run on different models and budgets.
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
      {activeSection === 'settings-usage' && (
        <div className="settings-category" id="settings-usage">
          <div className="g2 settings-usage-grid">
            {loading && (
              <section className="pn">
                <div className="ph">
                  <span>Usage and limits</span>
                </div>
                <div className="pb">
                  <p className="mu" role="status" aria-live="polite">
                    Loading usage and limits…
                  </p>
                </div>
              </section>
            )}
            {!loading && loadError && (
              <section className="pn">
                <div className="ph">
                  <span>Usage and limits</span>
                </div>
                <div className="pb">
                  <p className="er" role="alert">
                    Settings could not be loaded.
                  </p>
                  <button
                    type="button"
                    className="bt"
                    onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                  >
                    Retry
                  </button>
                </div>
              </section>
            )}
            {errorMessage !== null && (
              <p className="er" role="alert">
                {errorMessage}
              </p>
            )}
            {!loading && !loadError && settings !== null && usage !== null && drafts !== null && (
              <section className="pn">
                <div className="ph">
                  <span>Usage and limits</span>
                  <span className="tag">Today, {usage.date}</span>
                </div>
                <div className="pb">
                  <div className="settings-usage-roles">
                    {settingsRoles.map((role) => {
                      const roleUsage = usage.byRole[role];
                      const roleLimits = settings.usageLimits[role];
                      const roleDraft = drafts[role];
                      return (
                        <form
                          className="settings-preferences-form settings-usage-role"
                          key={role}
                          onSubmit={(event) => submit(role, event)}
                          onBlur={(event) => saveOnBlur(role, event)}
                        >
                          <div className="settings-usage-role-heading">
                            <span className={`settings-usage-dot ${role}`} aria-hidden="true" />
                            <b>{roleLabels[role]}</b>
                            <span className="mu">
                              {role === 'tutor' ? 'Coaching and questions' : 'Submission feedback'}
                            </span>
                            {roleDraft.saveMessage !== null && (
                              <span className="tag ok" role="status" aria-live="polite">
                                {roleDraft.saveMessage}
                              </span>
                            )}
                          </div>
                          <div className="settings-usage-rows">
                            <UsageLimitRow
                              role={role}
                              label="Requests per day"
                              inputId={`${role}-daily-request-cap`}
                              currentValue={roleUsage.requests}
                              limit={roleLimits.dailyRequestCap}
                              inputValue={roleDraft.limits.dailyRequestCap}
                              min={0}
                              step={1}
                              disabled={saving}
                              onChange={(value) => updateLimit(role, 'dailyRequestCap', value)}
                            />
                            <UsageLimitRow
                              role={role}
                              label="Tokens per day"
                              inputId={`${role}-daily-token-cap`}
                              currentValue={roleUsage.inputTokens + roleUsage.outputTokens}
                              limit={roleLimits.dailyTokenCap}
                              inputValue={roleDraft.limits.dailyTokenCap}
                              min={0}
                              step={1000}
                              disabled={saving}
                              onChange={(value) => updateLimit(role, 'dailyTokenCap', value)}
                            />
                            <UsageLimitRow
                              role={role}
                              label="Requests per minute"
                              inputId={`${role}-per-minute-limit`}
                              currentValue={roleUsage.requestsThisMinute}
                              limit={roleLimits.perMinuteRequestLimit}
                              inputValue={roleDraft.limits.perMinuteRequestLimit}
                              min={1}
                              step={1}
                              disabled={saving}
                              onChange={(value) =>
                                updateLimit(role, 'perMinuteRequestLimit', value)
                              }
                            />
                          </div>
                          <p className="mu sm">
                            Token counts are{' '}
                            {roleUsage.tokenCountsEstimated
                              ? 'estimated'
                              : 'reported by the provider'}
                            .
                          </p>
                          {roleDraft.validationError !== null && (
                            <p className="er sm" role="alert">
                              {roleDraft.validationError}
                            </p>
                          )}
                        </form>
                      );
                    })}
                  </div>
                </div>
                <div className="settings-large-request-warning">
                  <label className="r">
                    <input
                      type="checkbox"
                      checked={requestWarning.settings.enabled}
                      onChange={(event) =>
                        requestWarning.update({ enabled: event.currentTarget.checked })
                      }
                    />
                    <span className="sp">Warn before unusually large requests</span>
                  </label>
                  <label className="r">
                    <span className="sp">Request size threshold</span>
                    <select
                      className="in settings-warning-limit"
                      value={requestWarning.settings.characterLimit}
                      disabled={!requestWarning.settings.enabled}
                      onChange={(event) =>
                        requestWarning.update({
                          characterLimit: Number(event.currentTarget.value),
                        })
                      }
                    >
                      {[4000, 8000, 12_000, 16_000, 20_000].map((limit) => (
                        <option key={limit} value={limit}>
                          {limit.toLocaleString()}
                        </option>
                      ))}
                    </select>
                    <span className="mu sm">characters</span>
                  </label>
                  {requestWarning.error !== null && (
                    <p className="er sm" role="alert">
                      {requestWarning.error}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
          {!loading && !loadError && settings !== null && usage !== null && (
            <p className="settings-usage-note mu sm">
              Scroll over a limit field to adjust it; token limits move in steps of 1,000.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
