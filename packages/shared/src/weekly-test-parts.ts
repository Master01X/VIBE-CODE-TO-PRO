import { PASS_MARK, type PublicRubric } from './lesson.js';
import type { WeeklyTestParts, WeeklyTestTask, WeeklyTestTopic } from './weekly-tests/define.js';
import { WEEKLY_TESTS } from './weekly-tests/index.js';

export type WeeklyTestMarkedPart = 'write' | 'solve';

/** What each part is worth. Choosing alone can never pass a test. */
export const WEEKLY_TEST_PART_WEIGHTS = { choose: 30, write: 30, solve: 40 } as const;

/** An answer with fewer words is unfinished, and is never sent for marking. */
export const WEEKLY_TEST_MIN_WORDS = 10;

/** Parts 2 and 3 of each week's test, with three sets, so a retake brings new questions. */
export const WEEKLY_TEST_PARTS: Readonly<Record<number, WeeklyTestParts>> = Object.fromEntries(
  WEEKLY_TESTS.map(({ week, write, solve }) => [week, { write, solve }]),
);

export interface WeeklyTestOpenQuestion extends WeeklyTestTopic, WeeklyTestTask {}

/** The four questions of a written part in one set (1 to 3). */
export const weeklyTestQuestions = (
  week: number,
  set: number,
  part: WeeklyTestMarkedPart,
): readonly WeeklyTestOpenQuestion[] => {
  const parts = WEEKLY_TEST_PARTS[week];
  if (!parts) return [];
  if (part === 'write')
    return parts.write.map(({ tasks, ...topic }) => ({ ...topic, ...tasks[set - 1]! }));
  const { tasks } = parts.solve.problems[set - 1]!;
  return parts.solve.topics.map((topic, index) => ({ ...topic, ...tasks[index]! }));
};

export const weeklyTestWords = (answer: string | undefined): number =>
  answer?.trim() ? answer.trim().split(/\s+/).length : 0;

/** What the Scorer gets for one part: each question with its answer, and one mark for each. */
export const weeklyTestMarking = (
  week: number,
  set: number,
  part: WeeklyTestMarkedPart,
  answers: Readonly<Record<string, string>>,
): { readonly submission: string; readonly rubric: PublicRubric } => {
  const questions = weeklyTestQuestions(week, set, part);
  const problem = WEEKLY_TEST_PARTS[week]!.solve.problems[set - 1]!;
  return {
    submission: [
      ...(part === 'solve'
        ? [
            `The case (given to the learner, not written by them): ${problem.title}. ${problem.story}`,
            ...problem.material.map(({ heading, lines }) => `${heading}:\n${lines.join('\n')}`),
          ]
        : []),
      ...questions.map(
        ({ id, prompt }, index) =>
          `Question ${index + 1}: ${prompt}\nThe learner’s answer ${index + 1}: ${answers[id]?.trim() ?? ''}`,
      ),
    ].join('\n\n'),
    rubric: {
      id: `week-${week}-test-${part}`,
      passMark: PASS_MARK,
      dimensions: questions.map(({ id, guide }, index) => ({
        id,
        name: `Question ${index + 1}`,
        description: `Mark only the learner’s answer ${index + 1}. A full answer: ${guide} An answer that is off the question, or only repeats it, scores 0 to 10. Spelling and style do not matter.`,
        weight: 25,
      })),
    },
  };
};
