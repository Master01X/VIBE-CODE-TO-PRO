import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { UsageMeterSchema } from '@learn-to-vibe-code/shared';
import {
  AI_STATE_ERROR_MESSAGES,
  AI_STATE_FILE_NAME,
  AI_STATE_FORMAT_VERSION,
  AiStateStore,
  DEFAULT_AI_SETTINGS,
  type TokenReservation,
} from '../main/ai-state.js';
import { DEFAULT_SCORER_MODEL, DEFAULT_TUTOR_MODEL } from '../main/nvidia.js';
const NOW = Date.UTC(2026, 10, 13, 12, 0, 0);
const TUTOR_KEY = 'nvapi-TEST-tutor-secret';

interface StateHarness {
  state: AiStateStore;
  directory: string;
  clock: { now: number };
  cleanup: () => void;
}

const harnesses: StateHarness[] = [];

const createHarness = async (): Promise<StateHarness> => {
  const directory = mkdtempSync(join(tmpdir(), 'ai-state-test-'));
  const clock = { now: NOW };
  const harness = {
    state: new AiStateStore({ directory, now: () => clock.now }),
    directory,
    clock,
    cleanup: () => rmSync(directory, { recursive: true, force: true }),
  };
  harnesses.push(harness);
  return harness;
};

const consume = async (
  state: AiStateStore,
  role: 'tutor' | 'scorer',
  estimatedPromptTokens = 0,
  reservedOutputTokens = 0,
): Promise<TokenReservation> => {
  const reservation = await state.consumeRequest(role, estimatedPromptTokens, reservedOutputTokens);
  if (reservation === 'usage_limit_reached') throw new Error('Unexpected usage limit in test.');
  return reservation;
};

afterEach(() => {
  for (const harness of harnesses.splice(0)) harness.cleanup();
});

