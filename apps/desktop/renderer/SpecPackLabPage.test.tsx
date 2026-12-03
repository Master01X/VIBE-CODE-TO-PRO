// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
  const listeners = new Set<(event: { payload: TutorStreamEvent }) => void>();
  const api = {
    sendTutorMessage: vi.fn(async (request: { payload: { requestId: string } }) => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId, accepted: true },
    })),
    cancelTutorRequest: vi.fn(),
    onTutorStream: vi.fn((next: (event: { payload: TutorStreamEvent }) => void) => {
      listeners.add(next);
      return () => listeners.delete(next);
    }),
  };
  const reply = (content: string) => {
    const request = api.sendTutorMessage.mock.calls.at(-1)![0].payload as { requestId: string };
    act(() =>
      listeners.forEach((listener) =>
        listener({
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
      ),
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

const typeTo = (label: string, text: string) => {
  const box = screen.getByRole('textbox', { name: `Message: ${label}` });
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

describe('Spec Pack lab', () => {
  it('keeps the practice input while showing the built-in example, and returns to the AI', () => {
    const lab = labFor('assumption-hunter')!;
    const tutor = createTutor();
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{} as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use the built-in example' }));
    expect(latest.toolSessions['assumption-hunter']?.labOffline).toBe('1');

    typeTo('Practice conversation', 'Make a website for my bakery.');
    expect(latest.toolSessions['assumption-hunter']?.labOffline).toBe('');
    expect(tutor.api.sendTutorMessage).toHaveBeenCalledOnce();
  });

  it('practises in the card, takes answers in the Guide chat, then saves a score', async () => {
    const lab = labFor('assumption-hunter')!;
    const tutor = createTutor();
    const submitForScore = scoredBy(lab, 82);
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{ submitForScore } as never} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));
    const practice = within(screen.getByRole('log', { name: 'Practice conversation' }));
    fireEvent.click(practice.getByRole('button', { name: lab.chat.starters[0]! }));
    const sent = tutor.api.sendTutorMessage.mock.calls[0]![0].payload as Record<string, unknown>;
    expect(sent.mode).toBe('careless-assistant');
    expect(sent.workInProgress).toBe(lab.chat.focus);
    expect((sent.lesson as { id: string }).id).toBe('spec-pack-lab-assumption-hunter');
    tutor.reply('Built it in React with local storage and no login.');

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(document.querySelector('.lab-material')?.textContent).toContain('Built it in React');

    typeTo('Guide conversation', 'Stored data in the browser. Ask: where must data live?');
    const guide = tutor.api.sendTutorMessage.mock.calls[1]![0].payload as Record<string, unknown>;
    expect(guide.mode).toBe('coach');
    expect(String(guide.workInProgress)).toContain('Built it in React');
    tutor.reply('Good one. There are at least four more choices.');

    fireEvent.click(screen.getByRole('button', { name: 'Score my answers' }));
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
    expect(document.querySelector('.lesson-player-title')?.textContent).toContain('Best 82');

    fireEvent.click(screen.getByRole('button', { name: 'New round' }));
    expect(latest.toolSessions['assumption-hunter']?.labGuideConversation).toBe('');
  });

  it('lets the learner choose the role of the practice AI', () => {
    const lab = labFor('assumption-hunter')!;
    const tutor = createTutor();
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{} as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));

    fireEvent.click(screen.getByRole('button', { name: 'Careless assistant ▾' }));
    fireEvent.click(screen.getByRole('option', { name: /Literal model/ }));
    expect(screen.getByRole('button', { name: 'Literal model ▾' })).toBeTruthy();

    typeTo('Practice conversation', 'Build me a habit tracker.');
    const sent = tutor.api.sendTutorMessage.mock.calls[0]![0].payload as Record<string, unknown>;
    expect(sent.mode).toBe('literal-model');
    expect(String(sent.workInProgress)).toContain('chose the Literal model role');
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
    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use the built-in example' }));
    expect(screen.getByRole('article', { name: 'Built-in example' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Message: Practice conversation' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(document.querySelector('.lab-material')?.textContent).toContain('fast-date-utils-pro');
    typeTo('Guide conversation', 'fast-date-utils-pro may not exist; check npm.');
    fireEvent.click(screen.getByRole('button', { name: 'Score my answers' }));
    await waitFor(() =>
      expect(readLabAttempts(latest.toolSessions['hallucination-spotter'])).toHaveLength(1),
    );
  });
});
