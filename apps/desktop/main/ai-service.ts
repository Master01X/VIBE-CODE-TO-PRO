import {
  createSafeAiError,
  SAFE_KEY_INPUT_ERROR_MESSAGE,
  type AiRole,
  type KeyTestResponse,
  type SafeAiErrorCode,
  type ScorerSubmitRequest,
  type ScorerSubmitResponse,
  type TutorSendRequest,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import type { AiStatePort, TokenReservation } from './ai-state.js';
import {
  KEY_TEST_TIMEOUT_MS,
  MAX_KEY_TEST_OUTPUT_TOKENS,
  MAX_KEY_TEST_RESPONSE_CHARS,
  TOP_P,
  NvidiaFatalFailure,
  NvidiaTransientFailure,
  requestNvidiaText,
  type FetchLike,
  type NvidiaChatRequest,
} from './nvidia.js';
import { estimateMessageTokens, recordReservedUsage, recordUsage } from './ai-service-usage.js';
import { streamTutor } from './ai-tutor-service.js';
import { submitScore } from './ai-scorer-service.js';
export { SCORER_INVALID_OUTPUT_MESSAGE } from './ai-scorer-service.js';

export interface AiKeyTestInput {
  readonly role: AiRole;
  readonly key: string;
}

export const TUTOR_REQUEST_ID_IN_USE_MESSAGE = 'A Tutor request with this ID is already active.';

export interface AiServiceDependencies {
  readonly vault: KeyVaultPort;
  readonly state: AiStatePort;
  readonly fetch: FetchLike;
  readonly now: () => number;
  readonly sleep: (milliseconds: number) => Promise<void>;
  requestTimeoutMs?: number;
}

export interface AiServicePort {
  testKey(input: AiKeyTestInput): Promise<KeyTestResponse>;
  streamTutor(
    request: TutorSendRequest,
    onEvent: (event: TutorStreamEvent) => void,
    signal: AbortSignal,
  ): Promise<void>;
  submitScore(request: ScorerSubmitRequest): Promise<ScorerSubmitResponse>;
}

type KeyTestFailureCode = SafeAiErrorCode;

const keyTestFailure = (role: AiRole, code: KeyTestFailureCode): KeyTestResponse => ({
  status: code,
  role,
  error: createSafeAiError(code),
});

export class NvidiaAiService implements AiServicePort {
  private readonly dependencies: AiServiceDependencies;

  private readonly fetch: FetchLike;

  constructor(dependencies: AiServiceDependencies) {
    this.dependencies = dependencies;
    this.fetch = dependencies.fetch;
  }

  async testKey(input: AiKeyTestInput): Promise<KeyTestResponse> {
    if (input.role !== 'tutor' && input.role !== 'scorer') {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    let model: string;
    try {
      const settings = await this.dependencies.state.getSettings();
      model = settings.models[input.role];
    } catch {
      return keyTestFailure(input.role, 'provider_error');
    }

    const request: NvidiaChatRequest = {
      model,
      messages: [
        {
          role: 'user',
          content: 'Reply with the single word OK.',
        },
      ],
      temperature: 0.1,
      top_p: TOP_P,
      max_tokens: MAX_KEY_TEST_OUTPUT_TOKENS,
      stream: false,
    };

    const promptChars = JSON.stringify(request.messages).length;
    let reservation: TokenReservation | 'usage_limit_reached';
    try {
      reservation = await this.dependencies.state.consumeRequest(
        input.role,
        estimateMessageTokens(request.messages),
        MAX_KEY_TEST_OUTPUT_TOKENS,
      );
    } catch {
      return keyTestFailure(input.role, 'provider_error');
    }
    if (reservation === 'usage_limit_reached') {
      return keyTestFailure(input.role, 'usage_limit_reached');
    }

    try {
      const result = await requestNvidiaText(request, {
        fetch: this.fetch,
        apiKey: input.key,
        maxResponseChars: MAX_KEY_TEST_RESPONSE_CHARS,
        timeoutMs: KEY_TEST_TIMEOUT_MS,
      });
      await recordUsage(
        this.dependencies.state,
        input.role,
        result.usage,
        promptChars,
        result.content.length,
        reservation,
      );
      return { status: 'valid', role: input.role };
    } catch (error) {
      try {
        if (error instanceof NvidiaFatalFailure) {
          await recordUsage(
            this.dependencies.state,
            input.role,
            undefined,
            promptChars,
            0,
            reservation,
          );
        } else {
          await recordReservedUsage(this.dependencies.state, input.role, reservation);
        }
      } catch {
        // The persisted reservation continues to protect the cap.
      }
      if (error instanceof NvidiaFatalFailure && error.code === 'invalid_key') {
        return keyTestFailure(input.role, 'invalid_key');
      }
      if (error instanceof NvidiaTransientFailure) {
        return keyTestFailure(input.role, error.code);
      }
      return keyTestFailure(input.role, 'provider_error');
    }
  }

  streamTutor(
    request: TutorSendRequest,
    onEvent: (event: TutorStreamEvent) => void,
    signal: AbortSignal,
  ): Promise<void> {
    return streamTutor(this.dependencies, request, onEvent, signal);
  }

  submitScore(request: ScorerSubmitRequest): Promise<ScorerSubmitResponse> {
    return submitScore(this.dependencies, request);
  }
}

export const createNvidiaAiService = (dependencies: AiServiceDependencies): AiServicePort =>
  new NvidiaAiService(dependencies);
