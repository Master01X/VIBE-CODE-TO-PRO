import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_TUTOR_MODEL,
  MAX_TUTOR_RESPONSE_CHARS,
  NVIDIA_CHAT_COMPLETIONS_URL,
  NVIDIA_MODELS_URL,
  NvidiaInvalidOutputFailure,
  requestNvidiaModelList,
  requestNvidiaText,
  streamNvidiaText,
  type FetchLike,
  type NvidiaChatRequest,
} from '../main/nvidia.js';

const request: NvidiaChatRequest = {
  model: DEFAULT_TUTOR_MODEL,
  messages: [{ role: 'user', content: 'hello' }],
  temperature: 0.4,
  top_p: 0.95,
  max_tokens: 32,
  stream: false,
};

const completion = (content: string) =>
  new Response(
    JSON.stringify({
      choices: [{ message: { content } }],
      usage: { prompt_tokens: 7, completion_tokens: 2 },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );

describe('NVIDIA transport', () => {
  it('uses the fixed host and safely parses bounded completion responses', async () => {
    const fetch = vi.fn<FetchLike>(async (url, init) => {
      expect(url).toBe(NVIDIA_CHAT_COMPLETIONS_URL);
      expect(init.method).toBe('POST');
      expect(init.redirect).toBe('error');
      expect(new Headers(init.headers).get('Authorization')).toBe('Bearer nvapi-TEST-key');
      return completion('OK');
    });

    const result = await requestNvidiaText(request, {
      fetch,
      apiKey: 'nvapi-TEST-key',
      maxResponseChars: 100,
      timeoutMs: 1_000,
    });

    expect(result).toMatchObject({
      content: 'OK',
      usage: { promptTokens: 7, completionTokens: 2 },
      responseShape: {
        rootFields: [
          { name: 'choices', type: 'array' },
          { name: 'usage', type: 'object' },
        ],
        choiceFields: [{ name: 'message', type: 'object' }],
        messageFields: [{ name: 'content', type: 'string' }],
        contentLength: 2,
        contentEmpty: false,
        contentPreview: 'OK',
      },
    });
  });

  it('uses only final content and captures a safe response shape', async () => {
    const result = await requestNvidiaText(request, {
      fetch: async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  reasoning_content: 'private reasoning',
                  content: '<think>hidden thought</think>Final answer',
                },
                finish_reason: 'stop',
              },
            ],
          }),
          { status: 200 },
        ),
      apiKey: 'nvapi-TEST-key',
      maxResponseChars: 1_000,
      timeoutMs: 1_000,
    });

    expect(result.content).toBe('Final answer');
    expect(result.responseShape).toMatchObject({
      messageFields: [
        { name: 'reasoning_content', type: 'string' },
        { name: 'content', type: 'string' },
      ],
      reasoningContentType: 'string',
      finishReason: 'stop',
      contentLength: 12,
      contentEmpty: false,
      contentPreview: 'Final answer',
    });
    expect(JSON.stringify(result.responseShape)).not.toContain('hidden thought');
    expect(JSON.stringify(result.responseShape)).not.toContain('private reasoning');
  });

  it('rejects empty final content even when the response contains reasoning only', async () => {
    await expect(
      requestNvidiaText(request, {
        fetch: async () =>
          new Response(
            JSON.stringify({
              choices: [{ message: { reasoning_content: 'reasoning only', content: '' } }],
            }),
            { status: 200 },
          ),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 1_000,
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({
      diagnosticCode: 'missing_content',
      responseShape: { contentEmpty: true, contentLength: 0 },
    });
  });

  it('rejects oversized completion bodies without exposing their content', async () => {
    await expect(
      requestNvidiaText(request, {
        fetch: async () => completion('x'.repeat(100)),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 10,
        timeoutMs: 1_000,
      }),
    ).rejects.toBeInstanceOf(NvidiaInvalidOutputFailure);
  });

  it('classifies malformed completion structure without retaining response content', async () => {
    await expect(
      requestNvidiaText(request, {
        fetch: async () => new Response('not json', { status: 200 }),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 100,
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({ diagnosticCode: 'invalid_json' });

    await expect(
      requestNvidiaText(request, {
        fetch: async () => new Response(JSON.stringify({ choices: [] }), { status: 200 }),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 100,
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({ diagnosticCode: 'missing_choices' });

    await expect(
      requestNvidiaText(request, {
        fetch: async () =>
          new Response(JSON.stringify({ choices: [{ message: { content: null } }] }), {
            status: 200,
          }),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 100,
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({ diagnosticCode: 'missing_content' });
  });

  it('parses SSE across arbitrary chunk boundaries and requires the done marker', async () => {
    const events = [
      'data: {"choices":[{"delta":{"content":""},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"Hel"},"finish_reason":null}]}\r\n\r\n',
      'data: {"choices":[{"delta":{"content":"lo"},"finish_reason":"stop"}]}\n\n',
      'data: {"choices":[],"usage":{"prompt_tokens":3,"completion_tokens":2}}\n\n',
      'data: [DONE]\n\n',
    ];
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const event of events) {
          for (let offset = 0; offset < event.length; offset += 7) {
            controller.enqueue(encoder.encode(event.slice(offset, offset + 7)));
          }
        }
        controller.close();
      },
    });
    const chunks: string[] = [];
    const fetch: FetchLike = async () => new Response(body, { status: 200 });

    const result = await streamNvidiaText(
      { ...request, stream: true },
      {
        fetch,
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: MAX_TUTOR_RESPONSE_CHARS,
        timeoutMs: 1_000,
        onChunk: (chunk) => chunks.push(chunk),
      },
    );
    expect(result).toMatchObject({
      content: 'Hello',
      usage: { promptTokens: 3, completionTokens: 2 },
      sawDone: true,
      responseShape: {
        finishReason: 'stop',
        contentLength: 5,
        contentEmpty: false,
        contentPreview: 'Hello',
      },
    });
    expect(chunks).toEqual(['Hel', 'lo']);
  });

  it('filters thinking tags split across streamed deltas and waits for the final done event', async () => {
    const events = [
      'data: {"choices":[{"delta":{"content":"<thi"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"nk>private</thi"},"finish_reason":null}]}\n\n',
      'data: {"choices":[{"delta":{"content":"nk>Answer"},"finish_reason":"stop"}]}\n\n',
      'data: [DONE]\n\n',
    ];
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const event of events) controller.enqueue(encoder.encode(event));
        controller.close();
      },
    });
    const chunks: string[] = [];
    const result = await streamNvidiaText(
      { ...request, stream: true },
      {
        fetch: async () => new Response(body, { status: 200 }),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: MAX_TUTOR_RESPONSE_CHARS,
        timeoutMs: 1_000,
        onChunk: (chunk) => chunks.push(chunk),
      },
    );

    expect(result.sawDone).toBe(true);
    expect(result.content).toBe('Answer');
    expect(result.responseShape.contentPreview).toBe('Answer');
    expect(chunks.join('')).toBe('Answer');
    expect(chunks.join('')).not.toContain('private');
  });

  it('maps HTTP rate limiting to a safe transient failure', async () => {
    await expect(
      requestNvidiaText(request, {
        fetch: async () => new Response('provider detail', { status: 429 }),
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 100,
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({
      code: 'rate_limited',
      httpStatus: 429,
    });
  });

  it('uses the authenticated OpenAI-compatible model-list endpoint and extracts IDs only', async () => {
    const fetch = vi.fn<FetchLike>(async (url, init) => {
      expect(url).toBe(NVIDIA_MODELS_URL);
      expect(init.method).toBe('GET');
      expect(init.body).toBeUndefined();
      expect(init.redirect).toBe('error');
      expect(new Headers(init.headers).get('Authorization')).toBe('Bearer nvapi-TEST-key');
      return new Response(
        JSON.stringify({
          data: [
            { id: 'nvidia/nemotron-3.5-super-vl-120b-a12b' },
            { id: 'nvidia/nemotron-3.5-lightning-30b-a3b' },
            { name: 'no-id' },
            { id: 'invalid model id' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    const statuses: number[] = [];

    await expect(
      requestNvidiaModelList({
        fetch,
        apiKey: 'nvapi-TEST-key',
        timeoutMs: 1_000,
        onHttpStatus: (status) => statuses.push(status),
      }),
    ).resolves.toEqual({
      httpStatus: 200,
      modelIds: ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3.5-lightning-30b-a3b'],
    });
    expect(statuses).toEqual([200]);
  });

  it('retains the HTTP status but not provider text for model-list failures', async () => {
    await expect(
      requestNvidiaModelList({
        fetch: async () => new Response('private provider response', { status: 404 }),
        apiKey: 'nvapi-TEST-key',
        timeoutMs: 1_000,
      }),
    ).rejects.toMatchObject({
      code: 'provider_error',
      httpStatus: 404,
      diagnosticCode: 'http_error',
    });
  });
});
