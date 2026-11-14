import { useEffect, useState, type FormEvent } from 'react';
import {
  AI_MODEL_OPTIONS,
  type AiRole,
  type AiSettings,
  type SettingsUpdateRequest,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';
import {
  loadSettingsPreferences,
  parseUsageLimitDraft,
  refreshSettingsUsage,
  saveSettingsPreferences,
  usageLimitDraft,
  type SettingsPreferencesApi,
  type UsageLimitDraft,
} from './settings-preferences.js';

const roleLabels: Record<AiRole, string> = { tutor: 'Tutor', scorer: 'Scorer' };

const formatCap = (cap: number | null): string => (cap === null ? 'Unlimited' : String(cap));

interface RolePreferencesProps {
  readonly role: AiRole;
  readonly settings: AiSettings;
  readonly usage: UsageMeter;
  readonly saving: boolean;
  readonly onSave: (update: SettingsUpdateRequest) => Promise<boolean>;
}

export const SettingsRolePreferences = ({
  role,
  settings,
  usage,
  saving,
  onSave,
}: RolePreferencesProps) => {
  const [modelId, setModelId] = useState(settings.models[role]);
  const [limits, setLimits] = useState<UsageLimitDraft>(() =>
    usageLimitDraft(settings.usageLimits[role]),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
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

  const updateLimit = (field: keyof UsageLimitDraft, value: string): void => {
    setLimits((current) => ({ ...current, [field]: value }));
    setValidationError(null);
  };

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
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

    setValidationError(null);
    await onSave({
      models: { [role]: model },
      usageLimits: { [role]: parsedLimits.limits },
    });
  };

  return (
    <section
      className="card settings-role settings-preferences-role"
      aria-labelledby={`${role}-model-title`}
    >
      <header className="settings-role-heading">
        <div>
          <h3 id={`${role}-model-title`}>{roleLabels[role]}</h3>
          <p className="mu sm">{role === 'tutor' ? 'Learning guidance' : 'Submission feedback'}</p>
        </div>
      </header>

      <form className="settings-preferences-form" onSubmit={(event) => void save(event)}>
        <label htmlFor={`${role}-model`}>Model ID</label>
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

        <dl className="settings-usage-metrics" aria-label={`${roleLabels[role]} usage`}>
          <div>
            <dt>Requests today</dt>
            <dd>
              {roleUsage.requests} / {formatCap(roleLimits.dailyRequestCap)}
            </dd>
          </div>
          <div>
            <dt>Tokens today</dt>
            <dd>{(roleUsage.inputTokens + roleUsage.outputTokens).toLocaleString()}</dd>
          </div>
          <div>
            <dt>Requests this minute</dt>
            <dd>
              {roleUsage.requestsThisMinute} / {roleLimits.perMinuteRequestLimit}
            </dd>
          </div>
        </dl>
        <p className="mu sm">
          Token counts are{' '}
          {roleUsage.tokenCountsEstimated ? 'estimated' : 'reported by the provider'}.
        </p>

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
            disabled={saving}
            required
          />
        </div>
        {validationError !== null && (
          <p className="settings-preferences-error" role="alert">
            {validationError}
          </p>
        )}
        <div className="settings-key-actions">
          <button type="submit" className="bt pr" disabled={saving}>
            {saving ? 'Saving…' : 'Save model and limits'}
          </button>
        </div>
      </form>
    </section>
  );
};

export const SettingsPreferences = ({ api }: { readonly api: SettingsPreferencesApi }) => {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [usage, setUsage] = useState<UsageMeter | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    void loadSettingsPreferences(api)
      .then((data) => {
        if (!active) return;
        setSettings(data.settings);
        setUsage(data.usage);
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
  }, [api, loadAttempt]);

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

  const refreshUsage = async (): Promise<void> => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      setUsage(await refreshSettingsUsage(api));
    } catch {
      setErrorMessage('Usage could not be refreshed. Try again.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section className="card settings-preferences" aria-labelledby="settings-preferences-title">
      <header className="settings-role-heading">
        <div>
          <h3 id="settings-preferences-title">Models, usage, and limits</h3>
          <p className="mu sm">Tutor and Scorer usage is tracked separately.</p>
        </div>
        {usage !== null && <span className="tag">Usage for {usage.date}</span>}
      </header>

      {loading && (
        <p className="mu" role="status" aria-live="polite">
          Loading models and usage…
        </p>
      )}
      {!loading && loadError && (
        <div className="settings-preferences-load-error">
          <p className="settings-preferences-error" role="alert">
            Models and usage could not be loaded.
          </p>
          <button
            type="button"
            className="bt"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {errorMessage !== null && (
        <p className="settings-preferences-error" role="alert">
          {errorMessage}
        </p>
      )}
      {!loading && !loadError && settings !== null && usage !== null && (
        <>
          <div className="settings-preferences-roles">
            {(['tutor', 'scorer'] as const).map((role) => (
              <SettingsRolePreferences
                key={role}
                role={role}
                settings={settings}
                usage={usage}
                saving={saving}
                onSave={save}
              />
            ))}
          </div>
          <button
            type="button"
            className="bt"
            onClick={() => void refreshUsage()}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing usage…' : 'Refresh usage'}
          </button>
        </>
      )}
    </section>
  );
};
