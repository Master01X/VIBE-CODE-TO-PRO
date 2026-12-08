import { describe, expect, it } from 'vitest';
import {
  buildClientRequirementsSummary,
  buildTutorCorrectedSummary,
  clientInterviewPracticeProgress,
  interviewPracticeLocalScore,
  tutorInterviewPracticeProgress,
} from './interview-practice.js';
import { CLIENT_INTERVIEW_CASES, TUTOR_INTERVIEW_CASES } from './interview-cases.js';

describe('interview practice pure logic', () => {
  it('calculates a first-check score and keeps the twist as one extra point', () => {
    expect(interviewPracticeLocalScore({ questions: 3, summary: 2, twist: 1 }, 6, true)).toBe(86);
    expect(interviewPracticeLocalScore({ questions: 3, summary: 2, twist: 0 }, 6, false)).toBe(71);
  });

  it('builds safe tutor and client summaries', () => {
    const tutor = TUTOR_INTERVIEW_CASES[0]!;
    const tutorText = buildTutorCorrectedSummary(tutor.summary);
    expect(tutorText).not.toContain(tutor.summary.find((line) => line.label === 'invented')!.text);
    expect(tutorText).toContain('(to check)');
    expect(tutorText).toContain('(question)');

    const client = CLIENT_INTERVIEW_CASES[0]!;
    const text = buildClientRequirementsSummary(client.requirements);
    expect(text).toBe(
      client.requirements
        .filter((requirement) => requirement.verdict === 'captured')
        .map((requirement) => `- ${requirement.text}`)
        .join('\n'),
    );
  });

  it('summarizes both desks safely from bad or partial saved JSON', () => {
    const tutor = TUTOR_INTERVIEW_CASES[0]!;
    expect(
      tutorInterviewPracticeProgress(
        {
          labMode: 'practice',
          practiceQuestions: '{bad',
          practiceSummary: '[]',
          practiceFirstChecks: '{bad',
          practiceHints: '{bad',
        },
        tutor,
      ).summary,
    ).toContain('Questions: not right');

    const client = CLIENT_INTERVIEW_CASES[0]!;
    expect(
      clientInterviewPracticeProgress(
        {
          labMode: 'practice',
          practiceFollowUps: '{bad',
          practiceRequirements: '[]',
          practiceFirstChecks: '{bad',
          practiceHints: '{bad',
        },
        client,
      ).summary,
    ).toContain('Follow-ups: not right');
  });
});
