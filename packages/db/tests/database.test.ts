import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Lesson, Score, TutorMessage } from '@learn-to-vibe-code/shared';
import { createInMemoryDatabase, openUserDatabase } from '../src/database.js';
import type { DatabaseServices } from '../src/database.js';

const lesson: Lesson = {
  id: 'day-one',
  week: 1,
  day: 1,
  title: 'Build a habit',
  estimatedMinutes: 30,
  learningObjectives: ['Use the workspace'],
  tool: {
    id: 'workspace',
    title: 'Workspace',
    kind: 'structured-editor',
    submissionFormat: 'text',
  },
  rubric: {
    id: 'day-one-rubric',
    passMark: 70,
    dimensions: [
      { id: 'clarity', name: 'Clarity', description: 'Clear work', weight: 25 },
      { id: 'accuracy', name: 'Accuracy', description: 'Correct work', weight: 25 },
      { id: 'structure', name: 'Structure', description: 'Organized work', weight: 25 },
      { id: 'reflection', name: 'Reflection', description: 'Thoughtful work', weight: 25 },
    ],
  },
};

const score: Score = {
  overallScore: 80,
  dimensions: [
    { dimensionId: 'clarity', score: 80, evidence: 'Updated result' },
    { dimensionId: 'accuracy', score: 80, evidence: 'Updated result' },
    { dimensionId: 'structure', score: 80, evidence: 'Updated result' },
    { dimensionId: 'reflection', score: 80, evidence: 'Updated result' },
  ],
  strengths: ['The work is clear.'],
  gaps: ['Add one detail.'],
  nextAction: 'Add a detail.',
  verdict: 'pass',
};

const setupLearningRecords = (repositories: DatabaseServices['repositories']) => {
  const user = repositories.users.create({ id: 'learner-1', displayName: 'Learner' });
  const course = repositories.courses.create({
    id: 'course-1',
    title: 'Learn to Vibe Code',
    version: '1',
  });
  const phase = repositories.phases.create({
    id: 'phase-1',
    courseId: course.id,
    title: 'Foundations',
    position: 1,
  });
  const storedLesson = repositories.lessons.create({
    phaseId: phase.id,
    position: 1,
    lesson,
  });
  const session = repositories.toolSessions.create({
    id: 'session-1',
    userId: user.id,
    lessonId: storedLesson.lesson.id,
    state: { draft: 'initial' },
  });
  return { user, course, phase, storedLesson, session };
};

