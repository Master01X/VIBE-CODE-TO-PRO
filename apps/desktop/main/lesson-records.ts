import type { Repositories, StoredScore } from '@learn-to-vibe-code/db';
import {
  PASS_MARK,
  buildLessonRecord,
  type LessonAttempt,
  type LessonScoreResult,
  type LessonScoreSummary,
  type MarkdownLessonContent,
  type Score,
} from '@learn-to-vibe-code/shared';
import { LOCAL_COURSE_ID, LOCAL_USER_ID, ensureLocalLearner } from './local-records.js';

type LessonRepositories = Pick<
  Repositories,
  'users' | 'courses' | 'phases' | 'lessons' | 'submissions' | 'scores'
>;

export interface LessonScoreInput {
  readonly lesson: MarkdownLessonContent;
  readonly submission: string;
  readonly score: Score;
}

export interface LessonRecords {
  /** Makes sure the stored lesson row and its parents exist before it is referenced. */
  ensureLesson(lesson: MarkdownLessonContent): void;
  recordScore(input: LessonScoreInput): StoredScore;
  getSummary(lessonId: string): LessonScoreSummary;
  listSummaries(): LessonScoreSummary[];
  /** Every scored attempt in short, newest first. */
  listAttempts(lessonId: string): LessonAttempt[];
  /** One attempt with its feedback and answers: the newest, unless a number is given. */
  getResult(lessonId: string, number?: number): LessonScoreResult | null;
}

export const lessonPhaseId = (week: number, optional = false): string =>
  `${LOCAL_COURSE_ID}-week-${String(week).padStart(2, '0')}${optional ? '-optional' : ''}`;

/** A phase holds one lesson a day, and optional lessons share their day with a required one. */
const OPTIONAL_PHASE_OFFSET = 1_000;

export const createLessonRecords = (repositories: LessonRepositories): LessonRecords => {
  const ensureLesson = (lesson: MarkdownLessonContent): void => {
    ensureLocalLearner(repositories);

    const optional = lesson.id.endsWith('-optional');
    const phaseId = lessonPhaseId(lesson.week, optional);
    if (!repositories.phases.getById(phaseId)) {
      repositories.phases.create({
        id: phaseId,
        courseId: LOCAL_COURSE_ID,
        title: `Week ${lesson.week}${optional ? ' (optional)' : ''}`,
        position: lesson.week + (optional ? OPTIONAL_PHASE_OFFSET : 0),
      });
    }

    const record = buildLessonRecord(lesson);
    if (repositories.lessons.getById(lesson.id)) {
      // Lesson content can be revised between app versions. Refresh the stored
      // rubric so persisted scores are always checked against the current one.
      repositories.lessons.update(lesson.id, { position: lesson.day, lesson: record });
      return;
    }

    repositories.lessons.create({
      phaseId,
      position: lesson.day,
      lesson: record,
    });
  };

  const getSummary = (lessonId: string): LessonScoreSummary => {
    const submissions = repositories.submissions.listByLesson(LOCAL_USER_ID, lessonId);
    const best = repositories.scores.getBestForLesson(LOCAL_USER_ID, lessonId);
    const bestScore = best?.score.overallScore ?? null;

    return {
      lessonId,
      bestScore,
      passed: bestScore !== null && bestScore >= PASS_MARK,
      attempts: submissions.length,
      lastSubmittedAt: submissions[submissions.length - 1]?.createdAt ?? null,
    };
  };

  return {
    ensureLesson,

    listSummaries(): LessonScoreSummary[] {
      return repositories.submissions
        .listLessonIds(LOCAL_USER_ID)
        .map((lessonId) => getSummary(lessonId));
    },

    recordScore(input: LessonScoreInput): StoredScore {
      ensureLesson(input.lesson);
      const submission = repositories.submissions.create({
        userId: LOCAL_USER_ID,
        lessonId: input.lesson.id,
        content: input.submission,
      });
      return repositories.scores.create({
        submissionId: submission.id,
        score: input.score,
      });
    },

    getSummary,

    listAttempts(lessonId: string): LessonAttempt[] {
      return repositories.scores
        .listForLesson(LOCAL_USER_ID, lessonId)
        .map(({ score, createdAt }, index, all) => ({
          number: all.length - index,
          overallScore: score.overallScore,
          scoredAt: createdAt,
        }));
    },

    getResult(lessonId: string, number?: number): LessonScoreResult | null {
      const newestFirst = repositories.scores.listForLesson(LOCAL_USER_ID, lessonId);
      const index = number === undefined ? 0 : newestFirst.length - number;
      const stored = newestFirst[index];
      const submission = stored && repositories.submissions.getById(stored.submissionId);
      if (!submission) return null;
      return {
        score: stored.score,
        submission: submission.content,
        scoredAt: stored.createdAt,
        previous: newestFirst[index + 1]?.score ?? null,
      };
    },
  };
};
