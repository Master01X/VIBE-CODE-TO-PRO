/**
 * Fixed NVIDIA NIM chat-completions adapter.
 *
 * Endpoint, model IDs, streaming format, and image content parts were verified
 * against the official NVIDIA API documentation.
 * The host is deliberately hard-coded: there is no user-configurable URL and
 * therefore no SSRF path through Settings or IPC.
 */

export const NVIDIA_API_HOST = 'integrate.api.nvidia.com' as const;
export const NVIDIA_CHAT_COMPLETIONS_URL =
  `https://${NVIDIA_API_HOST}/v1/chat/completions` as const;
export const NVIDIA_MODELS_URL = `https://${NVIDIA_API_HOST}/v1/models` as const;

/** Request IDs accepted by the NVIDIA OpenAI-compatible inference API. */
export {
  DEFAULT_TUTOR_MODEL,
  DEFAULT_SCORER_MODEL,
  MODEL_DISPLAY_NAMES,
} from '@learn-to-vibe-code/shared';

export const TUTOR_TEMPERATURE = 0.4;
export const SCORER_TEMPERATURE = 0.2;
export const TOP_P = 0.95;

/** Named, bounded output limits. */
export const MAX_TUTOR_OUTPUT_TOKENS = 8_192;
export const MAX_SCORER_OUTPUT_TOKENS = 4_096;
export const MAX_KEY_TEST_OUTPUT_TOKENS = 1_024;

export const MAX_TUTOR_RESPONSE_CHARS = 20_000;
export const MAX_SCORER_RESPONSE_CHARS = 64_000;
export const MAX_KEY_TEST_RESPONSE_CHARS = 4_096;

export const MAX_TUTOR_PROMPT_CHARS = 10_000_000;
export const MAX_SCORER_PROMPT_CHARS = 400_000;

/** Local guard against absurd provider usage counts; falls back to estimation. */
export const MAX_PROVIDER_TOKEN_COUNT = 10_000_000;

/** SSE framing caps derived from the decoded-content cap. */
export const MAX_SSE_EVENT_CHARS_MULTIPLIER = 4;
export const MAX_SSE_STREAM_CHARS_MULTIPLIER = 8;

export const REQUEST_TIMEOUT_MS = 60_000;
/**
 * Scorer requests carry the whole learner submission (up to 320,000 characters), so they
 * need longer than a Tutor turn. T-05 showed a long prompt still running when the 60 s Tutor
 * timeout fired; a timed-out Scorer request is no longer retried (T-06), so one 120 s wait is
 * the whole worst case for the request itself.
 */
export const SCORER_REQUEST_TIMEOUT_MS = 120_000;
export const KEY_TEST_TIMEOUT_MS = 10_000;

/**
 * Conservative reservation estimate for Scorer prompts (T-06): about four ASCII characters
 * per token, one token per non-ASCII character.
 *
 * This is only used to reserve tokens before a request. Recorded usage still comes from the
 * provider's reported usage. The previous UTF-8 byte count reserved about one token per
 * character, so a submission under the 320,000-character cap could never fit the
 * original 100,000-token daily cap and was refused before any request was sent.
 */
export const SCORER_ASCII_CHARS_PER_TOKEN = 4;

export const MAX_TRANSIENT_RETRIES = 2;
export const RETRY_BASE_DELAY_MS = 300;
export const RETRY_MAX_DELAY_MS = 2_000;

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface NvidiaUsage {
  readonly promptTokens: number;
  readonly completionTokens: number;
}

export interface NvidiaResponseShape {
  readonly rootFields: readonly { readonly name: string; readonly type: string }[];
  readonly choiceFields: readonly { readonly name: string; readonly type: string }[];
  readonly messageFields: readonly { readonly name: string; readonly type: string }[];
  readonly deltaFields: readonly { readonly name: string; readonly type: string }[];
  readonly usageFields: readonly { readonly name: string; readonly type: string }[];
  readonly contentType: string | null;
  readonly reasoningContentType: string | null;
  readonly rawContentLength?: number | null;
  readonly reasoningContentLength?: number | null;
  readonly thinkTagPresent?: boolean;
  readonly codeFencePresent?: boolean;
  readonly leadingProsePresent?: boolean;
  readonly finishReason: string | null;
  readonly contentLength: number | null;
  readonly contentEmpty: boolean | null;
  readonly contentPreview: string | null;
}