describe('typed repositories', () => {
  it('restores lesson state and checkpoints after reopening the database', () => {
    const directory = mkdtempSync(join(tmpdir(), 'lvc-state-'));
    const state = {
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson' as const,
      activeSectionId: null,
      completedSectionIds: [],
    };

    try {
      const firstConnection = openUserDatabase(directory);
      firstConnection.repositories.lessonPlayerCheckpoints.create({
        lessonId: state.activeLessonId,
        state,
      });
      firstConnection.close();

      const reopened = openUserDatabase(directory);
      expect(
        reopened.repositories.lessonPlayerStates.getByLesson(state.activeLessonId)?.state,
      ).toEqual(state);
      expect(
        reopened.repositories.lessonPlayerCheckpoints.listByLesson(state.activeLessonId),
      ).toHaveLength(1);
      reopened.close();
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('persists strict lesson-player state and sequential immutable checkpoints', () => {
    const database = createInMemoryDatabase();
    const repositories = database.repositories;
    const initialState = {
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson' as const,
      activeSectionId: null,
      completedSectionIds: [],
    };

    expect(repositories.lessonPlayerStates.getByLesson('week-1-day-1')).toBeUndefined();
    expect(
      repositories.lessonPlayerStates.save({
        lessonId: 'week-1-day-1',
        state: initialState,
      }).state,
    ).toEqual(initialState);
    expect(() =>
      repositories.lessonPlayerStates.save({
        lessonId: 'week-1-day-2',
        state: initialState,
      }),
    ).toThrow('Lesson state must match its storage lesson ID.');
    expect(repositories.lessonPlayerStates.getByLesson('week-1-day-2')).toBeUndefined();

    const first = repositories.lessonPlayerCheckpoints.create({
      lessonId: 'week-1-day-1',
      state: initialState,
    });
    const second = repositories.lessonPlayerCheckpoints.create({
      lessonId: 'week-1-day-1',
      state: { ...initialState, activeTab: 'practice' },
    });

    expect(first.sequence).toBe(1);
    expect(second.sequence).toBe(2);
    expect(repositories.lessonPlayerCheckpoints.countByLesson('week-1-day-1')).toBe(2);
    expect(repositories.lessonPlayerCheckpoints.listByLesson('week-1-day-1')).toEqual([
      first,
      second,
    ]);
    expect(repositories.lessonPlayerStates.getByLesson('week-1-day-1')?.state.activeTab).toBe(
      'practice',
    );
    database.close();
  });

  it('supports CRUD for the M0/M1 records and preserves typed JSON', () => {
    const database = createInMemoryDatabase();
    const repositories = database.repositories;
    const { user, course, phase, storedLesson, session } = setupLearningRecords(repositories);

    expect(repositories.users.getById(user.id)?.displayName).toBe('Learner');
    expect(repositories.users.list()).toHaveLength(1);
    expect(repositories.users.update(user.id, { displayName: 'Updated learner' }).displayName).toBe(
      'Updated learner',
    );

    expect(repositories.courses.getById(course.id)?.title).toBe('Learn to Vibe Code');
    expect(
      repositories.courses.update(course.id, { title: 'Updated course', version: '2' }).version,
    ).toBe('2');
    expect(repositories.phases.listByCourse(course.id)).toHaveLength(1);
    expect(
      repositories.phases.update(phase.id, { title: 'Updated phase', position: 2 }).position,
    ).toBe(2);
    expect(repositories.lessons.getById(storedLesson.lesson.id)?.lesson).toEqual(lesson);
    expect(repositories.lessons.listByPhase(phase.id)).toHaveLength(1);

    const updatedLesson = { ...lesson, title: 'Updated lesson' };
    expect(
      repositories.lessons.update(lesson.id, { position: 2, lesson: updatedLesson }).lesson.title,
    ).toBe('Updated lesson');

    expect(repositories.toolSessions.getById(session.id)?.state).toEqual({ draft: 'initial' });
    expect(
      repositories.toolSessions.update(session.id, {
        status: 'completed',
        state: { draft: 'finished' },
      }).status,
    ).toBe('completed');
    expect(repositories.toolSessions.listByLesson(user.id, lesson.id)).toHaveLength(1);

    const checkpoint = repositories.checkpoints.create({
      id: 'checkpoint-1',
      toolSessionId: session.id,
      sequence: 1,
      label: 'First draft',
      content: { text: 'draft' },
    });
    expect(repositories.checkpoints.getById(checkpoint.id)?.content).toEqual({ text: 'draft' });
    expect(repositories.checkpoints.listBySession(session.id)).toHaveLength(1);
    expect(
      repositories.checkpoints.update(checkpoint.id, { label: 'Updated draft', content: ['new'] })
        .label,
    ).toBe('Updated draft');

    const submission = repositories.submissions.create({
      id: 'submission-1',
      userId: user.id,
      lessonId: lesson.id,
      toolSessionId: session.id,
      content: 'A clear result',
    });
    expect(repositories.submissions.getById(submission.id)?.content).toBe('A clear result');
    expect(repositories.submissions.listByLesson(user.id, lesson.id)).toHaveLength(1);
    expect(
      repositories.submissions.update(submission.id, { content: 'Updated result' }).content,
    ).toBe('Updated result');

    const savedScore = repositories.scores.create({
      id: 'score-1',
      submissionId: submission.id,
      score,
    });
    expect(repositories.scores.getById(savedScore.id)?.score).toEqual(score);
    expect(repositories.scores.getBySubmission(submission.id)?.score.overallScore).toBe(80);
    expect(repositories.scores.getBestForLesson(user.id, lesson.id)?.score.overallScore).toBe(80);
    const revisedScore: Score = {
      ...score,
      overallScore: 81,
      dimensions: score.dimensions.map((dimension) => ({ ...dimension, score: 81 })),
    };
    expect(repositories.scores.update(savedScore.id, { score: revisedScore }).score).toEqual(
      revisedScore,
    );
    expect(() =>
      repositories.submissions.update(submission.id, { content: 'Changed after scoring' }),
    ).toThrow(/immutable/);

    const userMessage: TutorMessage = {
      id: 'request-1',
      role: 'user',
      mode: 'coach',
      content: 'Can you help?',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const savedMessage = repositories.aiMessages.create({
      userId: user.id,
      lessonId: lesson.id,
      message: userMessage,
    });
    expect(repositories.aiMessages.getById(savedMessage.id)?.message).toEqual(userMessage);
    expect(repositories.aiMessages.listByLesson(user.id, lesson.id)).toHaveLength(1);
    const assistantMessage: TutorMessage = {
      ...userMessage,
      role: 'assistant',
      content: 'Try breaking the task down.',
    };
    expect(
      repositories.aiMessages.update(savedMessage.id, { message: assistantMessage }).message,
    ).toEqual(assistantMessage);

    const specPack = repositories.specPacks.create({
      id: 'spec-pack-1',
      userId: user.id,
      courseId: course.id,
      version: 1,
      content: { requirements: ['local-first'] },
    });
    expect(repositories.specPacks.getById(specPack.id)?.content).toEqual({
      requirements: ['local-first'],
    });
    expect(repositories.specPacks.getByCourse(user.id, course.id)?.id).toBe(specPack.id);
    expect(
      repositories.specPacks.update(specPack.id, { version: 2, content: { updated: true } })
        .version,
    ).toBe(2);

    const achievement = repositories.achievements.create({
      id: 'achievement-1',
      userId: user.id,
      code: 'first-step',
      title: 'First step',
      metadata: { xp: 10 },
    });
    expect(repositories.achievements.getById(achievement.id)?.metadata).toEqual({ xp: 10 });
    expect(repositories.achievements.listByUser(user.id)).toHaveLength(1);
    expect(
      repositories.achievements.update(achievement.id, { title: 'Updated', metadata: { xp: 20 } })
        .title,
    ).toBe('Updated');

    expect(repositories.achievements.delete(achievement.id)).toBe(true);
    expect(repositories.aiMessages.delete(savedMessage.id)).toBe(true);
    expect(repositories.specPacks.delete(specPack.id)).toBe(true);
    expect(repositories.scores.delete(savedScore.id)).toBe(true);
    expect(repositories.submissions.delete(submission.id)).toBe(true);
    expect(repositories.checkpoints.delete(checkpoint.id)).toBe(true);
    expect(repositories.toolSessions.delete(session.id)).toBe(true);
    expect(repositories.lessons.delete(lesson.id)).toBe(true);
    expect(repositories.phases.delete(phase.id)).toBe(true);
    expect(repositories.courses.delete(course.id)).toBe(true);
    expect(repositories.users.delete(user.id)).toBe(true);
    expect(repositories.users.delete(user.id)).toBe(false);
    database.close();
  });

  it('uses bound values and enforces foreign keys including session ownership', () => {
    const database = createInMemoryDatabase();
    const { user, course, phase, storedLesson, session } = setupLearningRecords(
      database.repositories,
    );
    const otherUser = database.repositories.users.create({
      id: 'other-user',
      displayName: 'Other learner',
    });

    expect(
      database.repositories.users.create({
        id: 'injection-safe',
        displayName: "'; DROP TABLE users; --",
      }).displayName,
    ).toBe("'; DROP TABLE users; --");
    expect(database.repositories.users.getById(user.id)).toBeDefined();
    expect(() =>
      database.repositories.submissions.create({
        userId: otherUser.id,
        lessonId: storedLesson.lesson.id,
        toolSessionId: session.id,
        content: 'cross-account',
      }),
    ).toThrow();
    expect(() => database.repositories.courses.delete(course.id)).toThrow();
    expect(database.repositories.phases.getById(phase.id)).toBeDefined();
    database.close();
  });

  it('rejects a score without its submission and malformed shared records', () => {
    const database = createInMemoryDatabase();
    const repositories = database.repositories;

    expect(() => repositories.scores.create({ submissionId: 'missing', score })).toThrow();
    expect(() =>
      repositories.lessons.create({
        phaseId: 'missing',
        position: 1,
        lesson: { ...lesson, id: 'invalid lesson id' },
      }),
    ).toThrow();
    database.close();
  });
});
