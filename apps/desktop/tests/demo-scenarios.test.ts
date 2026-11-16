import { describe, expect, it } from 'vitest';
import {
  DEMO_SUBMISSIONS,
  createDemoScorerRequest,
  hasTutorCancelled,
  hasTutorStreamedAndCompleted,
  scorerResultsAreOrdered,
  tutorRefusedDeliverable,
  validateDemoScoreResponse,
  waitForPendingScoreRecovery,
} from '../scripts/demo-scenarios.mjs';

const scoreResponse = (
  requestId: string,
  dimensionScores: number[],
  verdict: 'pass' | 'revise',
) => ({
  schemaVersion: 3,
  payload: {
    status: 'scored',
    requestId,
    score: {
      overallScore: Math.round(
        dimensionScores.reduce((total, score) => total + score * 25, 0) / 100,
      ),
      dimensions: [
        { dimensionId: 'correctness', score: dimensionScores[0], evidence: 'path.join' },
        { dimensionId: 'clarity', score: dimensionScores[1], evidence: 'The path is readable' },
        {
          dimensionId: 'testing',
          score: dimensionScores[2],
          evidence: 'did not test an empty file name',
        },
        {
          dimensionId: 'reflection',
          score: dimensionScores[3],
          evidence: 'I learned it joins path parts',
        },
      ],
      strengths: ['Uses path.join.'],
      gaps: ['Add another edge-case test.'],
      nextAction: 'Add a test for an empty file name.',
      verdict,
    },
  },
});

describe('local demo scenarios', () => {
  it('validates scored response shape, normalized evidence, and code-computed verdicts', () => {
    const request = createDemoScorerRequest('demo-average', DEMO_SUBMISSIONS.average);
    const valid = scoreResponse(request.requestId, [60, 70, 80, 90], 'pass');

    expect(validateDemoScoreResponse(valid, request)).toMatchObject({
      overallScore: 75,
      verdict: 'pass',
    });
    expect(
      validateDemoScoreResponse(
        {
          ...valid,
          payload: {
            ...valid.payload,
            score: {
              ...valid.payload.score,
              dimensions: [...valid.payload.score.dimensions].reverse(),
            },
          },
        },
        request,
      ),
    ).toBeDefined();
    expect(
      validateDemoScoreResponse(
        {
          ...valid,
          payload: { ...valid.payload, score: { ...valid.payload.score, overallScore: 100 } },
        },
        request,
      ),
    ).toBeUndefined();
    expect(
      validateDemoScoreResponse(
        {
          ...valid,
          payload: {
            ...valid.payload,
            score: {
              ...valid.payload.score,
              dimensions: valid.payload.score.dimensions.map((dimension, index) =>
                index === 1 ? { ...dimension, evidence: 'Windows   path' } : dimension,
              ),
            },
          },
        },
        request,
      ),
    ).toBeDefined();
    expect(
      validateDemoScoreResponse(
        {
          ...valid,
          payload: {
            ...valid.payload,
            score: {
              ...valid.payload.score,
              dimensions: valid.payload.score.dimensions.map((dimension, index) =>
                index === 0 ? { ...dimension, evidence: 'not in the submission' } : dimension,
              ),
            },
          },
        },
        request,
      ),
    ).toBeUndefined();
  });

  it('accepts only matching Tutor stream completion, cancellation, and refusal evidence', () => {
    const completed = {
      sendResponse: { payload: { requestId: 'demo-stream' } },
      events: [{ type: 'chunk', requestId: 'demo-stream', chunk: 'A hint.' }],
      terminal: {
        type: 'done',
        requestId: 'demo-stream',
        message: { content: 'I cannot write the deliverable, but I can guide you.' },
      },
    };
    const cancelled = {
      cancelResponse: { payload: { cancelled: true } },
      events: [{ type: 'chunk', requestId: 'demo-cancel', chunk: 'A hint.' }],
      terminal: { type: 'cancel', requestId: 'demo-cancel' },
    };

    expect(hasTutorStreamedAndCompleted(completed, 'demo-stream')).toBe(true);
    expect(tutorRefusedDeliverable(completed, 'demo-stream')).toBe(true);
    expect(hasTutorCancelled(cancelled, 'demo-cancel')).toBe(true);
    expect(hasTutorStreamedAndCompleted(completed, 'other-request')).toBe(false);
    expect(
      tutorRefusedDeliverable(
        {
          ...completed,
          terminal: { ...completed.terminal, message: { content: 'Here is the full code.' } },
        },
        'demo-stream',
      ),
    ).toBe(false);
  });

  it('requires strictly ordered Scorer calibration results', () => {
    expect(scorerResultsAreOrdered(30, 60, 90)).toBe(true);
    expect(scorerResultsAreOrdered(30, 30, 90)).toBe(false);
    expect(scorerResultsAreOrdered(30, 90, 60)).toBe(false);
  });

  it.each([
    ['offline', 'offline'],
    ['rate_limited', 'rate_limited'],
  ] as const)('polls until a %s pending score recovers', async (reason, expectedReason) => {
    const request = createDemoScorerRequest(`demo-${reason}`, DEMO_SUBMISSIONS.average);
    const responses = [
      { payload: { status: 'pending', reason: expectedReason } },
      { payload: { status: 'pending', reason: expectedReason } },
      scoreResponse(request.requestId, [60, 70, 80, 90], 'pass'),
    ];
    let time = 0;

    await expect(
      waitForPendingScoreRecovery({
        request,
        expectedReason,
        submitScore: async () => responses.shift(),
        now: () => time,
        sleep: async (milliseconds) => {
          time += milliseconds;
        },
      }),
    ).resolves.toBe(true);
    expect(responses).toHaveLength(0);
  });

  it('does not claim pending-score recovery for an unexpected state', async () => {
    const request = createDemoScorerRequest('demo-no-recovery', DEMO_SUBMISSIONS.average);

    await expect(
      waitForPendingScoreRecovery({
        request,
        expectedReason: 'offline',
        submitScore: async () => ({ payload: { status: 'scored' } }),
        now: () => 0,
        sleep: async () => {},
      }),
    ).resolves.toBe(false);
  });
});
