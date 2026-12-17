import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createInMemoryDatabase } from '@learn-to-vibe-code/db';
import {
  buildLessonRecord,
  buildLessonRubric,
  buildTutorLessonContext,
  computeScore,
} from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../main/lesson-content.js';
import { LOCAL_COURSE_ID, LOCAL_USER_ID } from '../main/local-records.js';
import { createLessonRecords, lessonPhaseId } from '../main/lesson-records.js';
import { TEST_LESSON, TEST_SUBMISSION, createTestScore } from './support/lesson-fixture.js';

describe('lesson records', () => {
  let database: ReturnType<typeof createInMemoryDatabase> | undefined;

  afterEach(() => {
    database?.close();
    database = undefined;
  });

  const createHarness = () => {
    const opened = createInMemoryDatabase();
    database = opened;
    return { repositories: opened.repositories, records: createLessonRecords(opened.repositories) };
  };

  it('reports an empty summary for a lesson that has never been submitted', () => {
    const { records } = createHarness();

    expect(records.getSummary(TEST_LESSON.id)).toEqual({
      lessonId: TEST_LESSON.id,
      bestScore: null,
      passed: false,
      attempts: 0,
      lastSubmittedAt: null,
    });
  });

  it('stores submissions and keeps the best attempt for the lesson', () => {
    const { repositories, records } = createHarness();

    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(60),
    });
    const first = records.getSummary(TEST_LESSON.id);
    expect(first).toMatchObject({ bestScore: 60, passed: false, attempts: 1 });

    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(80),
    });
    const second = records.getSummary(TEST_LESSON.id);
    const stored = repositories.submissions.listByLesson(LOCAL_USER_ID, TEST_LESSON.id);

    expect(second).toMatchObject({ bestScore: 80, passed: true, attempts: 2 });
    expect(stored).toHaveLength(2);
    expect(second.lastSubmittedAt).toBe(stored[1]?.createdAt);

    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(70),
    });
    expect(records.getSummary(TEST_LESSON.id)).toMatchObject({
      bestScore: 80,
      attempts: 3,
    });
  });

  it('lists summaries for the lessons that were scored', () => {
    const { repositories, records } = createHarness();

    expect(records.listSummaries()).toEqual([]);

    records.recordScore({
      lesson: TEST_LESSON,
      submission: TEST_SUBMISSION,
      score: createTestScore(80),
    });

    expect(records.listSummaries()).toMatchObject([
      { lessonId: TEST_LESSON.id, bestScore: 80, passed: true, attempts: 1 },
    ]);
    // Only lessons with submissions are reported, not the local learner row.
    expect(JSON.stringify(records.listSummaries())).not.toContain(LOCAL_USER_ID);
    expect(repositories.submissions.listLessonIds(LOCAL_USER_ID)).toEqual([TEST_LESSON.id]);
  });

  it('seeds the local course, phase and lesson rows with the authored rubric', () => {
    const { repositories, records } = createHarness();

    records.ensureLesson(TEST_LESSON);

    const phaseId = lessonPhaseId(TEST_LESSON.week);
    const phase = repositories.phases.getById(phaseId);
    const storedLesson = repositories.lessons.getById(TEST_LESSON.id);

    expect(repositories.users.getById(LOCAL_USER_ID)).toBeDefined();
    expect(repositories.courses.getById(LOCAL_COURSE_ID)).toBeDefined();
    expect(phase).toMatchObject({
      id: phaseId,
      courseId: LOCAL_COURSE_ID,
      position: TEST_LESSON.week,
    });
    expect(storedLesson?.lesson.rubric).toEqual(buildLessonRubric(TEST_LESSON));
    expect(storedLesson?.lesson).toEqual(buildLessonRecord(TEST_LESSON));
  });

  it('saves a passed score for every lesson of the course, in any order', async () => {
    const lessons = await loadLessonCatalog(
      join(dirname(fileURLToPath(import.meta.url)), '../../../packages/content/lessons'),
    );
    expect(lessons).toHaveLength(88);
    const submission = 'What I handed in.';
    for (const order of [lessons, [...lessons].reverse()]) {
      database?.close();
      const { records } = createHarness();
      for (const lesson of order) {
        const rubric = buildLessonRubric(lesson);
        const score = computeScore(
          {
            dimensions: rubric.dimensions.map(({ id }) => ({
              dimensionId: id,
              score: 90,
              evidence: submission,
            })),
            strengths: ['Clear.'],
            gaps: ['None.'],
            nextAction: 'Go on.',
          },
          rubric,
          submission,
        );
        expect(() => records.recordScore({ lesson, submission, score }), lesson.id).not.toThrow();
        expect(records.getSummary(lesson.id).passed, lesson.id).toBe(true);
      }
    }
  });

  it('lets the Tutor talk about every lesson of the course', async () => {
    const lessons = await loadLessonCatalog(
      join(dirname(fileURLToPath(import.meta.url)), '../../../packages/content/lessons'),
    );
    for (const lesson of lessons)
      expect(() => buildTutorLessonContext(buildLessonRecord(lesson)), lesson.id).not.toThrow();
  });
});
