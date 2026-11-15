import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TutorStreamEvent } from '@learn-to-vibe-code/shared';
import { KeyVault } from '../../main/key-vault.js';
import { AiStateStore } from '../../main/ai-state.js';
import { NvidiaAiService } from '../../main/ai-service.js';
import type { AiDiagnosticWriter } from '../../main/ai-diagnostics.js';
import type { FetchLike } from '../../main/nvidia.js';
import { createFakeSafeStorage } from './fake-safe-storage.js';

export const TUTOR_KEY = 'nvapi-TEST-TUTOR';
export const SCORER_KEY = 'nvapi-TEST-SCORER';
export const NOW = Date.UTC(2026, 10, 13, 12, 0, 0);
export const RENDERER_URL = 'file:///app/renderer/index.html';

export interface CapturedRequest {
  readonly url: string;
  readonly headers: Record<string, string>;
  readonly body: Record<string, unknown>;
  readonly signal: AbortSignal | null | undefined;
}

type ResponseFactory = Response | (() => Response | Promise<Response>);

export interface MockFetch {
  readonly fetch: FetchLike;
  readonly calls: CapturedRequest[];
}

export const createMockFetch = (responses: readonly ResponseFactory[]): MockFetch => {
  const queue = [...responses];
  const calls: CapturedRequest[] = [];

  return {
    calls,
    async fetch(url, init): Promise<Response> {
      const headers = (init.headers ?? {}) as Record<string, string>;
      calls.push({
        url,
        headers,
        body: JSON.parse(String(init.body)) as Record<string, unknown>,
        signal: init.signal,
      });

      const next = queue.shift();
      if (next === undefined) throw new Error('Unexpected NVIDIA request in test.');
      return typeof next === 'function' ? next() : next;
    },
  };
};

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

export const httpError = (status: number, body = 'provider failure'): Response =>
  new Response(body, {
    status,
    headers: { 'content-type': 'application/json' },
  });

export const sseJson = (value: unknown): string => `data: ${JSON.stringify(value)}\n\n`;
export const sseText = (value: string): string => `data: ${value}\n\n`;

export const sseResponse = (chunks: readonly string[]): Response => {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
};

export interface ControlledSse {
  readonly response: Response;
  push(chunk: string): void;
  close(): void;
}

export const createControlledSse = (): ControlledSse => {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined;

  const body = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
    },
  });

  return {
    response: new Response(body, {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    }),
    push(chunk) {
      controller?.enqueue(encoder.encode(chunk));
    },
    close() {
      controller?.close();
    },
  };
};

export const completionResponse = (
  content: string,
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number },
): Response =>
  jsonResponse({
    choices: [{ message: { role: 'assistant', content } }],
    ...(usage === undefined ? {} : { usage }),
  });

export const RUBRIC = {
  id: 'rubric-basics',
  passMark: 70 as const,
  dimensions: [
    { id: 'correctness', name: 'Correctness', description: 'The work is correct.', weight: 25 },
    {
      id: 'clarity',
      name: 'Clarity',
      description: 'The work is clear and organized.',
      weight: 25,
    },
    {
      id: 'testing',
      name: 'Testing',
      description: 'The work is verified with tests.',
      weight: 25,
    },
    {
      id: 'reflection',
      name: 'Reflection',
      description: 'The learner explains what they learned.',
      weight: 25,
    },
  ],
};

export const LESSON_CONTEXT = {
  id: 'lesson-1',
  week: 1,
  day: 1,
  title: 'Build a safe file path',
  learningObjectives: ['Use path.join', 'Handle Windows paths'],
  tool: {
    id: 'editor',
    title: 'Editor',
    kind: 'structured-editor' as const,
    submissionFormat: 'text' as const,
  },
};

export const SCORER_SUBMISSION =
  'I used path.join to build the file path and added a test for Windows. I learned why separators differ.';

export const VALID_SCORE_OUTPUT = {
  dimensions: [
    { dimensionId: 'correctness', score: 80, evidence: 'path.join' },
    { dimensionId: 'clarity', score: 80, evidence: 'build the file path' },
    { dimensionId: 'testing', score: 80, evidence: 'added a test' },
    { dimensionId: 'reflection', score: 80, evidence: 'I learned' },
  ],
  strengths: ['Clear use of path.join.'],
  gaps: ['Add a failure-path test.'],
  nextAction: 'Add one failing-input test.',
};

export const tutorRequest = (requestId = 'req-tutor-1') => ({
  requestId,
  lesson: LESSON_CONTEXT,
  mode: 'coach' as const,
  message: 'Help me understand path.join.',
  history: [],
});

export const scorerRequest = (requestId = 'req-scorer-1') => ({
  requestId,
  lessonId: LESSON_CONTEXT.id,
  submission: SCORER_SUBMISSION,
  rubric: RUBRIC,
  evidence: {
    hintCount: 1,
    timeSpentSeconds: 120,
    toolChecks: [{ id: 'windows-path', description: 'Uses path.join', status: 'pass' as const }],
  },
});

export interface AiHarness {
  readonly directory: string;
  readonly clock: { now: number };
  readonly vault: KeyVault;
  readonly state: AiStateStore;
  readonly service: NvidiaAiService;
  readonly mock: MockFetch;
  readonly sleepCalls: number[];
  cleanup(): void;
}

export interface HarnessOptions {
  readonly responses?: readonly ResponseFactory[];
  readonly fetchImpl?: FetchLike;
  readonly now?: number;
  readonly tutorKey?: string | undefined;
  readonly scorerKey?: string | undefined;
  readonly requestTimeoutMs?: number;
  readonly writeAiDiagnostic?: AiDiagnosticWriter;
}

export const createAiHarness = async (options: HarnessOptions = {}): Promise<AiHarness> => {
  const directory = mkdtempSync(join(tmpdir(), 'ltvc-ai-'));
  const clock = { now: options.now ?? NOW };
  const vault = new KeyVault({ directory, safeStorage: createFakeSafeStorage() });
  const state = new AiStateStore({ directory, now: () => clock.now });
  const mock = createMockFetch(options.responses ?? []);
  const sleepCalls: number[] = [];

  if (options.tutorKey !== undefined) await vault.setKey('tutor', options.tutorKey);
  if (options.scorerKey !== undefined) await vault.setKey('scorer', options.scorerKey);

  const service = new NvidiaAiService({
    vault,
    state,
    fetch: options.fetchImpl ?? mock.fetch,
    now: () => clock.now,
    sleep: async (milliseconds) => {
      sleepCalls.push(milliseconds);
    },
    ...(options.requestTimeoutMs === undefined
      ? {}
      : { requestTimeoutMs: options.requestTimeoutMs }),
    ...(options.writeAiDiagnostic === undefined
      ? {}
      : { writeAiDiagnostic: options.writeAiDiagnostic }),
  });

  return {
    directory,
    clock,
    vault,
    state,
    service,
    mock,
    sleepCalls,
    cleanup() {
      service.dispose();
      rmSync(directory, { recursive: true, force: true });
    },
  };
};

export const collectTutorEvents = async (
  harness: AiHarness,
  request: ReturnType<typeof tutorRequest>,
  signal = new AbortController().signal,
): Promise<TutorStreamEvent[]> => {
  const events: TutorStreamEvent[] = [];

  await harness.service.streamTutor(request, (event) => events.push(event), signal);
  return events;
};
