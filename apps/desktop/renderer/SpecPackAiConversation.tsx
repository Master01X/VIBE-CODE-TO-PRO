import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  TutorMessageSchema,
  validateIpcRequest,
  type SpecPackContent,
  type TutorLessonContext,
  type TutorMessage,
  type TutorMode,
} from '@learn-to-vibe-code/shared';
import { compileSpecPackMarkdown } from '@learn-to-vibe-code/shared';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import { MarkdownContent } from './MarkdownContent.js';
import type { TutorTestApi } from './tutor-test.js';

const interviewLesson = {
  id: 'week-4-spec-pack-interview',
  week: 4,
  day: 1,
  title: 'Spec Pack interview and review',
  learningObjectives: ['Clarify product decisions and review connected planning artifacts.'],
  tool: {
    id: 'spec-pack-interview',
    title: 'Spec Pack interview',
    kind: 'structured-editor',
    submissionFormat: 'markdown',
  },
} as const satisfies TutorLessonContext;

const MAX_SAVED_MESSAGES = 16;
const MAX_SAVED_MESSAGE_CHARS = 900;
const MAX_TUTOR_CONTEXT_CHARS = 80_000;

export const readSavedConversation = (raw: string | undefined): TutorMessage[] => {
  return parseSavedConversation(raw).messages;
};

export const parseSavedConversation = (
  raw: string | undefined,
): { messages: TutorMessage[]; malformed: boolean } => {
  if (!raw) return { messages: [], malformed: false };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { messages: [], malformed: true };
    let malformed = false;
    const messages = parsed.flatMap((message) => {
      const result = TutorMessageSchema.safeParse(message);
      if (result.success) return [result.data];
      malformed = true;
      return [];
    });
    return { messages, malformed };
  } catch {
    return { messages: [], malformed: true };
  }
};

const serializeConversation = (messages: readonly TutorMessage[]): string =>
  JSON.stringify(
    messages.slice(-MAX_SAVED_MESSAGES).map((message) => ({
      ...message,
      content: message.content.slice(0, MAX_SAVED_MESSAGE_CHARS),
    })),
  );

