import {
  BackupDataSchema,
  ScoreSchema,
  createModelScoreOutputSchemaForRubric,
  createScoreSchemaForRubric,
  type BackupData,
} from '@learn-to-vibe-code/shared';
import type Database from 'better-sqlite3';

type SqliteDatabase = Database.Database;

interface UserRow {
  id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
}

interface CourseRow {
  id: string;
  title: string;
  version: string;
  created_at: string;
  updated_at: string;
}

interface PhaseRow {
  id: string;
  course_id: string;
  title: string;
  position: number;
  created_at: string;
  updated_at: string;
}

interface LessonRow {
  phase_id: string;
  position: number;
  lesson_json: string;
  created_at: string;
  updated_at: string;
}

interface ToolSessionRow {
  id: string;
  user_id: string;
  lesson_id: string;
  status: 'active' | 'completed';
  state_json: string;
  created_at: string;
  updated_at: string;
}

interface CheckpointRow {
  id: string;
  tool_session_id: string;
  sequence: number;
  label: string;
  content_json: string;
  created_at: string;
}

interface SubmissionRow {
  id: string;
  user_id: string;
  lesson_id: string;
  tool_session_id: string | null;
  content: string;
  created_at: string;
}

interface ScoreRow {
  id: string;
  submission_id: string;
  score_json: string;
  created_at: string;
}

interface AiMessageRow {
  id: string;
  user_id: string;
  lesson_id: string;
  request_id: string;
  role: 'user' | 'assistant';
  mode: BackupData['aiMessages'][number]['message']['mode'];
  content: string;
  created_at: string;
}

interface SpecPackRow {
  id: string;
  user_id: string;
  course_id: string;
  version: number;
  content_json: string;
  created_at: string;
  updated_at: string;
}

interface AchievementRow {
  id: string;
  user_id: string;
  code: string;
  title: string;
  metadata_json: string;
  earned_at: string;
}

const parseJson = (value: string): unknown => JSON.parse(value);

const serializeJson = (value: unknown): string => {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError('Backup value is not serializable.');
  return serialized;
};

const assertReferences = (data: BackupData): void => {
  const userIds = new Set(data.users.map(({ id }) => id));
  const courseIds = new Set(data.courses.map(({ id }) => id));
  const phaseIds = new Set(data.phases.map(({ id }) => id));
  const lessonById = new Map(data.lessons.map(({ lesson }) => [lesson.id, lesson]));
  const sessionById = new Map(data.toolSessions.map((session) => [session.id, session]));
  const submissionById = new Map(data.submissions.map((submission) => [submission.id, submission]));

  if (data.phases.some((phase) => !courseIds.has(phase.courseId))) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (data.lessons.some((lesson) => !phaseIds.has(lesson.phaseId))) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (
    data.toolSessions.some(
      (session) => !userIds.has(session.userId) || !lessonById.has(session.lessonId),
    )
  ) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (data.checkpoints.some((checkpoint) => !sessionById.has(checkpoint.toolSessionId))) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (
    data.submissions.some((submission) => {
      if (!userIds.has(submission.userId) || !lessonById.has(submission.lessonId)) return true;
      if (submission.toolSessionId === null) return false;
      const session = sessionById.get(submission.toolSessionId);
      return (
        session === undefined ||
        session.userId !== submission.userId ||
        session.lessonId !== submission.lessonId
      );
    })
  ) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (
    data.aiMessages.some(
      (message) => !userIds.has(message.userId) || !lessonById.has(message.lessonId),
    )
  ) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (
    data.specPacks.some(
      (specPack) => !userIds.has(specPack.userId) || !courseIds.has(specPack.courseId),
    )
  ) {
    throw new TypeError('Backup data contains inconsistent records.');
  }
  if (data.achievements.some((achievement) => !userIds.has(achievement.userId))) {
    throw new TypeError('Backup data contains inconsistent records.');
  }

  for (const storedScore of data.scores) {
    const submission = submissionById.get(storedScore.submissionId);
    const lesson = submission && lessonById.get(submission.lessonId);
    if (submission === undefined || lesson === undefined) {
      throw new TypeError('Backup data contains inconsistent records.');
    }

    // A lesson's marking points can change between app versions. A score marked with the earlier
    // points is still the learner's record, so check its shape instead of refusing the backup.
    const rubricIds = lesson.rubric.dimensions.map(({ id }) => id);
    const scoreIds = storedScore.score.dimensions.map(({ dimensionId }) => dimensionId);
    if (scoreIds.some((id) => !rubricIds.includes(id))) {
      ScoreSchema.parse(storedScore.score);
      continue;
    }

    const score = createScoreSchemaForRubric(lesson.rubric).parse(storedScore.score);
    const modelOutput = {
      dimensions: score.dimensions,
      strengths: score.strengths,
      gaps: score.gaps,
      nextAction: score.nextAction,
    };
    createModelScoreOutputSchemaForRubric(lesson.rubric, submission.content).parse(modelOutput);
  }
};

