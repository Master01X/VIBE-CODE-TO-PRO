import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AI_DIAGNOSTIC_LOG_FILE_NAME, createAiDiagnosticWriter } from '../main/ai-diagnostics.js';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })));
});

describe('AI diagnostic logging', () => {
  it('persists only allowlisted diagnostic fields', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ltvc-ai-diagnostics-'));
    directories.push(directory);
    const writer = createAiDiagnosticWriter(directory);
    const event = Object.assign(
      {
        role: 'tutor' as const,
        httpStatus: 401,
        code: 'invalid_key' as const,
        host: 'integrate.api.nvidia.com' as const,
        path: '/v1/chat/completions' as const,
        model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      },
      {
        apiKey: 'synthetic-secret',
        providerBody: 'private provider error text',
      },
    );

    await writer(event);
    await writer({ ...event, model: 'nvapi-x' });

    const text = await readFile(join(directory, AI_DIAGNOSTIC_LOG_FILE_NAME), 'utf8');
    const records = text
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as object);
    const [record, keyLikeModelRecord] = records;
    expect(record).toMatchObject({
      role: 'tutor',
      httpStatus: 401,
      code: 'invalid_key',
      host: 'integrate.api.nvidia.com',
      path: '/v1/chat/completions',
      model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    });
    expect(keyLikeModelRecord).toMatchObject({ model: '[invalid-model-id]' });
    expect(text).not.toContain('synthetic-secret');
    expect(text).not.toContain('nvapi-x');
    expect(text).not.toContain('private provider error text');
  });

  it('writes response shapes only when explicitly enabled and bounds content previews', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ltvc-ai-shape-'));
    directories.push(directory);
    const responseShape = {
      rootFields: [{ name: 'choices', type: 'array' }],
      choiceFields: [{ name: 'message', type: 'object' }],
      messageFields: [{ name: 'content', type: 'string' }],
      deltaFields: [],
      usageFields: [],
      contentType: 'string',
      reasoningContentType: null,
      finishReason: 'stop',
      contentLength: 250,
      contentEmpty: false,
      contentPreview: 'x'.repeat(250),
    } as const;
    const event = {
      role: 'tutor' as const,
      httpStatus: 200,
      code: 'ok' as const,
      host: 'integrate.api.nvidia.com' as const,
      path: '/v1/chat/completions' as const,
      model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      responseShape,
    };

    await createAiDiagnosticWriter(directory)(event);
    await createAiDiagnosticWriter(directory, { includeResponseShape: true })(event);

    const records = (await readFile(join(directory, AI_DIAGNOSTIC_LOG_FILE_NAME), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as { responseShape?: { contentPreview?: string } });
    expect(records[0]).not.toHaveProperty('responseShape');
    expect(records[1]?.responseShape?.contentPreview).toBe('x'.repeat(200));
  });
});
