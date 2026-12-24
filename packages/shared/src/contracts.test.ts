import { describe, expect, it } from 'vitest';
import {
  API_KEY_EXPECTED_PREFIX,
  buildTutorLessonContext,
  computeScore,
  createIpcEnvelopeSchema,
  createMaskedKey,
  createModelScoreOutputSchemaForRubric,
  createSafeAiError,
  createScoreSchemaForRubric,
  DEFAULT_USAGE_LIMITS,
  IpcContracts,
  IpcEventSchemas,
  IPC_SCHEMA_VERSION,
  isUsageLimitReached,
  KeySetRequestSchema,
  LessonSchema,
  MAX_BACKUP_FILE_BYTES,
  MAX_EVIDENCE_LENGTH,
  MAX_SCORER_SUBMISSION_CHARS,
  MAX_TUTOR_IMAGE_BYTES,
  MAX_TUTOR_IMAGES,
  MAX_TUTOR_TOTAL_IMAGE_BYTES,
  ModelScoreOutputSchema,
  PASS_MARK,
  PublicRubricSchema,
  SafeAiErrorSchema,
  ScoreDimensionSchema,
  TutorSendRequestSchema,
  TutorStreamEventSchema,
  UsageMeterSchema,
  validateIpcRequest,
  validateIpcResponse,
  type PublicRubric,
  type TutorLessonContext,
} from './index.js';
import { PrivateRubricDataSchema } from './private-rubric.js';

const rubric: PublicRubric = {
  id: 'prd-builder',
  passMark: PASS_MARK,
  dimensions: [
    { id: 'completeness', name: 'Completeness', description: 'Coverage.', weight: 25 },
    { id: 'clarity', name: 'Clarity', description: 'Specificity.', weight: 25 },
    { id: 'scope', name: 'Scope discipline', description: 'Realistic scope.', weight: 25 },
    { id: 'consistency', name: 'Consistency', description: 'No conflicts.', weight: 25 },
  ],
};

const submission = rubric.dimensions
  .map((dimension) => `Evidence for ${dimension.id} appears in the learner submission.`)
  .join('\n');

const makeModelOutput = (
  scores: readonly number[],
  strengths: string[] = ['Clear audience.'],
  gaps: string[] = ['Clarify one boundary.'],
) => ({
  dimensions: rubric.dimensions.map((dimension, index) => ({
    dimensionId: dimension.id,
    score: scores[index] ?? 0,
    evidence: `Evidence for ${dimension.id} appears in the learner submission.`,
  })),
  strengths,
  gaps,
  nextAction: 'Clarify the main user flow.',
});

const envelope = <T>(payload: T) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });

const baseTutorLesson: TutorLessonContext = {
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
};

const baseTutorRequest = {
  requestId: 'tutor-request-1',
  lesson: baseTutorLesson,
  mode: 'coach',
  message: 'Can you review my draft?',
  history: [],
};

const scorerPayload = (compiledSubmission = submission) => ({
  requestId: 'score-request-1',
  lessonId: 'week-1-day-1',
  submission: compiledSubmission,
  rubric,
  evidence: {
    hintCount: 1,
    timeSpentSeconds: 900,
    toolChecks: [],
  },
});

const usageTotals = (
  overrides: Partial<{
    requests: number;
    requestsThisMinute: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
    tokenCountsEstimated: boolean;
  }> = {},
) => ({
  requests: 0,
  requestsThisMinute: 0,
  inputTokens: 0,
  outputTokens: 0,
  estimatedCostUsd: 0,
  tokenCountsEstimated: false,
  ...overrides,
});

