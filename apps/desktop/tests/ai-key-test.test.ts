import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PER_MINUTE_REQUEST_LIMIT,
  SAFE_AI_ERROR_MESSAGES,
} from '@learn-to-vibe-code/shared';
import { AI_STATE_FILE_NAME } from '../main/ai-state.js';
import { DEFAULT_SCORER_MODEL, DEFAULT_TUTOR_MODEL } from '../main/nvidia.js';
import type { AiDiagnosticEvent } from '../main/ai-diagnostics.js';
import {
  KEY_TEST_TIMEOUT_MS,
  MAX_KEY_TEST_OUTPUT_TOKENS,
  MAX_KEY_TEST_RESPONSE_CHARS,
  NVIDIA_CHAT_COMPLETIONS_URL,
  type FetchLike,
} from '../main/nvidia.js';
import {
  SCORER_KEY,
  TUTOR_KEY,
  completionResponse,
  createAiHarness,
  httpError,
  jsonResponse,
  type AiHarness,
  type HarnessOptions,
} from './support/ai-harness.js';

const harnesses: AiHarness[] = [];

const createHarness = async (options?: HarnessOptions) => {
  const harness = await createAiHarness(options);
  harnesses.push(harness);
  return harness;
};

afterEach(() => {
  for (const harness of harnesses.splice(0)) harness.cleanup();
});