export interface NvidiaTextResult {
  readonly content: string;
  readonly responseShape: NvidiaResponseShape;
  readonly usage?: NvidiaUsage;
}

export interface NvidiaStreamResult {
  readonly content: string;
  readonly responseShape: NvidiaResponseShape;
  readonly usage?: NvidiaUsage;
  readonly sawDone: boolean;
}

export type NvidiaMessageContentPart =
  | { readonly type: 'text'; readonly text: string }
  | {
      readonly type: 'image_url';
      readonly image_url: { readonly url: string };
    };

export interface NvidiaMessage {
  readonly role: 'system' | 'user' | 'assistant';
  readonly content: string | readonly NvidiaMessageContentPart[];
}

/** Token reservation estimate for one Scorer prompt (see `SCORER_ASCII_CHARS_PER_TOKEN`). */
export const estimateScorerPromptTokens = (messages: readonly NvidiaMessage[]): number => {
  let asciiChars = 0;
  let nonAsciiChars = 0;
  for (const character of JSON.stringify(messages)) {
    if (character.charCodeAt(0) < 0x80) asciiChars += 1;
    else nonAsciiChars += 1;
  }
  return Math.ceil(asciiChars / SCORER_ASCII_CHARS_PER_TOKEN) + nonAsciiChars;
};

export interface NvidiaChatRequest {
  readonly model: string;
  readonly messages: readonly NvidiaMessage[];
  readonly temperature: number;
  readonly top_p: number;
  readonly max_tokens: number;
  readonly reasoning_budget?: number;
  readonly stream: boolean;
  readonly stream_options?: { readonly include_usage: boolean };
  readonly chat_template_kwargs?: { readonly enable_thinking: boolean };
}

export type NvidiaFailureCode = 'invalid_key' | 'rate_limited' | 'offline' | 'provider_error';
export type NvidiaDiagnosticCode =
  | 'invalid_key'
  | 'rate_limited'
  | 'offline'
  | 'provider_error'
  | 'http_error'
  | 'timeout'
  | 'network_error'
  | 'invalid_output';

export class NvidiaTransientFailure extends Error {
  readonly code: NvidiaFailureCode;
  readonly httpStatus: number | undefined;
  readonly diagnosticCode: NvidiaDiagnosticCode;

  constructor(
    code: NvidiaFailureCode,
    httpStatus?: number,
    diagnosticCode: NvidiaDiagnosticCode = code,
  ) {
    super('Transient NVIDIA request failure.');
    this.name = 'NvidiaTransientFailure';
    this.code = code;
    this.httpStatus = httpStatus;
    this.diagnosticCode = diagnosticCode;
  }
}

export class NvidiaFatalFailure extends Error {
  readonly code: NvidiaFailureCode;
  readonly httpStatus: number | undefined;
  readonly diagnosticCode: NvidiaDiagnosticCode;

  constructor(
    code: NvidiaFailureCode,
    httpStatus?: number,
    diagnosticCode: NvidiaDiagnosticCode = code,
  ) {
    super('Fatal NVIDIA request failure.');
    this.name = 'NvidiaFatalFailure';
    this.code = code;
    this.httpStatus = httpStatus;
    this.diagnosticCode = diagnosticCode;
  }
}

export class NvidiaCancelledFailure extends Error {
  constructor() {
    super('NVIDIA request cancelled.');
    this.name = 'NvidiaCancelledFailure';
  }
}

export class NvidiaInvalidOutputFailure extends Error {
  readonly diagnosticCode:
    'invalid_output' | 'invalid_json' | 'missing_choices' | 'missing_message' | 'missing_content';
  readonly responseShape: NvidiaResponseShape | undefined;

