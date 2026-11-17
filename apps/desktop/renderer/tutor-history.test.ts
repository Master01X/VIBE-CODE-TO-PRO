import { describe, expect, it } from 'vitest';
import type { TutorMessage } from '@learn-to-vibe-code/shared';
import { readTutorHistory, writeTutorHistory } from './tutor-history.js';

const message = (id: string, role: TutorMessage['role'], content: string): TutorMessage => ({
  id,
  role,
  mode: 'coach',
  content,
  createdAt: '2026-11-17T12:00:00.000Z',
});

const createStorage = (): Storage => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
};

describe('Tutor conversation history', () => {
  it('restores a lesson conversation after the Tutor panel is reopened', () => {
    const storage = createStorage();
    const conversation = [
      message('question-1', 'user', 'How should this heading be styled?'),
      message('answer-1', 'assistant', 'Use a clear type scale and verify contrast.'),
    ];

    expect(writeTutorHistory('week-2-day-3', conversation, storage)).toBeNull();
    expect(readTutorHistory('week-2-day-3', storage)).toEqual({
      messages: conversation,
      error: null,
    });
    expect(readTutorHistory('week-2-day-4', storage).messages).toEqual([]);
  });

  it('limits each saved conversation to the latest 100 messages', () => {
    const storage = createStorage();
    const conversation = Array.from({ length: 105 }, (_, index) =>
      message(`message-${index}`, index % 2 === 0 ? 'user' : 'assistant', `Message ${index}`),
    );

    expect(writeTutorHistory('week-2-day-3', conversation, storage)).toBeNull();
    const restored = readTutorHistory('week-2-day-3', storage);
    expect(restored.messages).toHaveLength(100);
    expect(restored.messages[0]?.content).toBe('Message 5');
  });

  it('reports invalid saved history instead of silently replacing it', () => {
    const storage = createStorage();
    storage.setItem('learn-to-vibe-code:tutor-history:v1:week-2-day-3', '[{"content":"bad"}]');

    expect(readTutorHistory('week-2-day-3', storage)).toMatchObject({
      messages: [],
      error: 'Saved Tutor conversation is invalid.',
    });
    expect(writeTutorHistory('week-2-day-3', [], storage)).toBe(
      'Saved Tutor conversation is invalid.',
    );
  });
});
