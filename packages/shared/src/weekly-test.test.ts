import { describe, expect, it } from 'vitest';
import {
  WEEKLY_TEST_CONCEPTS,
  drawWeeklyTestAttempt,
  gradeWeeklyTestAttempt,
} from './weekly-test.js';
import { COURSE_WEEK_COUNT } from './course-schedule.js';
import { PublicRubricSchema } from './lesson.js';
import { WEEKLY_TEST_PARTS, weeklyTestMarking, weeklyTestQuestions } from './weekly-test-parts.js';

const WEEKS = Array.from({ length: COURSE_WEEK_COUNT }, (_, index) => index + 1);

describe('weekly tests', () => {
  it('has a test with three parts for every week', () => {
    expect(Object.keys(WEEKLY_TEST_CONCEPTS).map(Number)).toEqual(WEEKS);
    expect(Object.keys(WEEKLY_TEST_PARTS).map(Number)).toEqual(WEEKS);
  });

  it('draws mandatory concepts on consecutive attempts and rotates variants', () => {
    const first = drawWeeklyTestAttempt(7, 1);
    const second = drawWeeklyTestAttempt(7, 2, first);
    expect(first.questions).toHaveLength(WEEKLY_TEST_CONCEPTS[7]!.length);
    expect(second.set).not.toBe(first.set);
    expect(second.questions.map((question) => question.conceptId)).toEqual(
      first.questions.map((question) => question.conceptId),
    );
    expect(
      second.questions.every(
        (question, index) => question.variant !== first.questions[index]?.variant,
      ),
    ).toBe(true);
  });

  it('asks new questions on each retake, and gives nothing away by the place', () => {
    for (const week of WEEKS) {
      const concepts = WEEKLY_TEST_CONCEPTS[week]!;
      const first = drawWeeklyTestAttempt(week, 1);
      const second = drawWeeklyTestAttempt(week, 2, first);
      const third = drawWeeklyTestAttempt(week, 3, second);
      const all = [first, second, third].flatMap(({ questions }) => questions);
      expect(new Set(all.map(({ prompt }) => prompt)).size).toBe(concepts.length * 3);

      for (const { questions } of [first, second, third])
        expect(new Set(questions.map((item) => item.correctOptionId)).size).toBe(4);
    }
  });

  it('accepts only the right option', () => {
    for (let week = 1; week <= 22; week += 1)
      for (let number = 1; number <= 3; number += 1)
        for (const { conceptId, variant, options, correctOptionId } of drawWeeklyTestAttempt(
          week,
          number,
        ).questions) {
          const item = WEEKLY_TEST_CONCEPTS[week]!.find(({ id }) => id === conceptId)!;
          expect(options.find(({ id }) => id === correctOptionId)?.text).toBe(
            item.questions[variant - 1]!.correct,
          );
        }
  });

  it('counts the three parts by their weights, and passes at 80 percent', () => {
    const attempt = drawWeeklyTestAttempt(7, 1);
    const right = Object.fromEntries(
      attempt.questions.map((question) => [question.id, question.correctOptionId]),
    );
    const marks = (write: number, solve: number) =>
      Object.fromEntries([
        ...weeklyTestQuestions(7, attempt.set!, 'write').map(({ id }) => [id, write]),
        ...weeklyTestQuestions(7, attempt.set!, 'solve').map(({ id }) => [id, solve]),
      ]);
    const grade = (write: number, solve: number, answers: Record<string, string> = right) =>
      gradeWeeklyTestAttempt(attempt, answers, marks(write, solve));
    expect(grade(100, 100)).toMatchObject({ passed: true, score: 100, missedConceptIds: [] });
    expect(grade(70, 73)).toMatchObject({ passed: true, score: 80 });
    expect(grade(70, 71)).toMatchObject({ passed: false, score: 79 });
    expect(grade(0, 0)).toMatchObject({ passed: false, score: 30 });
    expect(grade(100, 100, {})).toMatchObject({
      passed: false,
      score: 70,
      parts: { choose: 0, write: 100, solve: 100 },
    });
  });

  it('reports revisit lesson IDs and never reveals answers through result text', () => {
    const attempt = drawWeeklyTestAttempt(7, 1);
    const miss = { [attempt.questions[0]!.id]: 'option-1' };
    const result = gradeWeeklyTestAttempt(attempt, miss);
    expect(result.missedLessonIds.length).toBeGreaterThan(0);
    expect(JSON.stringify(result)).not.toContain(attempt.questions[0]!.correctOptionId);
  });

  it('gives the Scorer a valid request for every set', () => {
    for (const week of WEEKS) {
      const prompts = [1, 2, 3].flatMap((set) =>
        (['write', 'solve'] as const).flatMap((part) => {
          expect(
            PublicRubricSchema.safeParse(weeklyTestMarking(week, set, part, {}).rubric).success,
          ).toBe(true);
          return weeklyTestQuestions(week, set, part).map(({ prompt }) => prompt);
        }),
      );
      expect(new Set(prompts).size).toBe(24);
    }
  });
});
