import { useEffect, useReducer, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { TutorMessage } from '@learn-to-vibe-code/shared';
import {
  createTutorCancelRequest,
  createTutorTestRequest,
  initialTutorTestState,
  TUTOR_CANCEL_ERROR,
  tutorTestReducer,
  type TutorTestApi,
  type TutorTestState,
} from './tutor-test.js';

const isBusy = (status: TutorTestState['status']): boolean =>
  status === 'sending' || status === 'streaming' || status === 'cancelling';

export const shouldSubmitTutorQuestionOnEnter = (key: string, shiftKey: boolean): boolean =>
  key === 'Enter' && !shiftKey;

const statusMessage = (status: TutorTestState['status']): string => {
  switch (status) {
    case 'sending':
      return 'Sending question…';
    case 'streaming':
      return 'Tutor is responding…';
    case 'cancelling':
      return 'Cancelling response…';
    case 'done':
      return 'Tutor reply complete.';
    case 'cancelled':
      return 'Response cancelled.';
    case 'error':
      return 'Tutor could not complete the request.';
    default:
      return 'Ask a question about this test lesson.';
  }
};

const createUserMessage = (requestId: string, content: string): TutorMessage => ({
  id: `${requestId}:user`,
  role: 'user',
  mode: 'coach',
  content,
  createdAt: new Date().toISOString(),
});

export const TutorPanel = ({ api }: { readonly api: TutorTestApi }) => {
  const [state, dispatch] = useReducer(tutorTestReducer, initialTutorTestState);
  const [question, setQuestion] = useState('');
  const activeRequestId = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const busy = isBusy(state.status);

  useEffect(
    () =>
      api.onTutorStream((event) => {
        const streamEvent = event.payload;
        if (activeRequestId.current !== streamEvent.requestId) return;
        if (streamEvent.type !== 'chunk') activeRequestId.current = null;
        dispatch({ type: 'stream-event', event: streamEvent });
      }),
    [api],
  );

  const sendQuestion = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const message = question.trim();
    if (busy || message.length === 0) return;

    const requestId = crypto.randomUUID();
    activeRequestId.current = requestId;
    dispatch({
      type: 'start',
      requestId,
      message: createUserMessage(requestId, message),
    });
    setQuestion('');

    try {
      const response = await api.sendTutorMessage(
        createTutorTestRequest(requestId, message, state.messages),
      );
      if (response.payload.requestId !== requestId && activeRequestId.current === requestId) {
        activeRequestId.current = null;
        dispatch({ type: 'request-failed', requestId });
      }
    } catch {
      if (activeRequestId.current === requestId) {
        activeRequestId.current = null;
        dispatch({ type: 'request-failed', requestId });
      }
    }
  };

  const cancelResponse = async (): Promise<void> => {
    const requestId = activeRequestId.current;
    if (requestId === null) return;

    dispatch({ type: 'cancel-start', requestId });
    try {
      const response = await api.cancelTutorRequest(createTutorCancelRequest(requestId));
      if (response.payload.requestId !== requestId) {
        throw new Error(TUTOR_CANCEL_ERROR);
      }
      if (activeRequestId.current === requestId) {
        activeRequestId.current = null;
        dispatch({
          type: response.payload.cancelled ? 'cancel-confirmed' : 'cancel-failed',
          requestId,
        });
      }
    } catch {
      if (activeRequestId.current === requestId) {
        activeRequestId.current = null;
        dispatch({ type: 'cancel-failed', requestId });
      }
    }
  };

  const handleQuestionKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (shouldSubmitTutorQuestionOnEnter(event.key, event.shiftKey)) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  return (
    <div className="tutor-test-panel">
      <p className="tutor-test-context">
        Test lesson: <strong>Build a safe file path</strong>
      </p>
      <div className="tutor-messages" role="log" aria-label="Tutor conversation">
        {state.messages.map((message) => (
          <article
            key={message.id}
            className={`msg ${message.role === 'assistant' ? 'tu' : 'me'}`}
            aria-label={message.role === 'assistant' ? 'Tutor message' : 'Your message'}
          >
            {message.content}
          </article>
        ))}
        {state.partialReply.length > 0 && (
          <article className="msg tu" aria-label="Tutor response in progress">
            {state.partialReply}
          </article>
        )}
        {state.status === 'cancelled' && state.partialReply.length > 0 && (
          <p className="mu sm">Partial response cancelled.</p>
        )}
      </div>
      <p className="tutor-status" role="status" aria-live="polite">
        {statusMessage(state.status)}
      </p>
      {state.errorMessage !== null && (
        <p className="tutor-error" role="alert">
          {state.errorMessage}
        </p>
      )}
      <form
        className="tutor-question-form"
        ref={formRef}
        onSubmit={(event) => void sendQuestion(event)}
      >
        <label htmlFor="tutor-question">Ask about this lesson</label>
        <textarea
          id="tutor-question"
          className="in"
          rows={3}
          maxLength={20_000}
          value={question}
          onChange={(event) => setQuestion(event.currentTarget.value)}
          onKeyDown={handleQuestionKeyDown}
          placeholder="For example: Why use path.join on Windows?"
          disabled={busy}
        />
        <p className="mu sm">
          Press Enter to send. Shift+Enter for a new line. The Tutor gives guidance; it does not
          write your work.
        </p>
        {busy && (
          <div className="tutor-question-actions">
            <button
              type="button"
              className="bt er"
              onClick={() => void cancelResponse()}
              disabled={state.status === 'cancelling'}
            >
              {state.status === 'cancelling' ? 'Cancelling…' : 'Cancel response'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
