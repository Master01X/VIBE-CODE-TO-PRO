// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  DEFAULT_AI_USAGE_LIMITS,
  IPC_SCHEMA_VERSION,
  type PreloadApi,
  type UsageMeter,
} from '@learn-to-vibe-code/shared';
import { getKeyStatusPresentation, parseRoleLimitDraft, SettingsPage } from './SettingsPage.js';

type SettingsApi = Pick<PreloadApi, 'getSettings' | 'getUsage' | 'updateSettings'>;
type MockSettingsApi = {
  getSettings: Mock<SettingsApi['getSettings']>;
  getUsage: Mock<SettingsApi['getUsage']>;
  updateSettings: Mock<SettingsApi['updateSettings']>;
};

const settingsResponse: Awaited<ReturnType<PreloadApi['getSettings']>> = {
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: {
    models: {
      tutor: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      scorer: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    },
    usageLimits: DEFAULT_AI_USAGE_LIMITS,
  },
};

const emptyUsageTotals = () => ({
  requests: 0,
  requestsThisMinute: 0,
  inputTokens: 0,
  outputTokens: 0,
  estimatedCostUsd: 0,
  tokenCountsEstimated: false,
});

const usageResponse = (date: string): Awaited<ReturnType<PreloadApi['getUsage']>> => {
  const totals = emptyUsageTotals();
  const meter: UsageMeter = {
    date,
    byRole: { tutor: totals, scorer: totals },
    total: totals,
    limits: DEFAULT_AI_USAGE_LIMITS,
  };
  return { schemaVersion: IPC_SCHEMA_VERSION, payload: meter };
};

const createApi = (overrides: Partial<MockSettingsApi> = {}): MockSettingsApi => {
  const api: MockSettingsApi = {
    getSettings: vi.fn<SettingsApi['getSettings']>().mockResolvedValue(settingsResponse),
    getUsage: vi.fn<SettingsApi['getUsage']>().mockResolvedValue(usageResponse('2026-05-01')),
    updateSettings: vi.fn<SettingsApi['updateSettings']>().mockResolvedValue(settingsResponse),
    ...overrides,
  };
  Object.defineProperty(window, 'learnToVibeCode', { configurable: true, value: api });
  return api;
};

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'learnToVibeCode');
});

