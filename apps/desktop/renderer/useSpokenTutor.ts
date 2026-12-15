import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SAFE_AI_ERROR_MESSAGES,
  type MarkdownLessonContent,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import {
  createTutorCancelRequest,
  createTutorLessonContext,
  createTutorTestRequest,
  TUTOR_TRANSPORT_ERROR,
  type TutorTestApi,
} from './tutor-test.js';

/** The Tutor's answer to the last spoken question, as far as it has arrived. */
export interface SpokenReply {
  readonly id: string;
  readonly text: string;
  readonly ended: boolean;
}

const message = (id: string, role: 'user' | 'assistant', content: string): TutorMessage => ({
  id,
  role,
  mode: 'coach',
  content,
  createdAt: new Date().toISOString(),
});

/**
 * The spoken conversation about one lesson. It is separate from the message chat in the Tutor
 * pane: it has its own turns, and they are kept only while the lesson is open.
 */
export const useSpokenTutor = (api: TutorTestApi, lesson: MarkdownLessonContent) => {
  const [messages, setMessages] = useState<readonly TutorMessage[]>([]);
  const [reply, setReply] = useState<SpokenReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The stream can be faster than React, so the turns it continues are read from here.
  const turns = useRef<readonly TutorMessage[]>([]);
  const active = useRef<{ readonly id: string; text: string } | null>(null);

  const add = useCallback((turn: TutorMessage): void => {
    turns.current = [...turns.current, turn];
    setMessages(turns.current);
  }, []);

  const end = useCallback(
    (text: string, problem: string | null = null): void => {
      const current = active.current;
      if (!current) return;
      active.current = null;
      if (text.trim()) add(message(current.id, 'assistant', text));
      setReply({ id: current.id, text, ended: true });
      setError(problem);
    },
    [add],
  );

  useEffect(
    () =>
      api.onTutorStream(({ payload: event }) => {
        const current = active.current;
        if (current?.id !== event.requestId) return;
        if (event.type === 'chunk') {
          current.text += event.chunk;
          setReply({ id: current.id, text: current.text, ended: false });
        } else if (event.type === 'done') end(event.message.content);
        else
          end(
            current.text,
            event.type === 'error' ? SAFE_AI_ERROR_MESSAGES[event.error.code] : null,
          );
      }),
    [api, end],
  );

  /** The last question was cut off before any answer came: more speech continues it. */
  const unanswered = useRef(false);

  /**
   * Stops the reply. What was already said stays, so the Tutor knows where it was stopped; an
   * `unheard` reply is dropped, as the learner was still asking.
   */
  const interrupt = useCallback(
    (unheard = false): void => {
      const current = active.current;
      if (!current) {
        // It can have arrived whole before the learner was done.
        if (!unheard || turns.current.at(-1)?.role !== 'assistant') return;
        turns.current = turns.current.slice(0, -1);
        setMessages(turns.current);
        unanswered.current = true;
        return;
      }
      unanswered.current = unheard || !current.text.trim();
      end(unheard ? '' : current.text);
      void api.cancelTutorRequest(createTutorCancelRequest(current.id)).catch(() => undefined);
    },
    [api, end],
  );

  const ask = useCallback(
    (said: string): void => {
      interrupt();
      const before = unanswered.current ? turns.current.at(-1) : undefined;
      unanswered.current = false;
      const text = before ? `${before.content} ${said}` : said;
      if (before) turns.current = turns.current.slice(0, -1);
      const id = crypto.randomUUID();
      const request = createTutorTestRequest(
        id,
        text,
        turns.current,
        createTutorLessonContext(lesson),
        true,
      );
      add(message(`${id}:user`, 'user', text));
      active.current = { id, text: '' };
      setError(null);
      setReply({ id, text: '', ended: false });
      api.sendTutorMessage(request).catch(() => {
        if (active.current?.id === id) end('', TUTOR_TRANSPORT_ERROR);
      });
    },
    [add, api, end, interrupt, lesson],
  );

  return { messages, reply, error, ask, interrupt };
};
