import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NVIDIA_API_HOST, type NvidiaResponseShape } from './nvidia.js';
import { redact } from './redact.js';

export type AiDiagnosticPath = '/v1/chat/completions' | '/v1/models';
export type AiScorerOutputStage =
  | 'empty_content'
  | 'json_not_found'
  | 'json_parse'
  | 'schema'
  | 'evidence_not_excerpt'
  | 'truncated';

export interface AiScorerOutputIssue {
  readonly path: string;
  readonly code: string;
}

export interface AiScorerOutputDiagnostic {
  readonly stage: AiScorerOutputStage;
  readonly issues: readonly AiScorerOutputIssue[];
  readonly finishReason: string | null;
  readonly contentLength: number | null;
  readonly reasoningContentLength: number | null;
  readonly thinkTagPresent: boolean;
  readonly codeFencePresent: boolean;
  readonly leadingProsePresent: boolean;
  readonly droppedEvidenceCount: number;
}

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
  readonly scorerOutput?: AiScorerOutputDiagnostic;
}

export type AiDiagnosticWriter = (event: AiDiagnosticEvent) => void | Promise<void>;

export interface AiDiagnosticWriterOptions {
  readonly includeResponseShape?: boolean;
}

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
const SAFE_FINISH_REASONS = new Set([
  'content_filter',
  'function_call',
  'length',
  'stop',
  'tool_calls',
]);
const SAFE_SCORER_OUTPUT_STAGES = new Set<AiScorerOutputStage>([
  'empty_content',
  'json_not_found',
  'json_parse',
  'schema',
  'evidence_not_excerpt',
  'truncated',
]);
const SAFE_ZOD_ISSUE_CODES = new Set([
  'invalid_element',
  'invalid_format',
  'invalid_key',
  'invalid_type',
  'invalid_union',
  'not_multiple_of',
  'too_big',
  'too_small',
  'unrecognized_keys',
  'custom',
]);

const safeLength = (value: number | null): number | null =>
  Number.isSafeInteger(value) && value !== null && value >= 0 ? value : null;

const sanitizeScorerOutput = (diagnostic: AiScorerOutputDiagnostic): AiScorerOutputDiagnostic => ({
  stage: SAFE_SCORER_OUTPUT_STAGES.has(diagnostic.stage) ? diagnostic.stage : 'json_parse',
  issues: diagnostic.issues.slice(0, 20).map(({ path, code }) => {
    const safePath = redact(path)
      .replace(/[^A-Za-z0-9_.-]/g, '')
      .slice(0, 160);
    const safeCode = redact(code);
    return {
      path: safePath,
      code: SAFE_ZOD_ISSUE_CODES.has(safeCode) ? safeCode : 'custom',
    };
  }),
  finishReason:
    diagnostic.finishReason !== null && SAFE_FINISH_REASONS.has(diagnostic.finishReason)
      ? redact(diagnostic.finishReason)
      : null,
  contentLength: safeLength(diagnostic.contentLength),
  reasoningContentLength: safeLength(diagnostic.reasoningContentLength),
  thinkTagPresent: diagnostic.thinkTagPresent === true,
  codeFencePresent: diagnostic.codeFencePresent === true,
  leadingProsePresent: diagnostic.leadingProsePresent === true,
  droppedEvidenceCount: safeLength(diagnostic.droppedEvidenceCount) ?? 0,
});

const sanitizeFieldSummaries = (
  fields: NvidiaResponseShape['rootFields'],
): NvidiaResponseShape['rootFields'] =>
  fields
    .filter((field) => /^[A-Za-z0-9_]{1,64}$/.test(field.name) && SAFE_JSON_TYPES.has(field.type))
    .slice(0, 64)
    .map(({ name, type }) => ({ name, type }));

type SanitizedAiResponseShape = Omit<NvidiaResponseShape, 'contentPreview'>;

const sanitizeResponseShape = (shape: NvidiaResponseShape): SanitizedAiResponseShape => ({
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
    shape.finishReason !== null && SAFE_FINISH_REASONS.has(shape.finishReason)
      ? shape.finishReason
      : null,
  rawContentLength: safeLength(shape.rawContentLength ?? null),
  reasoningContentLength: safeLength(shape.reasoningContentLength ?? null),
  thinkTagPresent: shape.thinkTagPresent === true,
  codeFencePresent: shape.codeFencePresent === true,
  leadingProsePresent: shape.leadingProsePresent === true,
  contentLength:
    Number.isSafeInteger(shape.contentLength) &&
    shape.contentLength !== null &&
    shape.contentLength >= 0
      ? shape.contentLength
      : null,
  contentEmpty: typeof shape.contentEmpty === 'boolean' ? shape.contentEmpty : null,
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
      ...(options.includeResponseShape && event.responseShape !== undefined
        ? { responseShape: sanitizeResponseShape(event.responseShape) }
        : {}),
      ...(event.scorerOutput === undefined
        ? {}
        : { scorerOutput: sanitizeScorerOutput(event.scorerOutput) }),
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
    await writer?.({
      ...event,
      ...(event.responseShape === undefined
        ? {}
        : {
            responseShape: {
              ...sanitizeResponseShape(event.responseShape),
              contentPreview: null,
            },
          }),
      ...(event.scorerOutput === undefined
        ? {}
        : { scorerOutput: sanitizeScorerOutput(event.scorerOutput) }),
    });
  } catch {
    console.error('AI diagnostic log write failed.');
  }
};
