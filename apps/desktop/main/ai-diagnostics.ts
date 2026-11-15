import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NVIDIA_API_HOST } from './nvidia.js';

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
}

export type AiDiagnosticWriter = (event: AiDiagnosticEvent) => void | Promise<void>;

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

export const createAiDiagnosticWriter = (directory: string): AiDiagnosticWriter => {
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
