import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  validateIpcRequest,
  type TutorMessage,
  type TutorMode,
} from '@learn-to-vibe-code/shared';
import { TutorMessageContent } from './TutorPanel.js';
import { parseSavedConversation } from './SpecPackAiConversation.js';
import { labLessonContext, type SpecPackLab } from './spec-pack-labs.js';
import type { TutorTestApi } from './tutor-test.js';

const MAX_SAVED_MESSAGES = 10;
const MAX_SAVED_MESSAGE_CHARS = 2_000;

export const serializeLabConversation = (messages: readonly TutorMessage[]): string =>
  JSON.stringify(
    messages.slice(-MAX_SAVED_MESSAGES).map((message) => ({
      ...message,
      content: message.content.slice(0, MAX_SAVED_MESSAGE_CHARS),
    })),
  );

type Status = 'idle' | 'sending' | 'streaming' | 'cancelling' | 'cancelled' | 'error';

/**
 * A lab conversation, used twice: the exercise (the AI in the lab's practice role, in the
 * step card) and the Guide (a coach in the side pane). Each is saved with the tool.
 */
export const LabChat = ({
  api,
  lab,
  mode,
  context,
  saved,
  onSave,
  label,
  assistantLabel,
  placeholder,
  empty,
  className = '',
  lead,
  onBeforeSend,
}: {
  api: TutorTestApi;
  lab: SpecPackLab;
  mode: TutorMode;
  /** Sent to the AI with every message: its brief and what the learner is working on. */
  context: string;
  saved: string;
  onSave: (serialized: string) => void;
  label: string;
  assistantLabel: string;
  placeholder: string;
  /** Shown while the conversation is empty, given a way to send a starter message. */
  empty: (send: (text: string) => void, busy: boolean) => ReactNode;
  className?: string;
  /** Shown at the top of the conversation, for example the built-in example. */
  lead?: ReactNode;
  /** Called when the learner sends a message, before it goes to the AI. */
  onBeforeSend?: () => void;
}) => {
  const [messages, setMessages] = useState<TutorMessage[]>(
    () => parseSavedConversation(saved).messages,
  );
  const [draft, setDraft] = useState('');
  const [partial, setPartial] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef<string | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = parseSavedConversation(saved).messages;
    messagesRef.current = next;
    setMessages(next);
  }, [saved]);

  // Follow new messages and the reply as it streams in.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, partial]);

  useEffect(
    () =>
      api.onTutorStream(({ payload: event }) => {
        if (event.requestId !== requestIdRef.current) return;
        if (event.type === 'chunk') {
          setStatus('streaming');
          setPartial((current) => current + event.chunk);
          return;
        }
        requestIdRef.current = null;
        setPartial('');
        if (event.type === 'done') {
          const next = [...messagesRef.current, event.message];
          messagesRef.current = next;
          setMessages(next);
          onSave(serializeLabConversation(next));
          setStatus('idle');
        } else if (event.type === 'error') {
          setError(SAFE_AI_ERROR_MESSAGES[event.error.code]);
          setStatus('error');
        } else {
          setStatus('cancelled');
        }
      }),
    [api, onSave],
  );

  const busy = status === 'sending' || status === 'streaming' || status === 'cancelling';

  const send = async (text: string): Promise<void> => {
    const message = text.trim();
    if (busy || !message) return;
    onBeforeSend?.();
    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;
    const userMessage: TutorMessage = {
      id: `${requestId}:user`,
      role: 'user',
      mode,
      content: message,
      createdAt: new Date().toISOString(),
    };
    const history = messagesRef.current;
    const next = [...history, userMessage];
    messagesRef.current = next;
    setMessages(next);
    onSave(serializeLabConversation(next));
    setDraft('');
    setError(null);
    setStatus('sending');
    try {
      const request = validateIpcRequest('tutor:send', {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId,
          lesson: labLessonContext(lab),
          mode,
          message,
          history: history.slice(-MAX_SAVED_MESSAGES),
          workInProgress: context.slice(0, 90_000),
        },
      });
      const response = await api.sendTutorMessage(request);
      if (response.payload.requestId !== requestId && requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setError('The AI reply could not be matched to this lab.');
      }
    } catch {
      if (requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setError(SAFE_AI_ERROR_MESSAGES.provider_error);
      }
    }
  };

  const cancel = async (): Promise<void> => {
    const requestId = requestIdRef.current;
    if (!requestId) return;
    setStatus('cancelling');
    try {
      await api.cancelTutorRequest(
        validateIpcRequest('tutor:cancel', {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { requestId },
        }),
      );
    } finally {
      if (requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setPartial('');
        setStatus('cancelled');
      }
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void send(draft);
  };

  return (
    <div className={`tutor-test-panel lab-chat ${className}`.trim()}>
      <div className="tutor-messages" ref={logRef} role="log" aria-label={label}>
        {lead}
        {!lead && messages.length === 0 && !partial && empty((text) => void send(text), busy)}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`msg ${message.role === 'assistant' ? 'tu' : 'me'}`}
            aria-label={message.role === 'assistant' ? assistantLabel : 'Your message'}
          >
            <TutorMessageContent content={message.content} />
          </article>
        ))}
        {partial && (
          <article className="msg tu" aria-label={`${assistantLabel} in progress`}>
            <TutorMessageContent content={partial} />
          </article>
        )}
        {status === 'cancelled' && <p className="mu sm">Reply cancelled.</p>}
      </div>
      {error && (
        <p className="tutor-error" role="alert">
          {error}
        </p>
      )}
      <form className="tutor-question-form" onSubmit={submit}>
        <textarea
          className="in"
          aria-label={`Message: ${label}`}
          rows={2}
          maxLength={4_000}
          value={draft}
          readOnly={busy}
          placeholder={`${/[.…?!]$/.test(placeholder) ? placeholder : `${placeholder}.`} Enter to send, Shift+Enter for a new line.`}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              void send(draft);
            }
          }}
        />
        {busy && (
          <button className="bt sm er" type="button" onClick={() => void cancel()}>
            Stop reply
          </button>
        )}
      </form>
    </div>
  );
};