  constructor(
    diagnosticCode:
      | 'invalid_output'
      | 'invalid_json'
      | 'missing_choices'
      | 'missing_message'
      | 'missing_content' = 'invalid_output',
    responseShape?: NvidiaResponseShape,
  ) {
    super('NVIDIA response was not valid output.');
    this.name = 'NvidiaInvalidOutputFailure';
    this.diagnosticCode = diagnosticCode;
    this.responseShape = responseShape;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isAbortError = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'name' in error &&
  (error as { name?: unknown }).name === 'AbortError';

const statusFailure = (status: number): NvidiaTransientFailure | NvidiaFatalFailure | undefined => {
  if (status === 401 || status === 403) {
    return new NvidiaFatalFailure('invalid_key', status, 'invalid_key');
  }
  if (status === 429) return new NvidiaTransientFailure('rate_limited', status, 'rate_limited');
  if (status === 408) return new NvidiaTransientFailure('provider_error', status, 'http_error');
  if (status >= 500 && status <= 599) {
    return new NvidiaTransientFailure('provider_error', status, 'http_error');
  }
  if (status >= 400 && status <= 499) {
    return new NvidiaFatalFailure('provider_error', status, 'http_error');
  }
  return undefined;
};

export const classifyFetchError = (error: unknown): NvidiaTransientFailure => {
  if (error instanceof NvidiaTransientFailure) return error;
  // `fetch` reports DNS/TCP/TLS failures as TypeError. Never include the message.
  return new NvidiaTransientFailure('offline', undefined, 'network_error');
};

export const retryDelayMs = (attempt: number): number =>
  Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);

export interface NvidiaRequestOptions {
  readonly fetch: FetchLike;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly onHttpStatus?: (status: number) => void;
  /** Caller cancellation (Tutor cancel). */
  readonly signal?: AbortSignal;
}

const createAttemptSignal = (
  timeoutMs: number,
  externalSignal: AbortSignal | undefined,
): { signal: AbortSignal; timedOut: () => boolean; dispose: () => void } => {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  timer.unref?.();

  const onAbort = (): void => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    externalSignal.addEventListener('abort', onAbort, { once: true });
  }

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    dispose: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onAbort);
    },
  };
};

