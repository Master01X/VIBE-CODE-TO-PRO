import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type LessonPlayerState,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import type { Repositories } from '@learn-to-vibe-code/db';
import { isTrustedRendererUrl } from './security.js';

export const LESSON_STATE_IPC_UNAUTHORIZED_MESSAGE = 'Unauthorized IPC sender.';

export interface LessonStateIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface LessonStateIpcDependencies {
  readonly lessons: readonly MarkdownLessonContent[];
  readonly repositories: Pick<Repositories, 'lessonPlayerStates' | 'lessonPlayerCheckpoints'>;
  readonly expectedRendererUrl: string;
}

export const createLessonStateIpcHandlers = (dependencies: LessonStateIpcDependencies) => {
  const assertAuthorized = (event: LessonStateIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(LESSON_STATE_IPC_UNAUTHORIZED_MESSAGE);
    }
  };

  const getLesson = (lessonId: string): MarkdownLessonContent => {
    const lesson = dependencies.lessons.find((item) => item.id === lessonId);
    if (!lesson) throw new Error('The requested lesson is not available.');
    return lesson;
  };

  const assertStateMatchesLesson = (
    state: LessonPlayerState,
    lesson: MarkdownLessonContent,
  ): void => {
    if (state.activeLessonId !== lesson.id) {
      throw new Error('The player state must belong to the requested lesson.');
    }

    if (!lesson.sections.some((section) => section.kind === state.activeTab)) {
      throw new Error('The active lesson tab is unavailable.');
    }

    const sectionIds = new Set(lesson.sections.map((section) => section.id));
    if (
      (state.activeSectionId !== null && !sectionIds.has(state.activeSectionId)) ||
      state.completedSectionIds.some((sectionId) => !sectionIds.has(sectionId))
    ) {
      throw new Error('The lesson state references an unavailable section.');
    }

    const doneWhenIds = new Set(lesson.doneWhen?.map((item) => item.id) ?? []);
    if (state.doneWhenCompletedIds?.some((itemId) => !doneWhenIds.has(itemId))) {
      throw new Error('The lesson state references an unavailable completion item.');
    }

    const quizQuestionIds = new Set(lesson.quizQuestions?.map((question) => question.id) ?? []);
    if (state.quizAnswers?.some((answer) => !quizQuestionIds.has(answer.questionId))) {
      throw new Error('The lesson state references an unavailable quiz question.');
    }
  };

  return {
    get(event: LessonStateIpcSenderEvent, request: unknown): IpcResponse<'lesson-state:get'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-state:get', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      const saved = dependencies.repositories.lessonPlayerStates.getByLesson(lesson.id);
      if (saved) assertStateMatchesLesson(saved.state, lesson);
      return validateIpcResponse('lesson-state:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          state: saved?.state ?? null,
          checkpointCount: dependencies.repositories.lessonPlayerCheckpoints.countByLesson(
            lesson.id,
          ),
          updatedAt: saved?.updatedAt ?? null,
        },
      });
    },

    save(event: LessonStateIpcSenderEvent, request: unknown): IpcResponse<'lesson-state:save'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-state:save', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      assertStateMatchesLesson(parsedRequest.payload.state, lesson);
      const saved = dependencies.repositories.lessonPlayerStates.save(parsedRequest.payload);
      return validateIpcResponse('lesson-state:save', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { updatedAt: saved.updatedAt },
      });
    },

    createCheckpoint(
      event: LessonStateIpcSenderEvent,
      request: unknown,
    ): IpcResponse<'lesson-checkpoint:create'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-checkpoint:create', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      assertStateMatchesLesson(parsedRequest.payload.state, lesson);
      const checkpoint = dependencies.repositories.lessonPlayerCheckpoints.create(
        parsedRequest.payload,
      );
      return validateIpcResponse('lesson-checkpoint:create', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { sequence: checkpoint.sequence, createdAt: checkpoint.createdAt },
      });
    },
  };
};
