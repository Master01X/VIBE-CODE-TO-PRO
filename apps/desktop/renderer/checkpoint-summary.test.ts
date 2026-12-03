import { describe, expect, it } from 'vitest';
import type { LessonPlayerState } from '@learn-to-vibe-code/shared';
import { compareCheckpoints, describeCheckpoint } from './checkpoint-summary.js';

const lesson = {
  sections: [
    { id: 'intro', kind: 'lesson', title: 'What is it?', markdown: 'x' },
    { id: 'types', kind: 'lesson', title: 'The five types', markdown: 'x' },
    { id: 'practice', kind: 'practice', title: 'Practice', markdown: 'x' },
  ],
} as unknown as Parameters<typeof describeCheckpoint>[1];

const state = (overrides: Partial<LessonPlayerState>): LessonPlayerState => ({
  activeLessonId: 'week-1-day-4',
  activeTab: 'lesson',
  activeSectionId: 'intro',
  completedSectionIds: [],
  ...overrides,
});

describe('describeCheckpoint', () => {
  it('describes a checkpoint in plain words', () => {
    const facts = describeCheckpoint(
      state({
        activeTab: 'practice',
        activeSectionId: 'types',
        completedSectionIds: ['intro'],
        practiceDraft: 'one two three',
        quizAnswers: [
          { questionId: 'q1', answer: 'yes', modelAnswerRevealed: true, selfAssessment: 'got_it' },
        ],
      }),
      lesson,
    );
    expect(Object.fromEntries(facts.map(({ label, value }) => [label, value]))).toEqual({
      'Open tab': 'Practice',
      'Current step': 'The five types',
      'Steps done': '1 of 2',
      'Practice answers': '3 words',
      'Lesson notes': 'Empty',
      Quiz: '1 answered · 1 marked got it',
    });
  });
});

describe('compareCheckpoints', () => {
  it('lists only what changed', () => {
    expect(
      compareCheckpoints(
        state({ practiceDraft: 'draft' }),
        state({ completedSectionIds: ['intro'], practiceDraft: 'draft' }),
        lesson,
      ),
    ).toEqual([{ label: 'Steps done', earlier: '0 of 2', later: '1 of 2' }]);
  });

  it('notices edited text even when the word count stays the same', () => {
    expect(
      compareCheckpoints(state({ notes: 'first idea' }), state({ notes: 'second idea' }), lesson),
    ).toEqual([{ label: 'Lesson notes', earlier: '2 words', later: '2 words (text edited)' }]);
  });

  it('reports no changes for identical checkpoints', () => {
    expect(compareCheckpoints(state({}), state({}), lesson)).toEqual([]);
  });
});
