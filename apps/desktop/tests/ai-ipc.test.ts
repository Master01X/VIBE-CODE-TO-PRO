import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  MAX_SCORER_SUBMISSION_CHARS,
  buildLessonRubric,
  buildLessonTasks,
  computeScore,
  type AiRole,
  type ScorerSubmitRequest,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import {
  LESSON_SCORE_SAVE_FAILED_MESSAGE,
  createAiIpcHandlers,
  type AiIpcSenderEvent,
} from '../main/ai-ipc.js';
import { TUTOR_REQUEST_ID_IN_USE_MESSAGE, type AiServicePort } from '../main/ai-service.js';
import { UNAUTHORIZED_IPC_MESSAGE } from '../main/key-ipc.js';
import {
  RUBRIC,
  RENDERER_URL,
  SCORER_SUBMISSION,
  VALID_SCORE_OUTPUT,
  createAiHarness,
  scorerRequest,
  tutorRequest,
  type AiHarness,
} from './support/ai-harness.js';
import { TEST_LESSON, TEST_SUBMISSION, createTestScore } from './support/lesson-fixture.js';

const harnesses: AiHarness[] = [];

const createHarness = async () => {
  const harness = await createAiHarness();
  harnesses.push(harness);
  return harness;
};

afterEach(() => {
  for (const harness of harnesses.splice(0)) harness.cleanup();
});

const createSender = (url = RENDERER_URL) => {
  const sent: Array<{ channel: string; payload: unknown }> = [];
  const event: AiIpcSenderEvent = {
    senderFrame: { url },
    sender: {
      send(channel, payload) {
        sent.push({ channel, payload });
      },
      isDestroyed: () => false,
    },
  };
  return { event, sent };
};

const createService = (overrides: Partial<AiServicePort> = {}): AiServicePort => ({
  testKey: async ({ role }: { role: AiRole }) => ({ status: 'valid', role }),
  streamTutor: async () => undefined,
  submitScore: async (request) => ({
    status: 'pending',
    requestId: request.requestId,
    reason: 'missing_key',
  }),
  ...overrides,
});

const emptyRequest = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} };
const cancelRequest = (requestId: string) => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { requestId },
});