const performFetch = async (
  options: NvidiaRequestOptions,
  body: NvidiaChatRequest,
  accept: string,
  signal: AbortSignal,
): Promise<Response> => {
  let response: Response;
  try {
    response = await options.fetch(NVIDIA_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        Accept: accept,
        'Content-Type': 'application/json',
        Authorization: `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
      redirect: 'error',
    });
  } catch (error) {
    if (options.signal?.aborted) throw new NvidiaCancelledFailure();
    if (isAbortError(error)) throw new NvidiaCancelledFailure();
    throw classifyFetchError(error);
  }
  options.onHttpStatus?.(response.status);

  // The provider may accept an invocation asynchronously (202). This client
  // does not implement the NVCF polling flow, so fail safely instead of
  // treating an empty pending body as a successful completion.
  if (response.status === 202) {
    void response.body?.cancel().catch(() => undefined);
    throw new NvidiaFatalFailure('provider_error', response.status, 'http_error');
  }

  if (!response.ok) {
    // Drain nothing from an error body: it may contain provider text we must
    // never surface, and leaving it unread pins a socket.
    void response.body?.cancel().catch(() => undefined);
    const failure = statusFailure(response.status);
    if (failure) throw failure;
    throw new NvidiaFatalFailure('provider_error');
  }

  return response;
};

const parseUsage = (value: unknown): NvidiaUsage | undefined => {
  if (!isRecord(value)) return undefined;
  const prompt = value.prompt_tokens;
  const completion = value.completion_tokens;
  if (
    typeof prompt !== 'number' ||
    !Number.isSafeInteger(prompt) ||
    prompt < 0 ||
    typeof completion !== 'number' ||
    !Number.isSafeInteger(completion) ||
    completion < 0 ||
    prompt > MAX_PROVIDER_TOKEN_COUNT ||
    completion > MAX_PROVIDER_TOKEN_COUNT
  ) {
    return undefined;
  }

  return { promptTokens: prompt, completionTokens: completion };
};

const contentText = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return undefined;

  const parts: string[] = [];
  for (const part of value) {
    if (!isRecord(part) || part.type !== 'text' || typeof part.text !== 'string') return undefined;
    parts.push(part.text);
  }
  return parts.join('');
};

const jsonType = (value: unknown): string => {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
};

const summarizeFields = (value: unknown): NvidiaResponseShape['rootFields'] =>
  isRecord(value)
    ? Object.entries(value).map(([name, field]) => ({ name, type: jsonType(field) }))
    : [];

export const stripThinkBlocks = (content: string): string => {
  const openingTag = /<think\b[^>]*>/gi;
  const closingTag = /<\/think\s*>/gi;
  let output = '';
  let cursor = 0;

  for (;;) {
    openingTag.lastIndex = cursor;
    const opening = openingTag.exec(content);
    if (opening === null) return output + content.slice(cursor);

    output += content.slice(cursor, opening.index);
    closingTag.lastIndex = openingTag.lastIndex;
    const closing = closingTag.exec(content);
    if (closing === null) return output;
    cursor = closingTag.lastIndex;
  }
};

const hasLeadingProse = (content: string): boolean => {
  const visible = stripThinkBlocks(content)
    .replace(/```[A-Za-z0-9_-]*[ \t]*(?:\r?\n)?|```/g, '')
    .trimStart();
  const firstObject = visible.indexOf('{');
  return (
    visible.length > 0 && (firstObject === -1 || visible.slice(0, firstObject).trim().length > 0)
  );
};

const responseShape = (payload: unknown, content?: string): NvidiaResponseShape => {
  const choices = isRecord(payload) && Array.isArray(payload.choices) ? payload.choices : [];
  const first = choices[0];
  const message = isRecord(first) && isRecord(first.message) ? first.message : undefined;
  const usage = isRecord(payload) ? payload.usage : undefined;
  const rawContent = message?.content;
  const rawContentText = contentText(rawContent);
  const sourceContent = content ?? rawContentText;
  const reasoningContent =
    message?.reasoning_content === undefined ? undefined : contentText(message.reasoning_content);
  const finalContent = content === undefined ? undefined : stripThinkBlocks(content);

  return {
    rootFields: summarizeFields(payload),
    choiceFields: summarizeFields(first),
    messageFields: summarizeFields(message),
    deltaFields: [],
    usageFields: summarizeFields(usage),
    contentType: rawContent === undefined ? null : jsonType(rawContent),
    reasoningContentType:
      message?.reasoning_content === undefined ? null : jsonType(message.reasoning_content),
    rawContentLength: rawContentText === undefined ? null : rawContentText.length,
    reasoningContentLength:
      message?.reasoning_content === undefined
        ? null
        : reasoningContent === undefined
          ? null
          : reasoningContent.length,
    thinkTagPresent: sourceContent === undefined ? false : /<\/?think\b/i.test(sourceContent),
    codeFencePresent: sourceContent === undefined ? false : /```/u.test(sourceContent),
    leadingProsePresent: sourceContent === undefined ? false : hasLeadingProse(sourceContent),
    finishReason:
      isRecord(first) && typeof first.finish_reason === 'string' ? first.finish_reason : null,
    contentLength: finalContent === undefined ? null : finalContent.length,
    contentEmpty: finalContent === undefined ? null : finalContent.length === 0,
    contentPreview: finalContent === undefined ? null : finalContent.slice(0, 200),
  };
};

export const readBoundedResponseText = async (
  response: Response,
  maxChars: number,
  signal?: AbortSignal,
): Promise<string> => {
  if (!response.body) throw new NvidiaInvalidOutputFailure('missing_content');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  try {
    for (;;) {
      if (signal?.aborted) throw new NvidiaCancelledFailure();
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      if (text.length > maxChars) throw new NvidiaInvalidOutputFailure();
    }
    text += decoder.decode();
    if (text.length > maxChars) throw new NvidiaInvalidOutputFailure();
    return text;
  } catch (error) {
    if (signal?.aborted) throw new NvidiaCancelledFailure();
    if (error instanceof NvidiaInvalidOutputFailure) throw error;
    if (isAbortError(error)) throw new NvidiaCancelledFailure();
    throw classifyFetchError(error);
  } finally {
    try {
      await reader.cancel();
    } catch {
      // The stream may already be closed by an abort.
    }
    try {
      reader.releaseLock();
    } catch {
      // The stream may already be closed by an abort.
    }
  }
};

export const parseNvidiaTextResponse = async (
  response: Response,
  maxChars: number,
  signal?: AbortSignal,
): Promise<NvidiaTextResult> => {
  const text = await readBoundedResponseText(response, maxChars, signal);

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new NvidiaInvalidOutputFailure('invalid_json', responseShape(undefined));
  }

  const shape = responseShape(parsed);
  if (!isRecord(parsed) || !Array.isArray(parsed.choices) || parsed.choices.length === 0) {
    throw new NvidiaInvalidOutputFailure('missing_choices', shape);
  }

  const first = parsed.choices[0];
  if (!isRecord(first) || !isRecord(first.message)) {
    throw new NvidiaInvalidOutputFailure('missing_message', shape);
  }
  const content = contentText(first.message.content);
  if (content === undefined) throw new NvidiaInvalidOutputFailure('missing_content', shape);
  const finalContent = stripThinkBlocks(content);
  const shapeWithContent = responseShape(parsed, content);
  if (finalContent.trim().length === 0) {
    throw new NvidiaInvalidOutputFailure('missing_content', shapeWithContent);
  }

  const usage = parseUsage(parsed.usage);
  return usage === undefined
    ? { content: finalContent, responseShape: shapeWithContent }
    : { content: finalContent, responseShape: shapeWithContent, usage };
};

