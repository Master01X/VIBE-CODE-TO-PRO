import {
  PASS_MARK,
  LessonSchema,
  PublicRubricSchema,
  type Lesson,
  type PublicRubric,
} from './lesson.js';
import type { MarkdownLessonContent } from './lesson-content.js';

const MAX_DIMENSION_NAME_LENGTH = 120;

interface DimensionDraft {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly weight: number;
}

const shortName = (text: string): string => text.slice(0, MAX_DIMENSION_NAME_LENGTH);

const doneWhenDimensions = (lesson: MarkdownLessonContent): DimensionDraft[] | null => {
  if (lesson.doneWhen === undefined || lesson.doneWhen.length !== 4) return null;

  return lesson.doneWhen.map((item, index) => ({
    id: `done-when-${index + 1}`,
    name: shortName(item.label),
    description: `The work satisfies this lesson requirement: ${item.label}`,
    weight: 25,
  }));
};

const defaultDimensions = (lesson: MarkdownLessonContent): DimensionDraft[] => [
  {
    id: 'brief',
    name: 'Follows the brief',
    description: `The work does what the practice tasks of the lesson "${lesson.title}" ask for.`,
    weight: 30,
  },
  {
    id: 'specificity',
    name: 'Specificity',
    description: 'The work uses concrete details from this lesson instead of general statements.',
    weight: 25,
  },
  {
    id: 'accuracy',
    name: 'Accuracy',
    description: 'The content and reasoning are correct for this lesson.',
    weight: 25,
  },
  {
    id: 'completeness',
    name: 'Completes every task',
    description:
      'Every required practice task has an answer. A reflection counts only when a task asks for one.',
    weight: 20,
  },
];

/**
 * Lessons are authored as Markdown. When a lesson declares its four "done when"
 * requirements they become the rubric dimensions (25 points each); otherwise the
 * lesson uses the shared four-dimension practice rubric.
 */
export const buildLessonRubric = (lesson: MarkdownLessonContent): PublicRubric =>
  PublicRubricSchema.parse({
    id: `${lesson.id}-rubric`,
    passMark: PASS_MARK,
    dimensions: doneWhenDimensions(lesson) ?? defaultDimensions(lesson),
  });

/** The practice tasks exactly as the learner reads them, so the Scorer knows what was asked. */
export const buildLessonTasks = (lesson: MarkdownLessonContent): string =>
  lesson.sections
    .filter(({ kind }) => kind === 'practice')
    .map(({ title, markdown }) => `${title}\n\n${markdown.trim()}`)
    .join('\n\n');

/**
 * The database stores lessons in the `lessons` table, but lesson content ships as
 * Markdown. This builds the stored record from the authored lesson without
 * changing the learner-facing content.
 */
export const buildLessonRecord = (lesson: MarkdownLessonContent): Lesson =>
  LessonSchema.parse({
    id: lesson.id,
    week: lesson.week,
    day: lesson.day,
    title: lesson.title,
    estimatedMinutes: lesson.estimatedMinutes,
    learningObjectives: lesson.learningObjectives,
    tool: {
      id: `${lesson.id}-workspace`,
      title: 'Lesson workspace',
      kind: 'custom',
      submissionFormat: 'markdown',
    },
    rubric: buildLessonRubric(lesson),
  });
