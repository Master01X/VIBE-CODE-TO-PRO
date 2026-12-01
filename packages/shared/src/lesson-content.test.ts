import { describe, expect, it } from 'vitest';
import {
  LessonContentSchema,
  LessonProgressEventSchema,
  LessonProgressSchema,
  LessonSubmissionSchema,
  MarkdownLessonCatalogSchema,
  MarkdownLessonContentSchema,
  PASS_MARK,
  SubmissionEvidencePacketSchema,
  XpAwardEventSchema,
  type LessonContent,
  type PublicRubric,
} from './index.js';

const rubric: PublicRubric = {
  id: 'ai-mental-model',
  passMark: PASS_MARK,
  dimensions: [
    { id: 'accuracy', name: 'Accuracy', description: 'Explains the idea correctly.', weight: 25 },
    { id: 'clarity', name: 'Clarity', description: 'Uses clear language.', weight: 25 },
    { id: 'context', name: 'Context', description: 'Uses relevant context.', weight: 25 },
    { id: 'reflection', name: 'Reflection', description: 'Reflects on the lesson.', weight: 25 },
  ],
};

const lesson: LessonContent = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'How AI coding tools work',
  estimatedMinutes: 90,
  learningObjectives: ['Explain tokens, context, and prediction.'],
  tool: {
    id: 'idea-pipeline',
    title: 'Idea pipeline',
    kind: 'structured-editor',
    submissionFormat: 'markdown',
  },
  rubric,
  brief: {
    keyIdea: 'AI predicts likely text from its context.',
    doneWhen: ['Complete the practice tasks.', 'Answer the quiz.'],
    microChallenge: 'Explain the context-window desk analogy.',
  },
  tabs: ['lesson', 'practice', 'quiz', 'notes'],
  steps: [
    {
      id: 'prediction',
      title: 'It predicts, it does not know',
      markdown: 'An LLM predicts likely next text from the text so far.',
    },
  ],
  practice: [
    {
      id: 'baseline',
      title: 'Save a baseline',
      instructions: 'Save the result of a zero-context prompt.',
      durationMinutes: 15,
      checklist: ['Keep the original prompt.', 'Save the output.'],
    },
  ],
  quiz: {
    questions: [
      {
        id: 'llm-training',
        prompt: 'In one sentence, what is an LLM trained to do?',
        expectedAnswer: 'Predict the most likely next piece of text given the text so far.',
      },
    ],
  },
  notes: {
    prompts: ['Today I learned:', 'The one idea I want to remember:'],
  },
};