const findEventBoundary = (buffer: string): { index: number; length: number } | undefined => {
  let best: { index: number; length: number } | undefined;
  for (const separator of ['\r\n\r\n', '\n\n', '\r\r']) {
    const index = buffer.indexOf(separator);
    if (index !== -1 && (best === undefined || index < best.index)) {
      best = { index, length: separator.length };
    }
  }
  return best;
};

const extractData = (rawEvent: string): string | undefined => {
  const lines = rawEvent.split(/\r\n|\n|\r/);
  const dataLines: string[] = [];
  for (const line of lines) {
    if (!line.startsWith('data:')) continue;
    dataLines.push(line.slice(5).replace(/^ /, ''));
  }
  if (dataLines.length === 0) return undefined;
  const data = dataLines.join('\n');
  return data.length === 0 ? undefined : data;
};

export const parseSseData = async function* (
  body: ReadableStream<Uint8Array>,
  maxResponseChars: number,
): AsyncGenerator<string, void, unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const maxEventChars = Math.max(4_096, maxResponseChars * MAX_SSE_EVENT_CHARS_MULTIPLIER);
  const maxStreamChars = Math.max(8_192, maxResponseChars * MAX_SSE_STREAM_CHARS_MULTIPLIER);
  let buffer = '';
  let totalChars = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      totalChars += text.length;
      if (totalChars > maxStreamChars) throw new NvidiaInvalidOutputFailure();
      buffer += text;
      if (buffer.length > maxEventChars) throw new NvidiaInvalidOutputFailure();

      for (;;) {
        const boundary = findEventBoundary(buffer);
        if (!boundary) break;
        const rawEvent = buffer.slice(0, boundary.index);
        if (rawEvent.length > maxEventChars) throw new NvidiaInvalidOutputFailure();
        buffer = buffer.slice(boundary.index + boundary.length);
        const data = extractData(rawEvent);
        if (data !== undefined) yield data;
      }
    }

    buffer += decoder.decode();
    if (buffer.length > maxEventChars) throw new NvidiaInvalidOutputFailure();
    if (buffer.length > 0) {
      const data = extractData(buffer);
      if (data !== undefined) yield data;
    }
  } catch (error) {
    if (isAbortError(error)) throw new NvidiaCancelledFailure();
    if (
      error instanceof NvidiaInvalidOutputFailure ||
      error instanceof NvidiaCancelledFailure ||
      error instanceof NvidiaTransientFailure
    ) {
      throw error;
    }
    throw classifyFetchError(error);
  } finally {
    try {
      await reader.cancel();
    } catch {
      // The stream may already be closed by an abort.
    }
    try {
      reader.releaseLock();
    } catch {
      // The stream may already be closed by an abort.
    }
  }
};

