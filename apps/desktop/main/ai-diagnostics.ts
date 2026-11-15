import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NVIDIA_API_HOST, type NvidiaResponseShape } from './nvidia.js';

export type AiDiagnosticPath = '/v1/chat/completions' | '/v1/models';
export type AiDiagnosticCode =
  | 'ok'
  | 'invalid_key'
  | 'rate_limited'
  | 'offline'
  | 'provider_error'
  | 'http_error'
  | 'timeout'
  | 'network_error'
  | 'invalid_output'
  | 'invalid_json'
  | 'missing_choices'
  | 'missing_message'
  | 'missing_content';

export interface AiDiagnosticEvent {
  readonly role: 'tutor' | 'scorer';
  readonly httpStatus: number | null;
  readonly code: AiDiagnosticCode;
  readonly host: typeof NVIDIA_API_HOST;
  readonly path: AiDiagnosticPath;
  readonly model: string;
  readonly responseShape?: NvidiaResponseShape;
}

export type AiDiagnosticWriter = (event: AiDiagnosticEvent) => void | Promise<void>;

export interface AiDiagnosticWriterOptions {
  readonly includeResponseShape?: boolean;
}

const SAFE_MODEL_ID = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/;
const KEY_LIKE_MODEL_ID = /nvapi-/i;
const SAFE_CODES = new Set<AiDiagnosticCode>([
  'ok',
  'invalid_key',
  'rate_limited',
  'offline',
  'provider_error',
  'http_error',
  'timeout',
  'network_error',
  'invalid_output',
  'invalid_json',
  'missing_choices',
  'missing_message',
  'missing_content',
]);

export const AI_DIAGNOSTIC_LOG_FILE_NAME = 'ai-diagnostics.jsonl';

const SAFE_JSON_TYPES = new Set(['array', 'boolean', 'null', 'number', 'object', 'string']);

const sanitizeFieldSummaries = (
  fields: NvidiaResponseShape['rootFields'],
): NvidiaResponseShape['rootFields'] =>
  fields
    .filter((field) => /^[A-Za-z0-9_]{1,64}$/.test(field.name) && SAFE_JSON_TYPES.has(field.type))
    .slice(0, 64)
    .map(({ name, type }) => ({ name, type }));

const sanitizeContentPreview = (preview: string): string =>
  Array.from(preview.slice(0, 200), (character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127 ? ' ' : character;
  }).join('');

const sanitizeResponseShape = (shape: NvidiaResponseShape): NvidiaResponseShape => ({
  rootFields: sanitizeFieldSummaries(shape.rootFields),
  choiceFields: sanitizeFieldSummaries(shape.choiceFields),
  messageFields: sanitizeFieldSummaries(shape.messageFields),
  deltaFields: sanitizeFieldSummaries(shape.deltaFields),
  usageFields: sanitizeFieldSummaries(shape.usageFields),
  contentType:
    shape.contentType !== null && SAFE_JSON_TYPES.has(shape.contentType) ? shape.contentType : null,
  reasoningContentType:
    shape.reasoningContentType !== null && SAFE_JSON_TYPES.has(shape.reasoningContentType)
      ? shape.reasoningContentType
      : null,
  finishReason:
    shape.finishReason !== null && /^[A-Za-z0-9_-]{1,32}$/.test(shape.finishReason)
      ? shape.finishReason
      : null,
  contentLength:
    Number.isSafeInteger(shape.contentLength) &&
    shape.contentLength !== null &&
    shape.contentLength >= 0
      ? shape.contentLength
      : null,
  contentEmpty: typeof shape.contentEmpty === 'boolean' ? shape.contentEmpty : null,
  contentPreview:
    typeof shape.contentPreview === 'string' ? sanitizeContentPreview(shape.contentPreview) : null,
});

export const createAiDiagnosticWriter = (
  directory: string,
  options: AiDiagnosticWriterOptions = {},
): AiDiagnosticWriter => {
  const path = join(directory, AI_DIAGNOSTIC_LOG_FILE_NAME);

  return async (event) => {
    const record = {
      timestamp: new Date().toISOString(),
      role: event.role === 'tutor' || event.role === 'scorer' ? event.role : 'unknown',
      httpStatus:
        event.httpStatus === null ||
        (Number.isInteger(event.httpStatus) && event.httpStatus >= 100 && event.httpStatus <= 599)
          ? event.httpStatus
          : null,
      code: SAFE_CODES.has(event.code) ? event.code : 'provider_error',
      host: NVIDIA_API_HOST,
      path: event.path === '/v1/models' ? '/v1/models' : '/v1/chat/completions',
      model:
        SAFE_MODEL_ID.test(event.model) && !KEY_LIKE_MODEL_ID.test(event.model)
          ? event.model
          : '[invalid-model-id]',
      ...(options.includeResponseShape && event.responseShape !== undefined
        ? { responseShape: sanitizeResponseShape(event.responseShape) }
        : {}),
    };

    await mkdir(directory, { recursive: true });
    await appendFile(path, `${JSON.stringify(record)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
  };
};

export const writeAiDiagnosticSafely = async (
  writer: AiDiagnosticWriter | undefined,
  event: AiDiagnosticEvent,
): Promise<void> => {
  try {
    await writer?.(event);
  } catch {
    console.error('AI diagnostic log write failed.');
  }
};