export const buildSpecPackTutorContext = (content: SpecPackContent, clientProfile = ''): string => {
  const markdown = compileSpecPackMarkdown(content);
  const profile = clientProfile.trim();
  const interviewTranscripts = (['tutor-interview', 'client-interview'] as const)
    .map((toolId) => {
      const messages = readSavedConversation(content.toolSessions[toolId]?.conversation);
      return messages.length
        ? `## ${toolId === 'tutor-interview' ? 'Tutor' : 'Client'} interview transcript\n${messages
            .map(
              (message) => `${message.role === 'assistant' ? 'AI' : 'Learner'}: ${message.content}`,
            )
            .join('\n\n')}`
        : '';
    })
    .filter(Boolean)
    .join('\n\n');
  const context = [
    markdown,
    interviewTranscripts,
    profile ? `## Learner-provided client profile\n${profile}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  return context.slice(0, MAX_TUTOR_CONTEXT_CHARS);
};

export const createSpecPackTutorRequest = (
  requestId: string,
  mode: TutorMode,
  message: string,
  history: readonly TutorMessage[],
  workInProgress: string,
) =>
  validateIpcRequest('tutor:send', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      requestId,
      lesson: interviewLesson,
      mode,
      message,
      history: history.slice(-MAX_SAVED_MESSAGES),
      workInProgress,
    },
  });

type ConversationStatus = 'idle' | 'sending' | 'streaming' | 'cancelling' | 'cancelled' | 'error';

export const SpecPackAiConversation = ({
  api,
  content,
  toolId,
  mode,
  heading,
  submitLabel,
  initialPrompt,
  inputPlaceholder,
  clientProfile = '',
  disabledReason,
  onChangeToolField,
}: {
  readonly api: TutorTestApi;
  readonly content: SpecPackContent;
  readonly toolId: SpecPackToolId;
  readonly mode: TutorMode;
  readonly heading: string;
  readonly submitLabel: string;
  readonly initialPrompt: string;
  readonly inputPlaceholder?: string;
  readonly clientProfile?: string;
  readonly disabledReason?: string;
  readonly onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
}) => {
  const savedConversation = content.toolSessions[toolId]?.conversation ?? '';
  const [messages, setMessages] = useState<TutorMessage[]>(() =>
    readSavedConversation(savedConversation),
  );
  const [savedTranscriptError, setSavedTranscriptError] = useState(() =>
    parseSavedConversation(savedConversation).malformed
      ? 'Some saved conversation messages could not be read. Clear the conversation to replace them.'
      : null,
  );
  const [draft, setDraft] = useState(initialPrompt);
  const [partialReply, setPartialReply] = useState('');
  const [status, setStatus] = useState<ConversationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestIdRef = useRef<string | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    const saved = parseSavedConversation(savedConversation);
    setMessages(saved.messages);
    setSavedTranscriptError(
      saved.malformed
        ? 'Some saved conversation messages could not be read. Clear the conversation to replace them.'
        : null,
    );
  }, [savedConversation]);

  useEffect(
    () =>
      api.onTutorStream(({ payload }) => {
        const event = payload;
        if (event.requestId !== requestIdRef.current) return;
        if (event.type === 'chunk') {
          setStatus('streaming');
          setPartialReply((current) => current + event.chunk);
          return;
        }

        requestIdRef.current = null;
        setPartialReply('');
        if (event.type === 'done') {
          const next = [...messagesRef.current, event.message];
          messagesRef.current = next;
          setMessages(next);
          onChangeToolField(toolId, 'conversation', serializeConversation(next));
          setStatus('idle');
        } else if (event.type === 'error') {
          setErrorMessage(SAFE_AI_ERROR_MESSAGES[event.error.code]);
          setStatus('error');
        } else {
          setStatus('cancelled');
        }
      }),
    [api, onChangeToolField, toolId],
  );

  const busy = status === 'sending' || status === 'streaming' || status === 'cancelling';

  const send = async (message: string): Promise<void> => {
    const trimmed = message.trim();
    if (busy || disabledReason || trimmed.length === 0) return;

    const requestId = crypto.randomUUID();
    requestIdRef.current = requestId;
    const userMessage: TutorMessage = {
      id: `${requestId}:user`,
      role: 'user',
      mode,
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const next = [...messagesRef.current, userMessage];
    messagesRef.current = next;
    setMessages(next);
    onChangeToolField(toolId, 'conversation', serializeConversation(next));
    setDraft('');
    setErrorMessage(null);
    setPartialReply('');
    setStatus('sending');

    try {
      const request = createSpecPackTutorRequest(
        requestId,
        mode,
        trimmed,
        messagesRef.current.slice(0, -1),
        buildSpecPackTutorContext(content, clientProfile),
      );
      const response = await api.sendTutorMessage(request);
      if (response.payload.requestId !== requestId && requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setErrorMessage('The Tutor response could not be matched to this interview.');
      }
    } catch {
      if (requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setErrorMessage(SAFE_AI_ERROR_MESSAGES.provider_error);
      }
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void send(draft);
  };

  const cancel = async (): Promise<void> => {
    const requestId = requestIdRef.current;
    if (!requestId) return;
    setStatus('cancelling');
    try {
      const response = await api.cancelTutorRequest(
        validateIpcRequest('tutor:cancel', {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { requestId },
        }),
      );
      if (response.payload.requestId !== requestId) {
        if (requestIdRef.current === requestId) {
          requestIdRef.current = null;
          setStatus('error');
          setErrorMessage('The interview cancellation could not be matched to this request.');
        }
        return;
      }
      if (!response.payload.cancelled && requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setErrorMessage('The interview response could not be cancelled.');
      }
    } catch {
      if (requestIdRef.current === requestId) {
        requestIdRef.current = null;
        setStatus('error');
        setErrorMessage('The interview response could not be cancelled.');
      }
    }
  };

  const clear = (): void => {
    if (busy) return;
    messagesRef.current = [];
    setMessages([]);
    setPartialReply('');
    setErrorMessage(null);
    setStatus('idle');
    onChangeToolField(toolId, 'conversation', '');
  };

  return (
    <section className="pn spec-pack-ai-conversation" aria-label={heading}>
      <header className="ph">
        <h3 className="h2">{heading}</h3>
        <span className={`tag${busy ? ' tu' : ''}`}>
          {status === 'sending' || status === 'streaming'
            ? 'Tutor responding'
            : status === 'error'
              ? 'Needs attention'
              : 'Saved with Spec Pack'}
        </span>
      </header>
      <div className="pb">
        <div className="tutor-messages spec-pack-ai-messages" role="log" aria-label={heading}>
          {messages.length === 0 && (
            <p className="mu sm">Start with a focused question; your conversation saves locally.</p>
          )}
          {messages.map((message) => (
            <article
              key={message.id}
              className={`msg ${message.role === 'assistant' ? 'tu' : 'me'}`}
              aria-label={message.role === 'assistant' ? 'Tutor response' : 'Your message'}
            >
              <MarkdownContent source={message.content} />
            </article>
          ))}
          {partialReply && (
            <article className="msg tu" aria-label="Tutor response in progress">
              <MarkdownContent source={partialReply} />
            </article>
          )}
        </div>
        {errorMessage && (
          <p className="er sm" role="alert">
            {errorMessage}
          </p>
        )}
        {savedTranscriptError && (
          <p className="er sm" role="alert">
            {savedTranscriptError}
          </p>
        )}
        {status === 'cancelled' && (
          <p className="mu sm" role="status">
            Response cancelled.
          </p>
        )}
        <form className="spec-pack-ai-form" onSubmit={submit}>
          <textarea
            className="in"
            aria-label={`${heading} message`}
            rows={3}
            maxLength={20_000}
            value={draft}
            disabled={busy || disabledReason !== undefined}
            onChange={(event) => setDraft(event.currentTarget.value)}
            placeholder={inputPlaceholder ?? 'Type your question or follow-up…'}
          />
          {disabledReason && (
            <p className="mu sm" role="status">
              {disabledReason}
            </p>
          )}
          <div className="r wr">
            <button
              type="button"
              className="bt sm"
              disabled={busy || messages.length === 0 || disabledReason !== undefined}
              onClick={clear}
            >
              Clear conversation
            </button>
            <span className="sp" />
            {busy ? (
              <button type="button" className="bt er" onClick={() => void cancel()}>
                Cancel response
              </button>
            ) : (
              <button
                type="submit"
                className="bt pr"
                disabled={!draft.trim() || disabledReason !== undefined}
              >
                {submitLabel}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};
