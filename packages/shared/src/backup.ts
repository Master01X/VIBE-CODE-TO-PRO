import { z } from 'zod';
import { LessonSchema } from './lesson.js';
import { ScoreSchema } from './score.js';
import { TutorMessageSchema } from './tutor.js';

export const BACKUP_FORMAT = 'learn-to-vibe-code-backup' as const;
export const BACKUP_FORMAT_VERSION = 1 as const;

export type BackupJsonValue =
  null | boolean | number | string | BackupJsonValue[] | { [key: string]: BackupJsonValue };

export const MAX_BACKUP_JSON_DEPTH = 64;

const BackupJsonPrimitiveSchema = z.union([z.null(), z.boolean(), z.number().finite(), z.string()]);

const createBackupJsonValueSchema = (remainingDepth: number): z.ZodType<BackupJsonValue> => {
  if (remainingDepth === 0) {
    return BackupJsonPrimitiveSchema;
  }

  const nestedSchema = createBackupJsonValueSchema(remainingDepth - 1);
  return z.union([
    BackupJsonPrimitiveSchema,
    z.array(nestedSchema).max(100_000),
    z.record(z.string(), nestedSchema),
  ]);
};

export const BackupJsonValueSchema = createBackupJsonValueSchema(MAX_BACKUP_JSON_DEPTH);

const RecordIdSchema = z.string().min(1).max(200);
const StoredAtSchema = z.string().min(1).max(64);

const BackupUserSchema = z
  .object({
    id: RecordIdSchema,
    displayName: z.string().trim().min(1).max(120),
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupCourseSchema = z
  .object({
    id: RecordIdSchema,
    title: z.string().trim().min(1).max(200),
    version: z.string().trim().min(1).max(40),
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupPhaseSchema = z
  .object({
    id: RecordIdSchema,
    courseId: RecordIdSchema,
    title: z.string().trim().min(1).max(200),
    position: z.number().int().positive(),
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupLessonSchema = z
  .object({
    phaseId: RecordIdSchema,
    position: z.number().int().positive(),
    lesson: LessonSchema,
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupToolSessionSchema = z
  .object({
    id: RecordIdSchema,
    userId: RecordIdSchema,
    lessonId: RecordIdSchema,
    status: z.enum(['active', 'completed']),
    state: BackupJsonValueSchema,
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupCheckpointSchema = z
  .object({
    id: RecordIdSchema,
    toolSessionId: RecordIdSchema,
    sequence: z.number().int().positive(),
    label: z.string().trim().min(1).max(200),
    content: BackupJsonValueSchema,
    createdAt: StoredAtSchema,
  })
  .strict();

const BackupSubmissionSchema = z
  .object({
    id: RecordIdSchema,
    userId: RecordIdSchema,
    lessonId: RecordIdSchema,
    toolSessionId: RecordIdSchema.nullable(),
    content: z.string().min(1),
    createdAt: StoredAtSchema,
  })
  .strict();

const BackupScoreSchema = z
  .object({
    id: RecordIdSchema,
    submissionId: RecordIdSchema,
    score: ScoreSchema,
    createdAt: StoredAtSchema,
  })
  .strict();

const BackupAiMessageSchema = z
  .object({
    id: RecordIdSchema,
    userId: RecordIdSchema,
    lessonId: RecordIdSchema,
    message: TutorMessageSchema,
  })
  .strict();

const BackupSpecPackSchema = z
  .object({
    id: RecordIdSchema,
    userId: RecordIdSchema,
    courseId: RecordIdSchema,
    version: z.number().int().positive(),
    content: BackupJsonValueSchema,
    createdAt: StoredAtSchema,
    updatedAt: StoredAtSchema,
  })
  .strict();

const BackupAchievementSchema = z
  .object({
    id: RecordIdSchema,
    userId: RecordIdSchema,
    code: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(200),
    metadata: BackupJsonValueSchema,
    earnedAt: StoredAtSchema,
  })
  .strict();

export const BackupDataSchema = z
  .object({
    users: z.array(BackupUserSchema).max(100_000),
    courses: z.array(BackupCourseSchema).max(100_000),
    phases: z.array(BackupPhaseSchema).max(100_000),
    lessons: z.array(BackupLessonSchema).max(100_000),
    toolSessions: z.array(BackupToolSessionSchema).max(100_000),
    checkpoints: z.array(BackupCheckpointSchema).max(100_000),
    submissions: z.array(BackupSubmissionSchema).max(100_000),
    scores: z.array(BackupScoreSchema).max(100_000),
    aiMessages: z.array(BackupAiMessageSchema).max(100_000),
    specPacks: z.array(BackupSpecPackSchema).max(100_000),
    achievements: z.array(BackupAchievementSchema).max(100_000),
  })
  .strict();

export const BackupDocumentSchema = z
  .object({
    format: z.literal(BACKUP_FORMAT),
    formatVersion: z.literal(BACKUP_FORMAT_VERSION),
    exportedAt: z.iso.datetime(),
    appVersion: z.string().trim().min(1).max(64),
    data: BackupDataSchema,
  })
  .strict();

export type BackupData = z.infer<typeof BackupDataSchema>;
export type BackupDocument = z.infer<typeof BackupDocumentSchema>;
