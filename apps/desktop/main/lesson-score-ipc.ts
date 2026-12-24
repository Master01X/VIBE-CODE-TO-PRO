import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';
import { LESSON_IPC_UNAUTHORIZED_MESSAGE } from './lesson-ipc.js';
import type { LessonRecords } from './lesson-records.js';
import { isTrustedRendererUrl } from './security.js';

export interface LessonScoreIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface LessonScoreIpcDependencies {
  readonly records: LessonRecords;
  readonly expectedRendererUrl: string;
}

export const createLessonScoreIpcHandlers = (dependencies: LessonScoreIpcDependencies) => {
  const assertAuthorized = (event: LessonScoreIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(LESSON_IPC_UNAUTHORIZED_MESSAGE);
    }
  };

  return {
    get(event: LessonScoreIpcSenderEvent, request: unknown): IpcResponse<'lesson-score:get'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-score:get', request);
      return validateIpcResponse('lesson-score:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          summary: dependencies.records.getSummary(parsedRequest.payload.lessonId),
          latest: dependencies.records.getResult(parsedRequest.payload.lessonId),
          attempts: dependencies.records.listAttempts(parsedRequest.payload.lessonId),
        },
      });
    },

    attempt(
      event: LessonScoreIpcSenderEvent,
      request: unknown,
    ): IpcResponse<'lesson-score:attempt'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-score:attempt', request);
      const { lessonId, number } = parsedRequest.payload;
      return validateIpcResponse('lesson-score:attempt', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { result: dependencies.records.getResult(lessonId, number) },
      });
    },

    list(event: LessonScoreIpcSenderEvent, request: unknown): IpcResponse<'lesson-scores:list'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-scores:list', request);
      return validateIpcResponse('lesson-scores:list', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { summaries: dependencies.records.listSummaries() },
      });
    },
  };
};
