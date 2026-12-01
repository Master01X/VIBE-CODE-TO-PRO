import { z } from 'zod';
import { NonEmptyTextSchema, SlugSchema } from './common.js';
import { LessonSchema } from './lesson.js';

const MarkdownContentSchema = z.string().min(1).max(64_000);

export const LessonTabIdSchema = z.enum(['lesson', 'practice', 'quiz', 'notes']);

export const LessonBriefSchema = z
  .object({
    keyIdea: NonEmptyTextSchema,
    doneWhen: z.array(NonEmptyTextSchema).min(1).max(10),
    microChallenge: NonEmptyTextSchema.optional(),
  })
  .strict();

export const LessonStepSchema = z
  .object({
    id: SlugSchema,
    title: NonEmptyTextSchema,
    markdown: MarkdownContentSchema,
  })
  .strict();

export const LessonPracticeTaskSchema = z
  .object({
    id: SlugSchema,
    title: NonEmptyTextSchema,
    instructions: MarkdownContentSchema,
    durationMinutes: z.number().int().positive(),
    checklist: z.array(NonEmptyTextSchema).max(20).optional(),
  })
  .strict();

export const LessonQuizQuestionSchema = z
  .object({
    id: SlugSchema,
    prompt: MarkdownContentSchema,
    expectedAnswer: MarkdownContentSchema,
  })
  .strict();

export const LessonQuizSchema = z
  .object({
    questions: z.array(LessonQuizQuestionSchema).min(1).max(25),
  })
  .strict()
  .superRefine((quiz, context) => {
    const ids = quiz.questions.map((question) => question.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        message: 'Quiz question IDs must be unique.',
        path: ['questions'],
      });
    }
  });

export const LessonNotesSchema = z
  .object({
    prompts: z.array(NonEmptyTextSchema).min(1).max(20),
  })
  .strict();

export const LessonContentSchema = LessonSchema.extend({
  brief: LessonBriefSchema,
  tabs: z.array(LessonTabIdSchema).min(1).max(4),
  steps: z.array(LessonStepSchema).min(1).max(100),
  practice: z.array(LessonPracticeTaskSchema).min(1).max(20),
  quiz: LessonQuizSchema.optional(),
  notes: LessonNotesSchema,
})
  .strict()
  .superRefine((lesson, context) => {
    const tabIds = new Set(lesson.tabs);
    if (tabIds.size !== lesson.tabs.length) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson tab IDs must be unique.',
        path: ['tabs'],
      });
    }
    if (!tabIds.has('lesson') || !tabIds.has('practice') || !tabIds.has('notes')) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson, practice, and notes tabs are required.',
        path: ['tabs'],
      });
    }
    if (tabIds.has('quiz') !== (lesson.quiz !== undefined)) {
      context.addIssue({
        code: 'custom',
        message: 'A quiz tab must be present exactly when quiz content exists.',
        path: ['tabs'],
      });
    }

    const stepIds = lesson.steps.map((step) => step.id);
    if (new Set(stepIds).size !== stepIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson step IDs must be unique.',
        path: ['steps'],
      });
    }

    const practiceIds = lesson.practice.map((task) => task.id);
    if (new Set(practiceIds).size !== practiceIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Practice task IDs must be unique.',
        path: ['practice'],
      });
    }
  });

const SourceMarkdownSchema = z.string().max(50_000);

export const MarkdownLessonSectionSchema = z
  .object({
    id: SlugSchema,
    kind: z.enum(['lesson', 'practice', 'quiz', 'notes']),
    title: NonEmptyTextSchema,
    markdown: SourceMarkdownSchema,
  })
  .strict();

export const MarkdownLessonQuizQuestionSchema = z
  .object({
    id: SlugSchema,
    prompt: NonEmptyTextSchema,
    modelAnswer: NonEmptyTextSchema,
  })
  .strict();

