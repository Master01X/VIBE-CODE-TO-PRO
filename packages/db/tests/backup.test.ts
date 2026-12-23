import { describe, expect, it } from 'vitest';
import type { Lesson, Score, TutorMessage } from '@learn-to-vibe-code/shared';
import { createInMemoryDatabase } from '../src/database.js';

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
    { dimensionId: 'clarity', score: 80, evidence: 'A clear result' },
    { dimensionId: 'accuracy', score: 80, evidence: 'A clear result' },
    { dimensionId: 'structure', score: 80, evidence: 'A clear result' },
    { dimensionId: 'reflection', score: 80, evidence: 'A clear result' },
  ],
  strengths: ['The work is clear.'],
  gaps: ['Add one detail.'],
  nextAction: 'Add a detail.',
  verdict: 'pass',
};

const createBackupFixture = () => {
  const database = createInMemoryDatabase();
  const repositories = database.repositories;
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
  const storedLesson = repositories.lessons.create({ phaseId: phase.id, position: 1, lesson });
  const session = repositories.toolSessions.create({
    id: 'session-1',
    userId: user.id,
    lessonId: storedLesson.lesson.id,
    state: { draft: 'initial' },
  });
  repositories.checkpoints.create({
    id: 'checkpoint-1',
    toolSessionId: session.id,
    sequence: 1,
    label: 'First draft',
    content: { text: 'draft' },
  });
  const submission = repositories.submissions.create({
    id: 'submission-1',
    userId: user.id,
    lessonId: storedLesson.lesson.id,
    toolSessionId: session.id,
    content: 'A clear result for the workspace.',
  });
  repositories.scores.create({ id: 'score-1', submissionId: submission.id, score });
  const message: TutorMessage = {
    id: 'request-1',
    role: 'user',
    mode: 'coach',
    content: 'Can you help?',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  repositories.aiMessages.create({
    userId: user.id,
    lessonId: storedLesson.lesson.id,
    message,
  });
  repositories.specPacks.create({
    id: 'spec-pack-1',
    userId: user.id,
    courseId: course.id,
    version: 1,
    content: { requirements: ['local-first'] },
  });
  repositories.achievements.create({
    id: 'achievement-1',
    userId: user.id,
    code: 'first-step',
    title: 'First step',
    metadata: { xp: 10 },
  });
  return database;
};

describe('database backup service', () => {
  it('exports and restores all allowlisted domain records', () => {
    const source = createBackupFixture();
    const backup = source.backup.exportData();
    const destination = createInMemoryDatabase();

    destination.backup.importData(backup);

    expect(destination.backup.exportData()).toEqual(backup);
    source.close();
    destination.close();
  });

  it('leaves existing records unchanged when relationship validation fails', () => {
    const database = createBackupFixture();
    const existingData = database.backup.exportData();
    const invalidData = {
      ...existingData,
      phases: existingData.phases.map((phase) => ({ ...phase, courseId: 'missing-course' })),
    };

    expect(() => database.backup.importData(invalidData)).toThrow(
      'Backup data contains inconsistent records.',
    );
    expect(database.backup.exportData()).toEqual(existingData);
    database.close();
  });

  it('rejects imported scores that disagree with the stored rubric', () => {
    const database = createBackupFixture();
    const existingData = database.backup.exportData();
    const invalidData = {
      ...existingData,
      scores: existingData.scores.map((storedScore) => ({
        ...storedScore,
        score: { ...storedScore.score, overallScore: 79 },
      })),
    };

    expect(() => database.backup.importData(invalidData)).toThrow();
    expect(database.backup.exportData()).toEqual(existingData);
    database.close();
  });

  it('restores a score marked before the lesson got new marking points', () => {
    const source = createBackupFixture();
    const backup = source.backup.exportData();
    const { lesson } = backup.lessons[0]!;
    const renamed = {
      ...backup,
      lessons: [
        {
          ...backup.lessons[0]!,
          lesson: {
            ...lesson,
            rubric: {
              ...lesson.rubric,
              dimensions: lesson.rubric.dimensions.map((dimension, index) => ({
                ...dimension,
                id: `new-${index}`,
              })),
            },
          },
        },
      ],
    };
    const destination = createInMemoryDatabase();

    destination.backup.importData(renamed);

    expect(destination.backup.exportData().scores).toEqual(backup.scores);
    source.close();
    destination.close();
  });

  it('rolls back a failed database replacement', () => {
    const database = createBackupFixture();
    const existingData = database.backup.exportData();
    const invalidData = {
      ...existingData,
      users: [...existingData.users, existingData.users[0]!],
    };

    expect(() => database.backup.importData(invalidData)).toThrow();
    expect(database.backup.exportData()).toEqual(existingData);
    database.close();
  });
});