describe('shared contracts', () => {
  it('rejects stale version-3 IPC requests after the contract bump', () => {
    expect(() => validateIpcRequest('settings:get', { schemaVersion: 3, payload: {} })).toThrow();
    expect(() =>
      validateIpcRequest('lesson-state:get', {
        schemaVersion: 3,
        payload: { lessonId: 'week-1-day-1' },
      }),
    ).toThrow();
  });

  it('validates update check and open-url IPC request and response contracts', () => {
    const request = validateIpcRequest('updates:check', envelope({}));
    expect(
      validateIpcResponse('updates:check', request, {
        ...envelope({
          status: 'update_available',
          currentVersion: '1.0.0',
          latestVersion: '1.1.0',
          releaseName: 'Vibely 1.1',
          publishedAt: '2026-11-30T12:00:00Z',
          releaseUrl: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/tag/v1.1.0',
          downloadUrl:
            'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/v1.1.0/Vibely-Setup-1.1.0-x64.exe',
          summary: [{ title: 'New', items: ['A new shelf.'] }],
        }),
      }).payload.status,
    ).toBe('update_available');
    expect(() =>
      validateIpcResponse('updates:check', request, envelope({ status: 'invented' })),
    ).toThrow('The IPC response failed validation.');

    const openRequest = validateIpcRequest('updates:open-url', {
      ...envelope({ url: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases' }),
    });
    expect(
      validateIpcResponse('updates:open-url', openRequest, envelope({ opened: true })).payload
        .opened,
    ).toBe(true);
    expect(() => validateIpcRequest('updates:open-url', envelope({ url: '' }))).toThrow();
  });

  it('computes a rubric-weighted score and applies the 70-point pass threshold', () => {
    const pass = computeScore(makeModelOutput([70, 70, 70, 70]), rubric, submission);
    expect(pass.overallScore).toBe(70);
    expect(pass.verdict).toBe('pass');

    const roundedPass = computeScore(makeModelOutput([69, 70, 69, 70]), rubric, submission);
    expect(roundedPass.overallScore).toBe(70);
    expect(roundedPass.verdict).toBe('pass');

    const revise = computeScore(makeModelOutput([69, 69, 69, 70]), rubric, submission);
    expect(revise.overallScore).toBe(69);
    expect(revise.verdict).toBe('revise');
  });

  it('keeps total and verdict out of model output and requires verbatim bounded evidence', () => {
    const modelOutput = makeModelOutput([80, 80, 80, 80]);
    expect(ModelScoreOutputSchema.safeParse(modelOutput).success).toBe(true);
    expect(
      ModelScoreOutputSchema.safeParse({
        ...modelOutput,
        overallScore: 80,
        verdict: 'pass',
      }).success,
    ).toBe(false);
    expect(
      createModelScoreOutputSchemaForRubric(rubric, submission).safeParse({
        ...modelOutput,
        dimensions: modelOutput.dimensions.map((dimension, index) =>
          index === 0 ? { ...dimension, evidence: 'Invented evidence.' } : dimension,
        ),
      }).success,
    ).toBe(false);
    expect(
      ScoreDimensionSchema.safeParse({
        dimensionId: 'completeness',
        score: 80,
        evidence: 'x'.repeat(MAX_EVIDENCE_LENGTH),
      }).success,
    ).toBe(true);
    expect(
      ScoreDimensionSchema.safeParse({
        dimensionId: 'completeness',
        score: 80,
        evidence: 'x'.repeat(MAX_EVIDENCE_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it('matches evidence with normalized whitespace and quote variants but rejects paraphrases', () => {
    const quotedSubmission = `${submission}\nThe user said "ship it" with care.`;
    const modelOutput = makeModelOutput([80, 80, 80, 80]);
    const normalizedExcerpt = {
      ...modelOutput,
      dimensions: modelOutput.dimensions.map((dimension, index) =>
        index === 0
          ? { ...dimension, evidence: 'The user said “ship   it”\nwith care.' }
          : dimension,
      ),
    };

    expect(
      createModelScoreOutputSchemaForRubric(rubric, quotedSubmission).safeParse(normalizedExcerpt)
        .success,
    ).toBe(true);
    expect(
      createModelScoreOutputSchemaForRubric(rubric, quotedSubmission).safeParse({
        ...normalizedExcerpt,
        dimensions: normalizedExcerpt.dimensions.map((dimension, index) =>
          index === 0 ? { ...dimension, evidence: 'The user shipped it with care.' } : dimension,
        ),
      }).success,
    ).toBe(false);
  });

  it('relaxes feedback minimums at score extremes and requires one next action', () => {
    const lowScore = computeScore(
      makeModelOutput([20, 20, 20, 20], [], ['One gap.']),
      rubric,
      submission,
    );
    expect(lowScore.strengths).toHaveLength(0);
    expect(lowScore.gaps).toHaveLength(1);

    const highScore = computeScore(
      makeModelOutput([95, 95, 95, 95], ['One strength.'], []),
      rubric,
      submission,
    );
    expect(highScore.strengths).toHaveLength(1);
    expect(highScore.gaps).toHaveLength(0);
    expect(typeof highScore.nextAction).toBe('string');
    expect(
      ModelScoreOutputSchema.safeParse({
        ...makeModelOutput([80, 80, 80, 80]),
        nextAction: ['Do one thing.'],
      }).success,
    ).toBe(false);
    expect(
      createScoreSchemaForRubric(rubric).safeParse({
        ...highScore,
        overallScore: 100,
      }).success,
    ).toBe(false);
  });

  it('separates public rubric data from private scoring prompts and examples', () => {
    expect(PublicRubricSchema.safeParse(rubric).success).toBe(true);
    expect(
      PublicRubricSchema.safeParse({
        ...rubric,
        scoringPrompt: 'Private scoring instructions.',
      }).success,
    ).toBe(false);
    expect(
      PrivateRubricDataSchema.safeParse({
        rubricId: 'prd-builder',
        scoringPrompt: 'Use only the rubric dimensions and evidence.',
        anchorExamples: [
          { quality: 'poor', submission: 'An incomplete spec.', expectedScore: 20 },
          { quality: 'average', submission: 'A partial spec.', expectedScore: 55 },
          { quality: 'excellent', submission: 'A complete spec.', expectedScore: 95 },
        ],
      }).success,
    ).toBe(true);
  });

  it('builds a Tutor context from an allowlist and rejects rubric data in Tutor payloads', () => {
    const lessonWithPrivateData = {
      ...baseTutorRequest.lesson,
      rubric,
      privateRubric: { scoringPrompt: 'Never send this to Tutor.' },
    };
    const context = buildTutorLessonContext(lessonWithPrivateData);
    expect(context).not.toHaveProperty('rubric');
    expect(context).not.toHaveProperty('privateRubric');

    const request = envelope({ ...baseTutorRequest, lesson: context });
    expect(IpcContracts['tutor:send'].request.safeParse(request).success).toBe(true);
    expect(
      IpcContracts['tutor:send'].request.safeParse({
        ...request,
        payload: { ...request.payload, rubric },
      }).success,
    ).toBe(false);
  });

  it('allows bounded image attachments only on Tutor requests and versions stream events', () => {
    expect(
      TutorSendRequestSchema.safeParse({
        ...baseTutorRequest,
        images: [{ mimeType: 'image/png', dataBase64: 'aGVsbG8=' }],
      }).success,
    ).toBe(true);
    expect(
      TutorSendRequestSchema.safeParse({
        ...baseTutorRequest,
        images: [{ mimeType: 'image/gif', dataBase64: 'aGVsbG8=' }],
      }).success,
    ).toBe(false);
    expect(
      TutorSendRequestSchema.safeParse({
        ...baseTutorRequest,
        images: Array.from({ length: MAX_TUTOR_IMAGES + 1 }, () => ({
          mimeType: 'image/png',
          dataBase64: 'aGVsbG8=',
        })),
      }).success,
    ).toBe(false);

    const tooLargeImage = 'A'.repeat(MAX_TUTOR_IMAGE_BYTES * 2);
    expect(
      TutorSendRequestSchema.safeParse({
        ...baseTutorRequest,
        images: [{ mimeType: 'image/png', dataBase64: tooLargeImage }],
      }).success,
    ).toBe(false);

    const overTotalCap = 'A'.repeat(2_097_156);
    expect(
      TutorSendRequestSchema.safeParse({
        ...baseTutorRequest,
        images: Array.from({ length: MAX_TUTOR_IMAGES }, () => ({
          mimeType: 'image/webp',
          dataBase64: overTotalCap,
        })),
      }).success,
    ).toBe(false);
    expect(MAX_TUTOR_TOTAL_IMAGE_BYTES).toBe(6 * 1024 * 1024);
    const streamEvents = [
      { type: 'chunk', requestId: 'tutor-request-1', chunk: 'Hello' },
      {
        type: 'done',
        requestId: 'tutor-request-1',
        message: {
          id: 'assistant-message-1',
          role: 'assistant',
          mode: 'coach',
          content: 'Done.',
          createdAt: '2026-11-13T10:00:00.000Z',
        },
      },
      { type: 'error', requestId: 'tutor-request-1', error: createSafeAiError('offline') },
      { type: 'cancel', requestId: 'tutor-request-1' },
    ];
    for (const event of streamEvents) {
      expect(TutorStreamEventSchema.safeParse(event).success).toBe(true);
      expect(IpcEventSchemas['tutor:stream'].safeParse(envelope(event)).success).toBe(true);
      expect(
        IpcEventSchemas['tutor:stream'].safeParse(envelope({ ...event, requestId: undefined }))
          .success,
      ).toBe(false);
    }
  });

  it('keeps usage counters and caps separate for Tutor and Scorer roles', () => {
    const limits = {
      tutor: { dailyRequestCap: 1, dailyTokenCap: 100, perMinuteRequestLimit: 1 },
      scorer: { dailyRequestCap: 5, dailyTokenCap: 1_000, perMinuteRequestLimit: 2 },
    };
    const tutorTotals = usageTotals({ requests: 1, requestsThisMinute: 1 });
    const scorerTotals = usageTotals({ requests: 0, requestsThisMinute: 0 });

    expect(isUsageLimitReached('tutor', tutorTotals, limits)).toBe(true);
    expect(isUsageLimitReached('scorer', scorerTotals, limits)).toBe(false);
    expect(isUsageLimitReached('scorer', usageTotals({ requestsThisMinute: 2 }), limits)).toBe(
      true,
    );
    expect(DEFAULT_USAGE_LIMITS.tutor).toEqual(DEFAULT_USAGE_LIMITS.scorer);
    expect(IpcContracts['settings:update'].request.safeParse(envelope({})).success).toBe(false);
    expect(
      IpcContracts['settings:update'].request.safeParse(
        envelope({ usageLimits: { scorer: { dailyRequestCap: null } } }),
      ).success,
    ).toBe(true);

    const meter = {
      date: '2026-11-13',
      byRole: {
        tutor: usageTotals({
          requests: 2,
          requestsThisMinute: 1,
          inputTokens: 100,
          outputTokens: 60,
          estimatedCostUsd: 0.04,
          tokenCountsEstimated: true,
        }),
        scorer: usageTotals({
          requests: 1,
          requestsThisMinute: 1,
          inputTokens: 80,
          outputTokens: 20,
          estimatedCostUsd: 0.02,
        }),
      },
      total: usageTotals({
        requests: 3,
        requestsThisMinute: 2,
        inputTokens: 180,
        outputTokens: 80,
        estimatedCostUsd: 0.06,
        tokenCountsEstimated: true,
      }),
      limits,
    };
    expect(UsageMeterSchema.safeParse(meter).success).toBe(true);
    expect(
      UsageMeterSchema.safeParse({
        ...meter,
        total: { ...meter.total, requests: 2 },
      }).success,
    ).toBe(false);
  });

  it('defines versioned backup IPC with fixed statuses and a 50 MiB import cap', () => {
    expect(MAX_BACKUP_FILE_BYTES).toBe(50 * 1024 * 1024);
    const exportRequest = validateIpcRequest('settings:export', envelope({}));
    const importRequest = validateIpcRequest('settings:import', envelope({}));

    expect(
      validateIpcResponse('settings:export', exportRequest, envelope({ status: 'exported' }))
        .payload.status,
    ).toBe('exported');
    expect(
      validateIpcResponse('settings:import', importRequest, envelope({ status: 'too_large' }))
        .payload.status,
    ).toBe('too_large');
    expect(
      IpcContracts['settings:export']
        .response()
        .safeParse(envelope({ status: 'exported', path: 'C:\\private\\backup.json' })).success,
    ).toBe(false);
  });

  it('accepts a realistic eight-output compiled Week 4 Spec Pack within the Scorer cap', () => {
    const specPack = Array.from(
      { length: 8 },
      (_, index) => `Tool output ${index + 1}\n${'x'.repeat(32_000)}`,
    ).join('\n\n');
    expect(specPack.length).toBeLessThan(MAX_SCORER_SUBMISSION_CHARS);
    expect(
      IpcContracts['scorer:submit'].request.safeParse(envelope(scorerPayload(specPack))).success,
    ).toBe(true);
    expect(
      IpcContracts['scorer:submit'].request.safeParse(
        envelope(scorerPayload('x'.repeat(MAX_SCORER_SUBMISSION_CHARS + 1))),
      ).success,
    ).toBe(false);
  });

  it('rejects Tutor history in Scorer submissions and private rubric fields in public IPC data', () => {
    expect(
      IpcContracts['scorer:submit'].request.safeParse(envelope({ ...scorerPayload(), history: [] }))
        .success,
    ).toBe(false);
    expect(
      IpcContracts['scorer:submit'].request.safeParse(
        envelope({
          ...scorerPayload(),
          rubric: { ...rubric, scoringPrompt: 'Private.' },
        }),
      ).success,
    ).toBe(false);
  });

  it('trims keys, warns on unknown prefixes, and exposes only the last four characters', () => {
    const expectedPrefixKey = `  ${API_KEY_EXPECTED_PREFIX}public-testkey  `;
    expect(KeySetRequestSchema.parse({ role: 'tutor', key: expectedPrefixKey }).key).toBe(
      `${API_KEY_EXPECTED_PREFIX}public-testkey`,
    );
    const knownPrefix = createMaskedKey('tutor', expectedPrefixKey);
    expect(knownPrefix.lastFour).toBe('tkey');
    expect(knownPrefix.prefixWarning).toBeNull();
    expect(JSON.stringify(knownPrefix)).not.toContain(expectedPrefixKey.trim());

    const unknownPrefix = createMaskedKey('scorer', 'test-key-1234');
    expect(unknownPrefix.prefixWarning).toBe('unrecognized_prefix');
    expect(unknownPrefix.lastFour).toBe('1234');
    expect(KeySetRequestSchema.safeParse({ role: 'tutor', key: 'test key value' }).success).toBe(
      false,
    );
    expect(() =>
      validateIpcRequest('keys:set', envelope({ role: 'tutor', key: 'test key value' })),
    ).toThrow('The API key request is invalid.');
    expect(KeySetRequestSchema.safeParse({ role: 'tutor', key: `x`.repeat(4_097) }).success).toBe(
      false,
    );
    const keyRequest = validateIpcRequest(
      'keys:set',
      envelope({ role: 'tutor', key: 'test-key-1234' }),
    );
    expect(
      IpcContracts['keys:set']
        .response()
        .safeParse(envelope({ ...unknownPrefix, key: 'test-key-1234' })).success,
    ).toBe(false);
    expect(() =>
      validateIpcResponse(
        'keys:set',
        keyRequest,
        envelope({ ...unknownPrefix, key: 'test-key-1234' }),
      ),
    ).toThrow('The key operation response was invalid.');
    expect(
      SafeAiErrorSchema.safeParse({
        code: 'provider_error',
        message: 'test-key-1234',
      }).success,
    ).toBe(false);
  });

  it('versions IPC envelopes and validates both request and response directions', () => {
    const request = validateIpcRequest('app:get-version', envelope({}));
    expect(validateIpcResponse('app:get-version', request, envelope({ version: '0.1.0' }))).toEqual(
      envelope({ version: '0.1.0' }),
    );
    expect(() =>
      validateIpcRequest('app:get-version', { schemaVersion: 1, payload: {} }),
    ).toThrow();
    expect(() =>
      validateIpcResponse('app:get-version', request, envelope({ version: '0.1.0', key: 'x' })),
    ).toThrow();
    expect(createIpcEnvelopeSchema(PublicRubricSchema).safeParse(envelope(rubric)).success).toBe(
      true,
    );
  });

  it('binds Scorer response integrity to the versioned request rubric', () => {
    const request = validateIpcRequest('scorer:submit', envelope(scorerPayload()));
    const score = computeScore(makeModelOutput([70, 70, 70, 70]), rubric, submission);
    const response = envelope({ status: 'scored', requestId: request.payload.requestId, score });

    expect(validateIpcResponse('scorer:submit', request, response)).toEqual(response);
    expect(() =>
      validateIpcResponse('scorer:submit', request, {
        ...response,
        payload: {
          ...response.payload,
          score: {
            ...score,
            overallScore: 99,
          },
        },
      }),
    ).toThrow();
    expect(
      IpcContracts['scorer:submit'].request.safeParse(envelope({ ...scorerPayload(), images: [] }))
        .success,
    ).toBe(false);
  });

  it('validates rubric weights, stable lesson metadata, and key-test error mapping', () => {
    expect(PublicRubricSchema.safeParse(rubric).success).toBe(true);
    expect(
      PublicRubricSchema.safeParse({
        ...rubric,
        dimensions: rubric.dimensions.map((dimension, index) => ({
          ...dimension,
          weight: index === 0 ? 26 : dimension.weight,
        })),
      }).success,
    ).toBe(false);
    expect(
      LessonSchema.safeParse({
        id: 'week-1-day-1',
        week: 1,
        day: 1,
        title: 'Think like a builder',
        estimatedMinutes: 30,
        learningObjectives: ['Write a specific outcome.'],
        tool: baseTutorRequest.lesson.tool,
        rubric,
      }).success,
    ).toBe(true);
    const keyTestRequest = validateIpcRequest('keys:test', envelope({ role: 'tutor' }));
    const keyTestFailure = envelope({
      status: 'invalid_key',
      role: 'tutor',
      error: { code: 'offline', message: 'A key-bearing error is not allowed.' },
    });
    expect(IpcContracts['keys:test'].response().safeParse(keyTestFailure).success).toBe(false);
    expect(() => validateIpcResponse('keys:test', keyTestRequest, keyTestFailure)).toThrow(
      'The key operation response was invalid.',
    );
    const usageLimitedKeyTest = envelope({
      status: 'usage_limit_reached',
      role: 'tutor',
      error: createSafeAiError('usage_limit_reached'),
    });
    expect(
      validateIpcResponse('keys:test', keyTestRequest, usageLimitedKeyTest).payload.status,
    ).toBe('usage_limit_reached');
    const diagnosedKeyTest = envelope({
      status: 'provider_error',
      role: 'tutor',
      error: createSafeAiError('provider_error'),
      diagnosticCode: 'missing_content',
    });
    expect(
      validateIpcResponse('keys:test', keyTestRequest, diagnosedKeyTest).payload,
    ).toMatchObject({ status: 'provider_error', diagnosticCode: 'missing_content' });
    expect(
      IpcContracts['keys:test'].response().safeParse({
        ...diagnosedKeyTest,
        payload: { ...diagnosedKeyTest.payload, diagnosticCode: 'provider said secret' },
      }).success,
    ).toBe(false);
    expect(
      IpcContracts['keys:test'].request.safeParse({
        schemaVersion: 1,
        payload: { role: 'tutor' },
      }).success,
    ).toBe(false);
  });

  it('exposes strict source-backed lesson catalog and lookup IPC contracts', () => {
    const listRequest = validateIpcRequest('lessons:list', envelope({}));
    expect(validateIpcResponse('lessons:list', listRequest, envelope({ lessons: [] }))).toEqual(
      envelope({ lessons: [] }),
    );
    expect(() => validateIpcRequest('lessons:list', envelope({ unexpected: true }))).toThrow();
    expect(() =>
      validateIpcResponse('lessons:list', listRequest, envelope({ lessons: [], unexpected: true })),
    ).toThrow();

    const getRequest = validateIpcRequest('lessons:get', envelope({ lessonId: 'week-1-day-7' }));
    expect(validateIpcResponse('lessons:get', getRequest, envelope({ lesson: null }))).toEqual(
      envelope({ lesson: null }),
    );
    expect(() =>
      validateIpcRequest('lessons:get', envelope({ lessonId: 'Week 1 Day 7' })),
    ).toThrow();
    expect(() =>
      validateIpcResponse('lessons:list', listRequest, envelope({ lessons: [{ id: 'bad' }] })),
    ).toThrow();
    expect(() =>
      validateIpcResponse('lessons:get', getRequest, envelope({ lesson: { id: 'bad' } })),
    ).toThrow();
    expect(() =>
      validateIpcResponse('lessons:get', getRequest, envelope({ lesson: null, unexpected: true })),
    ).toThrow();
  });

  it('validates lesson-state and immutable-checkpoint IPC envelopes', () => {
    const state = {
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson',
      activeSectionId: 'section-1',
      completedSectionIds: ['section-1'],
    };
    const saveRequest = validateIpcRequest(
      'lesson-state:save',
      envelope({ lessonId: 'week-1-day-1', state }),
    );
    const updatedAt = '2026-11-16T12:00:00.000Z';

    expect(
      validateIpcResponse('lesson-state:save', saveRequest, envelope({ updatedAt })).payload
        .updatedAt,
    ).toBe(updatedAt);
    expect(() =>
      validateIpcRequest('lesson-state:save', envelope({ lessonId: 'week-1-day-2', state })),
    ).toThrow();

    const getRequest = validateIpcRequest(
      'lesson-state:get',
      envelope({ lessonId: 'week-1-day-1' }),
    );
    expect(
      validateIpcResponse(
        'lesson-state:get',
        getRequest,
        envelope({ state, checkpointCount: 0, updatedAt: null }),
      ).payload.state,
    ).toEqual(state);

    const checkpointRequest = validateIpcRequest(
      'lesson-checkpoint:create',
      envelope({ lessonId: 'week-1-day-1', state }),
    );
    expect(
      validateIpcResponse(
        'lesson-checkpoint:create',
        checkpointRequest,
        envelope({ sequence: 1, createdAt: updatedAt }),
      ).payload.sequence,
    ).toBe(1);
    expect(() =>
      validateIpcResponse(
        'lesson-checkpoint:create',
        checkpointRequest,
        envelope({ sequence: 0, createdAt: updatedAt }),
      ),
    ).toThrow();
  });

  it('validates lesson score summary IPC envelopes', () => {
    const request = validateIpcRequest('lesson-score:get', envelope({ lessonId: 'week-1-day-1' }));
    const summary = {
      lessonId: 'week-1-day-1',
      bestScore: 80,
      passed: true,
      attempts: 2,
      lastSubmittedAt: '2026-11-16T12:00:00.000Z',
    };

    expect(
      validateIpcResponse(
        'lesson-score:get',
        request,
        envelope({ summary, latest: null, attempts: [] }),
      ).payload.summary,
    ).toEqual(summary);
    expect(() =>
      validateIpcResponse(
        'lesson-score:get',
        request,
        envelope({ summary: { ...summary, bestScore: 101 }, latest: null, attempts: [] }),
      ),
    ).toThrow();
    expect(() =>
      validateIpcRequest('lesson-score:get', envelope({ lessonId: 'Week One' })),
    ).toThrow();
  });

  it('validates the lesson score list envelopes', () => {
    const listRequest = validateIpcRequest('lesson-scores:list', envelope({}));
    const summary = {
      lessonId: 'week-1-day-1',
      bestScore: 80,
      passed: true,
      attempts: 2,
      lastSubmittedAt: '2026-11-16T12:00:00.000Z',
    };

    expect(
      validateIpcResponse('lesson-scores:list', listRequest, envelope({ summaries: [summary] }))
        .payload.summaries,
    ).toEqual([summary]);
    expect(
      validateIpcResponse('lesson-scores:list', listRequest, envelope({ summaries: [] })).payload
        .summaries,
    ).toEqual([]);
    expect(() =>
      validateIpcResponse(
        'lesson-scores:list',
        listRequest,
        envelope({ summaries: [{ ...summary, lessonId: 'Week One' }] }),
      ),
    ).toThrow();
  });
});
