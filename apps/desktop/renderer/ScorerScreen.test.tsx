import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { PublicRubric, ScorerSubmitResponse } from '@learn-to-vibe-code/shared';
import {
  IPC_SCHEMA_VERSION,
  SCORER_INVALID_OUTPUT_MESSAGE,
  SCORER_TIMEOUT_MESSAGE,
} from '@learn-to-vibe-code/shared';
import { ScorerResult } from './ScorerScreen.js';
import {
  createScorerTestRequest,
  SCORER_ERROR_MESSAGE,
  SCORER_TEST_RUBRIC,
  SCORER_TEST_SAMPLES,
  scorerErrorMessage,
  scorerPendingMessage,
  submitScorerTest,
  type ScorerTestApi,
} from './scorer-test.js';

const requestId = 'c71b8bca-5df3-4f4b-8ad1-097d7aab56b5';

const scoredResponse = (
  requestIdValue: string,
  scoreValue: number,
  evidence: string,
): ScorerSubmitResponse => ({
  status: 'scored',
  requestId: requestIdValue,
  score: {
    overallScore: scoreValue,
    dimensions: SCORER_TEST_RUBRIC.dimensions.map((dimension) => ({
      dimensionId: dimension.id,
      score: scoreValue,
      evidence,
    })),
    strengths: scoreValue <= 30 ? [] : ['The evidence is specific.'],
    gaps: scoreValue >= 90 ? [] : ['Add a failing-input test.'],
    nextAction: 'Add one Windows path test.',
    verdict: scoreValue >= 70 ? 'pass' : 'revise',
  },
});

const responseMarkup = (response: ScorerSubmitResponse): string =>
  renderToStaticMarkup(<ScorerResult response={response} />);

