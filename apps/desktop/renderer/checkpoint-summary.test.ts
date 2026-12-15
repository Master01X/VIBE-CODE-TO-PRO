import { describe, expect, it } from 'vitest';
import type { LessonPlayerState } from '@learn-to-vibe-code/shared';
import {
  compareCheckpointText,
  compareCheckpoints,
  describeCheckpoint,
  isSameWork,
} from './checkpoint-summary.js';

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

describe('compareCheckpointText', () => {
  const quiz = {
    quizQuestions: [
      { id: 'q1', prompt: 'One?', modelAnswer: 'a' },
      { id: 'q2', prompt: 'Two?', modelAnswer: 'b' },
    ],
  };
  const reply = (questionId: string, answer: string) => ({
    questionId,
    answer,
    modelAnswerRevealed: false,
    selfAssessment: null,
  });

  it('shows the words that changed in each written part, and only those parts', () => {
    const changes = compareCheckpointText(
      state({
        practiceDraft: 'keep this old line',
        notes: 'same',
        quizAnswers: [reply('q2', 'yes')],
      }),
      state({
        practiceDraft: 'keep this new line',
        notes: 'same',
        quizAnswers: [reply('q2', 'no')],
      }),
      quiz,
    );
    expect(changes.map(({ label }) => label)).toEqual(['Practice answers', 'Quiz answer 2']);
    expect(changes[0]!.parts.filter(({ kind }) => kind !== 'same')).toEqual([
      { kind: 'removed', text: 'old' },
      { kind: 'added', text: 'new' },
    ]);
    expect(compareCheckpointText(state({}), state({ notes: '' }), quiz)).toEqual([]);
  });

  it('knows when two states hold the same work', () => {
    const work = state({ notes: 'a', completedSectionIds: ['x', 'y'] });
    expect(
      isSameWork(work, {
        ...work,
        activeTab: 'notes',
        completedSectionIds: ['y', 'x'],
        quizAnswers: [reply('q1', '')],
      }),
    ).toBe(true);
    expect(isSameWork(work, { ...work, notes: 'b' })).toBe(false);
    expect(isSameWork(work, { ...work, quizAnswers: [reply('q1', 'x')] })).toBe(false);
    expect(isSameWork(work, { ...work, completedSectionIds: ['x'] })).toBe(false);
  });
});