describe('AI state store', () => {
  it('starts with the approved models, zero usage, and default role limits', async () => {
    const harness = await createHarness();
    const settings = await harness.state.getSettings();
    const usage = await harness.state.getUsage();

    expect(settings.models).toEqual({
      tutor: DEFAULT_TUTOR_MODEL,
      scorer: DEFAULT_SCORER_MODEL,
    });
    expect(settings.usageLimits).toEqual(DEFAULT_AI_SETTINGS.usageLimits);
    expect(usage.byRole.tutor).toMatchObject({ requests: 0, requestsThisMinute: 0 });
    expect(usage.byRole.scorer).toMatchObject({ requests: 0, requestsThisMinute: 0 });
    expect(UsageMeterSchema.parse(usage)).toEqual(usage);
  });

  it('persists settings and role usage across a restart without storing keys', async () => {
    const harness = await createHarness();
    const reservation = await consume(harness.state, 'tutor');
    await harness.state.recordTokens(
      'tutor',
      {
        inputTokens: 11,
        outputTokens: 7,
        estimated: false,
      },
      reservation,
    );
    await harness.state.updateSettings({
      models: { tutor: 'nvidia/test-tutor-model' },
      usageLimits: { scorer: { dailyRequestCap: 3 } },
    });

    const restarted = new AiStateStore({
      directory: harness.directory,
      now: () => harness.clock.now,
    });
    const settings = await restarted.getSettings();
    const usage = await restarted.getUsage();

    expect(settings.models.tutor).toBe('nvidia/test-tutor-model');
    expect(settings.usageLimits.scorer.dailyRequestCap).toBe(3);
    expect(usage.byRole.tutor).toMatchObject({
      requests: 1,
      inputTokens: 11,
      outputTokens: 7,
      tokenCountsEstimated: false,
    });

    const stateFile = readFileSync(join(harness.directory, AI_STATE_FILE_NAME), 'utf8');
    expect(stateFile).not.toContain(TUTOR_KEY);
    expect(stateFile).not.toContain('nvapi-');
    expect(JSON.parse(stateFile).version).toBe(AI_STATE_FORMAT_VERSION);
  });

  it('keeps Tutor and Scorer usage separate', async () => {
    const harness = await createHarness();
    const tutorReservation = await consume(harness.state, 'tutor');
    await harness.state.recordTokens(
      'tutor',
      { inputTokens: 0, outputTokens: 0, estimated: false },
      tutorReservation,
    );
    await harness.state.recordTokens('scorer', {
      inputTokens: 20,
      outputTokens: 5,
      estimated: true,
    });

    const usage = await harness.state.getUsage();

    expect(usage.byRole.tutor.requests).toBe(1);
    expect(usage.byRole.tutor.inputTokens).toBe(0);
    expect(usage.byRole.scorer.requests).toBe(0);
    expect(usage.byRole.scorer.inputTokens).toBe(20);
    expect(usage.byRole.scorer.tokenCountsEstimated).toBe(true);
    expect(usage.total).toMatchObject({
      requests: 1,
      inputTokens: 20,
      outputTokens: 5,
      tokenCountsEstimated: true,
    });
  });

  it('enforces the daily request cap independently for each role', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: {
        tutor: { dailyRequestCap: 1, dailyTokenCap: null },
        scorer: { dailyRequestCap: 2, dailyTokenCap: null },
      },
    });

    await consume(harness.state, 'tutor');
    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');
    await consume(harness.state, 'scorer');
    await consume(harness.state, 'scorer');
    expect(await harness.state.consumeRequest('scorer')).toBe('usage_limit_reached');
  });

  it('reserves prompt and output tokens atomically for concurrent requests', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 100, dailyRequestCap: null } },
    });

    const reservations = await Promise.all([
      harness.state.consumeRequest('tutor', 20, 60),
      harness.state.consumeRequest('tutor', 20, 60),
    ]);

    expect(
      reservations.filter((reservation) => reservation !== 'usage_limit_reached'),
    ).toHaveLength(1);
    expect(
      reservations.filter((reservation) => reservation === 'usage_limit_reached'),
    ).toHaveLength(1);
  });

  it('replaces an output reservation with actual usage after a response', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 100, dailyRequestCap: null } },
    });
    const reservation = await consume(harness.state, 'tutor', 20, 60);
    await harness.state.recordTokens(
      'tutor',
      { inputTokens: 20, outputTokens: 10, estimated: false },
      reservation,
    );

    await expect(consume(harness.state, 'tutor', 20, 50)).resolves.toMatchObject({
      inputTokens: 20,
      outputTokens: 50,
    });
  });

  it('counts an unsettled reservation after restart to prevent cap bypass', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 100, dailyRequestCap: null } },
    });
    await consume(harness.state, 'tutor', 20, 60);

    const restarted = new AiStateStore({
      directory: harness.directory,
      now: () => harness.clock.now,
    });
    const usage = await restarted.getUsage();

    expect(usage.byRole.tutor).toMatchObject({
      inputTokens: 20,
      outputTokens: 60,
      tokenCountsEstimated: true,
    });
    expect(await restarted.consumeRequest('tutor', 20, 60)).toBe('usage_limit_reached');
  });

  it('rejects a request whose prompt estimate alone would cross the daily token cap', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 100, dailyRequestCap: null } },
    });

    expect(await harness.state.consumeRequest('tutor', 101)).toBe('usage_limit_reached');
    const reservation = await consume(harness.state, 'tutor', 50);

    await harness.state.recordTokens(
      'tutor',
      {
        inputTokens: 60,
        outputTokens: 0,
        estimated: false,
      },
      reservation,
    );
    expect(await harness.state.consumeRequest('tutor', 50)).toBe('usage_limit_reached');
  });

  it('enforces the daily token cap after token counts are recorded', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 10, dailyRequestCap: null } },
    });

    const reservation = await consume(harness.state, 'tutor');
    await harness.state.recordTokens(
      'tutor',
      {
        inputTokens: 6,
        outputTokens: 4,
        estimated: false,
      },
      reservation,
    );

    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');
    await consume(harness.state, 'scorer');
  });

  it('bounds the rolling minute window and releases it after 60 seconds', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: {
        tutor: { perMinuteRequestLimit: 2, dailyRequestCap: null, dailyTokenCap: null },
      },
    });

    await consume(harness.state, 'tutor');
    await consume(harness.state, 'tutor');
    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');

    const usage = await harness.state.getUsage();
    expect(usage.byRole.tutor.requestsThisMinute).toBe(2);

    harness.clock.now += 61_000;
    await consume(harness.state, 'tutor');
    expect((await harness.state.getUsage()).byRole.tutor.requestsThisMinute).toBe(1);
  });

  it('resets daily totals on the next UTC date while keeping settings', async () => {
    const harness = await createHarness();
    const reservation = await consume(harness.state, 'tutor');
    await harness.state.recordTokens(
      'tutor',
      {
        inputTokens: 3,
        outputTokens: 2,
        estimated: false,
      },
      reservation,
    );
    await harness.state.updateSettings({ models: { scorer: 'nvidia/test-scorer' } });

    harness.clock.now += 24 * 60 * 60 * 1000;
    const usage = await harness.state.getUsage();

    expect(usage.date).not.toBe(new Date(NOW).toISOString().slice(0, 10));
    expect(usage.byRole.tutor).toMatchObject({
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      tokenCountsEstimated: false,
    });
    expect((await harness.state.getSettings()).models.scorer).toBe('nvidia/test-scorer');
  });

  it('migrates version-one usage without resetting its caps or totals', async () => {
    const harness = await createHarness();
    const legacyRoleUsage = {
      requests: 1,
      inputTokens: 12,
      outputTokens: 7,
      estimatedCostUsd: 0,
      tokenCountsEstimated: false,
      recentRequestTimestamps: [NOW - 1_000],
    };
    writeFileSync(
      join(harness.directory, AI_STATE_FILE_NAME),
      JSON.stringify({
        version: 1,
        settings: DEFAULT_AI_SETTINGS,
        usage: {
          date: new Date(NOW).toISOString().slice(0, 10),
          byRole: { tutor: legacyRoleUsage, scorer: { ...legacyRoleUsage, requests: 0 } },
        },
      }),
    );
    const restarted = new AiStateStore({
      directory: harness.directory,
      now: () => harness.clock.now,
    });

    expect((await restarted.getUsage()).byRole.tutor).toMatchObject({
      requests: 1,
      inputTokens: 12,
      outputTokens: 7,
    });
    await restarted.updateSettings({ models: { tutor: 'nvidia/migrated-tutor-model' } });

    expect(
      JSON.parse(readFileSync(join(harness.directory, AI_STATE_FILE_NAME), 'utf8')).version,
    ).toBe(AI_STATE_FORMAT_VERSION);
  });

  it('fails explicitly for corrupt or unknown-version state instead of resetting caps', async () => {
    const harness = await createHarness();
    const statePath = join(harness.directory, AI_STATE_FILE_NAME);

    writeFileSync(statePath, '{not json');
    await expect(harness.state.getSettings()).rejects.toThrow(AI_STATE_ERROR_MESSAGES.corrupt);
    await expect(harness.state.getUsage()).rejects.toThrow(AI_STATE_ERROR_MESSAGES.corrupt);
    await expect(harness.state.consumeRequest('tutor')).rejects.toThrow(
      AI_STATE_ERROR_MESSAGES.corrupt,
    );

    writeFileSync(
      statePath,
      JSON.stringify({
        version: 99,
        settings: DEFAULT_AI_SETTINGS,
        usage: {},
      }),
    );
    const restarted = new AiStateStore({
      directory: harness.directory,
      now: () => harness.clock.now,
    });
    await expect(restarted.getSettings()).rejects.toThrow(AI_STATE_ERROR_MESSAGES.corrupt);
  });

  it('rejects state files with extra or missing fields', async () => {
    const harness = await createHarness();
    const statePath = join(harness.directory, AI_STATE_FILE_NAME);
    const valid = JSON.parse(
      JSON.stringify({
        version: 1,
        settings: DEFAULT_AI_SETTINGS,
        usage: {
          date: '2026-11-13',
          byRole: {
            tutor: {
              requests: 0,
              inputTokens: 0,
              outputTokens: 0,
              estimatedCostUsd: 0,
              tokenCountsEstimated: false,
              recentRequestTimestamps: [],
            },
            scorer: {
              requests: 0,
              inputTokens: 0,
              outputTokens: 0,
              estimatedCostUsd: 0,
              tokenCountsEstimated: false,
              recentRequestTimestamps: [],
            },
          },
        },
      }),
    ) as Record<string, unknown>;

    writeFileSync(statePath, JSON.stringify({ ...valid, extra: true }));
    await expect(harness.state.getSettings()).rejects.toThrow(AI_STATE_ERROR_MESSAGES.corrupt);
  });
});
