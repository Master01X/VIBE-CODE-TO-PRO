export interface WeeklyTestAsk {
  readonly prompt: string;
  readonly correct: string;
  readonly distractors: readonly [string, string, string];
}

/** A question answered in the learner's own words, and what a full answer holds. */
export interface WeeklyTestTask {
  readonly prompt: string;
  /** Only the Scorer sees it. */
  readonly guide: string;
}

export interface WeeklyTestTopic {
  readonly id: string;
  readonly label: string;
  readonly lessonIds: readonly string[];
}

type Three<T> = readonly [T, T, T];
type Four<T> = readonly [T, T, T, T];

/** An easy topic, tested by choosing. It has three questions, so a retake asks another one. */
export interface WeeklyTestConcept extends WeeklyTestTopic {
  readonly questions: Three<WeeklyTestAsk>;
}

/** A realistic case with its material, and one task for each practical topic. */
export interface WeeklyTestProblem {
  readonly title: string;
  readonly story: string;
  readonly material: readonly { readonly heading: string; readonly lines: readonly string[] }[];
  readonly tasks: Four<WeeklyTestTask>;
}

export interface WeeklyTestParts {
  readonly write: Four<WeeklyTestTopic & { readonly tasks: Three<WeeklyTestTask> }>;
  readonly solve: {
    readonly topics: Four<WeeklyTestTopic>;
    readonly problems: Three<WeeklyTestProblem>;
  };
}

type Unnumbered<T> = Omit<T, 'id'>;

export interface WeeklyTestDefinition {
  readonly week: number;
  /** Part 1: 8 to 13 easy topics. */
  readonly choose: readonly Unnumbered<WeeklyTestConcept>[];
  /** Part 2: four topics to remember. */
  readonly write: Four<Unnumbered<WeeklyTestParts['write'][number]>>;
  /** Part 3: four practical topics, and three cases with a task for each of them. */
  readonly solve: {
    readonly topics: Four<Unnumbered<WeeklyTestTopic>>;
    readonly problems: Three<WeeklyTestProblem>;
  };
}

export interface WeeklyTest extends WeeklyTestParts {
  readonly week: number;
  readonly choose: readonly WeeklyTestConcept[];
}

export const ask = (
  prompt: string,
  correct: string,
  distractors: WeeklyTestAsk['distractors'],
): WeeklyTestAsk => ({ prompt, correct, distractors });

export const task = (prompt: string, guide: string): WeeklyTestTask => ({ prompt, guide });

/**
 * One week's test. Each topic of the week is tested once, in the part that suits it: easy ones by
 * choosing, ones to remember in writing, and practical ones by solving a case. IDs follow the
 * order of the topics, so saved results stay readable: add new topics at the end of a part.
 */
export const defineWeeklyTest = ({
  week,
  choose,
  write,
  solve,
}: WeeklyTestDefinition): WeeklyTest => {
  const numbered = <T>(part: string, topics: readonly T[]) =>
    topics.map((topic, index) => ({ id: `week-${week}-${part}-${index + 1}`, ...topic }));
  return {
    week,
    choose: numbered('concept', choose),
    write: numbered('write', write) as unknown as WeeklyTestParts['write'],
    solve: {
      topics: numbered('solve', solve.topics) as unknown as WeeklyTestParts['solve']['topics'],
      problems: solve.problems,
    },
  };
};