const parseStreamChunk = (
  data: string,
): {
  content: string;
  rootFields: NvidiaResponseShape['rootFields'];
  choiceFields: NvidiaResponseShape['choiceFields'];
  deltaFields: NvidiaResponseShape['deltaFields'];
  usageFields: NvidiaResponseShape['usageFields'];
  contentType: string | null;
  reasoningContentType: string | null;
  finishReason: string | null;
  usage?: NvidiaUsage;
} => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new NvidiaInvalidOutputFailure();
  }

  if (!isRecord(parsed)) throw new NvidiaInvalidOutputFailure();
  const usage = parseUsage(parsed.usage);
  const rootFields = summarizeFields(parsed);
  const usageFields = summarizeFields(parsed.usage);

  if (!Array.isArray(parsed.choices) || parsed.choices.length === 0) {
    if (usage !== undefined) {
      return {
        content: '',
        rootFields,
        choiceFields: [],
        deltaFields: [],
        usageFields,
        contentType: null,
        reasoningContentType: null,
        finishReason: null,
        usage,
      };
    }
    throw new NvidiaInvalidOutputFailure();
  }

  const first = parsed.choices[0];
  if (!isRecord(first) || !isRecord(first.delta)) throw new NvidiaInvalidOutputFailure();
  const content = contentText(first.delta.content) ?? '';
  const result = {
    content,
    rootFields,
    choiceFields: summarizeFields(first),
    deltaFields: summarizeFields(first.delta),
    usageFields,
    contentType: first.delta.content === undefined ? null : jsonType(first.delta.content),
    reasoningContentType:
      first.delta.reasoning_content === undefined ? null : jsonType(first.delta.reasoning_content),
    finishReason: typeof first.finish_reason === 'string' ? first.finish_reason : null,
  };
  return usage === undefined ? result : { ...result, usage };
};

class ThinkBlockStreamFilter {
  private buffer = '';
  private insideThinkBlock = false;

  push(chunk: string): string {
    this.buffer += chunk;
    let visible = '';

    for (;;) {
      const lowered = this.buffer.toLowerCase();
      if (this.insideThinkBlock) {
        const closingIndex = lowered.indexOf('</think>');
        if (closingIndex === -1) {
          const retainedLength = partialTagSuffixLength(this.buffer, '</think>');
          this.buffer = retainedLength === 0 ? '' : this.buffer.slice(-retainedLength);
          return visible;
        }
        this.buffer = this.buffer.slice(closingIndex + 8);
        this.insideThinkBlock = false;
        continue;
      }

      const openingIndex = lowered.indexOf('<think>');
      if (openingIndex !== -1) {
        visible += this.buffer.slice(0, openingIndex);
        this.buffer = this.buffer.slice(openingIndex + 7);
        this.insideThinkBlock = true;
        continue;
      }

      const safeLength = this.buffer.length - partialTagSuffixLength(this.buffer, '<think>');
      visible += this.buffer.slice(0, safeLength);
      this.buffer = this.buffer.slice(safeLength);
      return visible;
    }
  }

  finish(): string {
    if (this.insideThinkBlock) {
      this.buffer = '';
      return '';
    }
    const remaining = this.buffer;
    this.buffer = '';
    return remaining;
  }
}

const partialTagSuffixLength = (text: string, marker: string): number => {
  const lowered = text.toLowerCase();
  for (let length = Math.min(text.length, marker.length - 1); length > 0; length -= 1) {
    if (lowered.endsWith(marker.slice(0, length))) return length;
  }
  return 0;
};