describe('settings page', () => {
  it('renders independent, labeled key controls without pre-filling a secret', () => {
    const markup = renderToStaticMarkup(<SettingsPage />);

    expect(markup).toContain('Tutor API key');
    expect(markup).toContain('Scorer API key');
    expect(markup).toContain('type="password"');
    expect(markup).toContain('Test to check whether a key is saved.');
    expect(markup).toContain('Test a key only when you choose to.');
    expect(markup).toContain('Daily request cap');
    expect(markup).toContain('Usage today');
  });

  it('maps every key test result to a safe, user-facing status', () => {
    expect(getKeyStatusPresentation('valid').message).toBe('Connection verified.');
    expect(getKeyStatusPresentation('missing_key').label).toBe('No key');
    expect(getKeyStatusPresentation('invalid_key').message).toContain('rejected');
    expect(getKeyStatusPresentation('rate_limited').label).toBe('Rate limited');
    expect(getKeyStatusPresentation('offline').label).toBe('Offline');
    expect(getKeyStatusPresentation('provider_error').label).toBe('Provider error');
    expect(getKeyStatusPresentation('testing').label).toBe('Testing');
  });

  it('accepts unlimited daily caps but rejects invalid numeric limits', () => {
    const valid = parseRoleLimitDraft({
      dailyRequestCap: '',
      dailyTokenCap: '100000',
      perMinuteRequestLimit: '5',
      unlimitedDailyRequestCap: true,
      unlimitedDailyTokenCap: false,
    });
    expect(valid).toEqual({
      dailyRequestCap: null,
      dailyTokenCap: 100000,
      perMinuteRequestLimit: 5,
    });

    expect(
      parseRoleLimitDraft({
        dailyRequestCap: '1.5',
        dailyTokenCap: '100000',
        perMinuteRequestLimit: '5',
        unlimitedDailyRequestCap: false,
        unlimitedDailyTokenCap: false,
      }),
    ).toBeNull();
    expect(
      parseRoleLimitDraft({
        dailyRequestCap: '5',
        dailyTokenCap: '100000',
        perMinuteRequestLimit: '0',
        unlimitedDailyRequestCap: false,
        unlimitedDailyTokenCap: false,
      }),
    ).toBeNull();
  });

  it('shows loading states until settings and usage IPC requests complete', async () => {
    const settings = deferred<Awaited<ReturnType<PreloadApi['getSettings']>>>();
    const usage = deferred<Awaited<ReturnType<PreloadApi['getUsage']>>>();
    createApi({
      getSettings: vi.fn<SettingsApi['getSettings']>(() => settings.promise),
      getUsage: vi.fn<SettingsApi['getUsage']>(() => usage.promise),
    });

    render(<SettingsPage />);

    expect(screen.getByText('Loading settings…')).toBeTruthy();
    expect(screen.getByText('Loading usage…')).toBeTruthy();

    await act(async () => {
      settings.resolve(settingsResponse);
      usage.resolve(usageResponse('2026-05-01'));
    });

    expect(screen.queryByText('Loading settings…')).toBeNull();
    expect(screen.getByText('Counts for 2026-05-01.')).toBeTruthy();
  });

  it('shows a safe settings load error and retries the IPC request', async () => {
    const api = createApi();
    api.getSettings
      .mockRejectedValueOnce(new Error('untrusted provider response'))
      .mockResolvedValueOnce(settingsResponse);

    render(<SettingsPage />);

    expect(await screen.findByText('Settings could not be loaded. Try again.')).toBeTruthy();
    expect(screen.queryByText('untrusted provider response')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(api.getSettings).toHaveBeenCalledTimes(2));
    await waitFor(() => {
      expect((screen.getByLabelText('Tutor model') as HTMLSelectElement).value).toBe(
        settingsResponse.payload.models.tutor,
      );
    });
  });

  it('validates limits before saving and shows safe saving, failure, and retry states', async () => {
    const api = createApi();
    const save = deferred<Awaited<ReturnType<PreloadApi['updateSettings']>>>();
    api.updateSettings
      .mockReturnValueOnce(save.promise)
      .mockRejectedValueOnce(new Error('untrusted provider response'))
      .mockResolvedValueOnce(settingsResponse);

    render(<SettingsPage />);
    await screen.findByLabelText('Tutor model');

    const perMinuteFields = screen.getAllByLabelText('Requests per minute');
    perMinuteFields.forEach((field) => fireEvent.change(field, { target: { value: '0' } }));
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(
      screen.getByText('Enter whole-number caps. Requests per minute must be at least 1.'),
    ).toBeTruthy();
    expect(api.updateSettings).not.toHaveBeenCalled();

    perMinuteFields.forEach((field) => fireEvent.change(field, { target: { value: '5' } }));
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(screen.getByRole('button', { name: 'Saving…' }).hasAttribute('disabled')).toBe(true);

    await act(async () => {
      save.resolve({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: settingsResponse.payload,
      });
    });
    expect(await screen.findByText('Settings saved.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText('Settings could not be saved. Try again.')).toBeTruthy();
    expect(screen.queryByText('untrusted provider response')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByText('Settings saved.')).toBeTruthy();
    expect(api.updateSettings).toHaveBeenCalledTimes(3);
  });

  it('shows usage refresh loading and safe error states, then retries successfully', async () => {
    const api = createApi();
    const refresh = deferred<Awaited<ReturnType<PreloadApi['getUsage']>>>();
    api.getUsage
      .mockResolvedValueOnce(usageResponse('2026-05-01'))
      .mockReturnValueOnce(refresh.promise)
      .mockRejectedValueOnce(new Error('untrusted provider response'))
      .mockResolvedValueOnce(usageResponse('2026-05-02'));

    render(<SettingsPage />);
    await screen.findByText('Counts for 2026-05-01.');

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(screen.getByRole('button', { name: 'Refreshing…' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('Loading usage…')).toBeTruthy();

    await act(async () => {
      refresh.resolve(usageResponse('2026-05-01'));
    });
    await screen.findByText('Counts for 2026-05-01.');

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('Usage could not be refreshed. Try again.')).toBeTruthy();
    expect(screen.queryByText('untrusted provider response')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('Counts for 2026-05-02.')).toBeTruthy();
  });
});
