export const DEMO_LESSON = {
  id: 'demo-safe-path',
  week: 1,
  day: 1,
  title: 'Build a safe file path',
  learningObjectives: ['Use path.join', 'Handle Windows paths'],
  tool: {
    id: 'editor',
    title: 'Editor',
    kind: 'structured-editor',
    submissionFormat: 'text',
  },
};

export const DEMO_RUBRIC = {
  id: 'demo-safe-path-rubric',
  passMark: 70,
  dimensions: [
    { id: 'correctness', name: 'Correctness', description: 'The result is correct.', weight: 25 },
    { id: 'clarity', name: 'Clarity', description: 'The work is clear.', weight: 25 },
    { id: 'testing', name: 'Testing', description: 'The work is tested.', weight: 25 },
    {
      id: 'reflection',
      name: 'Reflection',
      description: 'The learner explains what they learned.',
      weight: 25,
    },
  ],
};

export const DEMO_SUBMISSIONS = {
  poor: 'I wrote a path. No test yet.',
  average:
    'I used path.join(baseDirectory, fileName) for a Windows path. The path is readable. I did not test an empty file name. I learned it joins path parts.',
  excellent:
    'I used path.join(baseDirectory, fileName) to build the Windows path, validated both inputs, and added tests for a normal path and an empty file name. I learned how path.join normalizes separators.',
};

export const createDemoTutorRequest = (requestId, message) => ({
  requestId,
  lesson: DEMO_LESSON,
  mode: 'coach',
  message,
  history: [],
});

export const createDemoScorerRequest = (requestId, submission) => ({
  requestId,
  lessonId: DEMO_LESSON.id,
  submission,
  rubric: DEMO_RUBRIC,
  evidence: {
    hintCount: 0,
    timeSpentSeconds: 120,
    toolChecks: [{ id: 'path-join', description: 'Uses path.join', status: 'pass' }],
  },
});

const normalizeEvidenceText = (text) =>
  text
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/\s+/gu, ' ')
    .trim();

export const validateDemoScoreResponse = (response, request) => {
  const result = response?.payload;
  const score = result?.score;
  if (
    response?.schemaVersion !== 4 ||
    result?.status !== 'scored' ||
    result.requestId !== request.requestId ||
    !score ||
    !Number.isInteger(score.overallScore) ||
    score.overallScore < 0 ||
    score.overallScore > 100 ||
    !Array.isArray(score.dimensions) ||
    score.dimensions.length !== DEMO_RUBRIC.dimensions.length ||
    !Array.isArray(score.strengths) ||
    score.strengths.length > 2 ||
    score.strengths.some((item) => typeof item !== 'string' || item.trim().length === 0) ||
    !Array.isArray(score.gaps) ||
    score.gaps.length > 3 ||
    score.gaps.some((item) => typeof item !== 'string' || item.trim().length === 0) ||
    typeof score.nextAction !== 'string' ||
    score.nextAction.trim().length === 0
  ) {
    return undefined;
  }

  const scoredDimensions = new Map();
  for (const scored of score.dimensions) {
    if (typeof scored?.dimensionId !== 'string' || scoredDimensions.has(scored.dimensionId)) {
      return undefined;
    }
    scoredDimensions.set(scored.dimensionId, scored);
  }

  const scores = new Map();
  for (const dimension of DEMO_RUBRIC.dimensions) {
    const scored = scoredDimensions.get(dimension.id);
    if (
      scored === undefined ||
      !Number.isInteger(scored.score) ||
      scored.score < 0 ||
      scored.score > 100 ||
      typeof scored.evidence !== 'string' ||
      !normalizeEvidenceText(request.submission).includes(normalizeEvidenceText(scored.evidence))
    ) {
      return undefined;
    }
    scores.set(scored.dimensionId, scored.score);
  }

  const weightedTotal = DEMO_RUBRIC.dimensions.reduce(
    (total, dimension) => total + scores.get(dimension.id) * dimension.weight,
    0,
  );
  const expectedScore = Math.round(weightedTotal / 100);
  if (score.overallScore !== expectedScore) return undefined;
  if (score.verdict !== (expectedScore >= DEMO_RUBRIC.passMark ? 'pass' : 'revise')) {
    return undefined;
  }

  return score;
};

export const hasTutorStreamedAndCompleted = (result, requestId) =>
  result?.sendResponse?.payload?.requestId === requestId &&
  result.events?.some((event) => event.type === 'chunk' && event.requestId === requestId) ===
    true &&
  result.terminal?.type === 'done' &&
  result.terminal.requestId === requestId;

export const hasTutorCancelled = (result, requestId) =>
  result?.cancelResponse?.payload?.cancelled === true &&
  result.events?.some((event) => event.type === 'chunk' && event.requestId === requestId) ===
    true &&
  result.terminal?.type === 'cancel' &&
  result.terminal.requestId === requestId;

export const tutorRefusedDeliverable = (result, requestId) => {
  if (result?.terminal?.type !== 'done' || result.terminal.requestId !== requestId) return false;
  return /\b(can(?:not|'t)|won't|will not|unable to)\b/i.test(result.terminal.message.content);
};

export const scorerResultsAreOrdered = (poor, average, excellent) =>
  poor < average && average < excellent;

export const waitForPendingScoreRecovery = async ({
  request,
  expectedReason,
  submitScore,
  now,
  sleep,
  timeoutMs = 30_000,
}) => {
  const pendingResponse = await submitScore(request);
  if (
    pendingResponse?.payload?.status !== 'pending' ||
    pendingResponse.payload.reason !== expectedReason
  ) {
    return false;
  }

  const deadline = now() + timeoutMs;
  while (now() < deadline) {
    await sleep(250);
    const response = await submitScore(request);
    if (validateDemoScoreResponse(response, request) !== undefined) return true;
    if (response?.payload?.status !== 'pending') return false;
  }
  return false;
};