const mergeFields = (
  current: NvidiaResponseShape['rootFields'],
  next: NvidiaResponseShape['rootFields'],
): NvidiaResponseShape['rootFields'] => {
  const fields = new Map(current.map((field) => [field.name, field.type]));
  for (const field of next) fields.set(field.name, field.type);
  return [...fields].map(([name, type]) => ({ name, type }));
};

export interface StreamChunkSink {
  (chunk: string): void;
}

export interface StreamTextOptions {
  readonly fetch: FetchLike;
  readonly apiKey: string;
  readonly maxResponseChars: number;
  readonly timeoutMs: number;
  readonly onHttpStatus?: (status: number) => void;
  readonly signal?: AbortSignal;
  /** Called for each content delta. May be called after validation. */
  readonly onChunk: StreamChunkSink;
}

/**
 * Performs one streaming request. A `[DONE]` record is required; an EOF before
 * it is reported as a transient failure so the caller can decide whether a
 * retry is safe (only before the first emitted chunk).
 */
export const streamNvidiaText = async (
  request: NvidiaChatRequest,
  options: StreamTextOptions,
): Promise<NvidiaStreamResult> => {
  if (options.signal?.aborted) throw new NvidiaCancelledFailure();
  const attempt = createAttemptSignal(options.timeoutMs, options.signal);

  try {
    const response = await performFetch(
      {
        fetch: options.fetch,
        apiKey: options.apiKey,
        timeoutMs: options.timeoutMs,
        ...(options.onHttpStatus === undefined ? {} : { onHttpStatus: options.onHttpStatus }),
        ...(options.signal === undefined ? {} : { signal: options.signal }),
      },
      request,
      'text/event-stream',
      attempt.signal,
    );

    if (!response.body) throw new NvidiaTransientFailure('provider_error');

    let content = '';
    let usage: NvidiaUsage | undefined;
    let sawDone = false;
    let rootFields: NvidiaResponseShape['rootFields'] = [];
    let choiceFields: NvidiaResponseShape['choiceFields'] = [];
    let deltaFields: NvidiaResponseShape['deltaFields'] = [];
    let usageFields: NvidiaResponseShape['usageFields'] = [];
    let contentType: string | null = null;
    let reasoningContentType: string | null = null;
    let finishReason: string | null = null;
    const thinkFilter = new ThinkBlockStreamFilter();

    const emitFinalContent = (chunk: string): void => {
      if (chunk.length === 0) return;
      content += chunk;
      if (content.length > options.maxResponseChars) {
        throw new NvidiaInvalidOutputFailure();
      }
      options.onChunk(chunk);
    };

    for await (const data of parseSseData(response.body, options.maxResponseChars)) {
      if (options.signal?.aborted) throw new NvidiaCancelledFailure();
      if (data.trim() === '[DONE]') {
        sawDone = true;
        break;
      }

      const chunk = parseStreamChunk(data);
      if (chunk.usage !== undefined) usage = chunk.usage;
      rootFields = mergeFields(rootFields, chunk.rootFields);
      choiceFields = mergeFields(choiceFields, chunk.choiceFields);
      deltaFields = mergeFields(deltaFields, chunk.deltaFields);
      usageFields = mergeFields(usageFields, chunk.usageFields);
      if (chunk.contentType !== null) contentType = chunk.contentType;
      if (chunk.reasoningContentType !== null) reasoningContentType = chunk.reasoningContentType;
      if (chunk.finishReason !== null) finishReason = chunk.finishReason;
      emitFinalContent(thinkFilter.push(chunk.content));
    }

    if (!sawDone) throw new NvidiaTransientFailure('provider_error');
    emitFinalContent(thinkFilter.finish());

    const shape: NvidiaResponseShape = {
      rootFields,
      choiceFields,
      messageFields: [],
      deltaFields,
      usageFields,
      contentType,
      reasoningContentType,
      finishReason,
      contentLength: content.length,
      contentEmpty: content.length === 0,
      contentPreview: content.slice(0, 200),
    };

    return usage === undefined
      ? { content, responseShape: shape, sawDone }
      : { content, responseShape: shape, usage, sawDone };
  } catch (error) {
    if (options.signal?.aborted) throw new NvidiaCancelledFailure();
    if (attempt.timedOut()) throw new NvidiaTransientFailure('provider_error');
    if (
      error instanceof NvidiaInvalidOutputFailure ||
      error instanceof NvidiaTransientFailure ||
      error instanceof NvidiaFatalFailure ||
      error instanceof NvidiaCancelledFailure
    ) {
      throw error;
    }
    if (isAbortError(error)) throw new NvidiaCancelledFailure();
    throw classifyFetchError(error);
  } finally {
    attempt.dispose();
  }
};

