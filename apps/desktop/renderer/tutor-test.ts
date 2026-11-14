import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type IpcRequest,
  type PreloadApi,
  type TutorLessonContext,
  type TutorMessage,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';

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

export const TUTOR_TRANSPORT_ERROR =
  'The Tutor request could not be completed. Check the Tutor connection in Settings and try again.';

export const TUTOR_CANCEL_ERROR = 'The Tutor response could not be cancelled. Try again.';

export const createTutorTestRequest = (
  requestId: string,
  message: string,
  history: readonly TutorMessage[],
): IpcRequest<'tutor:send'> => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: {
    requestId,
    lesson: TUTOR_TEST_LESSON,
    mode: 'coach',
    message,
    history: history.slice(-100),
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
            errorMessage: SAFE_AI_ERROR_MESSAGES[event.error.code],
          };
        case 'cancel':
          return { ...state, status: 'cancelled', requestId: null };
      }
    }
  }
};
