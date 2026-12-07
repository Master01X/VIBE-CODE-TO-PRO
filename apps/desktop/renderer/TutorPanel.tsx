import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type { MarkdownLessonContent, TutorMessage } from '@learn-to-vibe-code/shared';
import { MarkdownContent } from './MarkdownContent.js';
import {
  shouldWarnAboutLargeRequest,
  useLargeRequestWarningSettings,
} from './request-warning-settings.js';
import {
  createTutorCancelRequest,
  createTutorLessonContext,
  createTutorTestRequest,
  initialTutorTestState,
  TUTOR_CANCEL_ERROR,
  TUTOR_SLASH_COMMANDS,
  parseTutorMessage,
  tutorTestReducer,
  type TutorTestApi,
  type TutorTestState,
} from './tutor-test.js';
import { clearTutorHistory, readTutorHistory, writeTutorHistory } from './tutor-history.js';
import { isNearBottom } from './tutor-scroll.js';

const isBusy = (status: TutorTestState['status']): boolean =>
  status === 'sending' || status === 'streaming' || status === 'cancelling';

export const shouldSubmitTutorQuestionOnEnter = (key: string, shiftKey: boolean): boolean =>
  key === 'Enter' && !shiftKey;

export const shouldCancelTutorResponseOnEscape = (
  key: string,
  status: TutorTestState['status'],
): boolean => key === 'Escape' && (status === 'sending' || status === 'streaming');

export const getTutorPartialReplyLabel = (status: TutorTestState['status']): string =>
  status === 'cancelled' ? 'Stopped reply (partial)' : 'Tutor response in progress';

// The tutor sends earlier turns to the model HTML-escaped (`&lt;conversation_history …&gt;`),
// and models sometimes echo that escaped form. Markdown decodes the entities back into
// visible tags, so match the raw, named-entity and numeric-entity forms of `<` and `>`.
const TAG_OPEN = String.raw`(?:<|&lt;|&#0*60;|&#x0*3c;)`;
const TAG_CLOSE = String.raw`(?:>|&gt;|&#0*62;|&#x0*3e;)`;
const tutorPromptEnvelopeTag = new RegExp(
  String.raw`${TAG_OPEN}\/?(?:lesson_context|learner_message|work_in_progress|conversation_history)\b(?:\s+(?:(?!${TAG_OPEN}|${TAG_CLOSE})[^\n]){0,100})?\s*${TAG_CLOSE}`,
  'gi',
);

const removeTutorPromptEnvelopeTags = (content: string): string =>
  content.replace(tutorPromptEnvelopeTag, '');

export const TutorMessageContent = ({ content }: { readonly content: string }) => (
  <MarkdownContent
    source={removeTutorPromptEnvelopeTags(content)}
    className="tutor-message-content"
  />
);

const statusMessage = (status: TutorTestState['status']): string => {
  switch (status) {
    case 'sending':
      return 'Sending question… Press Esc to cancel.';
    case 'streaming':
      return 'Tutor is responding… Press Esc to cancel.';
    case 'cancelling':
      return 'Cancelling response…';
    case 'done':
      return 'Tutor reply complete.';
    case 'cancelled':
      return 'Response cancelled.';
    case 'error':
      return 'Tutor could not complete the request.';
    default:
      return '';
  }
};

const createUserMessage = (requestId: string, content: string): TutorMessage => ({
  id: `${requestId}:user`,
  role: 'user',
  mode: 'coach',
  content,
  createdAt: new Date().toISOString(),
});

