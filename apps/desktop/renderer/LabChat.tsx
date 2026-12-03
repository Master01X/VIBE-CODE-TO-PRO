import { useEffect, useRef, useState, type FormEvent, type MutableRefObject } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  validateIpcRequest,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { MarkdownContent } from './MarkdownContent.js';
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
 * The lab's practice chat. The AI plays the lab's role with the lab's focus; the
 * conversation is saved with the tool so the learner can examine it in Your turn.
 */
export const LabChat = ({
  api,
  lab,
  saved,
  onSave,
  sendRef,
  disabledReason,
}: {
  api: TutorTestApi;
  lab: SpecPackLab;
  saved: string;
  onSave: (serialized: string) => void;
  /** Lets the step card send a starter request into this chat. */
  sendRef?: MutableRefObject<((text: string) => void) | null>;
  /** Shown instead of the input, for example while the built-in example is in use. */
  disabledReason?: string;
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

  useEffect(() => {
    const next = parseSavedConversation(saved).messages;
    messagesRef.current = next;
    setMessages(next);
  }, [saved]);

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
    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;
    const userMessage: TutorMessage = {
      id: `${requestId}:user`,
      role: 'user',
      mode: lab.chat.mode,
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
          mode: lab.chat.mode,
          message,
          history: history.slice(-MAX_SAVED_MESSAGES),
          workInProgress: lab.chat.focus,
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

  if (sendRef) sendRef.current = (text: string) => void send(text);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void send(draft);
  };

  return (
    <div className="tutor-test-panel lab-chat">
      <div className="tutor-messages" role="log" aria-label="Practice chat messages">
        {messages.length === 0 && !partial && (
          <p className="tutor-empty-prompt">{lab.chat.intro}</p>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`msg ${message.role === 'assistant' ? 'tu' : 'me'}`}
            aria-label={message.role === 'assistant' ? 'AI reply' : 'Your message'}
          >
            <MarkdownContent source={message.content} />
          </article>
        ))}
        {partial && (
          <article className="msg tu" aria-label="AI reply in progress">
            <MarkdownContent source={partial} />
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
        {disabledReason ? (
          <p className="mu sm" role="status">
            {disabledReason}
          </p>
        ) : (
          <>
            <textarea
              className="in"
              aria-label="Message to the AI"
              rows={3}
              maxLength={4_000}
              value={draft}
              readOnly={busy}
              placeholder={`${lab.chat.placeholder} Enter to send, Shift+Enter for a new line.`}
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
          </>
        )}
      </form>
    </div>
  );
};
