// @vitest-environment jsdom
// Every Spec Pack lab: a valid definition, a full round with the AI, and the offline path.
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  PublicRubricSchema,
  SPEC_PACK_TOOLS,
  SpecPackContentSchema,
  type SpecPackContent,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { SPEC_PACK_LABS, readLabAttempts, type SpecPackLab } from './spec-pack-labs.js';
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

const fakeTutor = () => {
  const listeners = new Set<(event: { payload: TutorStreamEvent }) => void>();
  const api = {
    sendTutorMessage: vi.fn(async (request: { payload: { requestId: string } }) => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId, accepted: true },
    })),
    cancelTutorRequest: vi.fn(),
    onTutorStream: vi.fn((listener: (event: { payload: TutorStreamEvent }) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }),
  };
  const reply = (content: string) => {
    const { requestId } = api.sendTutorMessage.mock.calls.at(-1)![0].payload;
    act(() =>
      listeners.forEach((listener) =>
        listener({
          payload: {
            type: 'done',
            requestId,
            message: {
              id: `${requestId}:assistant`,
              role: 'assistant',
              mode: 'coach',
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

const fakeScorer = (lab: SpecPackLab) => ({
  submitForScore: vi.fn(async (request: { payload: { requestId: string } }) => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      status: 'scored',
      requestId: request.payload.requestId,
      score: {
        overallScore: 75,
        dimensions: lab.rubric.dimensions.map((dimension) => ({
          dimensionId: dimension.id,
          score: 75,
          evidence: 'practice',
        })),
        strengths: ['Clear.'],
        gaps: ['One item missed.'],
        nextAction: 'Look again at the last part.',
        verdict: 'pass',
      },
    },
  })),
});

let latest: SpecPackContent = empty;

const Harness = ({
  lab,
  tutor,
  scorer,
}: {
  lab: SpecPackLab;
  tutor: TutorTestApi;
  scorer: ScorerTestApi;
}) => {
  const [content, setContent] = useState(empty);
  latest = content;
  return (
    <SpecPackLabPage
      lab={lab}
      content={content}
      tutorApi={tutor}
      scorerApi={scorer}
      onChangeToolField={(toolId, field, value) =>
        setContent((current) => ({
          ...current,
          toolSessions: {
            ...current.toolSessions,
            [toolId]: { ...(current.toolSessions[toolId] ?? {}), [field]: value },
          },
        }))
      }
      onChangeOutput={(output, value) =>
        setContent((current) => ({ ...current, outputs: { ...current.outputs, [output]: value } }))
      }
      areaLabel="Work area"
      lessonTitle="Lesson"
      onBackToArea={vi.fn()}
      onOpenTeachingLesson={vi.fn()}
      onReturnToLesson={vi.fn()}
    />
  );
};

const sendTo = (label: string, text: string) => {
  const box = screen.getByRole('textbox', { name: `Message: ${label}` });
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

/** A practice lab takes answers in the Guide chat; a project builder takes its document. */
const doTheWork = (lab: SpecPackLab) => {
  if (lab.output) {
    fireEvent.change(screen.getByRole('textbox', { name: lab.turn.heading }), {
      target: { value: 'My draft.' },
    });
  } else {
    sendTo('Guide conversation', 'My answer.');
  }
};

afterEach(cleanup);

describe.each(SPEC_PACK_LABS.map((lab) => [lab.toolId, lab] as const))('lab %s', (toolId, lab) => {
  it('has a complete definition and a valid rubric', () => {
    expect(SPEC_PACK_TOOLS.some(({ id }) => id === toolId)).toBe(true);
    expect(PublicRubricSchema.safeParse(lab.rubric).success).toBe(true);
    expect(lab.rubric.id).toBe(`lab-${toolId}`);
    expect(lab.brief.what && lab.brief.why).toBeTruthy();
    expect(lab.brief.good.length).toBeGreaterThanOrEqual(3);
    expect(lab.chat.starters).toHaveLength(3);
    expect(lab.chat.focus.length).toBeGreaterThan(80);
    expect(lab.chat.offlineExample.trim()).not.toBe('');
    expect(lab.turn.instructions.trim()).not.toBe('');
    if (lab.output) expect(lab.turn.template?.trim()).toBeTruthy();
  });

  it('runs a full round: practice AI, answers to the Guide, a saved score', async () => {
    const tutor = fakeTutor();
    const scorer = fakeScorer(lab);
    render(<Harness lab={lab} tutor={tutor.api} scorer={scorer as never} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));
    const practice = within(screen.getByRole('log', { name: 'Practice conversation' }));
    fireEvent.click(practice.getByRole('button', { name: lab.chat.starters[0]! }));
    const sent = tutor.api.sendTutorMessage.mock.calls[0]![0].payload as Record<string, unknown>;
    expect(sent.mode).toBe(lab.chat.mode);
    expect(sent.workInProgress).toBe(lab.chat.focus);
    tutor.reply('Practice material for the exercise.');

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    doTheWork(lab);
    if (!lab.output) {
      expect(
        (tutor.api.sendTutorMessage.mock.calls[1]![0].payload as unknown as { mode: string }).mode,
      ).toBe('coach');
    } else {
      expect(latest.outputs[lab.output]).toBe('My draft.');
    }
    fireEvent.click(
      screen.getByRole('button', { name: lab.output ? 'Score my draft' : 'Score my answers' }),
    );
    await screen.findByRole('region', { name: 'Review and score' });
    const scored = scorer.submitForScore.mock.calls[0]![0].payload as unknown as {
      rubric: { id: string };
      submission: string;
    };
    expect(scored.rubric.id).toBe(lab.rubric.id);
    expect(scored.submission).toContain('Practice material for the exercise.');
    expect(readLabAttempts(latest.toolSessions[toolId]).map((a) => a.score)).toEqual([75]);
  });

  it('works offline with its built-in example', async () => {
    const scorer = fakeScorer(lab);
    render(<Harness lab={lab} tutor={fakeTutor().api} scorer={scorer as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start practising' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use the built-in example' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(document.querySelector('.lab-material')?.textContent?.trim()).not.toBe('');
    doTheWork(lab);
    fireEvent.click(
      screen.getByRole('button', { name: lab.output ? 'Score my draft' : 'Score my answers' }),
    );
    await waitFor(() => expect(readLabAttempts(latest.toolSessions[toolId])).toHaveLength(1));
    expect(
      (scorer.submitForScore.mock.calls[0]![0].payload as unknown as { submission: string })
        .submission,
    ).toContain('built-in example');
  });
});