const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe('AI IPC handlers', () => {
  it('rejects every unauthorized sender before parsing or calling services', async () => {
    const harness = await createHarness();
    const service = createService();
    const handlers = createAiIpcHandlers({
      service,
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const unauthorized = createSender('https://example.invalid/').event;
    const validTutor = {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: tutorRequest('req-unauthorized'),
    };
    const validScorer = {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: scorerRequest('req-unauthorized'),
    };

    await expect(handlers.settingsGet(unauthorized, emptyRequest)).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
    await expect(
      handlers.settingsUpdate(unauthorized, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { models: { tutor: 'nvidia/x' } },
      }),
    ).rejects.toThrow(UNAUTHORIZED_IPC_MESSAGE);
    await expect(handlers.usageGet(unauthorized, emptyRequest)).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
    await expect(handlers.tutorSend(unauthorized, validTutor)).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
    await expect(
      handlers.tutorCancel(unauthorized, cancelRequest('req-unauthorized')),
    ).rejects.toThrow(UNAUTHORIZED_IPC_MESSAGE);
    await expect(handlers.scorerSubmit(unauthorized, validScorer)).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
  });

  it('validates settings, persists updates, and returns a schema-valid usage meter', async () => {
    const harness = await createHarness();
    const handlers = createAiIpcHandlers({
      service: createService(),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    const initial = await handlers.settingsGet(event, emptyRequest);
    expect(initial.payload.models.tutor).toBe('nvidia/nemotron-3.5-super-vl-120b-a12b');

    const updated = await handlers.settingsUpdate(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        models: { scorer: 'nvidia/custom-scorer' },
        usageLimits: { tutor: { dailyRequestCap: 7 } },
      },
    });
    expect(updated.payload.models.scorer).toBe('nvidia/custom-scorer');
    expect(updated.payload.usageLimits.tutor.dailyRequestCap).toBe(7);

    const usage = await handlers.usageGet(event, emptyRequest);
    expect(usage.payload.byRole.tutor.requests).toBe(0);
    expect(usage.payload.limits.tutor.dailyRequestCap).toBe(7);

    await expect(
      handlers.settingsUpdate(event, { schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
    ).rejects.toThrow();
  });

  it('streams Tutor events with the request ID and validates each event', async () => {
    const harness = await createHarness();
    const streamTutor = vi.fn<AiServicePort['streamTutor']>(async (request, onEvent) => {
      const chunk: TutorStreamEvent = {
        type: 'chunk',
        requestId: request.requestId,
        chunk: 'Hel',
      };
      const done: TutorStreamEvent = {
        type: 'done',
        requestId: request.requestId,
        message: {
          id: request.requestId,
          role: 'assistant',
          mode: request.mode,
          content: 'Hello',
          createdAt: '2026-11-13T12:00:00.000Z',
        },
      };
      onEvent(chunk);
      onEvent(done);
    });
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event, sent } = createSender();

    const response = await handlers.tutorSend(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: tutorRequest('req-stream'),
    });
    await flush();

    expect(response.payload).toEqual({ requestId: 'req-stream' });
    expect(streamTutor).toHaveBeenCalledOnce();
    expect(sent.map((entry) => entry.channel)).toEqual(['tutor:stream', 'tutor:stream']);
    expect(sent[0]?.payload).toEqual({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { type: 'chunk', requestId: 'req-stream', chunk: 'Hel' },
    });
    expect(sent[1]?.payload).toMatchObject({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { type: 'done', requestId: 'req-stream', message: { content: 'Hello' } },
    });
  });

  it('drops chunks emitted after a terminal event', async () => {
    const harness = await createHarness();
    const streamTutor = vi.fn<AiServicePort['streamTutor']>(async (request, onEvent) => {
      onEvent({ type: 'chunk', requestId: request.requestId, chunk: 'before' });
      onEvent({
        type: 'done',
        requestId: request.requestId,
        message: {
          id: request.requestId,
          role: 'assistant',
          mode: request.mode,
          content: 'before',
          createdAt: '2026-11-13T12:00:00.000Z',
        },
      });
      onEvent({ type: 'chunk', requestId: request.requestId, chunk: 'late' });
    });
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event, sent } = createSender();

    await handlers.tutorSend(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: tutorRequest('req-late'),
    });
    await flush();

    expect(sent.map((entry) => entry.channel)).toEqual(['tutor:stream', 'tutor:stream']);
    expect(sent.at(-1)?.payload).toMatchObject({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { type: 'done', requestId: 'req-late' },
    });
  });

  it('aborts a stream whose event belongs to another request ID', async () => {
    const harness = await createHarness();
    let receivedSignal: AbortSignal | undefined;
    const streamTutor = vi.fn<AiServicePort['streamTutor']>(async (_request, onEvent, signal) => {
      receivedSignal = signal;
      onEvent({ type: 'chunk', requestId: 'req-other', chunk: 'cross-talk' });
    });
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event, sent } = createSender();

    await handlers.tutorSend(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: tutorRequest('req-isolation'),
    });
    await flush();

    expect(sent).toEqual([]);
    expect(receivedSignal?.aborted).toBe(true);
  });

  it('rejects invalid Tutor payloads without starting a request', async () => {
    const harness = await createHarness();
    const streamTutor = vi.fn<AiServicePort['streamTutor']>();
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    await expect(
      handlers.tutorSend(event, { schemaVersion: IPC_SCHEMA_VERSION, payload: { requestId: '' } }),
    ).rejects.toThrow();
    expect(streamTutor).not.toHaveBeenCalled();
  });

  it('rejects a duplicate active request ID', async () => {
    const harness = await createHarness();
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const streamTutor = vi.fn<AiServicePort['streamTutor']>(async () => {
      await gate;
    });
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();
    const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: tutorRequest('req-duplicate') };

    await handlers.tutorSend(event, request);
    await expect(handlers.tutorSend(event, request)).rejects.toThrow(
      TUTOR_REQUEST_ID_IN_USE_MESSAGE,
    );

    await handlers.tutorCancel(event, cancelRequest('req-duplicate'));
    release?.();
    await flush();
  });

  it('cancels an active request once and emits a cancel event', async () => {
    const harness = await createHarness();
    const streamTutor = vi.fn<AiServicePort['streamTutor']>(
      async (_request, _onEvent, signal) =>
        new Promise<void>((resolve) => {
          signal.addEventListener('abort', () => resolve(), { once: true });
        }),
    );
    const handlers = createAiIpcHandlers({
      service: createService({ streamTutor }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event, sent } = createSender();

    await handlers.tutorSend(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: tutorRequest('req-cancel'),
    });
    const first = await handlers.tutorCancel(event, cancelRequest('req-cancel'));
    const second = await handlers.tutorCancel(event, cancelRequest('req-cancel'));
    await flush();

    expect(first.payload).toEqual({ requestId: 'req-cancel', cancelled: true });
    expect(second.payload).toEqual({ requestId: 'req-cancel', cancelled: false });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.payload).toEqual({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { type: 'cancel', requestId: 'req-cancel' },
    });
    expect(streamTutor.mock.calls[0]?.[2]?.aborted).toBe(true);
  });

  it('returns cancelled false for an unknown request ID', async () => {
    const harness = await createHarness();
    const handlers = createAiIpcHandlers({
      service: createService(),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    const response = await handlers.tutorCancel(event, cancelRequest('req-unknown'));
    expect(response.payload).toEqual({ requestId: 'req-unknown', cancelled: false });
  });

  it('returns a validated scored response from the Scorer service', async () => {
    const harness = await createHarness();
    const request = scorerRequest('req-scored');
    const score = computeScore(VALID_SCORE_OUTPUT, RUBRIC, SCORER_SUBMISSION);
    const handlers = createAiIpcHandlers({
      service: createService({
        submitScore: async () => ({ status: 'scored', requestId: request.requestId, score }),
      }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    const response = await handlers.scorerSubmit(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: request,
    });

    expect(response.payload).toEqual({ status: 'scored', requestId: 'req-scored', score });
  });

  it('rejects a Scorer service response that fails the rubric contract', async () => {
    const harness = await createHarness();
    const request = scorerRequest('req-bad-score');
    const handlers = createAiIpcHandlers({
      service: createService({
        submitScore: async () => ({
          status: 'scored',
          requestId: request.requestId,
          score: {
            ...computeScore(VALID_SCORE_OUTPUT, RUBRIC, SCORER_SUBMISSION),
            overallScore: 99,
          },
        }),
      }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    await expect(
      handlers.scorerSubmit(event, { schemaVersion: IPC_SCHEMA_VERSION, payload: request }),
    ).rejects.toThrow('The IPC response failed validation.');
  });

  it('rejects invalid Scorer requests before calling the service', async () => {
    const harness = await createHarness();
    const submitScore = vi.fn<AiServicePort['submitScore']>();
    const handlers = createAiIpcHandlers({
      service: createService({ submitScore }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
    });
    const { event } = createSender();

    await expect(
      handlers.scorerSubmit(event, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { ...scorerRequest('req-invalid'), submission: '' },
      }),
    ).rejects.toThrow();
    // T-07 3.2: one character over the submission cap is rejected the same way, before the
    // service (and therefore any provider request) is reached.
    await expect(
      handlers.scorerSubmit(event, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          ...scorerRequest('req-over-cap'),
          submission: 'x'.repeat(MAX_SCORER_SUBMISSION_CHARS + 1),
        },
      }),
    ).rejects.toThrow();
    expect(submitScore).not.toHaveBeenCalled();
  });

  it('grades catalog lessons against the authored rubric and records the score', async () => {
    const harness = await createHarness();
    const received: ScorerSubmitRequest[] = [];
    const score = createTestScore(80);
    const record = vi.fn();
    const handlers = createAiIpcHandlers({
      service: createService({
        submitScore: async (request) => {
          received.push(request);
          return { status: 'scored', requestId: request.requestId, score };
        },
      }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
      lessonScores: { lessons: [TEST_LESSON], record },
    });
    const { event } = createSender();

    const response = await handlers.scorerSubmit(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        requestId: 'req-lesson-score',
        lessonId: TEST_LESSON.id,
        submission: TEST_SUBMISSION,
        // A stale or altered rubric must never drive grading.
        rubric: RUBRIC,
        evidence: { hintCount: 0, timeSpentSeconds: 60, toolChecks: [] },
      },
    });

    expect(received[0]?.rubric).toEqual(buildLessonRubric(TEST_LESSON));
    expect(received[0]).toHaveProperty('lessonTasks', buildLessonTasks(TEST_LESSON));
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score,
    });
    expect(response.payload).toEqual({ status: 'scored', requestId: 'req-lesson-score', score });
  });

  it('leaves scoring untouched for lessons outside the catalog', async () => {
    const harness = await createHarness();
    const received: ScorerSubmitRequest[] = [];
    const record = vi.fn();
    const request = scorerRequest('req-test-lesson');
    const score = computeScore(VALID_SCORE_OUTPUT, RUBRIC, SCORER_SUBMISSION);
    const handlers = createAiIpcHandlers({
      service: createService({
        submitScore: async (scorerRequestInput) => {
          received.push(scorerRequestInput);
          return { status: 'scored', requestId: scorerRequestInput.requestId, score };
        },
      }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
      lessonScores: { lessons: [TEST_LESSON], record },
    });
    const { event } = createSender();

    await handlers.scorerSubmit(event, { schemaVersion: IPC_SCHEMA_VERSION, payload: request });

    expect(received[0]?.rubric).toEqual(RUBRIC);
    expect(record).not.toHaveBeenCalled();
  });

  it('does not record a submission while scoring is pending', async () => {
    const harness = await createHarness();
    const record = vi.fn();
    const handlers = createAiIpcHandlers({
      service: createService(),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
      lessonScores: { lessons: [TEST_LESSON], record },
    });
    const { event } = createSender();

    const response = await handlers.scorerSubmit(event, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        requestId: 'req-pending',
        lessonId: TEST_LESSON.id,
        submission: TEST_SUBMISSION,
        rubric: buildLessonRubric(TEST_LESSON),
        evidence: { hintCount: 0, timeSpentSeconds: 60, toolChecks: [] },
      },
    });

    expect(response.payload).toMatchObject({ status: 'pending', requestId: 'req-pending' });
    expect(record).not.toHaveBeenCalled();
  });

  it('reports a clear failure when a graded submission cannot be saved', async () => {
    const harness = await createHarness();
    const score = createTestScore(80);
    const handlers = createAiIpcHandlers({
      service: createService({
        submitScore: async (request) => ({
          status: 'scored',
          requestId: request.requestId,
          score,
        }),
      }),
      state: harness.state,
      expectedRendererUrl: RENDERER_URL,
      lessonScores: {
        lessons: [TEST_LESSON],
        record: () => {
          throw new Error('database is locked');
        },
      },
    });
    const { event } = createSender();

    await expect(
      handlers.scorerSubmit(event, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: 'req-save-fails',
          lessonId: TEST_LESSON.id,
          submission: TEST_SUBMISSION,
          rubric: buildLessonRubric(TEST_LESSON),
          evidence: { hintCount: 0, timeSpentSeconds: 60, toolChecks: [] },
        },
      }),
    ).rejects.toThrow(LESSON_SCORE_SAVE_FAILED_MESSAGE);
  });
});
