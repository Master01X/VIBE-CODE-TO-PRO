import { describe, expect, it } from 'vitest';
import {
  createSafeAiError,
  SAFE_AI_ERROR_MESSAGES,
  TutorSendRequestSchema,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import {
  createTutorCancelRequest,
  createTutorTestRequest,
  initialTutorTestState,
  parseTutorMessage,
  TUTOR_TEST_LESSON,
  tutorTestReducer,
} from './tutor-test.js';

const userMessage = (id: string, content: string): TutorMessage => ({
  id: `${id}:user`,
  role: 'user',
  mode: 'coach',
  content,
  createdAt: '2026-11-15T00:00:00.000Z',
});

describe('Tutor test request and stream state', () => {
  it.each([
    ['/hint', 'Give me one small hint'],
    ['/example', 'Give me a short worked example'],
    ['/quiz', 'Ask me one short quiz question'],
    ['/review', 'Review the work I shared'],
  ])('maps %s to a focused Tutor request', (command, expectedPrompt) => {
    const parsed = parseTutorMessage(command);

    expect(parsed).toMatchObject({
      type: 'question',
      displayMessage: command,
      requestMessage: expect.stringContaining(expectedPrompt),
    });
  });

  it('keeps command context and handles help, reset, and unknown commands locally', () => {
    expect(parseTutorMessage('/hint on path validation')).toMatchObject({
      type: 'question',
      requestMessage: expect.stringContaining('Additional context: on path validation'),
    });
    expect(parseTutorMessage('/help')).toEqual({ type: 'help', displayMessage: '/help' });
    expect(parseTutorMessage('/reset')).toEqual({ type: 'reset' });
    expect(parseTutorMessage('/unknown')).toEqual({
      type: 'unknown-command',
      displayMessage: '/unknown',
    });
    expect(parseTutorMessage('  ')).toBeNull();
    expect(parseTutorMessage('Explain this lesson')).toEqual({
      type: 'question',
      displayMessage: 'Explain this lesson',
      requestMessage: 'Explain this lesson',
    });
  });

  it('builds a typed lesson request without rubric or private Scorer fields', () => {
    const request = createTutorTestRequest(
      'request-one',
      'Why use path.join on Windows?',
      [],
      TUTOR_TEST_LESSON,
    );

    expect(TutorSendRequestSchema.safeParse(request.payload).success).toBe(true);
    expect(request.payload.lesson).toEqual(TUTOR_TEST_LESSON);
    expect(request.payload.mode).toBe('coach');
    expect(JSON.stringify(request)).not.toContain('rubric');
    expect(JSON.stringify(request)).not.toContain('scorer');
  });

  it('uses the selected lesson instead of the test fixture', () => {
    const selectedLesson = {
      ...TUTOR_TEST_LESSON,
      id: 'week-5-day-3',
      week: 5,
      day: 3,
      title: 'The Anatomy of an Excellent Prompt',
    };
    const request = createTutorTestRequest(
      'request-selected',
      'How do I apply this lesson?',
      [],
      selectedLesson,
    );

    expect(request.payload.lesson).toEqual(selectedLesson);
  });

  it('keeps only the latest 100 history messages for the IPC contract', () => {
    const history = Array.from({ length: 101 }, (_, index) =>
      userMessage(`request-${index}`, `Message ${index}`),
    );

    const request = createTutorTestRequest(
      'request-next',
      'Next question',
      history,
      TUTOR_TEST_LESSON,
    );

    expect(request.payload.history).toHaveLength(100);
    expect(request.payload.history[0]?.content).toBe('Message 1');
  });

  it('accumulates chunks and finalizes only the matching request', () => {
    const started = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-one',
      message: userMessage('request-one', 'Explain path.join.'),
    });
    const chunked = tutorTestReducer(started, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-one', chunk: 'It joins' },
    });
    const complete = tutorTestReducer(chunked, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'request-one',
        message: {
          ...userMessage('request-one', 'It joins path parts safely.'),
          id: 'request-one',
          role: 'assistant',
        },
      },
    });

    expect(chunked.partialReply).toBe('It joins');
    expect(complete.status).toBe('done');
    expect(complete.requestId).toBeNull();
    expect(complete.messages.at(-1)?.content).toBe('It joins path parts safely.');
  });

  it('clears a streamed partial reply when the active request errors', () => {
    const started = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-error',
      message: userMessage('request-error', 'Explain path.join.'),
    });
    const streaming = tutorTestReducer(started, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-error', chunk: 'Partial reply' },
    });
    const failed = tutorTestReducer(streaming, {
      type: 'stream-event',
      event: {
        type: 'error',
        requestId: 'request-error',
        error: createSafeAiError('provider_error'),
      },
    });
    const lateChunk = tutorTestReducer(failed, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-error', chunk: 'Late text' },
    });

    expect(failed.status).toBe('error');
    expect(failed.requestId).toBeNull();
    expect(failed.partialReply).toBe('');
    expect(failed.errorMessage).toBe(SAFE_AI_ERROR_MESSAGES.provider_error);
    expect(lateChunk).toBe(failed);
  });

  it('ignores late chunks and duplicate terminal events after done', () => {
    const started = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-done',
      message: userMessage('request-done', 'Explain path.join.'),
    });
    const completed = tutorTestReducer(started, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'request-done',
        message: {
          ...userMessage('request-done', 'It joins path parts safely.'),
          id: 'request-done',
          role: 'assistant',
        },
      },
    });
    const lateChunk = tutorTestReducer(completed, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-done', chunk: 'Late text' },
    });
    const duplicateDone = tutorTestReducer(lateChunk, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'request-done',
        message: {
          ...userMessage('request-done', 'Duplicate reply.'),
          id: 'request-done:duplicate',
          role: 'assistant',
        },
      },
    });

    expect(lateChunk).toBe(completed);
    expect(duplicateDone).toBe(completed);
    expect(duplicateDone.messages).toHaveLength(2);
  });

  it('keeps rapid follow-up replies in order under their questions', () => {
    const firstStarted = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-first',
      message: userMessage('request-first', 'First question'),
    });
    const firstDone = tutorTestReducer(firstStarted, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'request-first',
        message: {
          ...userMessage('request-first', 'First reply'),
          id: 'request-first',
          role: 'assistant',
        },
      },
    });
    const secondStarted = tutorTestReducer(firstDone, {
      type: 'start',
      requestId: 'request-second',
      message: userMessage('request-second', 'Second question'),
    });
    const secondDone = tutorTestReducer(secondStarted, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'request-second',
        message: {
          ...userMessage('request-second', 'Second reply'),
          id: 'request-second',
          role: 'assistant',
        },
      },
    });

    expect(secondDone.messages.map(({ role, content }) => [role, content])).toEqual([
      ['user', 'First question'],
      ['assistant', 'First reply'],
      ['user', 'Second question'],
      ['assistant', 'Second reply'],
    ]);
  });

  it('ignores a prior request after cancellation and keeps safe errors fixed', () => {
    const firstStarted = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-one',
      message: userMessage('request-one', 'First question'),
    });

    const firstCancelling = tutorTestReducer(firstStarted, {
      type: 'cancel-start',
      requestId: 'request-one',
    });
    const firstCancelled = tutorTestReducer(firstCancelling, {
      type: 'cancel-confirmed',
      requestId: 'request-one',
    });
    const secondStarted = tutorTestReducer(firstCancelled, {
      type: 'start',
      requestId: 'request-two',
      message: userMessage('request-two', 'Second question'),
    });
    const staleCancel = tutorTestReducer(secondStarted, {
      type: 'cancel-confirmed',
      requestId: 'request-one',
    });
    const staleChunk = tutorTestReducer(staleCancel, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-one', chunk: 'stale' },
    });
    const failed = tutorTestReducer(staleChunk, {
      type: 'stream-event',
      event: {
        type: 'error',
        requestId: 'request-two',
        error: {
          code: 'provider_error',
          message: SAFE_AI_ERROR_MESSAGES.provider_error,
        },
      },
    });

    expect(createTutorCancelRequest('request-one').payload.requestId).toBe('request-one');
    expect(firstCancelling.status).toBe('cancelling');
    expect(staleCancel).toBe(secondStarted);
    expect(staleChunk).toBe(secondStarted);
    expect(failed.status).toBe('error');
    expect(failed.errorMessage).toBe(SAFE_AI_ERROR_MESSAGES.provider_error);
  });

  it('keeps cancelled partial text but clears it when a new question starts', () => {
    const started = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-cancelled',
      message: userMessage('request-cancelled', 'First question'),
    });
    const streaming = tutorTestReducer(started, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-cancelled', chunk: 'Partial reply' },
    });
    const cancelled = tutorTestReducer(streaming, {
      type: 'cancel-confirmed',
      requestId: 'request-cancelled',
    });
    const nextStarted = tutorTestReducer(cancelled, {
      type: 'start',
      requestId: 'request-next',
      message: userMessage('request-next', 'Next question'),
    });
    const lateChunk = tutorTestReducer(cancelled, {
      type: 'stream-event',
      event: { type: 'chunk', requestId: 'request-cancelled', chunk: 'Late text' },
    });

    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.requestId).toBeNull();
    expect(cancelled.partialReply).toBe('Partial reply');
    expect(nextStarted.partialReply).toBe('');
    expect(lateChunk).toBe(cancelled);
  });

  it('adds local command replies and resets the conversation', () => {
    const replied = tutorTestReducer(initialTutorTestState, {
      type: 'local-response',
      userMessage: userMessage('help', '/help'),
      assistantMessage: {
        ...userMessage('help', 'Commands: /hint, /example, /quiz, /review, /reset, and /help.'),
        id: 'help:assistant',
        role: 'assistant',
      },
    });
    const reset = tutorTestReducer(replied, { type: 'reset' });

    expect(replied.messages).toHaveLength(2);
    expect(replied.status).toBe('done');
    expect(reset).toEqual(initialTutorTestState);
  });

  it.each([
    'missing_key',
    'invalid_key',
    'rate_limited',
    'offline',
    'usage_limit_reached',
    'provider_error',
  ] as const)('shows the fixed safe Tutor message for %s', (code) => {
    const started = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'request-safe-error',
      message: userMessage('request-safe-error', 'How do I test a Windows path?'),
    });
    const failed = tutorTestReducer(started, {
      type: 'stream-event',
      event: {
        type: 'error',
        requestId: 'request-safe-error',
        error: createSafeAiError(code),
      },
    });

    expect(failed.status).toBe('error');
    expect(failed.errorMessage).toBe(SAFE_AI_ERROR_MESSAGES[code]);
    expect(failed.errorMessage).not.toContain('provider diagnostic');
  });
});
