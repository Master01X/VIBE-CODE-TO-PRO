import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type IpcRequest,
  type MarkdownLessonContent,
  type PreloadApi,
  type TutorLessonContext,
  type TutorMessage,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import { lessonPlace } from './lesson-progress.js';

export type TutorTestApi = Pick<
  PreloadApi,
  'sendTutorMessage' | 'cancelTutorRequest' | 'onTutorStream'
>;

export const TUTOR_TEST_LESSON = {
  id: 'lesson-1',
  week: 1,
  day: 1,
  title: 'Build a safe file path',
  learningObjectives: ['Use path.join', 'Handle Windows paths'],
  tool: {
    id: 'editor',
    title: 'Editor',
    kind: 'structured-editor',
    submissionFormat: 'text',
  },
} as const satisfies TutorLessonContext;

export const createTutorLessonContext = (
  lesson: Pick<MarkdownLessonContent, 'id' | 'week' | 'day' | 'title' | 'learningObjectives'>,
): TutorLessonContext => ({
  id: lesson.id,
  // The Tutor names lessons as the learner sees them.
  week: lessonPlace(lesson).week,
  day: lessonPlace(lesson).day,
  title: lesson.title,
  learningObjectives:
    lesson.learningObjectives.slice(0, 8).length > 0
      ? lesson.learningObjectives.slice(0, 8)
      : [`Study ${lesson.title}.`],
  tool: {
    id: 'lesson-workspace',
    title: 'Lesson workspace',
    kind: 'custom',
    submissionFormat: 'mixed',
  },
});

export const TUTOR_TRANSPORT_ERROR =
  'The Tutor request could not be completed. Check the Tutor connection in Settings and try again.';

export const TUTOR_CANCEL_ERROR = 'The Tutor response could not be cancelled. Try again.';

export const TUTOR_SLASH_COMMANDS = [
  '/hint',
  '/example',
  '/quiz',
  '/review',
  '/reset',
  '/help',
] as const;

export type TutorSlashCommand = (typeof TUTOR_SLASH_COMMANDS)[number];
type TutorPromptCommand = Exclude<TutorSlashCommand, '/reset' | '/help'>;

const tutorCommandPrompts: Record<TutorPromptCommand, string> = {
  '/hint': 'Give me one small hint about the current lesson without providing the answer.',
  '/example': 'Give me a short worked example of a similar problem. Do not solve my deliverable.',
  '/quiz': 'Ask me one short quiz question about the current lesson without revealing the answer.',
  '/review':
    'Review the work I shared in this chat and offer one specific improvement. If I have not shared work, ask me to paste it.',
};

const isTutorPromptCommand = (command: string): command is TutorPromptCommand =>
  Object.prototype.hasOwnProperty.call(tutorCommandPrompts, command);

export type ParsedTutorMessage =
  | { readonly type: 'question'; readonly displayMessage: string; readonly requestMessage: string }
  | { readonly type: 'help'; readonly displayMessage: string }
  | { readonly type: 'reset' }
  | { readonly type: 'unknown-command'; readonly displayMessage: string };

export const parseTutorMessage = (message: string): ParsedTutorMessage | null => {
  const trimmed = message.trim();
  if (trimmed.length === 0) return null;

  const match = /^(\S+)(?:\s+([\s\S]*))?$/.exec(trimmed);
  const rawCommand = match?.[1];
  if (rawCommand === undefined || !rawCommand.startsWith('/')) {
    return { type: 'question', displayMessage: trimmed, requestMessage: trimmed };
  }

  const command = rawCommand.toLowerCase();
  if (command === '/help') return { type: 'help', displayMessage: trimmed };
  if (command === '/reset') return { type: 'reset' };
  if (!isTutorPromptCommand(command)) {
    return { type: 'unknown-command', displayMessage: trimmed };
  }

  const prompt = tutorCommandPrompts[command];
  const additionalContext = match?.[2]?.trim();
  return {
    type: 'question',
    displayMessage: trimmed,
    requestMessage:
      additionalContext === undefined || additionalContext.length === 0
        ? prompt
        : `${prompt}\n\nAdditional context: ${additionalContext}`,
  };
};

