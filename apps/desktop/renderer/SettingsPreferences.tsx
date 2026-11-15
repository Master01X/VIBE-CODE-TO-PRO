import { useEffect, useState, type FocusEvent, type FormEvent } from 'react';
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

          <dl
            className="settings-usage-metrics"
            id={role === 'tutor' ? 'settings-usage' : undefined}
            aria-label={`${roleLabels[role]} usage`}
          >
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
            <p className="er sm" role="alert">
              {validationError}
            </p>
          )}
          {role === 'tutor' && (
            <div className="r" aria-disabled="true">
              <button
                className="tg lock"
                type="button"
                disabled
                aria-label="Warn before unusually large requests: Coming later"
              />
              <span className="sp">Warn before unusually large requests</span>
              <span className="tag lock">Coming later</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
};

export const SettingsPreferences = ({ api }: { readonly api: SettingsPreferencesApi }) => {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [usage, setUsage] = useState<UsageMeter | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [keyHelpOpen, setKeyHelpOpen] = useState(false);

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

  return (
    <>
      <div className="g2" id="settings-models">
        {loading && (
          <section className="pn">
            <div className="ph">
              <span>Models and usage</span>
            </div>
            <div className="pb">
              <p className="mu" role="status" aria-live="polite">
                Loading models and usage…
              </p>
            </div>
          </section>
        )}
        {!loading && loadError && (
          <section className="pn">
            <div className="ph">
              <span>Models and usage</span>
            </div>
            <div className="pb">
              <p className="er" role="alert">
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
          </section>
        )}
        {errorMessage !== null && (
          <p className="er" role="alert">
            {errorMessage}
          </p>
        )}
        {!loading && !loadError && settings !== null && usage !== null && (
          <>
            {(['tutor', 'scorer'] as const).map((role) => (
              <SettingsRolePreferences
                key={role}
                role={role}
                settings={settings}
                usage={usage}
                saving={saving}
                helpOpen={keyHelpOpen}
                onToggleHelp={() => setKeyHelpOpen((open) => !open)}
                onSave={save}
              />
            ))}
          </>
        )}
      </div>
      {usage !== null && (
        <p className="mu sm" role="status">
          Usage for {usage.date}
        </p>
      )}
    </>
  );
};
