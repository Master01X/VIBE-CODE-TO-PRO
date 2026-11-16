import { describe, expect, it } from 'vitest';
import { createInMemoryDatabase } from '@learn-to-vibe-code/db';
import { IPC_SCHEMA_VERSION, type MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  createLessonStateIpcHandlers,
  LESSON_STATE_IPC_UNAUTHORIZED_MESSAGE,
} from '../main/lesson-state-ipc.js';

const RENDERER_URL = 'file:///app/renderer/index.html';
const authorizedSender = { senderFrame: { url: RENDERER_URL } };
const unauthorizedSender = { senderFrame: { url: 'https://example.invalid/' } };
const lesson: MarkdownLessonContent = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'Local lesson',
  estimatedMinutes: 30,
  learningObjectives: ['Save lesson progress.'],
  sections: [
    {
      id: 'lesson-overview',
      kind: 'lesson',
      title: 'Lesson',
      markdown: 'Lesson body.',
    },
  ],
};

const state = {
  activeLessonId: lesson.id,
  activeTab: 'lesson' as const,
  activeSectionId: 'lesson-overview',
  completedSectionIds: ['lesson-overview'],
};

const envelope = (payload: unknown) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });

describe('lesson state IPC handlers', () => {
  it('loads, saves, and checkpoints state only for authorized catalog lessons', () => {
    const database = createInMemoryDatabase();
    const handlers = createLessonStateIpcHandlers({
      lessons: [lesson],
      repositories: database.repositories,
      expectedRendererUrl: RENDERER_URL,
    });

    expect(handlers.get(authorizedSender, envelope({ lessonId: lesson.id })).payload).toEqual({
      state: null,
      checkpointCount: 0,
      updatedAt: null,
    });
    expect(
      handlers.save(authorizedSender, envelope({ lessonId: lesson.id, state })).payload.updatedAt,
    ).toBeDefined();
    expect(handlers.get(authorizedSender, envelope({ lessonId: lesson.id })).payload.state).toEqual(
      state,
    );

    expect(
      handlers.createCheckpoint(authorizedSender, envelope({ lessonId: lesson.id, state })).payload
        .sequence,
    ).toBe(1);
    expect(
      handlers.get(authorizedSender, envelope({ lessonId: lesson.id })).payload.checkpointCount,
    ).toBe(1);
    database.close();
  });

  it('rejects unauthorized, unknown-lesson, and mismatched section state', () => {
    const database = createInMemoryDatabase();
    const handlers = createLessonStateIpcHandlers({
      lessons: [lesson],
      repositories: database.repositories,
      expectedRendererUrl: RENDERER_URL,
    });

    expect(() => handlers.get(unauthorizedSender, envelope({ lessonId: lesson.id }))).toThrow(
      LESSON_STATE_IPC_UNAUTHORIZED_MESSAGE,
    );
    expect(() => handlers.get(authorizedSender, envelope({ lessonId: 'week-1-day-2' }))).toThrow(
      'The requested lesson is not available.',
    );
    expect(() =>
      handlers.save(
        authorizedSender,
        envelope({
          lessonId: lesson.id,
          state: { ...state, activeSectionId: 'unknown-section' },
        }),
      ),
    ).toThrow('The lesson state references an unavailable section.');
    expect(() =>
      handlers.save(
        authorizedSender,
        envelope({ lessonId: lesson.id, state: { ...state, activeTab: 'quiz' } }),
      ),
    ).toThrow('The active lesson tab is unavailable.');
    database.close();
  });
});