export const TutorPanel = ({
  api,
  lesson,
  testActive = false,
}: {
  readonly api: TutorTestApi;
  readonly lesson: MarkdownLessonContent | null;
  readonly testActive?: boolean;
}) => {
  const [storedHistory] = useState(() =>
    lesson === null ? { messages: [], error: null } : readTutorHistory(lesson.id),
  );
  const [historyError, setHistoryError] = useState<string | null>(storedHistory.error);
  const [state, dispatch] = useReducer(
    tutorTestReducer,
    storedHistory.messages,
    (messages): TutorTestState => ({
      ...initialTutorTestState,
      messages,
      status: messages.length > 0 ? 'done' : 'idle',
    }),
  );
  const [question, setQuestion] = useState('');
  const [requestAwaitingApproval, setRequestAwaitingApproval] = useState<string | null>(null);
  const [hasUnseenReply, setHasUnseenReply] = useState(false);
  const hasUnseenReplyRef = useRef(false);
  const activeRequestId = useRef<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const formRef = useRef<HTMLFormElement>(null);
  const requestWarning = useLargeRequestWarningSettings();
  const busy = isBusy(state.status);

  const updateHasUnseenReply = useCallback((unseen: boolean): void => {
    if (hasUnseenReplyRef.current === unseen) return;
    hasUnseenReplyRef.current = unseen;
    setHasUnseenReply(unseen);
  }, []);

  useLayoutEffect(() => {
    const log = logRef.current;
    if (log === null) return;
    if (pinnedRef.current) {
      log.scrollTop = log.scrollHeight;
      updateHasUnseenReply(false);
    } else {
      updateHasUnseenReply(true);
    }
  }, [state.messages.length, state.partialReply, state.status, updateHasUnseenReply]);

  useEffect(() => {
    if (lesson === null || historyError !== null) return;
    const error = writeTutorHistory(lesson.id, state.messages);
    if (error) setHistoryError(error);
  }, [historyError, lesson, state.messages]);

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

  const submitMessage = async (content: string, approvedLargeRequest = false): Promise<void> => {
    if (testActive) return;
    if (lesson === null) return;
    if (busy) return;
    if (requestAwaitingApproval !== null && !approvedLargeRequest) return;
    if (!approvedLargeRequest && shouldWarnAboutLargeRequest(content, requestWarning.settings)) {
      setRequestAwaitingApproval(content);
      return;
    }
    setRequestAwaitingApproval(null);
    const parsedMessage = parseTutorMessage(content);
    if (parsedMessage === null) return;

    setQuestion('');
    if (parsedMessage.type === 'reset') {
      activeRequestId.current = null;
      dispatch({ type: 'reset' });
      return;
    }

    pinnedRef.current = true;
    updateHasUnseenReply(false);
    const requestId = crypto.randomUUID();
    const userMessage = createUserMessage(requestId, parsedMessage.displayMessage);

    if (parsedMessage.type === 'help' || parsedMessage.type === 'unknown-command') {
      dispatch({
        type: 'local-response',
        userMessage,
        assistantMessage: {
          id: `${requestId}:assistant`,
          role: 'assistant',
          mode: 'coach',
          content:
            parsedMessage.type === 'help'
              ? 'Commands: /hint, /example, /quiz, /review, /reset, and /help. You can also ask a question in your own words.'
              : 'I do not recognize that command. Type /help to see the available commands, or ask a question in your own words.',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    activeRequestId.current = requestId;
    dispatch({ type: 'start', requestId, message: userMessage });
    try {
      const response = await api.sendTutorMessage(
        createTutorTestRequest(
          requestId,
          parsedMessage.requestMessage,
          state.messages,
          createTutorLessonContext(lesson),
        ),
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

  const sendQuestion = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void submitMessage(question);
  };

  const approveLargeRequest = (): void => {
    if (requestAwaitingApproval === null) return;
    void submitMessage(requestAwaitingApproval, true);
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

  const clearSavedHistory = (): void => {
    if (lesson === null) return;
    const error = clearTutorHistory(lesson.id);
    if (error) {
      setHistoryError(error);
      return;
    }
    setHistoryError(null);
    dispatch({ type: 'reset' });
  };

  const jumpToLatest = (): void => {
    const log = logRef.current;
    if (log === null) return;
    log.scrollTop = log.scrollHeight;
    pinnedRef.current = true;
    updateHasUnseenReply(false);
  };

  const handleQuestionKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (shouldCancelTutorResponseOnEscape(event.key, state.status)) {
      event.preventDefault();
      void cancelResponse();
      return;
    }
    if (shouldSubmitTutorQuestionOnEnter(event.key, event.shiftKey)) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  return (
    <div className="tutor-test-panel">
      {testActive && (
        <p role="status" className="tutor-test-blocked">
          Not available during the test: go back to the lessons.
        </p>
      )}
      <p className="tutor-test-context">
        {lesson
          ? `Week ${lesson.week} Day ${lesson.day}: `
          : 'Select a lesson to start Tutor guidance.'}
        {lesson && <strong>{lesson.title}</strong>}
      </p>
      {lesson && (
        <p className="sm mu tutor-history-note">
          This conversation is saved on this device for this lesson. The latest 100 messages are
          kept.
        </p>
      )}
      <div
        className="tutor-messages"
        ref={logRef}
        onScroll={(event) => {
          const pinned = isNearBottom(event.currentTarget);
          pinnedRef.current = pinned;
          if (pinned) updateHasUnseenReply(false);
        }}
        role="log"
        aria-label="Tutor conversation"
      >
        {state.messages.length === 0 && question.length === 0 && lesson !== null && (
          <p className="tutor-empty-prompt">
            Ask the Tutor about this lesson. Press Enter to send; Shift+Enter for a new line. The
            Tutor gives guidance; it does not write your work.
          </p>
        )}
        {state.messages.map((message) => (
          <article
            key={message.id}
            className={`msg ${message.role === 'assistant' ? 'tu' : 'me'}`}
            aria-label={message.role === 'assistant' ? 'Tutor message' : 'Your message'}
          >
            <TutorMessageContent content={message.content} />
          </article>
        ))}
        {state.partialReply.length > 0 && (
          <article className="msg tu" aria-label={getTutorPartialReplyLabel(state.status)}>
            <TutorMessageContent content={state.partialReply} />
          </article>
        )}
        {state.status === 'cancelled' && state.partialReply.length > 0 && (
          <p className="mu sm">Partial response cancelled.</p>
        )}
      </div>
      {hasUnseenReply && (
        <button
          className="bt sm tutor-new-reply"
          type="button"
          aria-label="Jump to latest tutor reply"
          onMouseDown={(event) => event.preventDefault()}
          onClick={jumpToLatest}
        >
          New reply ↓
        </button>
      )}
      {statusMessage(state.status).length > 0 && (
        <p className="tutor-status" role="status" aria-live="polite">
          {statusMessage(state.status)}
        </p>
      )}
      {state.errorMessage !== null && (
        <p className="tutor-error" role="alert">
          {state.errorMessage}
        </p>
      )}
      {historyError !== null && (
        <p className="tutor-error" role="alert">
          {historyError}{' '}
          <button className="bt sm" type="button" onClick={clearSavedHistory} disabled={busy}>
            Clear saved Tutor history
          </button>
        </p>
      )}
      {requestAwaitingApproval !== null && (
        <section className="pn tutor-large-request-warning" aria-label="Large request warning">
          <div className="pb c">
            <p className="msg" role="alert">
              This request contains {requestAwaitingApproval.trim().length.toLocaleString()}{' '}
              characters. Large requests can use more tokens and take longer.
            </p>
            <div className="r wr">
              <button className="bt pr" type="button" onClick={approveLargeRequest} disabled={busy}>
                Send anyway
              </button>
              <button
                className="bt"
                type="button"
                onClick={() => setRequestAwaitingApproval(null)}
                disabled={busy}
              >
                Edit request
              </button>
            </div>
          </div>
        </section>
      )}
      <form
        className="tutor-question-form"
        ref={formRef}
        onSubmit={(event) => void sendQuestion(event)}
      >
        <div className="tutor-command-list" role="list" aria-label="Available Tutor commands">
          {TUTOR_SLASH_COMMANDS.map((command) => (
            <span key={command} className="tutor-command" role="listitem">
              {command}
            </span>
          ))}
        </div>
        <textarea
          id="tutor-question"
          className="in"
          aria-label="Message the Tutor"
          rows={3}
          maxLength={20_000}
          value={question}
          onChange={(event) => {
            setQuestion(event.currentTarget.value);
            setRequestAwaitingApproval(null);
          }}
          onKeyDown={handleQuestionKeyDown}
          placeholder="Ask the Tutor or type / for commands"
          readOnly={busy || testActive}
          disabled={lesson === null || testActive}
        />
      </form>
    </div>
  );
};
