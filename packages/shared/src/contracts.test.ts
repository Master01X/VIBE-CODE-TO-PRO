import { describe, expect, it } from 'vitest';
import {
  createSafeAiError,
  IpcContracts,
  LessonSchema,
  PASS_MARK,
  RubricSchema,
  SafeAiErrorSchema,
  type Rubric,
  ScoreSchema,
  TutorMessageSchema,
  TutorSendRequestSchema,
  TutorStreamEventSchema,
  UsageMeterSchema,
} from './index.js';

const rubric: Rubric = {
  id: 'prd-builder',
  passMark: PASS_MARK,
  dimensions: [
    { id: 'completeness', title: 'Completeness', description: 'Coverage.', weight: 25 },
    { id: 'clarity', title: 'Clarity', description: 'Specificity.', weight: 25 },
    { id: 'scope', title: 'Scope discipline', description: 'Realistic scope.', weight: 25 },
    { id: 'consistency', title: 'Consistency', description: 'No conflicts.', weight: 25 },
  ],
};

const score = {
  overallScore: 70,
  dimensions: rubric.dimensions.map((dimension) => ({
    dimensionId: dimension.id,
    score: 70,
    feedback: 'Meets the expected standard.',
  })),
  strengths: ['Clear audience.', 'Useful success criteria.'],
  gaps: ['Add one detail.', 'Clarify a boundary.', 'Check a dependency.'],
  nextAction: 'Clarify the main user flow.',
  verdict: 'pass',
};

