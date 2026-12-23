import { describe, expect, it } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  type LessonPlayerState,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { createLessonStateIpcHandlers } from '../main/lesson-state-ipc.js';

const RENDERER_URL = 'file:///C:/app/renderer/index.html';
const trusted = { senderFrame: { url: RENDERER_URL } };

// Only the fields the handler reads; a lesson file without a notes section.
const lesson = {
  id: 'week-1-day-2',
  sections: [
    { id: 'intro', kind: 'lesson' },
    { id: 'practice', kind: 'practice' },
  ],
} as unknown as MarkdownLessonContent;

const createHarness = (stored: LessonPlayerState | null = null) => {
  const saved: { lessonId: string; state: LessonPlayerState }[] = [];
  const handlers = createLessonStateIpcHandlers({
    lessons: [lesson],
    expectedRendererUrl: RENDERER_URL,
    repositories: {
      lessonPlayerStates: {
        getByLesson: () => stored && { state: stored, updatedAt: '2026-12-01T00:00:00.000Z' },
        save: (record: { lessonId: string; state: LessonPlayerState }) => {
          saved.push(record);
          return { ...record, updatedAt: '2026-12-01T00:00:00.000Z' };
        },
      },
      lessonPlayerCheckpoints: { countByLesson: () => 0 },
    } as never,
  });
  return { handlers, saved };
};

const stateFor = (activeTab: LessonPlayerState['activeTab']): LessonPlayerState => ({
  activeLessonId: lesson.id,
  activeTab,
  activeSectionId: null,
  completedSectionIds: [],
  notes: 'My notes',
});

const saveRequest = (state: LessonPlayerState) => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { lessonId: lesson.id, state },
});

describe('lesson state IPC', () => {
  it('saves notes while the Notes tab is active even when the lesson file has no notes section', () => {
    const { handlers, saved } = createHarness();

    const response = handlers.save(trusted, saveRequest(stateFor('notes')));

    expect(response.payload.updatedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(saved).toHaveLength(1);
    expect(saved[0]?.state.notes).toBe('My notes');
  });

  it('saves practice answers and quiz state even when the lesson file has no such section', () => {
    const { handlers, saved } = createHarness();
    const lessonWithoutPractice = { ...stateFor('quiz') };

    handlers.save(trusted, saveRequest(lessonWithoutPractice));
    handlers.save(trusted, saveRequest({ ...stateFor('practice'), practiceDraft: 'answer' }));

    expect(saved.map((record) => record.state.activeTab)).toEqual(['quiz', 'practice']);
  });

  it('still rejects a state that references a section the lesson does not have', () => {
    const { handlers, saved } = createHarness();

    expect(() =>
      handlers.save(trusted, saveRequest({ ...stateFor('lesson'), activeSectionId: 'missing' })),
    ).toThrow('The lesson state references an unavailable section.');
    expect(saved).toHaveLength(0);
  });

  it('opens a lesson whose file changed since the work was saved, and keeps the old answers', () => {
    const old = {
      questionId: 'quiz-1-question-1',
      answer: 'Mine',
      modelAnswerRevealed: true,
      selfAssessment: null,
    };
    const { handlers, saved } = createHarness({
      ...stateFor('quiz'),
      activeSectionId: 'gone',
      completedSectionIds: ['intro', 'gone'],
      quizAnswers: [old],
    } as LessonPlayerState);

    const { state } = handlers.get(trusted, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: lesson.id },
    }).payload;
    expect(state).toMatchObject({
      activeSectionId: null,
      completedSectionIds: ['intro'],
      quizAnswers: [],
      notes: 'My notes',
    });

    handlers.save(trusted, saveRequest(state!));
    expect(saved[0]?.state.quizAnswers).toEqual([old]);
  });

  it('rejects saves from an untrusted sender', () => {
    const { handlers } = createHarness();

    expect(() =>
      handlers.save(
        { senderFrame: { url: 'https://example.test/' } },
        saveRequest(stateFor('notes')),
      ),
    ).toThrow('Unauthorized IPC sender.');
  });
});
