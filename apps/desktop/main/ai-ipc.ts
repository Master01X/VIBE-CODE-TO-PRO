import {
  IPC_SCHEMA_VERSION,
  IpcEventSchemas,
  buildLessonRubric,
  buildLessonTasks,
  createSafeAiError,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type MarkdownLessonContent,
  type Score,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import { UNAUTHORIZED_IPC_MESSAGE } from './key-ipc.js';
import { TUTOR_REQUEST_ID_IN_USE_MESSAGE, type AiServicePort } from './ai-service.js';
import type { AiStatePort } from './ai-state.js';
import { isTrustedRendererUrl } from './security.js';

export interface AiIpcSender {
  send(channel: string, payload: unknown): void;
  isDestroyed?(): boolean;
}

export interface AiIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
  readonly sender: AiIpcSender;
}

export interface AiIpcDependencies {
  readonly service: AiServicePort;
  readonly state: AiStatePort;
  /** Base `file://` URL of the local renderer; hash routes are allowed. */
  readonly expectedRendererUrl: string;
  /**
   * When wired, scored submissions for catalog lessons are stored so the
   * learner's best score and progress survive restarts.
   */
  readonly lessonScores?: LessonScoreRecording;
}

export interface LessonScoreRecording {
  readonly lessons: readonly MarkdownLessonContent[];
  record(input: { lesson: MarkdownLessonContent; submission: string; score: Score }): void;
}

export const LESSON_SCORE_SAVE_FAILED_MESSAGE =
  'The submission was graded but its score could not be saved. Try again.';

interface ActiveTutorRequest {
  readonly requestId: string;
  readonly controller: AbortController;
  readonly sender: AiIpcSender;
  settled: boolean;
}

export const createAiIpcHandlers = (dependencies: AiIpcDependencies) => {
  const activeTutorRequests = new Map<string, ActiveTutorRequest>();

  const assertAuthorized = (event: AiIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(UNAUTHORIZED_IPC_MESSAGE);
    }
  };

  const sendTutorEvent = (active: ActiveTutorRequest, event: TutorStreamEvent): void => {
    // A cancel, done, or error settles the stream. Never deliver a late chunk
    // after the terminal event, and never deliver a second terminal event.
    if (active.settled) return;
    // Defense in depth: a service defect must never cross-deliver one
    // request's chunks to another request's renderer subscription.
    if (event.requestId !== active.requestId) {
      active.controller.abort();
      return;
    }
    if (event.type !== 'chunk') active.settled = true;
    if (active.sender.isDestroyed?.()) return;

    const validated = IpcEventSchemas['tutor:stream'].parse({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: event,
    });
    active.sender.send('tutor:stream', validated);
  };

  const finishTutorRequest = (
    requestId: string,
    active: ActiveTutorRequest,
    event: TutorStreamEvent,
  ): void => {
    try {
      sendTutorEvent(active, event);
    } catch {
      // A closed renderer must not turn a terminal event into an unhandled
      // rejection or surface transport details.
    } finally {
      if (activeTutorRequests.get(requestId) === active) {
        activeTutorRequests.delete(requestId);
      }
    }
  };

  return {
    async settingsGet(
      event: AiIpcSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'settings:get'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('settings:get', request);
      const settings = await dependencies.state.getSettings();

      return validateIpcResponse('settings:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: settings,
      });
    },

    async settingsUpdate(
      event: AiIpcSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'settings:update'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('settings:update', request);
      const settings = await dependencies.state.updateSettings(parsedRequest.payload);

      return validateIpcResponse('settings:update', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: settings,
      });
    },

    async usageGet(event: AiIpcSenderEvent, request: unknown): Promise<IpcResponse<'usage:get'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('usage:get', request);
      const meter = await dependencies.state.getUsage();

      return validateIpcResponse('usage:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: meter,
      });
    },

    async tutorSend(event: AiIpcSenderEvent, request: unknown): Promise<IpcResponse<'tutor:send'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('tutor:send', request);
      const { requestId } = parsedRequest.payload;

      if (activeTutorRequests.has(requestId)) {
        throw new Error(TUTOR_REQUEST_ID_IN_USE_MESSAGE);
      }

      const active: ActiveTutorRequest = {
        requestId,
        controller: new AbortController(),
        sender: event.sender,
        settled: false,
      };
      activeTutorRequests.set(requestId, active);

      const onEvent = (streamEvent: TutorStreamEvent): void => {
        try {
          sendTutorEvent(active, streamEvent);
        } catch {
          // A closed renderer or invalid event ends the stream; never surface
          // the underlying error text.
          active.controller.abort();
        }
      };

      void dependencies.service
        .streamTutor(parsedRequest.payload, onEvent, active.controller.signal)
        .catch(() => {
          if (active.controller.signal.aborted) return;
          finishTutorRequest(requestId, active, {
            type: 'error',
            requestId,
            error: createSafeAiError('provider_error'),
          });
        })
        .finally(() => {
          if (activeTutorRequests.get(requestId) === active) {
            activeTutorRequests.delete(requestId);
          }
        });

      return validateIpcResponse('tutor:send', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { requestId },
      });
    },

    async tutorCancel(
      event: AiIpcSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'tutor:cancel'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('tutor:cancel', request);
      const { requestId } = parsedRequest.payload;
      const active = activeTutorRequests.get(requestId);

      if (active === undefined || active.settled) {
        return validateIpcResponse('tutor:cancel', parsedRequest, {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { requestId, cancelled: false },
        });
      }

      activeTutorRequests.delete(requestId);
      active.controller.abort();
      finishTutorRequest(requestId, active, { type: 'cancel', requestId });

      return validateIpcResponse('tutor:cancel', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { requestId, cancelled: true },
      });
    },

    async scorerSubmit(
      event: AiIpcSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'scorer:submit'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('scorer:submit', request);
      const lessonScores = dependencies.lessonScores;
      const lesson = lessonScores?.lessons.find(
        (candidate) => candidate.id === parsedRequest.payload.lessonId,
      );
      // For a catalog lesson, grade against the rubric that ships with the
      // lesson rather than whatever rubric the renderer happens to send.
      const scoringPayload =
        lesson === undefined
          ? parsedRequest.payload
          : { ...parsedRequest.payload, rubric: buildLessonRubric(lesson) };
      const payload = await dependencies.service.submitScore(
        lesson === undefined
          ? scoringPayload
          : { ...scoringPayload, lessonTasks: buildLessonTasks(lesson) },
      );

      if (lesson !== undefined && lessonScores !== undefined && payload.status === 'scored') {
        try {
          lessonScores.record({
            lesson,
            submission: scoringPayload.submission,
            score: payload.score,
          });
        } catch {
          throw new Error(LESSON_SCORE_SAVE_FAILED_MESSAGE);
        }
      }

      return validateIpcResponse(
        'scorer:submit',
        { ...parsedRequest, payload: scoringPayload },
        {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload,
        },
      );
    },
  };
};