describe('shared contracts', () => {
  it('enforces score shape, bounds, and the 70-point pass mark', () => {
    expect(ScoreSchema.safeParse(score).success).toBe(true);
    expect(
      ScoreSchema.safeParse({
        ...score,
        overallScore: 69,
        verdict: 'pass',
      }).success,
    ).toBe(false);
    expect(
      ScoreSchema.safeParse({
        ...score,
        dimensions: score.dimensions.slice(0, 3),
      }).success,
    ).toBe(false);
    expect(
      ScoreSchema.safeParse({
        ...score,
        strengths: ['Only one strength'],
      }).success,
    ).toBe(false);
  });

  it('requires unique rubric dimensions with weights totaling 100', () => {
    expect(RubricSchema.safeParse(rubric).success).toBe(true);
    expect(
      RubricSchema.safeParse({
        ...rubric,
        dimensions: rubric.dimensions.map((dimension, index) => ({
          ...dimension,
          weight: index === 0 ? 26 : dimension.weight,
        })),
      }).success,
    ).toBe(false);
    expect(
      RubricSchema.safeParse({
        ...rubric,
        dimensions: [...rubric.dimensions, { ...rubric.dimensions[0], weight: 25 }],
      }).success,
    ).toBe(false);
  });

  it('validates the stable M0 lesson and tool metadata', () => {
    expect(
      LessonSchema.safeParse({
        id: 'week-1-day-1',
        week: 1,
        day: 1,
        title: 'Think like a builder',
        estimatedMinutes: 30,
        learningObjectives: ['Write a specific outcome.'],
        tool: {
          id: 'idea-pipeline',
          title: 'Idea pipeline',
          kind: 'structured-editor',
          submissionFormat: 'markdown',
        },
        rubric,
      }).success,
    ).toBe(true);
  });

  it('validates Tutor messages and typed stream events', () => {
    const message = {
      id: 'message-1',
      role: 'assistant',
      mode: 'coach',
      content: 'What evidence would show that this worked?',
      createdAt: '2026-11-13T10:00:00.000Z',
    };
    expect(TutorMessageSchema.safeParse(message).success).toBe(true);
    expect(TutorMessageSchema.safeParse({ ...message, role: 'system' }).success).toBe(false);
    expect(
      TutorStreamEventSchema.safeParse({
        type: 'complete',
        requestId: 'request-1',
        message,
      }).success,
    ).toBe(true);
    expect(
      TutorStreamEventSchema.safeParse({
        type: 'complete',
        requestId: 'request-1',
        message: { ...message, role: 'user' },
      }).success,
    ).toBe(false);
  });

  it('keeps rubrics out of the Tutor lesson context', () => {
    const request = {
      requestId: 'tutor-request-1',
      lesson: {
        id: 'week-1-day-1',
        week: 1,
        day: 1,
        title: 'Think like a builder',
        learningObjectives: ['Write a specific outcome.'],
        tool: {
          id: 'idea-pipeline',
          title: 'Idea pipeline',
          kind: 'structured-editor',
          submissionFormat: 'markdown',
        },
      },
      mode: 'coach',
      message: 'Can you review my draft?',
      history: [],
      workInProgress: 'A draft without confidential scoring criteria.',
    };
    expect(TutorSendRequestSchema.safeParse(request).success).toBe(true);
    expect(
      TutorSendRequestSchema.safeParse({
        ...request,
        lesson: { ...request.lesson, rubric },
      }).success,
    ).toBe(false);
  });

  it('requires usage totals to match the role-level meter', () => {
    const meter = {
      date: '2026-11-13',
      byRole: {
        tutor: {
          requests: 2,
          inputTokens: 100,
          outputTokens: 60,
          estimatedCostUsd: 0.04,
        },
        scorer: {
          requests: 1,
          inputTokens: 80,
          outputTokens: 20,
          estimatedCostUsd: 0.02,
        },
      },
      total: {
        requests: 3,
        inputTokens: 180,
        outputTokens: 80,
        estimatedCostUsd: 0.06,
      },
      caps: {
        dailyRequestCap: 20,
        dailyTokenCap: 10_000,
      },
    };
    expect(UsageMeterSchema.safeParse(meter).success).toBe(true);
    expect(
      UsageMeterSchema.safeParse({
        ...meter,
        total: { ...meter.total, requests: 2 },
      }).success,
    ).toBe(false);
  });

  it('rejects Tutor conversation fields in Scorer submissions', () => {
    const request = {
      requestId: 'score-request-1',
      lessonId: 'week-1-day-1',
      submission: "A learner's final work.",
      rubric,
      evidence: {
        hintCount: 1,
        timeSpentSeconds: 900,
        toolChecks: [],
      },
    };
    expect(IpcContracts['scorer:submit'].request.safeParse(request).success).toBe(true);
    expect(
      IpcContracts['scorer:submit'].request.safeParse({
        ...request,
        tutorMessages: [],
      }).success,
    ).toBe(false);
  });

  it('keeps raw keys out of the key-setting response contract', () => {
    const result = IpcContracts['keys:set'].response.safeParse({
      role: 'tutor',
      lastFour: '0000',
      configured: true,
      key: 'nvapi-TEST-000',
    });
    expect(result.success).toBe(false);
  });

  it('requires a non-empty settings update and matching key-test errors', () => {
    expect(IpcContracts['settings:update'].request.safeParse({}).success).toBe(false);
    expect(
      IpcContracts['settings:update'].request.safeParse({
        dailyCaps: { dailyRequestCap: null },
      }).success,
    ).toBe(true);
    expect(
      IpcContracts['keys:test'].response.safeParse({
        status: 'invalid_key',
        role: 'tutor',
        error: { code: 'offline', message: 'The service is unreachable.' },
      }).success,
    ).toBe(false);
  });

  it('rejects score dimensions that do not match the submission rubric', () => {
    const request = IpcContracts['scorer:submit'].request.parse({
      requestId: 'score-request-1',
      lessonId: 'week-1-day-1',
      submission: 'A learner submission.',
      rubric,
      evidence: {
        hintCount: 0,
        timeSpentSeconds: 30,
        toolChecks: [],
      },
    });
    const responseSchema = IpcContracts['scorer:submit'].response(request);
    expect(responseSchema.safeParse({ status: 'scored', score }).success).toBe(true);
    expect(
      responseSchema.safeParse({
        status: 'scored',
        score: {
          ...score,
          dimensions: score.dimensions.map((dimension, index) =>
            index === 0 ? { ...dimension, dimensionId: 'unrelated-dimension' } : dimension,
          ),
        },
      }).success,
    ).toBe(false);
  });

  it('accepts only code-mapped safe AI error messages', () => {
    expect(SafeAiErrorSchema.safeParse(createSafeAiError('offline')).success).toBe(true);
    expect(
      SafeAiErrorSchema.safeParse({
        code: 'provider_error',
        message: 'nvapi-TEST-000',
      }).success,
    ).toBe(false);
    expect(
      IpcContracts['keys:set'].request.safeParse({
        role: 'tutor',
        key: 'abcd',
      }).success,
    ).toBe(false);
  });
});