describe('M1 lesson and learning-record contracts', () => {
  it('accepts source-backed lessons without fabricated metadata and rejects malformed content', () => {
    const markdown = ['  indented code', 'line break  ', ''].join('\n');
    const sourceLesson = {
      id: 'week-1-day-1',
      week: 1,
      day: 1,
      title: 'How AI coding tools work',
      estimatedMinutes: 90,
      learningObjectives: [],
      sections: [
        {
          id: 'intro',
          kind: 'lesson',
          title: 'A practical model',
          markdown,
        },
      ],
    };

    expect(MarkdownLessonContentSchema.parse(sourceLesson)).toEqual(sourceLesson);
    expect(MarkdownLessonContentSchema.parse(sourceLesson).sections[0]?.markdown).toBe(markdown);
    expect(
      MarkdownLessonContentSchema.safeParse({
        ...sourceLesson,
        sections: [sourceLesson.sections[0], sourceLesson.sections[0]],
      }).success,
    ).toBe(false);
    expect(
      MarkdownLessonContentSchema.safeParse({ ...sourceLesson, unknownField: true }).success,
    ).toBe(false);
  });

  it('requires unique lesson IDs and week/day positions in the Markdown catalog', () => {
    const lesson = {
      id: 'week-1-day-1',
      week: 1,
      day: 1,
      title: 'How AI coding tools work',
      estimatedMinutes: 90,
      learningObjectives: [],
    };

    expect(MarkdownLessonCatalogSchema.safeParse([lesson]).success).toBe(true);
    expect(MarkdownLessonCatalogSchema.safeParse([lesson, lesson]).success).toBe(false);
    expect(
      MarkdownLessonCatalogSchema.safeParse([lesson, { ...lesson, id: 'week-1-day-2', day: 1 }])
        .success,
    ).toBe(false);
  });

  it('allows one optional lesson beside its required week/day position', () => {
    const required = {
      id: 'week-1-day-1',
      week: 1,
      day: 1,
      title: 'Required lesson',
      estimatedMinutes: 90,
      learningObjectives: [],
    };
    const optional = { ...required, id: 'week-1-day-1-optional', title: 'Optional lesson' };

    expect(MarkdownLessonCatalogSchema.safeParse([required, optional]).success).toBe(true);
    expect(
      MarkdownLessonCatalogSchema.safeParse([
        required,
        optional,
        { ...optional, id: 'week-1-day-1-other-optional' },
      ]).success,
    ).toBe(false);
  });

  it('accepts a complete lesson and keeps the tab set aligned with its content', () => {
    expect(LessonContentSchema.parse(lesson)).toEqual(lesson);
    expect(
      LessonContentSchema.safeParse({
        ...lesson,
        tabs: ['lesson', 'practice', 'notes'],
      }).success,
    ).toBe(false);

    const lessonWithoutQuiz = { ...lesson, tabs: ['lesson', 'practice', 'notes'] };
    delete lessonWithoutQuiz.quiz;
    expect(LessonContentSchema.safeParse(lessonWithoutQuiz).success).toBe(true);
  });

  it('rejects duplicate lesson, practice, and quiz identifiers and unknown fields', () => {
    expect(
      LessonContentSchema.safeParse({
        ...lesson,
        steps: [...lesson.steps, ...lesson.steps],
      }).success,
    ).toBe(false);
    expect(
      LessonContentSchema.safeParse({
        ...lesson,
        practice: [...lesson.practice, ...lesson.practice],
      }).success,
    ).toBe(false);
    expect(
      LessonContentSchema.safeParse({
        ...lesson,
        quiz: {
          questions: [...lesson.quiz!.questions, ...lesson.quiz!.questions],
        },
      }).success,
    ).toBe(false);
    expect(LessonContentSchema.safeParse({ ...lesson, unexpected: true }).success).toBe(false);
  });

  it('bounds submissions and reuses the public rubric and Scorer evidence contract', () => {
    const submission = {
      id: 'submission-1',
      lessonId: lesson.id,
      content: 'I used the context provided to explain the model.',
      submittedAt: '2026-11-16T12:00:00.000Z',
    };
    expect(LessonSubmissionSchema.parse(submission)).toEqual(submission);
    expect(
      SubmissionEvidencePacketSchema.safeParse({
        submission,
        rubric,
        evidence: {
          hintCount: 1,
          timeSpentSeconds: 900,
          toolChecks: [{ id: 'explanation', description: 'Explains prediction.', status: 'pass' }],
        },
      }).success,
    ).toBe(true);
    expect(
      LessonSubmissionSchema.safeParse({
        ...submission,
        content: 'x'.repeat(320_001),
      }).success,
    ).toBe(false);
    expect(LessonSubmissionSchema.safeParse({ ...submission, tutorHistory: [] }).success).toBe(
      false,
    );
  });

  it('validates resumable progress and typed progress/XP events', () => {
    const progress = {
      lessonId: lesson.id,
      activeTab: 'lesson',
      activeStepId: 'prediction',
      completedStepIds: [],
      updatedAt: '2026-11-16T12:00:00.000Z',
    } as const;
    expect(LessonProgressSchema.parse(progress)).toEqual(progress);
    expect(
      LessonProgressSchema.safeParse({
        ...progress,
        completedStepIds: ['prediction', 'prediction'],
      }).success,
    ).toBe(false);
    expect(
      LessonProgressEventSchema.safeParse({
        eventId: 'event-1',
        type: 'step_completed',
        lessonId: lesson.id,
        stepId: 'prediction',
        occurredAt: progress.updatedAt,
      }).success,
    ).toBe(true);
    expect(
      XpAwardEventSchema.safeParse({
        eventId: 'xp-event-1',
        sourceEventId: 'event-1',
        points: 10,
        awardedAt: progress.updatedAt,
      }).success,
    ).toBe(true);
  });
});
