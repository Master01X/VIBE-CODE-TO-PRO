import { randomUUID } from 'node:crypto';
import {
  LessonSchema,
  LessonPlayerStateSchema,
  ScoreSchema,
  TutorMessageSchema,
  createModelScoreOutputSchemaForRubric,
  createScoreSchemaForRubric,
  type Lesson,
  type LessonPlayerState,
  type Score,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import type Database from 'better-sqlite3';
import type {
  Achievement,
  AchievementInput,
  AiMessage,
  AiMessageInput,
  Checkpoint,
  CheckpointInput,
  Course,
  CourseInput,
  JsonValue,
  LessonPlayerCheckpoint,
  LessonPlayerCheckpointInput,
  LessonPlayerStateInput,
  LessonPlayerStateRecord,
  LessonInput,
  Phase,
  PhaseInput,
  ScoreInput,
  SpecPack,
  SpecPackInput,
  StoredLesson,
  StoredScore,
  Submission,
  SubmissionInput,
  ToolSession,
  ToolSessionInput,
  User,
  UserInput,
} from './types.js';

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
  id: string;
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

interface LessonPlayerStateRow {
  lesson_id: string;
  state_json: string;
  updated_at: string;
}

interface LessonPlayerCheckpointRow {
  id: string;
  lesson_id: string;
  sequence: number;
  state_json: string;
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
  message_json: string;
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

export class RecordNotFoundError extends Error {
  constructor(entity: string, id: string) {
    super(`${entity} "${id}" does not exist.`);
    this.name = 'RecordNotFoundError';
  }
}

const now = (): string => new Date().toISOString();
const newId = (): string => randomUUID();

const json = (value: JsonValue | LessonPlayerState): string => {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError('Value cannot be serialized as JSON.');
  return serialized;
};

const parseJson = <Value>(value: string): Value => JSON.parse(value) as Value;

const mapUser = (row: UserRow): User => ({
  id: row.id,
  displayName: row.display_name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapCourse = (row: CourseRow): Course => ({
  id: row.id,
  title: row.title,
  version: row.version,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapPhase = (row: PhaseRow): Phase => ({
  id: row.id,
  courseId: row.course_id,
  title: row.title,
  position: row.position,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapLesson = (row: LessonRow): StoredLesson => ({
  phaseId: row.phase_id,
  position: row.position,
  lesson: LessonSchema.parse(parseJson<Lesson>(row.lesson_json)),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapToolSession = (row: ToolSessionRow): ToolSession => ({
  id: row.id,
  userId: row.user_id,
  lessonId: row.lesson_id,
  status: row.status,
  state: parseJson<JsonValue>(row.state_json),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapCheckpoint = (row: CheckpointRow): Checkpoint => ({
  id: row.id,
  toolSessionId: row.tool_session_id,
  sequence: row.sequence,
  label: row.label,
  content: parseJson<JsonValue>(row.content_json),
  createdAt: row.created_at,
});

const mapLessonPlayerState = (row: LessonPlayerStateRow): LessonPlayerStateRecord => ({
  lessonId: row.lesson_id,
  state: LessonPlayerStateSchema.parse(parseJson<JsonValue>(row.state_json)),
  updatedAt: row.updated_at,
});

const mapLessonPlayerCheckpoint = (row: LessonPlayerCheckpointRow): LessonPlayerCheckpoint => ({
  id: row.id,
  lessonId: row.lesson_id,
  sequence: row.sequence,
  state: LessonPlayerStateSchema.parse(parseJson<JsonValue>(row.state_json)),
  createdAt: row.created_at,
});

const mapSubmission = (row: SubmissionRow): Submission => ({
  id: row.id,
  userId: row.user_id,
  lessonId: row.lesson_id,
  toolSessionId: row.tool_session_id,
  content: row.content,
  createdAt: row.created_at,
});

const mapScore = (row: ScoreRow): StoredScore => ({
  id: row.id,
  submissionId: row.submission_id,
  score: ScoreSchema.parse(parseJson<Score>(row.score_json)),
  createdAt: row.created_at,
});

const mapAiMessage = (row: AiMessageRow): AiMessage => ({
  id: row.id,
  userId: row.user_id,
  lessonId: row.lesson_id,
  message: TutorMessageSchema.parse(parseJson<TutorMessage>(row.message_json)),
});

const mapSpecPack = (row: SpecPackRow): SpecPack => ({
  id: row.id,
  userId: row.user_id,
  courseId: row.course_id,
  version: row.version,
  content: parseJson<JsonValue>(row.content_json),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapAchievement = (row: AchievementRow): Achievement => ({
  id: row.id,
  userId: row.user_id,
  code: row.code,
  title: row.title,
  metadata: parseJson<JsonValue>(row.metadata_json),
  earnedAt: row.earned_at,
});

const validateScoreForSubmission = (
  database: SqliteDatabase,
  submissionId: string,
  score: Score,
): Score => {
  const row = database
    .prepare(
      'SELECT submissions.content, lessons.lesson_json FROM submissions JOIN lessons ON lessons.id = submissions.lesson_id WHERE submissions.id = ?',
    )
    .get(submissionId) as { content: string; lesson_json: string } | undefined;
  if (!row) throw new RecordNotFoundError('Submission', submissionId);

  const lesson = LessonSchema.parse(parseJson<Lesson>(row.lesson_json));
  const storedScore = createScoreSchemaForRubric(lesson.rubric).parse(score);
  const modelOutput = {
    dimensions: storedScore.dimensions,
    strengths: storedScore.strengths,
    gaps: storedScore.gaps,
    nextAction: storedScore.nextAction,
  };
  createModelScoreOutputSchemaForRubric(lesson.rubric, row.content).parse(modelOutput);
  return storedScore;
};

const updateOne = (changes: number, entity: string, id: string): void => {
  if (changes === 0) throw new RecordNotFoundError(entity, id);
};

const deleteOne = (database: SqliteDatabase, table: string, entity: string, id: string): boolean =>
  database.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id).changes > 0;

export const createRepositories = (database: SqliteDatabase) => {
  const users = {
    create(input: UserInput): User {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare('INSERT INTO users (id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)')
        .run(id, input.displayName, timestamp, timestamp);
      return users.getById(id)!;
    },
    getById(id: string): User | undefined {
      const row = database.prepare('SELECT * FROM users WHERE id = ?').get(id) as
        UserRow | undefined;
      return row && mapUser(row);
    },
    list(): User[] {
      return (
        database.prepare('SELECT * FROM users ORDER BY created_at, id').all() as UserRow[]
      ).map(mapUser);
    },
    update(id: string, input: Pick<UserInput, 'displayName'>): User {
      const result = database
        .prepare('UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?')
        .run(input.displayName, now(), id);
      updateOne(result.changes, 'User', id);
      return users.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'users', 'User', id);
    },
  };

  const courses = {
    create(input: CourseInput): Course {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO courses (id, title, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(id, input.title, input.version, timestamp, timestamp);
      return courses.getById(id)!;
    },
    getById(id: string): Course | undefined {
      const row = database.prepare('SELECT * FROM courses WHERE id = ?').get(id) as
        CourseRow | undefined;
      return row && mapCourse(row);
    },
    list(): Course[] {
      return (
        database.prepare('SELECT * FROM courses ORDER BY created_at, id').all() as CourseRow[]
      ).map(mapCourse);
    },
    update(id: string, input: Pick<CourseInput, 'title' | 'version'>): Course {
      const result = database
        .prepare('UPDATE courses SET title = ?, version = ?, updated_at = ? WHERE id = ?')
        .run(input.title, input.version, now(), id);
      updateOne(result.changes, 'Course', id);
      return courses.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'courses', 'Course', id);
    },
  };

  const phases = {
    create(input: PhaseInput): Phase {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO phases (id, course_id, title, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(id, input.courseId, input.title, input.position, timestamp, timestamp);
      return phases.getById(id)!;
    },
    getById(id: string): Phase | undefined {
      const row = database.prepare('SELECT * FROM phases WHERE id = ?').get(id) as
        PhaseRow | undefined;
      return row && mapPhase(row);
    },
    listByCourse(courseId: string): Phase[] {
      return (
        database
          .prepare('SELECT * FROM phases WHERE course_id = ? ORDER BY position')
          .all(courseId) as PhaseRow[]
      ).map(mapPhase);
    },
    update(id: string, input: Pick<PhaseInput, 'title' | 'position'>): Phase {
      const result = database
        .prepare('UPDATE phases SET title = ?, position = ?, updated_at = ? WHERE id = ?')
        .run(input.title, input.position, now(), id);
      updateOne(result.changes, 'Phase', id);
      return phases.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'phases', 'Phase', id);
    },
  };

  const lessons = {
    create(input: LessonInput): StoredLesson {
      const lesson = LessonSchema.parse(input.lesson);
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO lessons (id, phase_id, title, week, day, position, estimated_minutes, lesson_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          lesson.id,
          input.phaseId,
          lesson.title,
          lesson.week,
          lesson.day,
          input.position,
          lesson.estimatedMinutes,
          JSON.stringify(lesson),
          timestamp,
          timestamp,
        );
      return lessons.getById(lesson.id)!;
    },
    getById(id: string): StoredLesson | undefined {
      const row = database.prepare('SELECT * FROM lessons WHERE id = ?').get(id) as
        LessonRow | undefined;
      return row && mapLesson(row);
    },
    listByPhase(phaseId: string): StoredLesson[] {
      return (
        database
          .prepare('SELECT * FROM lessons WHERE phase_id = ? ORDER BY position')
          .all(phaseId) as LessonRow[]
      ).map(mapLesson);
    },
    update(id: string, input: Pick<LessonInput, 'position' | 'lesson'>): StoredLesson {
      const lesson = LessonSchema.parse(input.lesson);
      if (lesson.id !== id) throw new TypeError('Lesson ID cannot be changed.');
      const result = database
        .prepare(
          'UPDATE lessons SET title = ?, week = ?, day = ?, position = ?, estimated_minutes = ?, lesson_json = ?, updated_at = ? WHERE id = ?',
        )
        .run(
          lesson.title,
          lesson.week,
          lesson.day,
          input.position,
          lesson.estimatedMinutes,
          JSON.stringify(lesson),
          now(),
          id,
        );
      updateOne(result.changes, 'Lesson', id);
      return lessons.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'lessons', 'Lesson', id);
    },
  };

  const toolSessions = {
    create(input: ToolSessionInput): ToolSession {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          "INSERT INTO tool_sessions (id, user_id, lesson_id, status, state_json, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?)",
        )
        .run(id, input.userId, input.lessonId, json(input.state ?? {}), timestamp, timestamp);
      return toolSessions.getById(id)!;
    },
    getById(id: string): ToolSession | undefined {
      const row = database.prepare('SELECT * FROM tool_sessions WHERE id = ?').get(id) as
        ToolSessionRow | undefined;
      return row && mapToolSession(row);
    },
    listByLesson(userId: string, lessonId: string): ToolSession[] {
      return (
        database
          .prepare(
            'SELECT * FROM tool_sessions WHERE user_id = ? AND lesson_id = ? ORDER BY updated_at DESC',
          )
          .all(userId, lessonId) as ToolSessionRow[]
      ).map(mapToolSession);
    },
    update(id: string, input: { status: ToolSession['status']; state: JsonValue }): ToolSession {
      const result = database
        .prepare('UPDATE tool_sessions SET status = ?, state_json = ?, updated_at = ? WHERE id = ?')
        .run(input.status, json(input.state), now(), id);
      updateOne(result.changes, 'Tool session', id);
      return toolSessions.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'tool_sessions', 'Tool session', id);
    },
  };

  const lessonPlayerStates = {
    getByLesson(lessonId: string): LessonPlayerStateRecord | undefined {
      const row = database
        .prepare('SELECT * FROM lesson_player_states WHERE lesson_id = ?')
        .get(lessonId) as LessonPlayerStateRow | undefined;
      return row && mapLessonPlayerState(row);
    },
    save(input: LessonPlayerStateInput): LessonPlayerStateRecord {
      const state = LessonPlayerStateSchema.parse(input.state);
      if (state.activeLessonId !== input.lessonId) {
        throw new TypeError('Lesson state must match its storage lesson ID.');
      }
      const updatedAt = now();
      database
        .prepare(
          'INSERT INTO lesson_player_states (lesson_id, state_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(lesson_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at',
        )
        .run(input.lessonId, json(state), updatedAt);
      return lessonPlayerStates.getByLesson(input.lessonId)!;
    },
  };

  const lessonPlayerCheckpoints = {
    create(input: LessonPlayerCheckpointInput): LessonPlayerCheckpoint {
      const state = LessonPlayerStateSchema.parse(input.state);
      const createCheckpoint = database.transaction(
        (checkpointInput: LessonPlayerCheckpointInput): LessonPlayerCheckpoint => {
          const savedState = lessonPlayerStates.save(checkpointInput);
          const row = database
            .prepare(
              'SELECT COALESCE(MAX(sequence), 0) + 1 AS next_sequence FROM lesson_player_checkpoints WHERE lesson_id = ?',
            )
            .get(checkpointInput.lessonId) as { next_sequence: number };
          const id = newId();
          const createdAt = now();
          database
            .prepare(
              'INSERT INTO lesson_player_checkpoints (id, lesson_id, sequence, state_json, created_at) VALUES (?, ?, ?, ?, ?)',
            )
            .run(
              id,
              checkpointInput.lessonId,
              row.next_sequence,
              json(savedState.state),
              createdAt,
            );
          return lessonPlayerCheckpoints.getById(id)!;
        },
      );
      return createCheckpoint({ ...input, state });
    },
    getById(id: string): LessonPlayerCheckpoint | undefined {
      const row = database
        .prepare('SELECT * FROM lesson_player_checkpoints WHERE id = ?')
        .get(id) as LessonPlayerCheckpointRow | undefined;
      return row && mapLessonPlayerCheckpoint(row);
    },
    listByLesson(lessonId: string): LessonPlayerCheckpoint[] {
      return (
        database
          .prepare('SELECT * FROM lesson_player_checkpoints WHERE lesson_id = ? ORDER BY sequence')
          .all(lessonId) as LessonPlayerCheckpointRow[]
      ).map(mapLessonPlayerCheckpoint);
    },
    countByLesson(lessonId: string): number {
      const row = database
        .prepare('SELECT COUNT(*) AS count FROM lesson_player_checkpoints WHERE lesson_id = ?')
        .get(lessonId) as { count: number };
      return row.count;
    },
  };

  const checkpoints = {
    create(input: CheckpointInput): Checkpoint {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO checkpoints (id, tool_session_id, sequence, label, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(id, input.toolSessionId, input.sequence, input.label, json(input.content), timestamp);
      return checkpoints.getById(id)!;
    },
    getById(id: string): Checkpoint | undefined {
      const row = database.prepare('SELECT * FROM checkpoints WHERE id = ?').get(id) as
        CheckpointRow | undefined;
      return row && mapCheckpoint(row);
    },
    listBySession(toolSessionId: string): Checkpoint[] {
      return (
        database
          .prepare('SELECT * FROM checkpoints WHERE tool_session_id = ? ORDER BY sequence')
          .all(toolSessionId) as CheckpointRow[]
      ).map(mapCheckpoint);
    },
    update(id: string, input: { label: string; content: JsonValue }): Checkpoint {
      const result = database
        .prepare('UPDATE checkpoints SET label = ?, content_json = ? WHERE id = ?')
        .run(input.label, json(input.content), id);
      updateOne(result.changes, 'Checkpoint', id);
      return checkpoints.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'checkpoints', 'Checkpoint', id);
    },
  };

  const submissions = {
    create(input: SubmissionInput): Submission {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO submissions (id, user_id, lesson_id, tool_session_id, content, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(
          id,
          input.userId,
          input.lessonId,
          input.toolSessionId ?? null,
          input.content,
          timestamp,
        );
      return submissions.getById(id)!;
    },
    getById(id: string): Submission | undefined {
      const row = database.prepare('SELECT * FROM submissions WHERE id = ?').get(id) as
        SubmissionRow | undefined;
      return row && mapSubmission(row);
    },
    listByLesson(userId: string, lessonId: string): Submission[] {
      return (
        database
          .prepare(
            'SELECT * FROM submissions WHERE user_id = ? AND lesson_id = ? ORDER BY created_at',
          )
          .all(userId, lessonId) as SubmissionRow[]
      ).map(mapSubmission);
    },
    listLessonIds(userId: string): string[] {
      return (
        database
          .prepare(
            'SELECT DISTINCT lesson_id FROM submissions WHERE user_id = ? ORDER BY lesson_id',
          )
          .all(userId) as { lesson_id: string }[]
      ).map((row) => row.lesson_id);
    },
    update(id: string, input: Pick<SubmissionInput, 'content'>): Submission {
      if (database.prepare('SELECT 1 FROM scores WHERE submission_id = ?').get(id)) {
        throw new Error('A scored submission is immutable; create a new submission to resubmit.');
      }
      const result = database
        .prepare('UPDATE submissions SET content = ? WHERE id = ?')
        .run(input.content, id);
      updateOne(result.changes, 'Submission', id);
      return submissions.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'submissions', 'Submission', id);
    },
  };

  const scores = {
    create(input: ScoreInput): StoredScore {
      const score = validateScoreForSubmission(database, input.submissionId, input.score);
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO scores (id, submission_id, overall_score, verdict, score_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(
          id,
          input.submissionId,
          score.overallScore,
          score.verdict,
          JSON.stringify(score),
          timestamp,
        );
      return scores.getById(id)!;
    },
    getById(id: string): StoredScore | undefined {
      const row = database.prepare('SELECT * FROM scores WHERE id = ?').get(id) as
        ScoreRow | undefined;
      return row && mapScore(row);
    },
    getBySubmission(submissionId: string): StoredScore | undefined {
      const row = database
        .prepare('SELECT * FROM scores WHERE submission_id = ?')
        .get(submissionId) as ScoreRow | undefined;
      return row && mapScore(row);
    },
    getBestForLesson(userId: string, lessonId: string): StoredScore | undefined {
      const row = database
        .prepare(
          'SELECT scores.* FROM scores JOIN submissions ON submissions.id = scores.submission_id WHERE submissions.user_id = ? AND submissions.lesson_id = ? ORDER BY scores.overall_score DESC, scores.created_at ASC LIMIT 1',
        )
        .get(userId, lessonId) as ScoreRow | undefined;
      return row && mapScore(row);
    },
    /** The newest scores of a lesson, newest first. */
    listRecentForLesson(userId: string, lessonId: string, limit: number): StoredScore[] {
      const rows = database
        .prepare(
          'SELECT scores.* FROM scores JOIN submissions ON submissions.id = scores.submission_id WHERE submissions.user_id = ? AND submissions.lesson_id = ? ORDER BY scores.created_at DESC, scores.rowid DESC LIMIT ?',
        )
        .all(userId, lessonId, limit) as ScoreRow[];
      return rows.map(mapScore);
    },
    update(id: string, input: Pick<ScoreInput, 'score'>): StoredScore {
      const storedScore = database
        .prepare('SELECT submission_id FROM scores WHERE id = ?')
        .get(id) as { submission_id: string } | undefined;
      if (!storedScore) throw new RecordNotFoundError('Score', id);
      const score = validateScoreForSubmission(database, storedScore.submission_id, input.score);
      const result = database
        .prepare('UPDATE scores SET overall_score = ?, verdict = ?, score_json = ? WHERE id = ?')
        .run(score.overallScore, score.verdict, JSON.stringify(score), id);
      updateOne(result.changes, 'Score', id);
      return scores.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'scores', 'Score', id);
    },
  };

  const aiMessages = {
    create(input: AiMessageInput): AiMessage {
      const message = TutorMessageSchema.parse(input.message);
      database
        .prepare(
          'INSERT INTO ai_messages (id, user_id, lesson_id, request_id, role, mode, content, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          input.id ?? message.id,
          input.userId,
          input.lessonId,
          message.id,
          message.role,
          message.mode,
          message.content,
          message.createdAt,
        );
      return aiMessages.getById(input.id ?? message.id)!;
    },
    getById(id: string): AiMessage | undefined {
      const row = database
        .prepare(
          "SELECT id, user_id, lesson_id, json_object('id', request_id, 'role', role, 'mode', mode, 'content', content, 'createdAt', created_at) AS message_json FROM ai_messages WHERE id = ?",
        )
        .get(id) as AiMessageRow | undefined;
      return row && mapAiMessage(row);
    },
    listByLesson(userId: string, lessonId: string): AiMessage[] {
      return (
        database
          .prepare(
            "SELECT id, user_id, lesson_id, json_object('id', request_id, 'role', role, 'mode', mode, 'content', content, 'createdAt', created_at) AS message_json FROM ai_messages WHERE user_id = ? AND lesson_id = ? ORDER BY created_at, id",
          )
          .all(userId, lessonId) as AiMessageRow[]
      ).map(mapAiMessage);
    },
    update(id: string, input: Pick<AiMessageInput, 'message'>): AiMessage {
      const message = TutorMessageSchema.parse(input.message);
      const result = database
        .prepare(
          'UPDATE ai_messages SET request_id = ?, role = ?, mode = ?, content = ?, created_at = ? WHERE id = ?',
        )
        .run(message.id, message.role, message.mode, message.content, message.createdAt, id);
      updateOne(result.changes, 'AI message', id);
      return aiMessages.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'ai_messages', 'AI message', id);
    },
  };

  const specPacks = {
    create(input: SpecPackInput): SpecPack {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO spec_packs (id, user_id, course_id, version, content_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .run(
          id,
          input.userId,
          input.courseId,
          input.version,
          json(input.content),
          timestamp,
          timestamp,
        );
      return specPacks.getById(id)!;
    },
    getById(id: string): SpecPack | undefined {
      const row = database.prepare('SELECT * FROM spec_packs WHERE id = ?').get(id) as
        SpecPackRow | undefined;
      return row && mapSpecPack(row);
    },
    getByCourse(userId: string, courseId: string): SpecPack | undefined {
      const row = database
        .prepare('SELECT * FROM spec_packs WHERE user_id = ? AND course_id = ?')
        .get(userId, courseId) as SpecPackRow | undefined;
      return row && mapSpecPack(row);
    },
    update(id: string, input: Pick<SpecPackInput, 'version' | 'content'>): SpecPack {
      const result = database
        .prepare('UPDATE spec_packs SET version = ?, content_json = ?, updated_at = ? WHERE id = ?')
        .run(input.version, json(input.content), now(), id);
      updateOne(result.changes, 'Spec Pack', id);
      return specPacks.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'spec_packs', 'Spec Pack', id);
    },
  };

  const achievements = {
    create(input: AchievementInput): Achievement {
      const id = input.id ?? newId();
      const timestamp = now();
      database
        .prepare(
          'INSERT INTO achievements (id, user_id, code, title, metadata_json, earned_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run(id, input.userId, input.code, input.title, json(input.metadata ?? {}), timestamp);
      return achievements.getById(id)!;
    },
    getById(id: string): Achievement | undefined {
      const row = database.prepare('SELECT * FROM achievements WHERE id = ?').get(id) as
        AchievementRow | undefined;
      return row && mapAchievement(row);
    },
    listByUser(userId: string): Achievement[] {
      return (
        database
          .prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY earned_at, code')
          .all(userId) as AchievementRow[]
      ).map(mapAchievement);
    },
    update(id: string, input: Pick<AchievementInput, 'title' | 'metadata'>): Achievement {
      const result = database
        .prepare('UPDATE achievements SET title = ?, metadata_json = ? WHERE id = ?')
        .run(input.title, json(input.metadata ?? {}), id);
      updateOne(result.changes, 'Achievement', id);
      return achievements.getById(id)!;
    },
    delete(id: string): boolean {
      return deleteOne(database, 'achievements', 'Achievement', id);
    },
  };

  return {
    users,
    courses,
    phases,
    lessons,
    toolSessions,
    checkpoints,
    lessonPlayerStates,
    lessonPlayerCheckpoints,
    submissions,
    scores,
    aiMessages,
    specPacks,
    achievements,
  };
};

export type Repositories = ReturnType<typeof createRepositories>;
