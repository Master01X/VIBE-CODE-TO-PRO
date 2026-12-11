import { PASS_MARK, type PublicRubric } from '@learn-to-vibe-code/shared';

/** The Scorer rubrics of the two interviews: shared by the interview scoring and their labs. */
export const TUTOR_INTERVIEW_RUBRIC = {
  id: 'spec-pack-tutor-interview',
  passMark: PASS_MARK,
  dimensions: [
    {
      id: 'specific-answers',
      name: 'Specific answers',
      description: 'Answers use concrete details rather than vague or general statements.',
      weight: 30,
    },
    {
      id: 'reasoning-and-depth',
      name: 'Reasoning and depth',
      description: 'Answers explain reasons, constraints, examples, or consequences.',
      weight: 25,
    },
    {
      id: 'decision-clarity',
      name: 'Decision clarity',
      description: 'Answers make decisions and unresolved questions explicit.',
      weight: 25,
    },
    {
      id: 'consistency',
      name: 'Consistency',
      description: 'Answers remain consistent with the project requirements.',
      weight: 20,
    },
  ],
} as const satisfies PublicRubric;

export const CLIENT_INTERVIEW_RUBRIC = {
  id: 'spec-pack-client-interview',
  passMark: PASS_MARK,
  dimensions: [
    {
      id: 'goal-discovery',
      name: 'Goal discovery',
      description: 'Questions uncover the client’s actual goals and intended outcomes.',
      weight: 25,
    },
    {
      id: 'constraint-discovery',
      name: 'Constraint discovery',
      description: 'Questions investigate relevant users, constraints, edge cases, and priorities.',
      weight: 25,
    },
    {
      id: 'follow-up-quality',
      name: 'Follow-up quality',
      description: 'Follow-ups clarify ambiguous answers and test assumptions.',
      weight: 25,
    },
    {
      id: 'requirements-captured',
      name: 'Requirements captured',
      description: 'The conversation turns client answers into clear, actionable requirements.',
      weight: 25,
    },
  ],
} as const satisfies PublicRubric;
