import {
  COURSE_WEEK_COUNT,
  IPC_SCHEMA_VERSION,
  isExactEvidenceExcerpt,
  PASS_MARK,
  validateIpcRequest,
  validateIpcResponse,
  WEEKLY_TEST_PASS_MARK,
  type MarkdownLessonCatalogEntry,
  type PublicRubric,
  type Score,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import {
  FINAL_INTERVIEW,
  type InterviewRound,
  type InterviewSet,
} from './final-interview-rounds.js';
import { isWholeCourseOpen } from './course-open.js';
import { isOptionalLesson, type LessonProgressEntry } from './lesson-progress.js';
import { scorerErrorMessage, scorerPendingMessage, type ScorerTestApi } from './scorer-test.js';
import type { SpokenPractice } from './spoken-practice.js';

const THANKS = 'Thank you. ';
const CLIENT_LEFT =
  'Thank you. The client has left now, and I am the interviewer. I have two questions about him.';
const CLOSING =
  'Thank you. That was my last question in this round. Now read your answers, and correct the words that I heard wrong.';

/** Every main question is followed by one question about the answer. */
export const answersIn = ({ questions }: InterviewSet): number => questions.length * 2;

/** The questions of the interviewer, after the `before` things the learner said to the client. */
export const interviewPractice = (
  round: InterviewRound,
  set: InterviewSet,
  before = 0,
): SpokenPractice => ({
  title: round.title,
  opening: [set.client && CLIENT_LEFT, set.situation, set.questions[0]!.ask]
    .filter(Boolean)
    .join(' '),
  speaker: 'The interviewer',
  mode: 'final-interview',
  // After a main answer the AI asks about it. Everything else is written, so that every learner
  // gets the same questions and hears them at once.
  scripted: (said) => {
    const asked = said - before;
    if (asked % 2 === 1) return null;
    const next = set.questions[asked / 2];
    return next ? `${THANKS}${next.ask}` : CLOSING;
  },
  fallback: 'Can you give me an example of that?',
  reference: (said) => {
    const { ask, aim } = set.questions[Math.floor((said - before - 1) / 2)]!;
    return [
      ...(set.client
        ? [
            `Earlier in this conversation the learner interviewed ${set.client.name}, a client. He has left. You are the interviewer now, not the client.`,
          ]
        : []),
      ...(set.situation ? [`Situation: ${set.situation}`] : []),
      `Question just answered: ${ask}`,
      `The follow-up may look for: ${aim}`,
    ].join('\n');
  },
});

const FILLER = /^((um+|uh+|hm+|er+|okay|ok|well|so|right)\s*)+$/;
const REPEAT =
  /^(sorry |pardon |excuse me |please )*((can|could|would) you )?(please )?(repeat|say) (that|it|the question|this)( again| once more| one more time)?( please)?$|^(sorry |i )*(did not|didn't|didnt) (hear|catch|get|understand) (you|that|it|the question)( please)?$|^(sorry|pardon|what was the question|what did you say|come again)( please)?$/;

/** True when the learner has not answered but wants to hear the question again, or only hummed. */
export const wantsQuestionAgain = (said: string): boolean => {
  const text = said
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return FILLER.test(text) || REPEAT.test(text);
};

/** "No more questions", said to the client, is the same as pressing the button. */
export const saysNoMoreQuestions = (said: string): boolean =>
  /^((ok|okay|well|so|great|thanks|thank you|alright|i think) )*(that is|that's|that was|that will be|that'll be|no|i have no|i've no|i don't have any|i have all) (it|all|everything|(more|further|other) questions|my (last )?questions?|all my questions|all of my questions|i need|i need to know|i wanted to know)( (for|from) (me|now|today))?( (thanks|thank you|then).*)?$/.test(
    said
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[^a-z'\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );

export interface InterviewAnswer {
  /** The interviewer's question, or empty when the learner was asking the client. */
  readonly question: string;
  readonly answer: string;
  /** What the client said just before. */
  readonly client?: string;
}

/** The first `toClient` things the learner said were questions to a client. */
export const interviewAnswers = (
  messages: readonly TutorMessage[],
  toClient = 0,
): InterviewAnswer[] => {
  const answers: InterviewAnswer[] = [];
  let before: string[] = [];
  for (const { role, content } of messages) {
    if (role === 'assistant') {
      before.push(content);
      continue;
    }
    const interviewer = answers.length >= toClient ? (before.pop() ?? '') : '';
    const client = toClient > 0 ? before.join(' ') : '';
    answers.push({
      question: interviewer.replace(`${CLIENT_LEFT} `, '').replace(THANKS, ''),
      answer: content,
      ...(client ? { client } : {}),
    });
    before = [];
  }
  return answers;
};

export type SkillLevel = 'shown' | 'partly' | 'missing';

export interface SkillResult {
  readonly skillId: string;
  readonly level: SkillLevel;
  /** The learner's own words, or empty when there were none to show. */
  readonly quote: string;
}

export interface RoundResult {
  readonly passed: boolean;
  readonly skills: readonly SkillResult[];
  readonly advice: string;
  readonly date: string;
}

const JUDGING =
  'Judge only the lines marked Learner, never what the Interviewer, the Client or the notes say. The lines were spoken: ignore grammar, accent, filler words, length and words that the computer heard wrong. A short line that shows the skill is enough. Quote only a Learner line as evidence. If the learner never showed this skill, score it below 40 and leave the evidence empty.';

export const roundRubric = (round: InterviewRound): PublicRubric => ({
  id: `final-interview-${round.id}`,
  passMark: PASS_MARK,
  dimensions: round.skills.map(({ id, name, shown }) => ({
    id,
    name,
    description: `${shown} ${JUDGING}`,
    weight: 100 / round.skills.length,
  })),
});

const PARTLY_FROM = 40;

/**
 * A skill counts as shown only with the learner's own words as proof, so praise for something the
 * interviewer said does not pass anybody.
 */
export const readRoundResult = (
  round: InterviewRound,
  answers: readonly InterviewAnswer[],
  score: Score,
  date: Date,
): RoundResult => {
  const skills = round.skills.map(({ id }): SkillResult => {
    const dimension = score.dimensions.find(({ dimensionId }) => dimensionId === id);
    const evidence = dimension?.evidence.replace(/^\s*learner\s*:\s*/i, '') ?? '';
    const own = answers.some(({ answer }) => isExactEvidenceExcerpt(answer, evidence));
    const points = dimension?.score ?? 0;
    const level =
      points >= PASS_MARK && own ? 'shown' : points >= PARTLY_FROM ? 'partly' : 'missing';
    return { skillId: id, level, quote: own ? evidence : '' };
  });
  const levelOf = (skillId: string) => skills.find((skill) => skill.skillId === skillId)?.level;
  return {
    passed:
      score.verdict === 'pass' &&
      skills.every(({ level }) => level !== 'missing') &&
      round.skills.every(({ id, mustHave }) => !mustHave || levelOf(id) === 'shown'),
    skills,
    advice: score.nextAction,
    date: date.toISOString(),
  };
};

export const roundSubmission = (set: InterviewSet, answers: readonly InterviewAnswer[]): string =>
  [
    ...(set.situation ? [`Situation told by the interviewer: ${set.situation}`] : []),
    ...(set.client
      ? [
          `Notes for marking. The learner never saw them, and the client told only what was asked. ${set.client.card} What he knows: ${set.client.facts.map(({ text }) => text).join(' ')}`,
        ]
      : []),
    ...answers.map(({ client, question, answer }) =>
      [
        ...(client ? [`Client: ${client}`] : []),
        ...(question ? [`Interviewer: ${question}`] : []),
        `Learner: ${answer}`,
      ].join('\n\n'),
    ),
  ].join('\n\n');

/** Asks the Scorer to judge a round. Throws an error the learner can read. */
export const markRound = async (
  api: ScorerTestApi,
  round: InterviewRound,
  set: InterviewSet,
  answers: readonly InterviewAnswer[],
): Promise<RoundResult> => {
  const rubric = roundRubric(round);
  const request = validateIpcRequest('scorer:submit', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      requestId: crypto.randomUUID(),
      lessonId: rubric.id,
      submission: roundSubmission(set, answers),
      rubric,
      evidence: { hintCount: 0, timeSpentSeconds: 0, toolChecks: [] },
    },
  });
  const { payload } = await api.submitForScore(request).then(
    (response) => validateIpcResponse('scorer:submit', request, response),
    (error: unknown) => {
      throw new Error(scorerErrorMessage(error));
    },
  );
  if (payload.status !== 'scored') throw new Error(scorerPendingMessage(payload.reason));
  return readRoundResult(round, answers, payload.score, new Date());
};

/** Answers that were given but not marked yet, so closing the app does not lose them. */
export interface WaitingAnswers {
  readonly roundId: string;
  readonly setIndex: number;
  readonly answers: readonly InterviewAnswer[];
}

export interface FinalInterviewState {
  readonly rounds: Readonly<
    Record<string, { readonly attempts: number; readonly result: RoundResult }>
  >;
  readonly waiting: WaitingAnswers | null;
}

const STORAGE_KEY = 'learn-to-vibe-code:final-interview:v1';
const EMPTY: FinalInterviewState = { rounds: {}, waiting: null };

export const loadFinalInterview = (): FinalInterviewState => {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return typeof saved === 'object' && saved !== null && 'rounds' in saved
      ? { ...EMPTY, ...(saved as FinalInterviewState) }
      : EMPTY;
  } catch {
    return EMPTY;
  }
};

/** False when this PC could not keep it. */
export const saveFinalInterview = (state: FinalInterviewState): boolean => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
};

