import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_TUTOR_MODEL,
  MAX_TUTOR_RESPONSE_CHARS,
  NVIDIA_CHAT_COMPLETIONS_URL,
  NvidiaInvalidOutputFailure,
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

    await expect(
      requestNvidiaText(request, {
        fetch,
        apiKey: 'nvapi-TEST-key',
        maxResponseChars: 100,
        timeoutMs: 1_000,
      }),
    ).resolves.toEqual({ content: 'OK', usage: { promptTokens: 7, completionTokens: 2 } });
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

  it('parses SSE across arbitrary chunk boundaries and requires the done marker', async () => {
    const events = [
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

    await expect(
      streamNvidiaText(
        { ...request, stream: true },
        {
          fetch,
          apiKey: 'nvapi-TEST-key',
          maxResponseChars: MAX_TUTOR_RESPONSE_CHARS,
          timeoutMs: 1_000,
          onChunk: (chunk) => chunks.push(chunk),
        },
      ),
    ).resolves.toEqual({
      content: 'Hello',
      usage: { promptTokens: 3, completionTokens: 2 },
      sawDone: true,
    });
    expect(chunks).toEqual(['Hel', 'lo']);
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
    });
  });
});
