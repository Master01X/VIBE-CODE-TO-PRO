import { useCallback, useEffect, useRef, useState } from 'react';
import { SAFE_AI_ERROR_MESSAGES, type TutorMessage } from '@learn-to-vibe-code/shared';
import type { SpokenPractice } from './spoken-practice.js';
import { arrivedTutorReply, removeTutorPromptEnvelopeTags } from './tutor-envelope.js';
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

const FINISH_ID = ':finish';
/** The learner pressed Finish here: what follows is the review. */
export const isFinishTurn = ({ id }: TutorMessage): boolean => id.endsWith(FINISH_ID);

/**
 * What a new review judges: the whole conversation without the earlier reviews. Otherwise the
 * Tutor repeats its first verdict ("you missed step two") although the learner has since
 * explained that step.
 */
export const withoutEarlierReviews = (turns: readonly TutorMessage[]): TutorMessage[] =>
  turns.filter(
    (turn, index) => !isFinishTurn(turn) && !(index > 0 && isFinishTurn(turns[index - 1]!)),
  );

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
export const useSpokenTutor = (
  api: TutorTestApi,
  lesson: Parameters<typeof createTutorLessonContext>[0],
) => {
  const [messages, setMessages] = useState<readonly TutorMessage[]>([]);
  const [reply, setReply] = useState<SpokenReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The stream can be faster than React, so the turns it continues are read from here.
  const turns = useRef<readonly TutorMessage[]>([]);
  const active = useRef<{ readonly id: string; text: string } | null>(null);
  /** Set by `begin`. Without one the learner asks their own questions. */
  const [practice, setPractice] = useState<SpokenPractice | null>(null);

  const add = useCallback((turn: TutorMessage): void => {
    turns.current = [...turns.current, turn];
    setMessages(turns.current);
  }, []);

  const end = useCallback(
    (reply: string, failure: string | null = null): void => {
      const current = active.current;
      if (!current) return;
      active.current = null;
      const stands = failure !== null && !reply.trim() ? practice?.fallback : undefined;
      const text = stands ?? reply;
      const problem = stands === undefined ? failure : null;
      if (text.trim()) add(message(current.id, 'assistant', text));
      setReply({ id: current.id, text, ended: true });
      setError(problem);
    },
    [add, practice],
  );

  useEffect(
    () =>
      api.onTutorStream(({ payload: event }) => {
        const current = active.current;
        if (current?.id !== event.requestId) return;
        if (event.type === 'chunk') {
          current.text += event.chunk;
          setReply({ id: current.id, text: arrivedTutorReply(current.text), ended: false });
        } else if (event.type === 'done') end(removeTutorPromptEnvelopeTags(event.message.content));
        else
          end(
            arrivedTutorReply(current.text),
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
        // Only a reply to the learner: the first line of a practice stays.
        if (turns.current.at(-2)?.role !== 'user') return;
        turns.current = turns.current.slice(0, -1);
        setMessages(turns.current);
        unanswered.current = true;
        return;
      }
      const text = arrivedTutorReply(current.text);
      unanswered.current = unheard || !text.trim();
      end(unheard ? '' : text);
      void api.cancelTutorRequest(createTutorCancelRequest(current.id)).catch(() => undefined);
    },
    [api, end],
  );

  const send = useCallback(
    (text: string, finishing: boolean): void => {
      const id = crypto.randomUUID();
      const request = createTutorTestRequest(
        id,
        text,
        finishing ? withoutEarlierReviews(turns.current) : turns.current,
        createTutorLessonContext(lesson),
        true,
      );
      const reviewed = turns.current.some(isFinishTurn);
      const asked =
        turns.current.filter((turn) => turn.role === 'user' && !isFinishTurn(turn)).length +
        (finishing ? 0 : 1);
      add(message(`${id}${finishing ? FINISH_ID : ':user'}`, 'user', text));
      const written = finishing ? null : (practice?.scripted?.(asked) ?? null);
      if (written !== null) {
        add(message(id, 'assistant', written));
        setError(null);
        setReply({ id, text: written, ended: true });
        return;
      }
      active.current = { id, text: '' };
      setError(null);
      setReply({ id, text: '', ended: false });
      api
        .sendTutorMessage(
          practice === null
            ? request
            : {
                ...request,
                payload: {
                  ...request.payload,
                  mode:
                    (finishing
                      ? practice.review?.mode
                      : reviewed
                        ? practice.review?.modeAfter
                        : undefined) ?? practice.mode,
                  workInProgress: practice.reference(asked, finishing || reviewed),
                },
              },
        )
        .catch(() => {
          if (active.current?.id === id) end('', TUTOR_TRANSPORT_ERROR);
        });
    },
    [add, api, end, lesson, practice],
  );

  const ask = useCallback(
    (said: string): void => {
      interrupt();
      const last = turns.current.at(-1);
      // After an unanswered Finish the learner went on explaining, so that is no longer said.
      const unfinished = last !== undefined && isFinishTurn(last);
      const before = unanswered.current && !unfinished ? last : undefined;
      unanswered.current = false;
      if (before || unfinished) turns.current = turns.current.slice(0, -1);
      send(before ? `${before.content} ${said}` : said, false);
    },
    [interrupt, send],
  );

  /** Asks for the closing review of a practice. */
  const finish = useCallback((): void => {
    if (!practice?.review) return;
    interrupt();
    unanswered.current = false;
    const last = turns.current.at(-1);
    if (last && isFinishTurn(last)) turns.current = turns.current.slice(0, -1);
    send(practice.review.message, true);
  }, [interrupt, practice, send]);

  /** Starts a practice, with the other side speaking first. It can follow on from the last one. */
  const begin = useCallback(
    (next: SpokenPractice, goOn = false): void => {
      interrupt();
      unanswered.current = false;
      if (!goOn) turns.current = [];
      const id = crypto.randomUUID();
      add(message(id, 'assistant', next.opening));
      setPractice(next);
      setError(null);
      setReply({ id, text: next.opening, ended: true });
    },
    [add, interrupt],
  );

  /** Says the last reply again. */
  const repeat = useCallback((): void => {
    interrupt();
    const last = turns.current.filter(({ role }) => role === 'assistant').at(-1);
    if (last) setReply({ id: crypto.randomUUID(), text: last.content, ended: true });
  }, [interrupt]);

  return { messages, reply, error, practice, ask, interrupt, finish, begin, repeat };
};