export const createTutorTestRequest = (
  requestId: string,
  message: string,
  history: readonly TutorMessage[],
  lesson: TutorLessonContext,
  spoken = false,
): IpcRequest<'tutor:send'> => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: {
    requestId,
    lesson,
    mode: 'coach',
    message,
    history: history.slice(-100),
    ...(spoken ? { spoken: true as const } : {}),
  },
});

export const createTutorCancelRequest = (requestId: string): IpcRequest<'tutor:cancel'> => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { requestId },
});

export type TutorTestState = {
  readonly status: 'idle' | 'sending' | 'streaming' | 'cancelling' | 'done' | 'cancelled' | 'error';
  readonly requestId: string | null;
  readonly messages: readonly TutorMessage[];
  readonly partialReply: string;
  readonly errorMessage: string | null;
};

export type TutorTestAction =
  | { readonly type: 'start'; readonly requestId: string; readonly message: TutorMessage }
  | {
      readonly type: 'local-response';
      readonly userMessage: TutorMessage;
      readonly assistantMessage: TutorMessage;
    }
  | { readonly type: 'reset' }
  | { readonly type: 'stream-event'; readonly event: TutorStreamEvent }
  | { readonly type: 'cancel-start'; readonly requestId: string }
  | { readonly type: 'cancel-confirmed'; readonly requestId: string }
  | { readonly type: 'cancel-failed'; readonly requestId: string }
  | { readonly type: 'request-failed'; readonly requestId: string };

export const initialTutorTestState: TutorTestState = {
  status: 'idle',
  requestId: null,
  messages: [],
  partialReply: '',
  errorMessage: null,
};

export const tutorTestReducer = (
  state: TutorTestState,
  action: TutorTestAction,
): TutorTestState => {
  switch (action.type) {
    case 'local-response':
      return state.requestId === null
        ? {
            ...state,
            status: 'done',
            messages: [...state.messages, action.userMessage, action.assistantMessage],
            partialReply: '',
            errorMessage: null,
          }
        : state;
    case 'reset':
      return initialTutorTestState;
    case 'start':
      if (state.requestId !== null) return state;
      return {
        status: 'sending',
        requestId: action.requestId,
        messages: [...state.messages, action.message],
        partialReply: '',
        errorMessage: null,
      };
    case 'cancel-start':
      return state.requestId === action.requestId && state.status !== 'cancelling'
        ? { ...state, status: 'cancelling' }
        : state;
    case 'cancel-confirmed':
      return state.requestId === action.requestId
        ? { ...state, status: 'cancelled', requestId: null }
        : state;
    case 'cancel-failed':
      return state.requestId === action.requestId
        ? {
            ...state,
            status: 'error',
            requestId: null,
            errorMessage: TUTOR_CANCEL_ERROR,
          }
        : state;
    case 'request-failed':
      return state.requestId === action.requestId
        ? {
            ...state,
            status: 'error',
            requestId: null,
            partialReply: '',
            errorMessage: TUTOR_TRANSPORT_ERROR,
          }
        : state;
    case 'stream-event': {
      const { event } = action;
      if (state.requestId !== event.requestId) return state;

      switch (event.type) {
        case 'chunk':
          return state.status === 'cancelling'
            ? state
            : {
                ...state,
                status: 'streaming',
                partialReply: state.partialReply + event.chunk,
              };
        case 'done':
          return {
            ...state,
            status: 'done',
            requestId: null,
            messages: [...state.messages, event.message],
            partialReply: '',
          };
        case 'error':
          return {
            ...state,
            status: 'error',
            requestId: null,
            partialReply: '',
            errorMessage: SAFE_AI_ERROR_MESSAGES[event.error.code],
          };
        case 'cancel':
          return { ...state, status: 'cancelled', requestId: null };
      }
    }
  }
};