export interface MarkedInterview {
  readonly state: FinalInterviewState;
  /** False when this PC could not keep it. */
  readonly saved: boolean;
}

// Outside the screen, so a result is kept, and not asked for twice, when the learner leaves.
let marking: Promise<MarkedInterview> | null = null;

/** The marking that is still going on, if any. */
export const currentMarking = (): Promise<MarkedInterview> | null => marking;

/** Marks the waiting answers and saves the result. */
export const markWaiting = (
  api: ScorerTestApi,
  round: InterviewRound,
  set: InterviewSet,
  waiting: WaitingAnswers,
  rounds: FinalInterviewState['rounds'],
): Promise<MarkedInterview> => {
  marking ??= markRound(api, round, set, waiting.answers)
    .then((result) => {
      const state: FinalInterviewState = {
        waiting: null,
        rounds: { ...rounds, [waiting.roundId]: { attempts: waiting.setIndex + 1, result } },
      };
      return { state, saved: saveFinalInterview(state) };
    })
    .finally(() => {
      marking = null;
    });
  return marking;
};

/** The interview opens when every required lesson and every weekly test is passed. */
export interface InterviewAccess {
  readonly open: boolean;
  readonly lessons: { readonly passed: number; readonly total: number };
  readonly tests: { readonly passed: number; readonly total: number };
}

export const interviewAccess = (
  catalog: readonly MarkdownLessonCatalogEntry[],
  progress: readonly LessonProgressEntry[],
  weeklyPasses: Readonly<Record<number, { readonly score: number }>>,
): InterviewAccess => {
  const passed = new Set(progress.filter((entry) => entry.passed).map(({ lessonId }) => lessonId));
  const required = catalog.filter((lesson) => !isOptionalLesson(lesson));
  const lessons = {
    passed: required.filter(({ id }) => passed.has(id)).length,
    total: required.length,
  };
  const tests = {
    passed: Array.from({ length: COURSE_WEEK_COUNT }, (_, index) => index + 1).filter(
      (week) => (weeklyPasses[week]?.score ?? 0) >= WEEKLY_TEST_PASS_MARK,
    ).length,
    total: COURSE_WEEK_COUNT,
  };
  const complete =
    lessons.total > 0 && lessons.passed === lessons.total && tests.passed === tests.total;
  return { open: isWholeCourseOpen() || complete, lessons, tests };
};

/** The badge: every round of the interview is passed. */
export const isReadyForWork = ({ rounds }: FinalInterviewState): boolean =>
  FINAL_INTERVIEW.every(({ id }) => rounds[id]?.result.passed === true);