export const MarkdownLessonDoneWhenItemSchema = z
  .object({
    id: SlugSchema,
    label: NonEmptyTextSchema,
  })
  .strict();

export const MarkdownLessonContentSchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().positive(),
    day: z.number().int().positive(),
    title: NonEmptyTextSchema,
    estimatedMinutes: z.number().int().positive(),
    learningObjectives: z.array(NonEmptyTextSchema).max(20),
    sections: z.array(MarkdownLessonSectionSchema).min(1).max(40),
    introMarkdown: SourceMarkdownSchema.optional(),
    nextLesson: NonEmptyTextSchema.optional(),
    keyIdea: NonEmptyTextSchema.optional(),
    doneWhen: z.array(MarkdownLessonDoneWhenItemSchema).length(4).optional(),
    microChallenge: NonEmptyTextSchema.optional(),
    hint: NonEmptyTextSchema.optional(),
    quizQuestions: z.array(MarkdownLessonQuizQuestionSchema).min(1).max(30).optional(),
  })
  .strict()
  .superRefine((lesson, context) => {
    const sectionIds = lesson.sections.map((section) => section.id);
    if (new Set(sectionIds).size !== sectionIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson section IDs must be unique.',
        path: ['sections'],
      });
    }

    for (const [field, items] of [
      ['doneWhen', lesson.doneWhen],
      ['quizQuestions', lesson.quizQuestions],
    ] as const) {
      if (!items) continue;
      const ids = items.map((item) => item.id);
      if (new Set(ids).size !== ids.length) {
        context.addIssue({
          code: 'custom',
          message: `${field} IDs must be unique.`,
          path: [field],
        });
      }
    }
  });

export const MarkdownLessonCatalogEntrySchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().positive(),
    day: z.number().int().positive(),
    title: NonEmptyTextSchema,
    estimatedMinutes: z.number().int().positive(),
    learningObjectives: z.array(NonEmptyTextSchema).max(20),
  })
  .strict();

export const MarkdownLessonCatalogSchema = z
  .array(MarkdownLessonCatalogEntrySchema)
  .max(500)
  .superRefine((lessons, context) => {
    const ids = lessons.map((lesson) => lesson.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        message: 'Lesson IDs must be unique in the catalog.',
        path: [],
      });
    }

    const positions = lessons.map(
      (lesson) =>
        `${lesson.week}:${lesson.day}:${lesson.id.endsWith('-optional') ? 'optional' : 'required'}`,
    );
    if (new Set(positions).size !== positions.length) {
      context.addIssue({
        code: 'custom',
        message: 'Required and optional lesson positions must be unique in the catalog.',
        path: [],
      });
    }
  });

export type LessonTabId = z.infer<typeof LessonTabIdSchema>;
export type LessonBrief = z.infer<typeof LessonBriefSchema>;
export type LessonStep = z.infer<typeof LessonStepSchema>;
export type LessonPracticeTask = z.infer<typeof LessonPracticeTaskSchema>;
export type LessonQuizQuestion = z.infer<typeof LessonQuizQuestionSchema>;
export type LessonQuiz = z.infer<typeof LessonQuizSchema>;
export type LessonNotes = z.infer<typeof LessonNotesSchema>;
export type LessonContent = z.infer<typeof LessonContentSchema>;
export type MarkdownLessonSection = z.infer<typeof MarkdownLessonSectionSchema>;
export type MarkdownLessonQuizQuestion = z.infer<typeof MarkdownLessonQuizQuestionSchema>;
export type MarkdownLessonDoneWhenItem = z.infer<typeof MarkdownLessonDoneWhenItemSchema>;
export type MarkdownLessonContent = z.infer<typeof MarkdownLessonContentSchema>;
export type MarkdownLessonCatalogEntry = z.infer<typeof MarkdownLessonCatalogEntrySchema>;
export type MarkdownLessonCatalog = z.infer<typeof MarkdownLessonCatalogSchema>;
