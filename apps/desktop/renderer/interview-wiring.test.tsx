// @vitest-environment jsdom
// The Review and validation area wires the existing gates into its four tools, unchanged:
// Tutor pass → client opens → client pass → summary → review → "Complete project review".
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SPEC_PACK_ARTIFACTS,
  SpecPackContentSchema,
  type PublicRubric,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { PhaseThreeInterviewTools } from './PhaseThreeTools.js';
import {
  buildInterviewScoreSubmission,
  CLIENT_INTERVIEW_RUBRIC,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';

afterEach(cleanup);

const now = '2026-01-01T00:00:00.000Z';
const message = (
  id: string,
  role: TutorMessage['role'],
  mode: TutorMessage['mode'],
  content: string,
): TutorMessage => ({ id, role, mode, content, createdAt: now });

const tutorChat = [
  message('t1', 'assistant', 'interviewer', 'Who is your first user?'),
  message('t2', 'user', 'interviewer', 'An apartment gardener.'),
  message('t3', 'assistant', 'interviewer', 'What task is hard?'),
];
const clientChat = [
  message('c1', 'user', 'interviewee', 'What do you need?'),
  message('c2', 'assistant', 'interviewee', 'Help remembering watering days.'),
];
const passing = (rubric: PublicRubric) =>
  JSON.stringify({
    status: 'scored',
    requestId: 'fake-score',
    score: {
      overallScore: 80,
      dimensions: rubric.dimensions.map((dimension) => ({
        dimensionId: dimension.id,
        score: 80,
        evidence: 'gardener',
      })),
      strengths: ['Clear.'],
      gaps: ['One gap.'],
      nextAction: 'Carry on.',
      verdict: 'pass',
    },
  });

/** Every gate met; `drop` removes one session field to break one gate. */
const contentWith = (drop?: [tool: string, field: string]) => {
  const sessions: Record<string, Record<string, string>> = {
    'tutor-interview': {
      conversation: JSON.stringify(tutorChat),
      scoreSubmission: buildInterviewScoreSubmission(tutorChat, 'interviewer'),
      scoreResponse: passing(TUTOR_INTERVIEW_RUBRIC),
    },
    'client-interview': {
      profile: 'Apartment gardener',
      conversation: JSON.stringify(clientChat),
      scoreSubmission: buildInterviewScoreSubmission(
        clientChat,
        'interviewee',
        'Apartment gardener',
      ),
      scoreResponse: passing(CLIENT_INTERVIEW_RUBRIC),
    },
    'final-spec-summary': {
      conversation: JSON.stringify([message('s1', 'assistant', 'critic', 'AI summary.')]),
    },
    'spec-pack-review': {
      conversation: JSON.stringify([message('r1', 'assistant', 'critic', 'Review found gaps.')]),
    },
  };
  if (drop) delete sessions[drop[0]]![drop[1]];
  return SpecPackContentSchema.parse({
    projectName: 'Focus Garden',
    toolSessions: sessions,
    outputs: Object.fromEntries(SPEC_PACK_ARTIFACTS.map(({ id }) => [id, 'Draft complete.'])),
  });
};

const tutor = {
  sendTutorMessage: vi.fn(),
  cancelTutorRequest: vi.fn(),
  onTutorStream: vi.fn(() => () => undefined),
} as unknown as TutorTestApi;

const renderArea = (content: ReturnType<typeof contentWith>, readyToPass = true) =>
  render(
    <PhaseThreeInterviewTools
      content={content}
      onChangeToolField={vi.fn()}
      onChangeOutput={vi.fn()}
      onChangeProjectName={vi.fn()}
      onExport={vi.fn()}
      onPass={vi.fn()}
      readyToPass={readyToPass}
      tutorApi={tutor}
      scorerApi={{} as ScorerTestApi}
    />,
  );

const summaryOpen = () =>
  !screen.getByRole('textbox', { name: 'Your final spec summary' }).matches(':disabled');
const clientOpen = () =>
  !screen
    .getByRole('textbox', { name: 'Client profile for interview simulation' })
    .matches(':disabled');
const reviewOpen = () => {
  const review = within(screen.getByRole('region', { name: 'Project readiness review' }));
  fireEvent.click(
    within(review.getByRole('list', { name: 'Review stages' })).getByRole('button', {
      name: /Finish/,
    }),
  );
  return !(review.getByRole('button', { name: 'Complete project review' }) as HTMLButtonElement)
    .disabled;
};

describe('Review and validation gates', () => {
  it('opens every step when every gate is met', () => {
    renderArea(contentWith());
    expect(clientOpen()).toBe(true);
    expect(summaryOpen()).toBe(true);
    expect(reviewOpen()).toBe(true);
  });

  it('keeps the client interview closed until the Tutor interview passes', () => {
    renderArea(contentWith(['tutor-interview', 'scoreResponse']));
    expect(clientOpen()).toBe(false);
  });

  it('keeps the summary closed until the client interview passes', () => {
    renderArea(contentWith(['client-interview', 'scoreResponse']));
    expect(clientOpen()).toBe(true);
    expect(summaryOpen()).toBe(false);
  });

  it('keeps the review closed without an AI summary', () => {
    renderArea(contentWith(['final-spec-summary', 'conversation']));
    expect(reviewOpen()).toBe(false);
  });

  it('keeps the review closed while changes are unsaved', () => {
    renderArea(contentWith(), false);
    expect(reviewOpen()).toBe(false);
  });
});
