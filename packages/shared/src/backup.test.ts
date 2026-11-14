import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  BackupDocumentSchema,
  MAX_BACKUP_JSON_DEPTH,
} from './backup.js';

const emptyBackup = {
  format: BACKUP_FORMAT,
  formatVersion: BACKUP_FORMAT_VERSION,
  exportedAt: '2026-11-15T00:00:00.000Z',
  appVersion: '0.1.0',
  data: {
    users: [],
    courses: [],
    phases: [],
    lessons: [],
    toolSessions: [],
    checkpoints: [],
    submissions: [],
    scores: [],
    aiMessages: [],
    specPacks: [],
    achievements: [],
  },
};

describe('BackupDocumentSchema', () => {
  it('accepts a versioned backup with the complete key-free table set', () => {
    expect(BackupDocumentSchema.parse(emptyBackup)).toEqual(emptyBackup);
  });

  it('rejects unsupported format versions and extra top-level secret fields', () => {
    expect(BackupDocumentSchema.safeParse({ ...emptyBackup, formatVersion: 2 }).success).toBe(
      false,
    );
    expect(
      BackupDocumentSchema.safeParse({ ...emptyBackup, apiKey: 'nvapi-TEST-000' }).success,
    ).toBe(false);
  });

  it('rejects unknown fields in stored records', () => {
    const backupWithKeyField = {
      ...emptyBackup,
      data: {
        ...emptyBackup.data,
        users: [
          {
            id: 'user-1',
            displayName: 'Learner',
            createdAt: '2026-11-15T00:00:00.000Z',
            updatedAt: '2026-11-15T00:00:00.000Z',
            apiKey: 'nvapi-TEST-000',
          },
        ],
      },
    };

    expect(BackupDocumentSchema.safeParse(backupWithKeyField).success).toBe(false);
  });

  it('accepts structured JSON values in persisted learner state', () => {
    const backupWithState = {
      ...emptyBackup,
      data: {
        ...emptyBackup.data,
        users: [
          {
            id: 'user-1',
            displayName: 'Learner',
            createdAt: '2026-11-15T00:00:00.000Z',
            updatedAt: '2026-11-15T00:00:00.000Z',
          },
        ],
        toolSessions: [
          {
            id: 'session-1',
            userId: 'user-1',
            lessonId: 'week-1-day-1',
            status: 'active',
            state: { answers: ['draft'], completed: false, metadata: null },
            createdAt: '2026-11-15T00:00:00.000Z',
            updatedAt: '2026-11-15T00:00:00.000Z',
          },
        ],
      },
    };

    expect(BackupDocumentSchema.safeParse(backupWithState).success).toBe(true);
  });

  it('rejects non-finite numbers in persisted learner state', () => {
    const backupWithNonFiniteState = {
      ...emptyBackup,
      data: {
        ...emptyBackup.data,
        toolSessions: [
          {
            id: 'session-1',
            userId: 'user-1',
            lessonId: 'week-1-day-1',
            status: 'active',
            state: { score: Number.POSITIVE_INFINITY },
            createdAt: '2026-11-15T00:00:00.000Z',
            updatedAt: '2026-11-15T00:00:00.000Z',
          },
        ],
      },
    };

    expect(BackupDocumentSchema.safeParse(backupWithNonFiniteState).success).toBe(false);
  });

  it('rejects persisted JSON values beyond the nesting limit', () => {
    let deeplyNested: unknown = 'leaf';
    for (let depth = 0; depth <= MAX_BACKUP_JSON_DEPTH; depth += 1) {
      deeplyNested = [deeplyNested];
    }

    const backupWithDeepState = {
      ...emptyBackup,
      data: {
        ...emptyBackup.data,
        toolSessions: [
          {
            id: 'session-1',
            userId: 'user-1',
            lessonId: 'week-1-day-1',
            status: 'active',
            state: deeplyNested,
            createdAt: '2026-11-15T00:00:00.000Z',
            updatedAt: '2026-11-15T00:00:00.000Z',
          },
        ],
      },
    };

    expect(BackupDocumentSchema.safeParse(backupWithDeepState).success).toBe(false);
  });
});
