import { z } from 'zod';
import { SlugSchema } from './common.js';
import { COURSE_WEEK_COUNT, WEEKLY_TEST_PASS_MARK } from './course-schedule.js';
import { PASS_MARK } from './lesson.js';
import { WEEKLY_TEST_PART_WEIGHTS, weeklyTestQuestions } from './weekly-test-parts.js';
import type { WeeklyTestAsk, WeeklyTestConcept } from './weekly-tests/define.js';
import { WEEKLY_TESTS } from './weekly-tests/index.js';

/** The topics of part 1 of each week's test. */
export const WEEKLY_TEST_CONCEPTS: Readonly<Record<number, readonly WeeklyTestConcept[]>> =
  Object.fromEntries(WEEKLY_TESTS.map(({ week, choose }) => [week, choose]));

export type WeeklyTestFormat =
  'multiple-choice' | 'scenario' | 'spot-the-mistake' | 'ordering' | 'matching';

export const WeeklyTestQuestionSchema = z
  .object({
    id: SlugSchema,
    conceptId: SlugSchema,
    variant: z.number().int().min(1).max(3),
    format: z.enum(['multiple-choice', 'scenario', 'spot-the-mistake', 'ordering', 'matching']),
    prompt: z.string().min(1).max(500),
    options: z
      .array(z.object({ id: SlugSchema, text: z.string().min(1).max(300) }))
      .min(2)
      .max(6),
    correctOptionId: SlugSchema,
  })
  .strict();

export const WeeklyTestAttemptSchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().min(1).max(COURSE_WEEK_COUNT),
    attemptNumber: z.number().int().positive(),
    questions: z.array(WeeklyTestQuestionSchema).min(1).max(13),
    /** The set of parts 2 and 3. Missing in tests saved before there were three parts. */
    set: z.number().int().min(1).max(3).optional(),
  })
  .strict();

export type WeeklyTestQuestion = z.infer<typeof WeeklyTestQuestionSchema>;
export type WeeklyTestAttempt = z.infer<typeof WeeklyTestAttemptSchema>;

const hashText = (text: string): number => {
  let hash = 2166136261;
  for (const character of text) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/** The same order for the same seed, and no pattern a learner could use. */
const shuffle = <T>(items: readonly T[], seed: string): T[] =>
  items
    .map((item, index) => ({ item, place: hashText(`${index}|${seed}|${index}`) }))
    .sort((left, right) => left.place - right.place)
    .map(({ item }) => item);

/** The right answer takes each of the four places once in every four questions. */
const mixOptions = (
  { correct, distractors }: WeeklyTestAsk,
  index: number,
  seed: string,
): string[] => {
  const places = shuffle([0, 1, 2, 3], `${seed}:${Math.floor(index / 4)}:places`);
  const options = shuffle(distractors, `${seed}:${index}:options`);
  options.splice(places[index % 4]!, 0, correct);
  return options;
};

export const drawWeeklyTestAttempt = (
  week: number,
  attemptNumber = 1,
  previous?: Pick<WeeklyTestAttempt, 'id' | 'questions' | 'set'>,
  seed = `${week}:${attemptNumber}`,
): WeeklyTestAttempt => {
  if (!WEEKLY_TEST_CONCEPTS[week]) throw new Error(`Unknown weekly test: ${week}`);
  const baseHash = hashText(seed);
  const previousVariant = new Map(
    previous?.questions.map((question) => [question.conceptId, question.variant]) ?? [],
  );

  const questions = WEEKLY_TEST_CONCEPTS[week]!.map((item, conceptIndex) => {
    // A new attempt asks the next question, so all three come up before one returns.
    const before = previousVariant.get(item.id);
    const variant = before ? (before % 3) + 1 : ((baseHash + conceptIndex + attemptNumber) % 3) + 1;
    const formats: WeeklyTestFormat[] = ['multiple-choice', 'scenario', 'spot-the-mistake'];
    const format = formats[variant - 1]!;
    const question = item.questions[variant - 1]!;
    const { prompt, correct } = question;
    const shuffled = mixOptions(question, conceptIndex, seed);
    const correctIndex = shuffled.indexOf(correct);
    return {
      id: `week-${week}-attempt-${attemptNumber}-question-${conceptIndex + 1}`,
      conceptId: item.id,
      variant,
      format,
      prompt,
      options: shuffled.map((text, optionIndex) => ({
        id: `option-${optionIndex + 1}`,
        text,
      })),
      correctOptionId: `option-${correctIndex + 1}`,
    };
  });

  return {
    id: `week-${week}-attempt-${attemptNumber}`,
    week,
    attemptNumber,
    questions,
    set: previous?.set ? (previous.set % 3) + 1 : (baseHash % 3) + 1,
  };
};

export interface WeeklyTestResult {
  readonly passed: boolean;
  readonly score: number;
  readonly passMark: number;
  readonly missedLessonIds: readonly string[];
  /** The topics to read again, from every part. */
  readonly missedConceptIds: readonly string[];
  /** The score of each part. */
  readonly parts: { readonly choose: number; readonly write: number; readonly solve: number };
  /** The Scorer's mark for each written answer. */
  readonly marks: Readonly<Record<string, number>>;
}

export const gradeWeeklyTestAttempt = (
  attempt: WeeklyTestAttempt,
  answers: Readonly<Record<string, string>>,
  marks: Readonly<Record<string, number>> = {},
): WeeklyTestResult => {
  const missed = attempt.questions.filter(
    (question) => answers[question.id] !== question.correctOptionId,
  );
  const choose = ((attempt.questions.length - missed.length) / attempt.questions.length) * 100;
  const mark = (id: string) => marks[id] ?? 0;
  const { week, set = 1 } = attempt;
  const write = weeklyTestQuestions(week, set, 'write');
  const solve = weeklyTestQuestions(week, set, 'solve');
  const mean = (list: typeof write) =>
    list.reduce((total, { id }) => total + mark(id), 0) / list.length;
  const weights = WEEKLY_TEST_PART_WEIGHTS;
  const score = Math.round(
    (choose * weights.choose + mean(write) * weights.write + mean(solve) * weights.solve) / 100,
  );
  const missedTopics = [
    ...missed.flatMap(
      ({ conceptId }) => WEEKLY_TEST_CONCEPTS[week]?.filter(({ id }) => id === conceptId) ?? [],
    ),
    ...[...write, ...solve].filter(({ id }) => mark(id) < PASS_MARK),
  ];
  return {
    passed: score >= WEEKLY_TEST_PASS_MARK,
    score,
    passMark: WEEKLY_TEST_PASS_MARK,
    missedLessonIds: [...new Set(missedTopics.flatMap(({ lessonIds }) => lessonIds))],
    missedConceptIds: missedTopics.map(({ id }) => id),
    parts: {
      choose: Math.round(choose),
      write: Math.round(mean(write)),
      solve: Math.round(mean(solve)),
    },
    marks: Object.fromEntries([...write, ...solve].map(({ id }) => [id, mark(id)])),
  };
};