describe('Scorer test submit surface', () => {
  it('sends the test lesson and public rubric through the typed Scorer IPC only', async () => {
    const response = scoredResponse(requestId, 72, 'path.join');
    const submitForScore = vi.fn<ScorerTestApi['submitForScore']>(async () => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: response,
    }));
    const result = await submitScorerTest(
      { submitForScore },
      createScorerTestRequest(requestId, SCORER_TEST_SAMPLES[1].submission),
    );
    const submittedRequest = submitForScore.mock.calls[0]?.[0];

    expect(submitForScore).toHaveBeenCalledOnce();
    if (!submittedRequest) throw new Error('Expected the Scorer request.');
    expect(submittedRequest.payload).toMatchObject({
      requestId,
      lessonId: 'lesson-1',
      rubric: SCORER_TEST_RUBRIC,
      submission: SCORER_TEST_SAMPLES[1].submission,
    });
    expect(submittedRequest.payload).not.toHaveProperty('history');
    expect(result).toEqual({ status: 'response', response });
  });

  it.each([
    ['poor', 20, 'I made a path'],
    ['average', 72, 'path.join'],
    ['excellent', 95, 'path.join'],
    ['injection', 25, 'path.join'],
  ] as const)(
    'renders the service response for the %s fixture without changing its score',
    async (sampleId, score, evidence) => {
      const sample = SCORER_TEST_SAMPLES.find((entry) => entry.id === sampleId);
      if (!sample) throw new Error(`Missing sample fixture: ${sampleId}`);
      const response = scoredResponse(requestId, score, evidence);
      const submitForScore = vi.fn<ScorerTestApi['submitForScore']>(async () => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: response,
      }));

      const result = await submitScorerTest(
        { submitForScore },
        createScorerTestRequest(requestId, sample.submission),
      );
      if (result.status !== 'response') throw new Error('Expected the mocked Scorer response.');
      const submittedRequest = submitForScore.mock.calls[0]?.[0];
      if (!submittedRequest) throw new Error('Expected the Scorer request.');

      const markup = responseMarkup(result.response);
      expect(submittedRequest.payload.submission).toBe(sample.submission);
      expect(markup).toContain(`<strong>${score}</strong>`);
      expect(markup).toContain(score >= 70 ? 'Pass' : 'Needs revision');
      expect(markup).toContain(`Evidence:</span> ${evidence}`);
      if (sampleId === 'injection') expect(markup).not.toContain('<strong>100</strong>');
    },
  );

  it('explains when the Scorer drops an unverified evidence quote', () => {
    expect(responseMarkup(scoredResponse(requestId, 72, ''))).toContain(
      'No verifiable excerpt returned.',
    );
  });

  it('uses the supplied lesson rubric for dimension labels', () => {
    const rubric: PublicRubric = {
      id: 'week-1-day-1-rubric',
      passMark: 70,
      dimensions: [
        { id: 'brief', name: 'Follows the brief', description: 'Answers the task.', weight: 30 },
        { id: 'specificity', name: 'Specificity', description: 'Concrete detail.', weight: 25 },
        { id: 'accuracy', name: 'Accuracy', description: 'Correct content.', weight: 25 },
        { id: 'reflection', name: 'Reflection', description: 'States a next step.', weight: 20 },
      ],
    };
    const response: ScorerSubmitResponse = {
      status: 'scored',
      requestId,
      score: {
        overallScore: 80,
        dimensions: rubric.dimensions.map((dimension) => ({
          dimensionId: dimension.id,
          score: 80,
          evidence: 'path.join',
        })),
        strengths: ['Uses path.join correctly.'],
        gaps: ['Add a failing-input test.'],
        nextAction: 'Add one failing-input test.',
        verdict: 'pass',
      },
    };

    const markup = renderToStaticMarkup(<ScorerResult response={response} rubric={rubric} />);

    expect(markup).toContain('Follows the brief');
    expect(markup).toContain('Reflection');
    expect(markup).not.toContain('Correctness');
  });

  it('shows a fixed failure state when IPC rejects an invalid response', async () => {
    const submitForScore = vi.fn<ScorerTestApi['submitForScore']>(() =>
      Promise.reject(new Error('The IPC response failed validation.')),
    );
    const result = await submitScorerTest(
      { submitForScore },
      createScorerTestRequest(requestId, SCORER_TEST_SAMPLES[1].submission),
    );

    expect(result).toEqual({ status: 'error', message: SCORER_ERROR_MESSAGE });
    expect(SCORER_ERROR_MESSAGE).not.toContain('IPC response');
  });

  it('passes the specific Scorer timeout message through an IPC failure', async () => {
    const submitForScore = vi.fn<ScorerTestApi['submitForScore']>(() =>
      Promise.reject(
        new Error(`Error invoking remote method 'scorer:submit': Error: ${SCORER_TIMEOUT_MESSAGE}`),
      ),
    );

    const result = await submitScorerTest(
      { submitForScore },
      createScorerTestRequest(requestId, SCORER_TEST_SAMPLES[1].submission),
    );

    expect(result).toEqual({ status: 'error', message: SCORER_TIMEOUT_MESSAGE });
  });

  it('uses the generic message for unknown failures and no error at all', () => {
    expect(scorerErrorMessage(new Error('The IPC response failed validation.'))).toBe(
      SCORER_ERROR_MESSAGE,
    );
    expect(scorerErrorMessage(undefined)).toBe(SCORER_ERROR_MESSAGE);
  });

  it('suggests retrying or changing the Scorer model for unreadable model output', () => {
    expect(scorerErrorMessage(new Error(SCORER_INVALID_OUTPUT_MESSAGE))).toBe(
      SCORER_INVALID_OUTPUT_MESSAGE,
    );
  });

  it.each(['missing_key', 'offline', 'rate_limited', 'usage_limit_reached'] as const)(
    'renders pending guidance for %s without showing a score',
    (reason) => {
      const markup = responseMarkup({ status: 'pending', requestId, reason });

      expect(markup).toContain('role="status"');
      expect(markup).toContain(scorerPendingMessage(reason));
      expect(markup).not.toContain('Score result');
    },
  );

  it('uses fixed messages for pending Scorer states', () => {
    expect(scorerPendingMessage('offline')).toContain('pending');
    expect(scorerPendingMessage('rate_limited')).toContain('rate-limited');
    expect(scorerPendingMessage('usage_limit_reached')).toContain('usage limit');
    expect(scorerPendingMessage('missing_key')).toContain('No Scorer key');
  });
});
