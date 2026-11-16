import { useEffect, useReducer, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { TutorLessonContext, TutorMessage } from '@learn-to-vibe-code/shared';
import {
  createTutorCancelRequest,
  createTutorTestRequest,
  initialTutorTestState,
  TUTOR_COMMANDS,
  TUTOR_MODES,
  TUTOR_TEST_LESSON,
  TUTOR_CANCEL_ERROR,
  tutorTestReducer,
  type TutorTestApi,
  type TutorTestState,
  type VisibleTutorMode,
} from './tutor-test.js';

const isBusy = (status: TutorTestState['status']): boolean =>
  status === 'sending' || status === 'streaming' || status === 'cancelling';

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
      return 'Choose a mode and ask about this lesson.';
  }
};

const createUserMessage = (
  requestId: string,
  content: string,
  mode: VisibleTutorMode,
): TutorMessage => ({
  id: `${requestId}:user`,
  role: 'user',
  mode,
  content,
  createdAt: new Date().toISOString(),
});

export const TutorPanel = ({
  api,
  lesson = TUTOR_TEST_LESSON,
}: {
  readonly api: TutorTestApi;
  readonly lesson?: TutorLessonContext;
}) => {
  const [state, dispatch] = useReducer(tutorTestReducer, initialTutorTestState);
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<VisibleTutorMode>('coach');
  const activeRequestId = useRef<string | null>(null);
  const currentLessonId = useRef(lesson.id);
  const formRef = useRef<HTMLFormElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);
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

  useEffect(() => {
    if (currentLessonId.current === lesson.id) return;
    currentLessonId.current = lesson.id;
    activeRequestId.current = null;
    dispatch({ type: 'reset-session' });
  }, [lesson.id]);

  const sendQuestion = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const message = question.trim();
    if (busy || message.length === 0) return;

    const requestId = crypto.randomUUID();
    activeRequestId.current = requestId;
    dispatch({
      type: 'start',
      requestId,
      message: createUserMessage(requestId, message, mode),
    });
    setQuestion('');

    try {
      const response = await api.sendTutorMessage(
        createTutorTestRequest(requestId, message, state.messages, mode, lesson),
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
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const insertCommand = (command: string): void => {
    setQuestion(command);
    questionRef.current?.focus();
  };

  return (
    <div className="tutor-test-panel">
      <p className="tutor-test-context">
        Week {lesson.week}, Day {lesson.day}: <strong>{lesson.title}</strong>
      </p>
      <fieldset className="tutor-mode-group" disabled={busy}>
        <legend>Tutor mode</legend>
        <div className="tutor-mode-options">
          {TUTOR_MODES.map((option) => (
            <label className="tutor-mode-chip" key={option.value}>
              <input
                type="radio"
                name="tutor-mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="tutor-hint-count" aria-live="polite">
        Hints used <strong>{state.hintCount}</strong>
      </div>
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
        <div className="tutor-command-picker" aria-label="Tutor commands">
          <span className="tutor-form-label">Commands</span>
          <div className="tutor-command-options">
            {TUTOR_COMMANDS.map((command) => (
              <button
                key={command}
                type="button"
                className="tutor-command"
                aria-label={`Insert ${command} command`}
                aria-controls="tutor-question"
                onClick={() => insertCommand(command)}
                disabled={busy}
              >
                {command}
              </button>
            ))}
          </div>
        </div>
        <label htmlFor="tutor-question">Message the Tutor</label>
        <textarea
          id="tutor-question"
          ref={questionRef}
          className="in"
          rows={3}
          maxLength={20_000}
          value={question}
          onChange={(event) => setQuestion(event.currentTarget.value)}
          onKeyDown={handleQuestionKeyDown}
          placeholder="Ask a question or enter a command"
          disabled={busy}
        />
        <p className="mu sm">
          Ctrl+Enter to send. The Tutor gives guidance; it does not write your work.
        </p>
        <div className="tutor-question-actions">
          {busy ? (
            <button
              type="button"
              className="bt er"
              onClick={() => void cancelResponse()}
              disabled={state.status === 'cancelling'}
            >
              {state.status === 'cancelling' ? 'Cancelling…' : 'Cancel response'}
            </button>
          ) : (
            <button type="submit" className="bt pr" disabled={question.trim().length === 0}>
              Send question
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