export interface TextRequestOptions {
  readonly fetch: FetchLike;
  readonly apiKey: string;
  readonly maxResponseChars: number;
  readonly timeoutMs: number;
  readonly onHttpStatus?: (status: number) => void;
  readonly signal?: AbortSignal;
}

export const requestNvidiaText = async (
  request: NvidiaChatRequest,
  options: TextRequestOptions,
): Promise<NvidiaTextResult> => {
  if (options.signal?.aborted) throw new NvidiaCancelledFailure();
  const attempt = createAttemptSignal(options.timeoutMs, options.signal);

  try {
    const response = await performFetch(
      {
        fetch: options.fetch,
        apiKey: options.apiKey,
        timeoutMs: options.timeoutMs,
        ...(options.onHttpStatus === undefined ? {} : { onHttpStatus: options.onHttpStatus }),
        ...(options.signal === undefined ? {} : { signal: options.signal }),
      },
      request,
      'application/json',
      attempt.signal,
    );
    return await parseNvidiaTextResponse(response, options.maxResponseChars, attempt.signal);
  } catch (error) {
    if (options.signal?.aborted) throw new NvidiaCancelledFailure();
    if (attempt.timedOut()) {
      throw new NvidiaTransientFailure('provider_error', undefined, 'timeout');
    }
    if (
      error instanceof NvidiaInvalidOutputFailure ||
      error instanceof NvidiaTransientFailure ||
      error instanceof NvidiaFatalFailure ||
      error instanceof NvidiaCancelledFailure
    ) {
      throw error;
    }
    if (isAbortError(error)) throw new NvidiaCancelledFailure();
    throw classifyFetchError(error);
  } finally {
    attempt.dispose();
  }
};

export interface NvidiaModelListOptions {
  readonly fetch: FetchLike;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly onHttpStatus?: (status: number) => void;
}

export interface NvidiaModelListResult {
  readonly httpStatus: number;
  readonly modelIds: readonly string[];
}

export const requestNvidiaModelList = async (
  options: NvidiaModelListOptions,
): Promise<NvidiaModelListResult> => {
  const attempt = createAttemptSignal(options.timeoutMs, undefined);
  try {
    let response: Response;
    try {
      response = await options.fetch(NVIDIA_MODELS_URL, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${options.apiKey}`,
        },
        signal: attempt.signal,
        redirect: 'error',
      });
    } catch (error) {
      throw classifyFetchError(error);
    }

    options.onHttpStatus?.(response.status);
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw statusFailure(response.status) ?? new NvidiaFatalFailure('provider_error');
    }

    const text = await readBoundedResponseText(response, 1_000_000, attempt.signal);
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new NvidiaInvalidOutputFailure();
    }
    if (!isRecord(payload) || !Array.isArray(payload.data)) {
      throw new NvidiaInvalidOutputFailure();
    }

    const modelIds = payload.data.flatMap((entry) => {
      if (!isRecord(entry) || typeof entry.id !== 'string') return [];
      return /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/.test(entry.id) && !/nvapi-/i.test(entry.id)
        ? [entry.id]
        : [];
    });
    return { httpStatus: response.status, modelIds };
  } catch (error) {
    if (attempt.timedOut()) {
      throw new NvidiaTransientFailure('provider_error', undefined, 'timeout');
    }
    if (
      error instanceof NvidiaInvalidOutputFailure ||
      error instanceof NvidiaTransientFailure ||
      error instanceof NvidiaFatalFailure
    ) {
      throw error;
    }
    throw classifyFetchError(error);
  } finally {
    attempt.dispose();
  }
};
