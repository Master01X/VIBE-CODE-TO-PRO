import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { UsageMeterSchema } from '@learn-to-vibe-code/shared';
import {
  AI_STATE_ERROR_MESSAGES,
  AI_STATE_FILE_NAME,
  AI_STATE_FORMAT_VERSION,
  AiStateStore,
  DEFAULT_AI_SETTINGS,
} from '../main/ai-state.js';
import { DEFAULT_SCORER_MODEL, DEFAULT_TUTOR_MODEL } from '../main/nvidia.js';
import { NOW, TUTOR_KEY, createAiHarness, type AiHarness } from './support/ai-harness.js';

const harnesses: AiHarness[] = [];

const createHarness = async (options?: Parameters<typeof createAiHarness>[0]) => {
  const harness = await createAiHarness(options);
  harnesses.push(harness);
  return harness;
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
    const harness = await createHarness({ tutorKey: TUTOR_KEY });
    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    await harness.state.recordTokens('tutor', {
      inputTokens: 11,
      outputTokens: 7,
      estimated: false,
    });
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
    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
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

    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');
    expect(await harness.state.consumeRequest('scorer')).toBe('ok');
    expect(await harness.state.consumeRequest('scorer')).toBe('ok');
    expect(await harness.state.consumeRequest('scorer')).toBe('usage_limit_reached');
  });

  it('rejects a request whose prompt estimate alone would cross the daily token cap', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 100, dailyRequestCap: null } },
    });

    expect(await harness.state.consumeRequest('tutor', 101)).toBe('usage_limit_reached');
    expect(await harness.state.consumeRequest('tutor', 50)).toBe('ok');

    await harness.state.recordTokens('tutor', {
      inputTokens: 60,
      outputTokens: 0,
      estimated: false,
    });
    expect(await harness.state.consumeRequest('tutor', 50)).toBe('usage_limit_reached');
  });

  it('enforces the daily token cap after token counts are recorded', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyTokenCap: 10, dailyRequestCap: null } },
    });

    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    await harness.state.recordTokens('tutor', {
      inputTokens: 6,
      outputTokens: 4,
      estimated: false,
    });

    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');
    expect(await harness.state.consumeRequest('scorer')).toBe('ok');
  });

  it('bounds the rolling minute window and releases it after 60 seconds', async () => {
    const harness = await createHarness();
    await harness.state.updateSettings({
      usageLimits: {
        tutor: { perMinuteRequestLimit: 2, dailyRequestCap: null, dailyTokenCap: null },
      },
    });

    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    expect(await harness.state.consumeRequest('tutor')).toBe('usage_limit_reached');

    const usage = await harness.state.getUsage();
    expect(usage.byRole.tutor.requestsThisMinute).toBe(2);

    harness.clock.now += 61_000;
    expect(await harness.state.consumeRequest('tutor')).toBe('ok');
    expect((await harness.state.getUsage()).byRole.tutor.requestsThisMinute).toBe(1);
  });

  it('resets daily totals on the next UTC date while keeping settings', async () => {
    const harness = await createHarness();
    await harness.state.consumeRequest('tutor');
    await harness.state.recordTokens('tutor', {
      inputTokens: 3,
      outputTokens: 2,
      estimated: false,
    });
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
