import { renderToStaticMarkup } from 'react-dom/server';
import {
  DEFAULT_AI_USAGE_LIMITS,
  IPC_SCHEMA_VERSION,
  type AiSettings,
  type SettingsUpdateRequest,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';
import { describe, expect, it, vi } from 'vitest';
import { getUsageProgressPercent, SettingsRolePreferences } from './SettingsPreferences.js';
import {
  availableModelOptions,
  loadSettingsPreferences,
  loadModelCatalog,
  parseUsageLimitDraft,
  saveSettingsPreferences,
  stepNumberInputValue,
  updateSettingsPreferences,
  type SettingsPreferencesApi,
} from './settings-preferences.js';

const settings: AiSettings = {
  models: { tutor: 'tutor-model', scorer: 'scorer-model' },
  usageLimits: DEFAULT_AI_USAGE_LIMITS,
};

const tutorTotals: UsageMeter['total'] = {
  requests: 2,
  requestsThisMinute: 1,
  inputTokens: 100,
  outputTokens: 60,
  estimatedCostUsd: 0.01,
  tokenCountsEstimated: true,
};

const scorerTotals: UsageMeter['total'] = {
  requests: 1,
  requestsThisMinute: 1,
  inputTokens: 30,
  outputTokens: 10,
  estimatedCostUsd: 0.01,
  tokenCountsEstimated: false,
};

const allUsageTotals: UsageMeter['total'] = {
  requests: tutorTotals.requests + scorerTotals.requests,
  requestsThisMinute: tutorTotals.requestsThisMinute + scorerTotals.requestsThisMinute,
  inputTokens: tutorTotals.inputTokens + scorerTotals.inputTokens,
  outputTokens: tutorTotals.outputTokens + scorerTotals.outputTokens,
  estimatedCostUsd: tutorTotals.estimatedCostUsd + scorerTotals.estimatedCostUsd,
  tokenCountsEstimated: true,
};

const usage: UsageMeter = {
  date: '2026-03-10',
  byRole: { tutor: tutorTotals, scorer: scorerTotals },
  total: allUsageTotals,
  limits: DEFAULT_AI_USAGE_LIMITS,
};

const createApi = () =>
  ({
    getSettings: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: settings })),
    updateSettings: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: settings })),
    getUsage: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: usage })),
    listModels: vi.fn(async ({ payload }) => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        role: payload.role,
        status: 'available' as const,
        modelIds: ['nvidia/live-model'],
      },
    })),
  }) satisfies SettingsPreferencesApi;

