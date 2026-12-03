// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SpecPackContentSchema,
  type SpecPackContent,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { labFor, readLabAttempts, type SpecPackLab } from './spec-pack-labs.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const empty = SpecPackContentSchema.parse({
  projectName: '',
  toolSessions: {},
  outputs: {
    pipelineSheet: '',
    prd: '',
    storiesAndFlow: '',
    mvpList: '',
    schemaSql: '',
    architecture: '',
    wireframes: '',
    interview: '',
  },
});

const createTutor = () => {
  let listener: ((event: { payload: TutorStreamEvent }) => void) | null = null;
  const api = {
    sendTutorMessage: vi.fn(async (request: { payload: { requestId: string } }) => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId, accepted: true },
    })),
    cancelTutorRequest: vi.fn(),
    onTutorStream: vi.fn((next: typeof listener) => {
      listener = next;
      return () => undefined;
    }),
  };
  const reply = (content: string) => {
    const request = api.sendTutorMessage.mock.calls.at(-1)![0].payload as { requestId: string };
    act(() =>
      listener?.({
        payload: {
          type: 'done',
          requestId: request.requestId,
          message: {
            id: `${request.requestId}:assistant`,
            role: 'assistant',
            mode: 'careless-assistant',
            content,
            createdAt: new Date().toISOString(),
          },
        } as TutorStreamEvent,
      }),
    );
  };
  return { api: api as unknown as TutorTestApi & typeof api, reply };
};

const scoredBy = (lab: SpecPackLab, score: number) =>
  vi.fn(async (request: { payload: { requestId: string } }) => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      status: 'scored',
      requestId: request.payload.requestId,
      score: {
        overallScore: score,
        dimensions: lab.rubric.dimensions.map((dimension) => ({
          dimensionId: dimension.id,
          score,
          evidence: 'local storage',
        })),
        strengths: ['Found the storage choice.'],
        gaps: ['Missed the styling choice.'],
        nextAction: 'Look for choices about how it looks.',
        verdict: score >= 70 ? 'pass' : 'revise',
      },
    },
  }));

let latest: SpecPackContent = empty;

const Harness = ({
  lab,
  tutorApi,
  scorerApi,
}: {
  lab: SpecPackLab;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
}) => {
  const [content, setContent] = useState(empty);
  latest = content;
  return (
    <SpecPackLabPage
      lab={lab}
      content={content}
      tutorApi={tutorApi}
      scorerApi={scorerApi}
      onChangeToolField={(toolId, field, value) =>
        setContent((current) => ({
          ...current,
          toolSessions: {
            ...current.toolSessions,
            [toolId]: { ...(current.toolSessions[toolId] ?? {}), [field]: value },
          },
        }))
      }
      areaLabel="AI foundations"
      lessonTitle="Exercise: The Assumption Hunter"
      onBackToArea={vi.fn()}
      onOpenTeachingLesson={vi.fn()}
      onReturnToLesson={vi.fn()}
    />
  );
};

afterEach(cleanup);

describe('Spec Pack lab', () => {
  it('runs a round: AI practice material, the learner’s turn, then a saved score', async () => {
    const lab = labFor('assumption-hunter')!;
    const tutor = createTutor();
    const submitForScore = scoredBy(lab, 82);
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{ submitForScore } as never} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start practising →' }));
    fireEvent.click(screen.getByRole('button', { name: lab.chat.starters[0]! }));
    const sent = tutor.api.sendTutorMessage.mock.calls[0]![0].payload as Record<string, unknown>;
    expect(sent.mode).toBe('careless-assistant');
    expect(sent.workInProgress).toBe(lab.chat.focus);
    expect((sent.lesson as { id: string }).id).toBe('spec-pack-lab-assumption-hunter');

    tutor.reply('Built it in React with local storage and no login.');
    fireEvent.click(screen.getByRole('button', { name: 'Next: Your turn →' }));
    expect(screen.getByText('Built it in React with local storage and no login.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('List the assumptions'), {
      target: { value: 'Stored data in the browser. Ask: where must data live?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Score my work →' }));

    await screen.findByRole('region', { name: 'Review and score' });
    const scored = submitForScore.mock.calls[0]![0].payload as unknown as {
      submission: string;
      rubric: { id: string };
    };
    expect(scored.rubric.id).toBe('lab-assumption-hunter');
    expect(scored.submission).toContain('AI: Built it in React');
    expect(scored.submission).toContain("Learner's work:\nStored data in the browser.");
    expect(readLabAttempts(latest.toolSessions['assumption-hunter']).map((a) => a.score)).toEqual([
      82,
    ]);
    expect(document.querySelector('.lab-head')?.textContent).toContain('Best 82');

    fireEvent.click(screen.getByRole('button', { name: 'New round →' }));
    expect(screen.getByRole('button', { name: lab.chat.starters[0]! })).toBeTruthy();
  });

  it('works without the AI by using the built-in example', async () => {
    const lab = labFor('hallucination-spotter')!;
    render(
      <Harness
        lab={lab}
        tutorApi={createTutor().api}
        scorerApi={{ submitForScore: scoredBy(lab, 60) } as never}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start practising →' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'No AI right now? Use the built-in example' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next: Your turn →' }));
    expect(screen.getByRole('region', { name: 'Your turn' }).textContent).toContain(
      'fast-date-utils-pro',
    );
    fireEvent.change(screen.getByLabelText('Flag what needs checking'), {
      target: { value: 'fast-date-utils-pro may not exist; check npm.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Score my work →' }));
    await waitFor(() =>
      expect(readLabAttempts(latest.toolSessions['hallucination-spotter'])).toHaveLength(1),
    );
  });
});
