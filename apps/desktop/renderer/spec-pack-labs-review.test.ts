import { describe, expect, it } from 'vitest';
import { PublicRubricSchema } from '@learn-to-vibe-code/shared';
import { REVIEW_STAGE_LABS } from './spec-pack-labs-review.js';
import { keepsField } from './spec-pack-labs.js';
import { CLIENT_INTERVIEW_RUBRIC, TUTOR_INTERVIEW_RUBRIC } from './interview-rubrics.js';

describe('Review and validation labs', () => {
  it('covers the four tools of the area, in course order', () => {
    expect(REVIEW_STAGE_LABS.map((lab) => lab.toolId)).toEqual([
      'tutor-interview',
      'client-interview',
      'final-spec-summary',
      'spec-pack-review',
    ]);
  });

  it.each(REVIEW_STAGE_LABS.map((lab) => [lab.toolId, lab] as const))(
    '%s has a complete definition',
    (toolId, lab) => {
      expect(PublicRubricSchema.safeParse(lab.rubric).success).toBe(true);
      expect(lab.rubric.dimensions.reduce((sum, d) => sum + d.weight, 0)).toBe(100);
      expect(lab.brief.what && lab.brief.why && lab.turn.instructions).toBeTruthy();
      expect(lab.brief.good.length).toBeGreaterThanOrEqual(3);
      expect(lab.cases?.length).toBe(6);
      expect(lab.persona?.name).toBeTruthy();
      // Practice is scored in the tool, as before; no lab practice goes to the Scorer.
      expect(lab.localPractice).toBe(true);
      expect(keepsField(lab, 'conversation')).toBe(true);
      expect(keepsField(lab, 'labMode')).toBe(false);
      expect(keepsField(lab, 'practiceAnswer')).toBe(false);
      expect(toolId).toBe(lab.toolId);
    },
  );

  it('keeps one score per interview: the interview rubric and its pass', () => {
    const [tutor, client, summary, review] = REVIEW_STAGE_LABS;
    expect(tutor!.ownVerdict).toBe('interview');
    expect(tutor!.rubric).toBe(TUTOR_INTERVIEW_RUBRIC);
    expect(client!.ownVerdict).toBe('interview');
    expect(client!.rubric).toBe(CLIENT_INTERVIEW_RUBRIC);
    expect(summary!.ownVerdict).toBeUndefined();
    expect(review!.ownVerdict).toBeUndefined();
    expect(summary!.rubric.id).toBe('lab-final-spec-summary');
    expect(review!.rubric.id).toBe('lab-spec-pack-review');
  });

  it('keeps the new own-project notes and the existing saved work', () => {
    const [tutor, client, summary, review] = REVIEW_STAGE_LABS;
    for (const field of [
      'scoreResponse',
      'scoreSubmission',
      'result',
      'goal',
      'corrections',
      'reflect',
    ])
      expect(keepsField(tutor!, field), field).toBe(true);
    for (const field of ['profile', 'plan', 'learned', 'scoreResponse'])
      expect(keepsField(client!, field), field).toBe(true);
    for (const field of ['result', 'compare'])
      expect(keepsField(summary!, field), field).toBe(true);
    for (const field of ['passedAt', 'trace', 'decisions', 'result'])
      expect(keepsField(review!, field), field).toBe(true);
  });
});
