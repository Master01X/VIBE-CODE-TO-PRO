// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SCORER_DAILY_LIMIT_TOO_SMALL_MESSAGE,
  SCORER_TIMEOUT_MESSAGE,
  SpecPackContentSchema,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import {
  buildInterviewScoreSubmission,
  hasPassingInterviewScore,
  SpecPackInterviewScoring,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import type { ScorerTestApi } from './scorer-test.js';

afterEach(cleanup);

const interview: TutorMessage[] = [
  {
    id: 'setup',
    role: 'user',
    mode: 'interviewer',
    content: 'Start by asking me a question.',
    createdAt: '2026-11-17T10:00:00.000Z',
  },
  {
    id: 'question',
    role: 'assistant',
    mode: 'interviewer',
    content: 'Who is the first target user?',
    createdAt: '2026-11-17T10:00:01.000Z',
  },
  {
    id: 'answer',
    role: 'user',
    mode: 'interviewer',
    content: 'Apartment gardeners with three to ten plants.',
    createdAt: '2026-11-17T10:00:02.000Z',
  },
];

describe('Spec Pack interview scoring', () => {
  it.each([SCORER_TIMEOUT_MESSAGE, SCORER_DAILY_LIMIT_TOO_SMALL_MESSAGE])(
    'shows the specific scorer failure message: %s',
    async (message) => {
      const content = SpecPackContentSchema.parse({
        projectName: 'Focus Garden',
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
      const api: ScorerTestApi = {
        submitForScore: vi.fn(() => Promise.reject(new Error(message))),
      };

      render(
        <SpecPackInterviewScoring
          api={api}
          content={content}
          onChangeToolField={vi.fn()}
          toolId="tutor-interview"
          rubric={TUTOR_INTERVIEW_RUBRIC}
          mode="interviewer"
          submission="A complete interview transcript."
          canScore
          disabledReason=""
          submitLabel="Score interview"
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Score interview' }));

      expect((await screen.findByRole('alert')).textContent).toBe(message);
    },
  );

  it('distinguishes the interview setup from the learner’s scored answers', () => {
    const submission = buildInterviewScoreSubmission(interview, 'interviewer');

    expect(submission).toContain('Interview setup: Start by asking me a question.');
    expect(submission).toContain('AI: Who is the first target user?');
    expect(submission).toContain('Learner: Apartment gardeners with three to ten plants.');
  });

  it('unlocks progression only for a passing score on the current transcript', () => {
    const submission = buildInterviewScoreSubmission(interview, 'interviewer');
    const session = {
      scoreSubmission: submission,
      scoreResponse: JSON.stringify({
        status: 'scored',
        requestId: 'score-1',
        score: {
          overallScore: 80,
          dimensions: TUTOR_INTERVIEW_RUBRIC.dimensions.map((dimension) => ({
            dimensionId: dimension.id,
            score: 80,
            evidence: 'Apartment gardeners with three to ten plants.',
          })),
          strengths: ['The audience is specific.'],
          gaps: ['A success measure is still needed.'],
          nextAction: 'Clarify the success measure.',
          verdict: 'pass',
        },
      }),
    };

    expect(hasPassingInterviewScore(session, TUTOR_INTERVIEW_RUBRIC, submission)).toBe(true);
    expect(
      hasPassingInterviewScore(session, TUTOR_INTERVIEW_RUBRIC, `${submission}\n\nCorrection`),
    ).toBe(false);
  });
});