describe('settings preferences', () => {
  it('keeps usage progress within the displayed limit', () => {
    expect(getUsageProgressPercent(41_200, 100_000)).toBeCloseTo(41.2);
    expect(getUsageProgressPercent(120, 100)).toBe(100);
    expect(getUsageProgressPercent(1, 0)).toBe(100);
    expect(getUsageProgressPercent(500, null)).toBe(0);
  });

  it('steps numeric values with bounds for mouse-wheel input', () => {
    expect(stepNumberInputValue('10', 1, 0, null, 'increment')).toBe('11');
    expect(stepNumberInputValue('10', 1, 0, null, 'decrement')).toBe('9');
    expect(stepNumberInputValue('0', 1, 0, null, 'decrement')).toBeNull();
    expect(stepNumberInputValue('', 1, 0, null, 'decrement')).toBeNull();
    expect(stepNumberInputValue('99', 1, 0, 100, 'increment')).toBe('100');
  });

  it('displays independent usage and configured unlimited caps for a role', () => {
    const unlimitedSettings: AiSettings = {
      ...settings,
      usageLimits: {
        ...settings.usageLimits,
        tutor: {
          ...settings.usageLimits.tutor,
          dailyRequestCap: null,
          dailyTokenCap: null,
        },
      },
    };
    const markup = renderToStaticMarkup(
      <SettingsRolePreferences
        role="tutor"
        settings={unlimitedSettings}
        usage={usage}
        saving={false}
        helpOpen={false}
        onToggleHelp={vi.fn()}
        onSave={async () => true}
      />,
    );

    expect(markup).toContain('Tutor model and limits');
    expect(markup).toContain('value="tutor-model"');
    expect(markup).toContain('Requests today');
    expect(markup).toContain('Tokens today');
    expect(markup).toContain('Requests this minute');
    expect(markup).toContain('2 / Unlimited');
    expect(markup).toContain('160');
    expect(markup).toContain(`1 / ${settings.usageLimits.tutor.perMinuteRequestLimit}`);
    expect(markup).toContain('160 / Unlimited');
    expect(markup).toContain('Token counts are');
    expect(markup.match(/placeholder="Unlimited"/g)).toHaveLength(2);
    expect(markup).toContain('value="nvidia/nemotron-3.5-super-vl-120b-a12b"');
    expect(markup).not.toContain('value="nvidia/nemotron-3.5-lightning-30b-a3b"');
  });

  it('disables model and cap fields while settings are saving without a save button', () => {
    const markup = renderToStaticMarkup(
      <SettingsRolePreferences
        role="scorer"
        settings={settings}
        usage={usage}
        saving
        helpOpen={false}
        onToggleHelp={vi.fn()}
        onSave={async () => true}
      />,
    );

    expect(markup).toContain('disabled=""');
    expect(markup).not.toContain('Save model and limits');
    expect(markup).toContain('Requests per minute');
  });

  it('loads settings and usage through the typed preload requests', async () => {
    const api = createApi();

    await expect(loadSettingsPreferences(api)).resolves.toEqual({ settings, usage });

    expect(api.getSettings).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    expect(api.getUsage).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
  });

  it('loads the selected role model catalog from the NVIDIA IPC route', async () => {
    const api = createApi();

    await expect(loadModelCatalog(api, 'scorer')).resolves.toEqual({
      role: 'scorer',
      status: 'available',
      modelIds: ['nvidia/live-model'],
    });
    expect(api.listModels).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { role: 'scorer' },
    });
  });

  it('uses NVIDIA model IDs for suggestions and defaults only when the catalog is unavailable', () => {
    expect(
      availableModelOptions('tutor', {
        status: 'available',
        modelIds: ['nvidia/current-model'],
      }),
    ).toEqual([{ id: 'nvidia/current-model', label: 'nvidia/current-model' }]);
    expect(availableModelOptions('tutor', { status: 'missing_key', modelIds: [] })).toContainEqual({
      id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      label: 'NVIDIA Nemotron 3.5 Super VL 120B A12B',
    });
  });

  it('updates model IDs and role limits without changing other settings', async () => {
    const api = createApi();
    const update: SettingsUpdateRequest = {
      models: { scorer: 'custom-scorer' },
      usageLimits: { scorer: { dailyRequestCap: null } },
    };

    await expect(updateSettingsPreferences(api, update)).resolves.toEqual(settings);

    expect(api.updateSettings).toHaveBeenCalledExactlyOnceWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: update,
    });
  });

  it('returns fixed safe text instead of settings IPC error details', async () => {
    const api = createApi();
    const privateDetail = 'synthetic provider diagnostic detail';
    api.updateSettings.mockRejectedValue(new Error(privateDetail));

    const result = await saveSettingsPreferences(api, {
      models: { tutor: 'next-model' },
    });

    expect(result).toEqual({
      success: false,
      message: 'Settings could not be saved. Check the values and try again.',
    });
    expect(JSON.stringify(result)).not.toContain(privateDetail);
  });

  it('allows blank daily caps for unlimited use but requires a positive minute limit', () => {
    expect(
      parseUsageLimitDraft({
        dailyRequestCap: '',
        dailyTokenCap: '2500',
        perMinuteRequestLimit: '2',
      }),
    ).toEqual({
      success: true,
      limits: { dailyRequestCap: null, dailyTokenCap: 2500, perMinuteRequestLimit: 2 },
    });
    expect(
      parseUsageLimitDraft({
        dailyRequestCap: '10',
        dailyTokenCap: '2500',
        perMinuteRequestLimit: '',
      }),
    ).toEqual({ success: false });
  });

  it.each(['-1', '1.5', '1e3', '9007199254740992'])(
    'rejects invalid cap value %s',
    (invalidCap) => {
      expect(
        parseUsageLimitDraft({
          dailyRequestCap: invalidCap,
          dailyTokenCap: '',
          perMinuteRequestLimit: '1',
        }),
      ).toEqual({ success: false });
    },
  );

  it.each(['0', '-1', '1.5'])('rejects invalid requests-per-minute value %s', (value) => {
    expect(
      parseUsageLimitDraft({
        dailyRequestCap: '',
        dailyTokenCap: '',
        perMinuteRequestLimit: value,
      }),
    ).toEqual({ success: false });
  });
});
