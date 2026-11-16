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
  TUTOR_COMMANDS,
  TUTOR_MODES,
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
  it('builds a typed lesson request without rubric or private Scorer fields', () => {
    const request = createTutorTestRequest('request-one', 'Why use path.join on Windows?', []);

    expect(TutorSendRequestSchema.safeParse(request.payload).success).toBe(true);
    expect(request.payload.lesson).toEqual(TUTOR_TEST_LESSON);
    expect(request.payload.mode).toBe('coach');
    expect(JSON.stringify(request)).not.toContain('rubric');
    expect(JSON.stringify(request)).not.toContain('scorer');
  });

  it('keeps only the latest 100 history messages for the IPC contract', () => {
    const history = Array.from({ length: 101 }, (_, index) =>
      userMessage(`request-${index}`, `Message ${index}`),
    );

    const request = createTutorTestRequest('request-next', 'Next question', history);

    expect(request.payload.history).toHaveLength(100);
    expect(request.payload.history[0]?.content).toBe('Message 1');
  });

  it('uses the selected lesson and visible mode without exposing a new contract value', () => {
    const lesson = { ...TUTOR_TEST_LESSON, title: 'Inspect a JSON response' };
    const request = createTutorTestRequest(
      'request-mode',
      'Ask about the response',
      [],
      'interviewer',
      lesson,
    );

    expect(request.payload.mode).toBe('interviewer');
    expect(request.payload.lesson).toEqual(lesson);
    expect(TUTOR_MODES.map(({ value }) => value)).not.toContain('interviewee');
    expect(TutorSendRequestSchema.safeParse(request.payload).success).toBe(true);
  });

  it('exposes exactly the slash commands supported by the Tutor service', () => {
    expect(TUTOR_COMMANDS).toEqual([
      '/hint',
      '/ask',
      '/review',
      '/example',
      '/diff',
      '/reset',
      '/submit',
    ]);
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

  it('counts only successfully completed hint commands', () => {
    const hintStarted = tutorTestReducer(initialTutorTestState, {
      type: 'start',
      requestId: 'hint-one',
      message: userMessage('hint-one', '/hint'),
    });
    const hintCompleted = tutorTestReducer(hintStarted, {
      type: 'stream-event',
      event: {
        type: 'done',
        requestId: 'hint-one',
        message: {
          ...userMessage('hint-one', 'Try joining the path segments.'),
          id: 'hint-one',
          role: 'assistant',
        },
      },
    });
    const failedHint = tutorTestReducer(hintCompleted, {
      type: 'start',
      requestId: 'hint-two',
      message: userMessage('hint-two', '/hint another clue'),
    });
    const failed = tutorTestReducer(failedHint, {
      type: 'stream-event',
      event: {
        type: 'error',
        requestId: 'hint-two',
        error: createSafeAiError('offline'),
      },
    });
    const cancelledHint = tutorTestReducer(failed, {
      type: 'start',
      requestId: 'hint-three',
      message: userMessage('hint-three', '/hint'),
    });
    const cancelled = tutorTestReducer(cancelledHint, {
      type: 'cancel-confirmed',
      requestId: 'hint-three',
    });

    expect(hintCompleted.hintCount).toBe(1);
    expect(failed.hintCount).toBe(1);
    expect(cancelled.hintCount).toBe(1);
    const newLesson = tutorTestReducer(cancelled, { type: 'reset-session' });
    expect(newLesson.hintCount).toBe(0);
    expect(newLesson.messages).toHaveLength(0);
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
