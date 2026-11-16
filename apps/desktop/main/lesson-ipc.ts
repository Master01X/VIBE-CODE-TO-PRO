import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { toLessonCatalogEntry } from './lesson-content.js';
import { isTrustedRendererUrl } from './security.js';

export const LESSON_IPC_UNAUTHORIZED_MESSAGE = 'Unauthorized IPC sender.';

export interface LessonIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface LessonIpcDependencies {
  readonly lessons: readonly MarkdownLessonContent[];
  readonly expectedRendererUrl: string;
}

export const createLessonIpcHandlers = (dependencies: LessonIpcDependencies) => {
  const assertAuthorized = (event: LessonIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(LESSON_IPC_UNAUTHORIZED_MESSAGE);
    }
  };

  return {
    list(event: LessonIpcSenderEvent, request: unknown): IpcResponse<'lessons:list'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lessons:list', request);
      return validateIpcResponse('lessons:list', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessons: dependencies.lessons.map(toLessonCatalogEntry) },
      });
    },

    get(event: LessonIpcSenderEvent, request: unknown): IpcResponse<'lessons:get'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lessons:get', request);
      const lesson =
        dependencies.lessons.find((item) => item.id === parsedRequest.payload.lessonId) ?? null;
      return validateIpcResponse('lessons:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lesson },
      });
    },
  };
};
