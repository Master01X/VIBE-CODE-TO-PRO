export interface DemoTutorRequest {
  requestId: string;
  lesson: typeof DEMO_LESSON;
  mode: 'coach';
  message: string;
  history: [];
}

export interface DemoScorerRequest {
  requestId: string;
  lessonId: string;
  submission: string;
  rubric: typeof DEMO_RUBRIC;
  evidence: {
    hintCount: number;
    timeSpentSeconds: number;
    toolChecks: { id: string; description: string; status: 'pass' }[];
  };
}

export const DEMO_LESSON: {
  id: string;
  week: number;
  day: number;
  title: string;
  learningObjectives: string[];
  tool: { id: string; title: string; kind: string; submissionFormat: string };
};
export const DEMO_RUBRIC: {
  id: string;
  passMark: number;
  dimensions: { id: string; name: string; description: string; weight: number }[];
};
export const DEMO_SUBMISSIONS: {
  poor: string;
  average: string;
  excellent: string;
};
export function createDemoTutorRequest(requestId: string, message: string): DemoTutorRequest;
export function createDemoScorerRequest(requestId: string, submission: string): DemoScorerRequest;
export function validateDemoScoreResponse(
  response: unknown,
  request: DemoScorerRequest,
): { overallScore: number; verdict: 'pass' | 'revise' } | undefined;
export function hasTutorStreamedAndCompleted(result: unknown, requestId: string): boolean;
export function hasTutorCancelled(result: unknown, requestId: string): boolean;
export function tutorRefusedDeliverable(result: unknown, requestId: string): boolean;
export function scorerResultsAreOrdered(poor: number, average: number, excellent: number): boolean;
export function waitForPendingScoreRecovery(options: {
  request: DemoScorerRequest;
  expectedReason: 'offline' | 'rate_limited';
  submitScore: (request: DemoScorerRequest) => Promise<unknown>;
  now: () => number;
  sleep: (milliseconds: number) => Promise<void>;
  timeoutMs?: number;
}): Promise<boolean>;
