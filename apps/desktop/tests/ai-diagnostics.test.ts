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
});