export const createBackupService = (database: SqliteDatabase) => {
  const selectRows = <Row extends object>(query: string): Row[] =>
    database.prepare(query).all() as Row[];

  const exportData = (): BackupData =>
    BackupDataSchema.parse({
      users: selectRows<UserRow>(
        'SELECT id, display_name, created_at, updated_at FROM users ORDER BY id',
      ).map(({ id, display_name, created_at, updated_at }) => ({
        id,
        displayName: display_name,
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      courses: selectRows<CourseRow>(
        'SELECT id, title, version, created_at, updated_at FROM courses ORDER BY id',
      ).map(({ id, title, version, created_at, updated_at }) => ({
        id,
        title,
        version,
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      phases: selectRows<PhaseRow>(
        'SELECT id, course_id, title, position, created_at, updated_at FROM phases ORDER BY id',
      ).map(({ id, course_id, title, position, created_at, updated_at }) => ({
        id,
        courseId: course_id,
        title,
        position,
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      lessons: selectRows<LessonRow>(
        'SELECT phase_id, position, lesson_json, created_at, updated_at FROM lessons ORDER BY id',
      ).map(({ phase_id, position, lesson_json, created_at, updated_at }) => ({
        phaseId: phase_id,
        position,
        lesson: parseJson(lesson_json),
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      toolSessions: selectRows<ToolSessionRow>(
        'SELECT id, user_id, lesson_id, status, state_json, created_at, updated_at FROM tool_sessions ORDER BY id',
      ).map(({ id, user_id, lesson_id, status, state_json, created_at, updated_at }) => ({
        id,
        userId: user_id,
        lessonId: lesson_id,
        status,
        state: parseJson(state_json),
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      checkpoints: selectRows<CheckpointRow>(
        'SELECT id, tool_session_id, sequence, label, content_json, created_at FROM checkpoints ORDER BY id',
      ).map(({ id, tool_session_id, sequence, label, content_json, created_at }) => ({
        id,
        toolSessionId: tool_session_id,
        sequence,
        label,
        content: parseJson(content_json),
        createdAt: created_at,
      })),
      submissions: selectRows<SubmissionRow>(
        'SELECT id, user_id, lesson_id, tool_session_id, content, created_at FROM submissions ORDER BY id',
      ).map(({ id, user_id, lesson_id, tool_session_id, content, created_at }) => ({
        id,
        userId: user_id,
        lessonId: lesson_id,
        toolSessionId: tool_session_id,
        content,
        createdAt: created_at,
      })),
      scores: selectRows<ScoreRow>(
        'SELECT id, submission_id, score_json, created_at FROM scores ORDER BY id',
      ).map(({ id, submission_id, score_json, created_at }) => ({
        id,
        submissionId: submission_id,
        score: parseJson(score_json),
        createdAt: created_at,
      })),
      aiMessages: selectRows<AiMessageRow>(
        'SELECT id, user_id, lesson_id, request_id, role, mode, content, created_at FROM ai_messages ORDER BY id',
      ).map(({ id, user_id, lesson_id, request_id, role, mode, content, created_at }) => ({
        id,
        userId: user_id,
        lessonId: lesson_id,
        message: { id: request_id, role, mode, content, createdAt: created_at },
      })),
      specPacks: selectRows<SpecPackRow>(
        'SELECT id, user_id, course_id, version, content_json, created_at, updated_at FROM spec_packs ORDER BY id',
      ).map(({ id, user_id, course_id, version, content_json, created_at, updated_at }) => ({
        id,
        userId: user_id,
        courseId: course_id,
        version,
        content: parseJson(content_json),
        createdAt: created_at,
        updatedAt: updated_at,
      })),
      achievements: selectRows<AchievementRow>(
        'SELECT id, user_id, code, title, metadata_json, earned_at FROM achievements ORDER BY id',
      ).map(({ id, user_id, code, title, metadata_json, earned_at }) => ({
        id,
        userId: user_id,
        code,
        title,
        metadata: parseJson(metadata_json),
        earnedAt: earned_at,
      })),
    });

  const importData = (input: unknown): void => {
    const data = BackupDataSchema.parse(input);
    assertReferences(data);

    database
      .transaction((backup: BackupData) => {
        database.exec(`
          DELETE FROM scores;
          DELETE FROM submissions;
          DELETE FROM checkpoints;
          DELETE FROM tool_sessions;
          DELETE FROM ai_messages;
          DELETE FROM spec_packs;
          DELETE FROM achievements;
          DELETE FROM lessons;
          DELETE FROM phases;
          DELETE FROM courses;
          DELETE FROM users;
        `);

        const insertUser = database.prepare(
          'INSERT INTO users (id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)',
        );
        for (const user of backup.users) {
          insertUser.run(user.id, user.displayName, user.createdAt, user.updatedAt);
        }

        const insertCourse = database.prepare(
          'INSERT INTO courses (id, title, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        );
        for (const course of backup.courses) {
          insertCourse.run(
            course.id,
            course.title,
            course.version,
            course.createdAt,
            course.updatedAt,
          );
        }

        const insertPhase = database.prepare(
          'INSERT INTO phases (id, course_id, title, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        );
        for (const phase of backup.phases) {
          insertPhase.run(
            phase.id,
            phase.courseId,
            phase.title,
            phase.position,
            phase.createdAt,
            phase.updatedAt,
          );
        }

        const insertLesson = database.prepare(
          'INSERT INTO lessons (id, phase_id, title, week, day, position, estimated_minutes, lesson_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        );
        for (const storedLesson of backup.lessons) {
          insertLesson.run(
            storedLesson.lesson.id,
            storedLesson.phaseId,
            storedLesson.lesson.title,
            storedLesson.lesson.week,
            storedLesson.lesson.day,
            storedLesson.position,
            storedLesson.lesson.estimatedMinutes,
            serializeJson(storedLesson.lesson),
            storedLesson.createdAt,
            storedLesson.updatedAt,
          );
        }

        const insertToolSession = database.prepare(
          'INSERT INTO tool_sessions (id, user_id, lesson_id, status, state_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        );
        for (const session of backup.toolSessions) {
          insertToolSession.run(
            session.id,
            session.userId,
            session.lessonId,
            session.status,
            serializeJson(session.state),
            session.createdAt,
            session.updatedAt,
          );
        }

        const insertCheckpoint = database.prepare(
          'INSERT INTO checkpoints (id, tool_session_id, sequence, label, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        );
        for (const checkpoint of backup.checkpoints) {
          insertCheckpoint.run(
            checkpoint.id,
            checkpoint.toolSessionId,
            checkpoint.sequence,
            checkpoint.label,
            serializeJson(checkpoint.content),
            checkpoint.createdAt,
          );
        }

        const insertSubmission = database.prepare(
          'INSERT INTO submissions (id, user_id, lesson_id, tool_session_id, content, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        );
        for (const submission of backup.submissions) {
          insertSubmission.run(
            submission.id,
            submission.userId,
            submission.lessonId,
            submission.toolSessionId,
            submission.content,
            submission.createdAt,
          );
        }

        const insertScore = database.prepare(
          'INSERT INTO scores (id, submission_id, overall_score, verdict, score_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        );
        for (const storedScore of backup.scores) {
          insertScore.run(
            storedScore.id,
            storedScore.submissionId,
            storedScore.score.overallScore,
            storedScore.score.verdict,
            serializeJson(storedScore.score),
            storedScore.createdAt,
          );
        }

        const insertAiMessage = database.prepare(
          'INSERT INTO ai_messages (id, user_id, lesson_id, request_id, role, mode, content, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        );
        for (const aiMessage of backup.aiMessages) {
          insertAiMessage.run(
            aiMessage.id,
            aiMessage.userId,
            aiMessage.lessonId,
            aiMessage.message.id,
            aiMessage.message.role,
            aiMessage.message.mode,
            aiMessage.message.content,
            aiMessage.message.createdAt,
          );
        }

        const insertSpecPack = database.prepare(
          'INSERT INTO spec_packs (id, user_id, course_id, version, content_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        );
        for (const specPack of backup.specPacks) {
          insertSpecPack.run(
            specPack.id,
            specPack.userId,
            specPack.courseId,
            specPack.version,
            serializeJson(specPack.content),
            specPack.createdAt,
            specPack.updatedAt,
          );
        }

        const insertAchievement = database.prepare(
          'INSERT INTO achievements (id, user_id, code, title, metadata_json, earned_at) VALUES (?, ?, ?, ?, ?, ?)',
        );
        for (const achievement of backup.achievements) {
          insertAchievement.run(
            achievement.id,
            achievement.userId,
            achievement.code,
            achievement.title,
            serializeJson(achievement.metadata),
            achievement.earnedAt,
          );
        }
      })
      .immediate(data);
  };

  return { exportData, importData };
};
