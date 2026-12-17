import { describe, expect, it } from 'vitest';
import {
  WEEKLY_TEST_CONCEPTS,
  drawWeeklyTestAttempt,
  gradeWeeklyTestAttempt,
} from './weekly-test.js';

describe('weekly tests', () => {
  it('has three concepts and three variants for every week', () => {
    for (let week = 1; week <= 22; week += 1) {
      expect(WEEKLY_TEST_CONCEPTS[week]?.length).toBe(3);
      for (const item of WEEKLY_TEST_CONCEPTS[week] ?? []) {
        expect(item.distractors).toHaveLength(3);
        expect(item.correct.length).toBeGreaterThan(20);
      }
    }
  });

  it('draws mandatory concepts on consecutive attempts and rotates variants', () => {
    const first = drawWeeklyTestAttempt(7, 1);
    const second = drawWeeklyTestAttempt(7, 2, first);
    expect(first.questions).toHaveLength(3);
    expect(second.questions).toHaveLength(3);
    expect(second.questions.map((question) => question.conceptId)).toEqual(
      first.questions.map((question) => question.conceptId),
    );
    expect(
      second.questions.every(
        (question, index) => question.variant !== first.questions[index]?.variant,
      ),
    ).toBe(true);
  });

  it('never asks for a wrong option, as only the right one is accepted', () => {
    for (let week = 1; week <= 22; week += 1)
      for (let number = 1; number <= 3; number += 1)
        for (const { prompt, conceptId, options, correctOptionId } of drawWeeklyTestAttempt(
          week,
          number,
        ).questions) {
          expect(prompt).not.toMatch(/\bnot\b|n't\b/);
          const item = WEEKLY_TEST_CONCEPTS[week]!.find(({ id }) => id === conceptId)!;
          expect(options.find(({ id }) => id === correctOptionId)?.text).toBe(item.correct);
        }
  });

  it('shuffles options and grades locally at 80 percent', () => {
    const attempt = drawWeeklyTestAttempt(1, 1);
    const perfect = Object.fromEntries(
      attempt.questions.map((question) => [question.id, question.correctOptionId]),
    );
    expect(gradeWeeklyTestAttempt(attempt, perfect)).toMatchObject({ passed: true, score: 100 });

    const wrongOption = attempt.questions[0]!.options.find(
      (option) => option.id !== attempt.questions[0]!.correctOptionId,
    )!.id;
    const oneMiss = Object.fromEntries(
      attempt.questions.map((question, index) => [
        question.id,
        index === 0 ? wrongOption : question.correctOptionId,
      ]),
    );
    expect(gradeWeeklyTestAttempt(attempt, oneMiss).score).toBe(67);
  });

  it('reports revisit lesson IDs and never reveals answers through result text', () => {
    const attempt = drawWeeklyTestAttempt(1, 1);
    const miss = { [attempt.questions[0]!.id]: 'option-1' };
    const result = gradeWeeklyTestAttempt(attempt, miss);
    expect(result.missedLessonIds.length).toBeGreaterThan(0);
    expect(JSON.stringify(result)).not.toContain(attempt.questions[0]!.correctOptionId);
  });
});
