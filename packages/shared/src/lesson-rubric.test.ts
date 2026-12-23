import { describe, expect, it } from 'vitest';
import {
  LessonSchema,
  MarkdownLessonContentSchema,
  PASS_MARK,
  buildLessonRecord,
  buildLessonRubric,
  buildLessonTasks,
  type MarkdownLessonContent,
} from './index.js';

const baseLesson = (overrides: Partial<MarkdownLessonContent> = {}): MarkdownLessonContent =>
  MarkdownLessonContentSchema.parse({
    id: 'week-1-day-1',
    week: 1,
    day: 1,
    title: 'How AI coding tools work',
    estimatedMinutes: 90,
    learningObjectives: ['Explain tokens, context, and prediction.'],
    sections: [
      {
        id: 'big-idea',
        kind: 'lesson',
        title: 'The big idea',
        markdown: 'An LLM predicts likely next text from the text so far.',
      },
    ],
    ...overrides,
  });

const totalWeight = (dimensions: readonly { readonly weight: number }[]): number =>
  dimensions.reduce((total, dimension) => total + dimension.weight, 0);

describe('buildLessonRubric', () => {
  it('uses the shared four-dimension rubric when a lesson has no done-when list', () => {
    const rubric = buildLessonRubric(baseLesson());

    expect(rubric.id).toBe('week-1-day-1-rubric');
    expect(rubric.passMark).toBe(PASS_MARK);
    expect(rubric.dimensions.map((dimension) => dimension.id)).toEqual([
      'brief',
      'specificity',
      'accuracy',
      'completeness',
    ]);
    expect(totalWeight(rubric.dimensions)).toBe(100);
    expect(rubric.dimensions[0]?.description).toContain('How AI coding tools work');
  });

  it('turns the four done-when requirements into 25-point dimensions', () => {
    const rubric = buildLessonRubric(
      baseLesson({
        doneWhen: [
          { id: 'a', label: 'Saves the baseline output' },
          { id: 'b', label: 'Lists what the AI knew and guessed' },
          { id: 'c', label: 'Compares two repeated answers' },
          { id: 'd', label: 'Writes a next action' },
        ],
      }),
    );

    expect(rubric.dimensions.map((dimension) => dimension.id)).toEqual([
      'done-when-1',
      'done-when-2',
      'done-when-3',
      'done-when-4',
    ]);
    expect(rubric.dimensions.map((dimension) => dimension.weight)).toEqual([25, 25, 25, 25]);
    expect(rubric.dimensions[0]?.name).toBe('Saves the baseline output');
    expect(totalWeight(rubric.dimensions)).toBe(100);
  });

  it('keeps dimension names within the contract limit', () => {
    const longLabel = 'x'.repeat(400);
    const rubric = buildLessonRubric(
      baseLesson({
        doneWhen: [
          { id: 'a', label: longLabel },
          { id: 'b', label: 'Second' },
          { id: 'c', label: 'Third' },
          { id: 'd', label: 'Fourth' },
        ],
      }),
    );

    expect(rubric.dimensions[0]?.name).toHaveLength(120);
  });
});

describe('buildLessonTasks', () => {
  it('gives the practice tasks only, never the lesson text or the quiz answers', () => {
    const tasks = buildLessonTasks(
      baseLesson({
        sections: [
          { id: 'a', kind: 'lesson', title: 'Idea', markdown: 'Lesson text.' },
          { id: 'b', kind: 'practice', title: 'Practice', markdown: 'Task 1: Count the tokens.' },
          { id: 'c', kind: 'quiz', title: 'Quiz', markdown: 'Quiz answers.' },
        ],
      }),
    );

    expect(tasks).toBe('Practice\n\nTask 1: Count the tokens.');
  });
});

describe('buildLessonRecord', () => {
  it('produces a stored lesson with the same rubric the learner is scored against', () => {
    const lesson = baseLesson();
    const record = buildLessonRecord(lesson);

    expect(LessonSchema.parse(record)).toEqual(record);
    expect(record.tool).toEqual({
      id: 'week-1-day-1-workspace',
      title: 'Lesson workspace',
      kind: 'custom',
      submissionFormat: 'markdown',
    });
    expect(record.rubric).toEqual(buildLessonRubric(lesson));
  });
});