describe('NVIDIA key test', () => {
  it('makes a minimal real request with the role key and approved model', async () => {
    const harness = await createHarness({
      tutorKey: TUTOR_KEY,
      responses: [completionResponse('OK')],
    });

    const result = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });

    expect(result).toEqual({ status: 'valid', role: 'tutor' });
    const call = harness.mock.calls[0];
    expect(call?.url).toBe(NVIDIA_CHAT_COMPLETIONS_URL);
    expect(call?.headers.Authorization).toBe(`Bearer ${TUTOR_KEY}`);
    expect(call?.headers['Content-Type']).toBe('application/json');
    expect(call?.body).toMatchObject({
      model: DEFAULT_TUTOR_MODEL,
      max_tokens: MAX_KEY_TEST_OUTPUT_TOKENS,
      stream: false,
      temperature: 0.1,
      chat_template_kwargs: { enable_thinking: false },
    });
    expect(call?.body.response_format).toBeUndefined();
    expect(call?.body.reasoning_effort).toBeUndefined();
    expect(KEY_TEST_TIMEOUT_MS).toBeGreaterThan(0);
    expect(MAX_KEY_TEST_RESPONSE_CHARS).toBeGreaterThan(0);

    const usage = await harness.state.getUsage();
    expect(usage.byRole.tutor.requests).toBe(1);
    expect(usage.byRole.tutor.requestsThisMinute).toBe(1);
    expect(usage.byRole.tutor.inputTokens + usage.byRole.tutor.outputTokens).toBeGreaterThan(0);
  });

  it('uses the Scorer key and model when testing the Scorer role', async () => {
    const harness = await createHarness({
      scorerKey: SCORER_KEY,
      responses: [completionResponse('OK')],
    });

    const result = await harness.service.testKey({ role: 'scorer', key: SCORER_KEY });

    expect(result).toEqual({ status: 'valid', role: 'scorer' });
    expect(harness.mock.calls[0]?.headers.Authorization).toBe(`Bearer ${SCORER_KEY}`);
    expect(harness.mock.calls[0]?.body.model).toBe(DEFAULT_SCORER_MODEL);
    expect(harness.mock.calls[0]?.body.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(harness.mock.calls[0]?.body.response_format).toBeUndefined();
  });

  it('records safe diagnostics with HTTP status, endpoint, role, and model only', async () => {
    const diagnostics: AiDiagnosticEvent[] = [];
    const harness = await createHarness({
      responses: [httpError(401)],
      writeAiDiagnostic: (event) => {
        diagnostics.push(event);
      },
    });

    await expect(harness.service.testKey({ role: 'tutor', key: TUTOR_KEY })).resolves.toMatchObject(
      {
        status: 'invalid_key',
      },
    );

    expect(diagnostics).toEqual([
      {
        role: 'tutor',
        httpStatus: 401,
        code: 'invalid_key',
        host: 'integrate.api.nvidia.com',
        path: '/v1/chat/completions',
        model: DEFAULT_TUTOR_MODEL,
      },
    ]);
    expect(JSON.stringify(diagnostics)).not.toContain(TUTOR_KEY);
    expect(JSON.stringify(diagnostics)).not.toContain('provider detail');
  });

  it('records successful connection status without exposing the key', async () => {
    const diagnostics: AiDiagnosticEvent[] = [];
    const harness = await createHarness({
      scorerKey: SCORER_KEY,
      responses: [completionResponse('OK')],
      writeAiDiagnostic: (event) => {
        diagnostics.push(event);
      },
    });

    await harness.service.testKey({ role: 'scorer', key: SCORER_KEY });

    expect(diagnostics).toEqual([
      {
        role: 'scorer',
        httpStatus: 200,
        code: 'ok',
        host: 'integrate.api.nvidia.com',
        path: '/v1/chat/completions',
        model: DEFAULT_SCORER_MODEL,
      },
    ]);
    expect(JSON.stringify(diagnostics)).not.toContain(SCORER_KEY);
  });

  it('records a safe category for an HTTP 200 response with no completion choices', async () => {
    const diagnostics: AiDiagnosticEvent[] = [];
    const harness = await createHarness({
      responses: [jsonResponse({ choices: [] })],
      writeAiDiagnostic: (event) => {
        diagnostics.push(event);
      },
    });

    const result = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });

    expect(result).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
      diagnosticCode: 'missing_choices',
    });
    expect(diagnostics).toEqual([
      {
        role: 'tutor',
        httpStatus: 200,
        code: 'missing_choices',
        host: 'integrate.api.nvidia.com',
        path: '/v1/chat/completions',
        model: DEFAULT_TUTOR_MODEL,
      },
    ]);
  });

  it('maps provider statuses to fixed safe key-test results', async () => {
    const invalidKey = await createHarness({ responses: [httpError(401)] });
    expect(await invalidKey.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
      status: 'invalid_key',
      role: 'tutor',
      error: { code: 'invalid_key', message: SAFE_AI_ERROR_MESSAGES.invalid_key },
      diagnosticCode: 'invalid_key',
    });

    const rateLimited = await createHarness({ responses: [httpError(429)] });
    expect(await rateLimited.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
      status: 'rate_limited',
      role: 'tutor',
      error: { code: 'rate_limited', message: SAFE_AI_ERROR_MESSAGES.rate_limited },
      diagnosticCode: 'rate_limited',
    });

    const providerError = await createHarness({ responses: [httpError(503)] });
    expect(await providerError.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
      diagnosticCode: 'http_error',
    });
  });

  it('maps a network failure to offline', async () => {
    const fetchImpl: FetchLike = async () => {
      throw new TypeError(`offline ${TUTOR_KEY}`);
    };
    const harness = await createHarness({ fetchImpl });

    const result = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });

    expect(result).toEqual({
      status: 'offline',
      role: 'tutor',
      error: { code: 'offline', message: SAFE_AI_ERROR_MESSAGES.offline },
      diagnosticCode: 'network_error',
    });
  });

  it('maps an oversized provider body to provider_error without leaking it', async () => {
    const harness = await createHarness({
      responses: [jsonResponse({ choices: [{ message: { content: 'x'.repeat(5_000) } }] })],
    });

    const result = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });

    expect(result).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
      diagnosticCode: 'invalid_output',
    });
    expect(JSON.stringify(result)).not.toContain(TUTOR_KEY);
  });

  it('uses the current configured model', async () => {
    const harness = await createHarness({
      responses: [completionResponse('OK')],
    });
    await harness.state.updateSettings({ models: { tutor: 'nvidia/configured-tutor' } });

    await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });
    expect(harness.mock.calls[0]?.body.model).toBe('nvidia/configured-tutor');
  });

  it('counts key tests against the role per-minute request cap', async () => {
    const harness = await createHarness({
      responses: Array.from({ length: DEFAULT_PER_MINUTE_REQUEST_LIMIT }, () =>
        completionResponse('OK'),
      ),
    });

    for (let index = 0; index < DEFAULT_PER_MINUTE_REQUEST_LIMIT; index += 1) {
      expect(await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
        status: 'valid',
        role: 'tutor',
      });
    }

    const limited = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });
    expect(limited).toEqual({
      status: 'usage_limit_reached',
      role: 'tutor',
      error: {
        code: 'usage_limit_reached',
        message: SAFE_AI_ERROR_MESSAGES.usage_limit_reached,
      },
    });
    expect(harness.mock.calls).toHaveLength(DEFAULT_PER_MINUTE_REQUEST_LIMIT);
    expect((await harness.state.getUsage()).byRole.tutor.requests).toBe(
      DEFAULT_PER_MINUTE_REQUEST_LIMIT,
    );
  });

  it('stops before the provider when the role daily request cap is reached', async () => {
    const harness = await createHarness({
      responses: [completionResponse('OK')],
    });
    await harness.state.updateSettings({
      usageLimits: { tutor: { dailyRequestCap: 1 } },
    });

    expect(await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
      status: 'valid',
      role: 'tutor',
    });
    expect(await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY })).toEqual({
      status: 'usage_limit_reached',
      role: 'tutor',
      error: {
        code: 'usage_limit_reached',
        message: SAFE_AI_ERROR_MESSAGES.usage_limit_reached,
      },
    });
    expect(harness.mock.calls).toHaveLength(1);
    expect((await harness.state.getUsage()).byRole.tutor.requests).toBe(1);
  });

  it('fails safely without a provider request when settings are corrupt', async () => {
    const harness = await createHarness({ responses: [completionResponse('OK')] });
    writeFileSync(join(harness.directory, AI_STATE_FILE_NAME), '{broken');

    const result = await harness.service.testKey({ role: 'tutor', key: TUTOR_KEY });

    expect(result).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
    });
    expect(harness.mock.calls).toHaveLength(0);
  });
});
