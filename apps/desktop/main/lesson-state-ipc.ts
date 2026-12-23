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

    // The player always shows all four tabs (each has its own editor or an empty state), so
    // any tab the IPC schema accepts is valid regardless of which sections the file has.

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

  /**
   * Lesson files change between versions. Saved work that points at a step or question the lesson
   * no longer has must not keep the lesson from opening, so those pointers are left out.
   */
  const fitToLesson = (
    state: LessonPlayerState,
    lesson: MarkdownLessonContent,
  ): LessonPlayerState => {
    const sections = new Set(lesson.sections.map(({ id }) => id));
    const doneWhen = new Set(lesson.doneWhen?.map(({ id }) => id));
    const questions = new Set(lesson.quizQuestions?.map(({ id }) => id));
    return {
      ...state,
      activeSectionId:
        state.activeSectionId !== null && sections.has(state.activeSectionId)
          ? state.activeSectionId
          : null,
      completedSectionIds: state.completedSectionIds.filter((id) => sections.has(id)),
      ...(state.doneWhenCompletedIds
        ? { doneWhenCompletedIds: state.doneWhenCompletedIds.filter((id) => doneWhen.has(id)) }
        : {}),
      ...(state.quizAnswers
        ? { quizAnswers: state.quizAnswers.filter(({ questionId }) => questions.has(questionId)) }
        : {}),
    };
  };

  /** Answers to questions the lesson no longer asks stay in the saved row, never overwritten. */
  const keepOldAnswers = (
    state: LessonPlayerState,
    lesson: MarkdownLessonContent,
  ): LessonPlayerState => {
    const questions = new Set(lesson.quizQuestions?.map(({ id }) => id));
    const old = (
      dependencies.repositories.lessonPlayerStates.getByLesson(lesson.id)?.state.quizAnswers ?? []
    ).filter(({ questionId }) => !questions.has(questionId));
    return old.length > 0
      ? { ...state, quizAnswers: [...(state.quizAnswers ?? []), ...old] }
      : state;
  };

  return {
    get(event: LessonStateIpcSenderEvent, request: unknown): IpcResponse<'lesson-state:get'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-state:get', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      const saved = dependencies.repositories.lessonPlayerStates.getByLesson(lesson.id);
      return validateIpcResponse('lesson-state:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          state: saved ? fitToLesson(saved.state, lesson) : null,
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
      const saved = dependencies.repositories.lessonPlayerStates.save({
        ...parsedRequest.payload,
        state: keepOldAnswers(parsedRequest.payload.state, lesson),
      });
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

    listCheckpoints(
      event: LessonStateIpcSenderEvent,
      request: unknown,
    ): IpcResponse<'lesson-checkpoints:list'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-checkpoints:list', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      const checkpoints = dependencies.repositories.lessonPlayerCheckpoints
        .listByLesson(lesson.id)
        .map((checkpoint) => {
          return {
            id: checkpoint.id,
            sequence: checkpoint.sequence,
            createdAt: checkpoint.createdAt,
            state: fitToLesson(checkpoint.state, lesson),
          };
        });
      return validateIpcResponse('lesson-checkpoints:list', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { checkpoints },
      });
    },

    restoreCheckpoint(
      event: LessonStateIpcSenderEvent,
      request: unknown,
    ): IpcResponse<'lesson-checkpoint:restore'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('lesson-checkpoint:restore', request);
      const lesson = getLesson(parsedRequest.payload.lessonId);
      const checkpoint = dependencies.repositories.lessonPlayerCheckpoints.getById(
        parsedRequest.payload.checkpointId,
      );
      if (!checkpoint || checkpoint.lessonId !== lesson.id) {
        throw new Error('The requested checkpoint is not available for this lesson.');
      }
      const state = fitToLesson(checkpoint.state, lesson);
      const restored = dependencies.repositories.lessonPlayerStates.save({
        lessonId: lesson.id,
        state: keepOldAnswers(state, lesson),
      });
      return validateIpcResponse('lesson-checkpoint:restore', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { state, updatedAt: restored.updatedAt },
      });
    },
  };
};
