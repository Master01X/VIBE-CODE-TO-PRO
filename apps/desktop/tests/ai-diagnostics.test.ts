import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AI_DIAGNOSTIC_LOG_FILE_NAME,
  createAiDiagnosticWriter,
  writeAiDiagnosticSafely,
  type AiDiagnosticEvent,
} from '../main/ai-diagnostics.js';

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true })));
});

describe('AI diagnostic logging', () => {
  it('persists only allowlisted status and category fields, never host, path, model, or secrets', async () => {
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
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    const [record, keyLikeModelRecord] = records;
    expect(record).toMatchObject({
      role: 'tutor',
      httpStatus: 401,
      code: 'invalid_key',
    });
    expect(record).not.toHaveProperty('host');
    expect(record).not.toHaveProperty('path');
    expect(record).not.toHaveProperty('model');
    expect(keyLikeModelRecord).not.toHaveProperty('model');
    expect(text).not.toContain('integrate.api.nvidia.com');
    expect(text).not.toContain('/v1/chat/completions');
    expect(text).not.toContain('/v1/models');
    expect(text).not.toContain('nvidia/nemotron-3.5-super-vl-120b-a12b');
    expect(text).not.toContain('synthetic-secret');
    expect(text).not.toContain('nvapi-x');
    expect(text).not.toContain('private provider error text');
  });

  it('writes sanitized response shapes only when enabled and never persists content previews', async () => {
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
      contentPreview: 'preview-secret-9f3a-provider-content',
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
    const shapeWriter = createAiDiagnosticWriter(directory, { includeResponseShape: true });
    await shapeWriter(event);
    await shapeWriter({
      ...event,
      responseShape: { ...responseShape, finishReason: 'nvapi-secret-fragment' },
    });

    const text = await readFile(join(directory, AI_DIAGNOSTIC_LOG_FILE_NAME), 'utf8');
    const records = text
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(records[0]).not.toHaveProperty('responseShape');
    expect(records[1]).toHaveProperty('responseShape');
    const shape = records[1]?.responseShape as Record<string, unknown> | undefined;
    expect(shape).toMatchObject({
      rootFields: [{ name: 'choices', type: 'array' }],
      choiceFields: [{ name: 'message', type: 'object' }],
      messageFields: [{ name: 'content', type: 'string' }],
      contentType: 'string',
      finishReason: 'stop',
      contentLength: 250,
      contentEmpty: false,
    });
    expect(shape).not.toHaveProperty('contentPreview');
    expect(text).not.toContain('preview-secret-9f3a-provider-content');
    expect(text).not.toContain('integrate.api.nvidia.com');
    const unsafeShape = records[2]?.responseShape as Record<string, unknown> | undefined;
    expect(unsafeShape).toHaveProperty('finishReason', null);
    expect(text).not.toContain('nvapi-secret-fragment');
  });

  it('sanitizes scorer output metadata before invoking diagnostic writers', async () => {
    const records: AiDiagnosticEvent[] = [];
    const directory = await mkdtemp(join(tmpdir(), 'ltvc-ai-scorer-diagnostics-'));
    directories.push(directory);
    const privacyMarker = 'PRIVATE-SCORER-CONTENT-MARKER';
    const event: AiDiagnosticEvent = {
      role: 'scorer',
      httpStatus: 200,
      code: 'invalid_output',
      host: 'integrate.api.nvidia.com',
      path: '/v1/chat/completions',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      responseShape: {
        rootFields: [],
        choiceFields: [],
        messageFields: [],
        deltaFields: [],
        usageFields: [],
        contentType: 'string',
        reasoningContentType: 'string',
        rawContentLength: privacyMarker.length,
        reasoningContentLength: 0,
        thinkTagPresent: true,
        codeFencePresent: false,
        leadingProsePresent: true,
        finishReason: 'stop',
        contentLength: privacyMarker.length,
        contentEmpty: false,
        contentPreview: privacyMarker,
      },
      scorerOutput: {
        stage: 'schema',
        issues: [{ path: 'nvapi-TEST-SCORER', code: 'invalid_type' }],
        finishReason: 'stop',
        contentLength: 12,
        reasoningContentLength: null,
        thinkTagPresent: true,
        codeFencePresent: false,
        leadingProsePresent: true,
        droppedEvidenceCount: 0,
      },
    };

    await writeAiDiagnosticSafely((diagnostic) => {
      records.push(diagnostic);
    }, event);
    await writeAiDiagnosticSafely(createAiDiagnosticWriter(directory), event);

    expect(records[0]?.responseShape?.contentPreview).toBeNull();
    expect(records[0]?.scorerOutput?.issues[0]?.path).not.toContain('nvapi-TEST-SCORER');
    expect(JSON.stringify(records)).not.toContain(privacyMarker);
    expect(JSON.stringify(records)).not.toContain('nvapi-TEST-SCORER');
    const text = await readFile(join(directory, AI_DIAGNOSTIC_LOG_FILE_NAME), 'utf8');
    expect(text).toContain('"stage":"schema"');
    expect(text).not.toContain(privacyMarker);
    expect(text).not.toContain('nvapi-TEST-SCORER');
  });
});
