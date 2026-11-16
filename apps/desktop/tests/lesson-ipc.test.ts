import { describe, expect, it } from 'vitest';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import { parseLessonMarkdown } from '../main/lesson-content.js';
import { createLessonIpcHandlers, LESSON_IPC_UNAUTHORIZED_MESSAGE } from '../main/lesson-ipc.js';

const RENDERER_URL = 'file:///app/renderer/index.html';
const authorizedSender = { senderFrame: { url: RENDERER_URL } };
const unauthorizedSender = { senderFrame: { url: 'https://example.invalid/' } };

const lesson = parseLessonMarkdown(
  'week-01/day-1.md',
  `# Week 1 · Day 1: Local lesson

**Study time:** ~1.5 hrs

## What you'll learn today
- Explain the local lesson.

## 1. Lesson
Lesson body.
`,
);

describe('lesson IPC handlers', () => {
  it('returns a validated index and lesson content without exposing filesystem paths', () => {
    const handlers = createLessonIpcHandlers({
      lessons: [lesson],
      expectedRendererUrl: RENDERER_URL,
    });

    expect(
      handlers.list(authorizedSender, { schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
    ).toEqual({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        lessons: [
          {
            id: 'week-1-day-1',
            week: 1,
            day: 1,
            title: 'Local lesson',
            estimatedMinutes: 90,
            learningObjectives: ['Explain the local lesson.'],
          },
        ],
      },
    });
    expect(
      handlers.get(authorizedSender, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: 'week-1-day-1' },
      }).payload.lesson,
    ).toEqual(lesson);
    expect(
      JSON.stringify(
        handlers.list(authorizedSender, { schemaVersion: IPC_SCHEMA_VERSION, payload: {} }),
      ),
    ).not.toContain('week-01/day-1.md');
  });

  it('returns null for a missing lesson and rejects unauthorized or malformed calls', () => {
    const handlers = createLessonIpcHandlers({
      lessons: [lesson],
      expectedRendererUrl: RENDERER_URL,
    });

    expect(
      handlers.get(authorizedSender, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: 'week-1-day-7' },
      }).payload.lesson,
    ).toBeNull();
    expect(() =>
      handlers.list(unauthorizedSender, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {},
      }),
    ).toThrow(LESSON_IPC_UNAUTHORIZED_MESSAGE);
    expect(() =>
      handlers.get(authorizedSender, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: 'invalid id' },
      }),
    ).toThrow();
  });
});
