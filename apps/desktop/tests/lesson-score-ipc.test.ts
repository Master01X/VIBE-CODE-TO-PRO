import { afterEach, describe, expect, it } from 'vitest';
import { createInMemoryDatabase } from '@learn-to-vibe-code/db';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import { LESSON_IPC_UNAUTHORIZED_MESSAGE } from '../main/lesson-ipc.js';
import { createLessonRecords } from '../main/lesson-records.js';
import { createLessonScoreIpcHandlers } from '../main/lesson-score-ipc.js';
import { TEST_LESSON, TEST_SUBMISSION, createTestScore } from './support/lesson-fixture.js';

const rendererUrl = 'file:///app/index.html';
const authorizedEvent = { senderFrame: { url: rendererUrl } };
const request = (lessonId: string) => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { lessonId },
});

describe('lesson score IPC handlers', () => {
  let database: ReturnType<typeof createInMemoryDatabase> | undefined;

  afterEach(() => {
    database?.close();
    database = undefined;
  });

  const createHarness = () => {
    const opened = createInMemoryDatabase();
    database = opened;
    const records = createLessonRecords(opened.repositories);
    return {
      records,
      handlers: createLessonScoreIpcHandlers({ records, expectedRendererUrl: rendererUrl }),
    };
  };

  it('rejects unauthorized senders before reading the database', () => {
    const { handlers } = createHarness();

    expect(() =>
      handlers.get({ senderFrame: { url: 'https://example.invalid/' } }, request(TEST_LESSON.id)),
    ).toThrow(LESSON_IPC_UNAUTHORIZED_MESSAGE);
  });

  it('returns an empty summary for an unscored lesson', () => {
    const { handlers } = createHarness();

    expect(handlers.get(authorizedEvent, request(TEST_LESSON.id)).payload.summary).toEqual({
      lessonId: TEST_LESSON.id,
      bestScore: null,
      passed: false,
      attempts: 0,
      lastSubmittedAt: null,
    });
  });

  it('returns the best saved score and attempt count', () => {
    const { records, handlers } = createHarness();
    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(80),
    });

    const summary = handlers.get(authorizedEvent, request(TEST_LESSON.id)).payload.summary;

    expect(summary).toMatchObject({
      lessonId: TEST_LESSON.id,
      bestScore: 80,
      passed: true,
      attempts: 1,
    });
    expect(summary.lastSubmittedAt).toEqual(expect.any(String));
  });

  it('returns the newest result in full, with the score before it', () => {
    const { records, handlers } = createHarness();
    const latest = () => handlers.get(authorizedEvent, request(TEST_LESSON.id)).payload.latest;
    const record = (submission: string, score: number) =>
      records.recordScore({ lesson: TEST_LESSON, submission, score: createTestScore(score) });
    expect(latest()).toBeNull();

    record(TEST_SUBMISSION, 80);
    expect(latest()).toMatchObject({
      score: createTestScore(80),
      submission: TEST_SUBMISSION,
      previous: null,
    });

    // The newest one, even when an earlier attempt was better.
    record(`${TEST_SUBMISSION} Second try.`, 60);
    expect(latest()).toMatchObject({
      score: { overallScore: 60 },
      submission: `${TEST_SUBMISSION} Second try.`,
      previous: { overallScore: 80 },
    });
  });

  it('opens any attempt with its own answers and the score before it', () => {
    const { records, handlers } = createHarness();
    const attempt = (number: number) =>
      handlers.attempt(authorizedEvent, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: TEST_LESSON.id, number },
      }).payload.result;
    [50, 80, 60].forEach((score, index) =>
      records.recordScore({
        lesson: TEST_LESSON,
        submission: `${TEST_SUBMISSION} ${index + 1}`,
        score: createTestScore(score),
      }),
    );

    expect(handlers.get(authorizedEvent, request(TEST_LESSON.id)).payload.attempts).toMatchObject([
      { number: 3, overallScore: 60 },
      { number: 2, overallScore: 80 },
      { number: 1, overallScore: 50 },
    ]);
    expect(attempt(1)).toMatchObject({
      score: { overallScore: 50 },
      submission: `${TEST_SUBMISSION} 1`,
      previous: null,
    });
    expect(attempt(2)).toMatchObject({
      submission: `${TEST_SUBMISSION} 2`,
      previous: { overallScore: 50 },
    });
    expect(attempt(4)).toBeNull();
    expect(() => attempt(0)).toThrow();
    expect(() =>
      handlers.attempt({ senderFrame: { url: 'https://example.invalid/' } }, {}),
    ).toThrow(LESSON_IPC_UNAUTHORIZED_MESSAGE);
  });

  it('lists only the lessons that have scored submissions', () => {
    const { records, handlers } = createHarness();
    const emptyRequest = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} };
    expect(handlers.list(authorizedEvent, emptyRequest).payload.summaries).toEqual([]);

    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(80),
    });

    expect(handlers.list(authorizedEvent, emptyRequest).payload.summaries).toMatchObject([
      { lessonId: TEST_LESSON.id, bestScore: 80, passed: true, attempts: 1 },
    ]);
  });

  it('rejects unauthorized senders before listing scores', () => {
    const { handlers } = createHarness();

    expect(() =>
      handlers.list(
        { senderFrame: { url: 'https://example.invalid/' } },
        { schemaVersion: IPC_SCHEMA_VERSION, payload: {} },
      ),
    ).toThrow(LESSON_IPC_UNAUTHORIZED_MESSAGE);
  });

  it('rejects malformed lesson identifiers', () => {
    const { handlers } = createHarness();

    expect(() => handlers.get(authorizedEvent, request('Not A Slug'))).toThrow();
  });
});
