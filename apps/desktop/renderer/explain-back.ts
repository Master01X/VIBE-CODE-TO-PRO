import {
  lessonStepSections,
  type MarkdownLessonCatalogEntry,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { isOptionalLesson } from './lesson-progress.js';
import type { SpokenPractice } from './spoken-practice.js';

/** A whole week of lessons fits; a request takes at most 100,000. */
const MAX_REFERENCE_CHARS = 90_000;

type LessonSections = Pick<MarkdownLessonContent, 'sections'>;

/** Sections that point at another day, which the Tutor must not ask about. */
const OTHER_DAYS = /^next$|tomorrow|preview|looking ahead|prepare for week/i;

/** Numbered sections that are lists or examples, so there is no idea to explain. */
const NOT_AN_IDEA = /key terms|worked|fictional|templates?\b|milestone/i;

/** The ideas of the lesson in order. A review day has none. */
export const explainSteps = ({ sections }: LessonSections): readonly string[] =>
  lessonStepSections(sections).flatMap(({ title }) => {
    const idea = /^\d+[a-z]?\.\s+(.+)$/.exec(title)?.[1];
    if (!idea || NOT_AN_IDEA.test(idea) || OTHER_DAYS.test(idea)) return [];
    return [
      idea
        .replace(/[`*]/g, '')
        .replace(/\s*\([^)]*\)$/, '')
        .trim(),
    ];
  });

/** The Review lessons close a week; a milestone is an ordinary lesson of its own day. */
export const isWeekReview = ({ title }: Pick<MarkdownLessonContent, 'title'>): boolean =>
  /^review\b/i.test(title);

/** The lessons a week's review looks back on, in order. Any other lesson stands on its own. */
export const reviewedLessonIds = (
  lesson: Pick<MarkdownLessonContent, 'title' | 'week' | 'day'>,
  catalog: readonly MarkdownLessonCatalogEntry[],
): readonly string[] =>
  isWeekReview(lesson)
    ? catalog
        .filter(
          (entry) =>
            entry.week === lesson.week && entry.day < lesson.day && !isOptionalLesson(entry),
        )
        .sort((left, right) => left.day - right.day)
        .map(({ id }) => id)
    : [];

/** What the lesson says itself, without the practice, the quiz answers or a look at other days. */
const lessonText = ({ sections }: LessonSections): string =>
  lessonStepSections(sections)
    .filter(({ title }) => !OTHER_DAYS.test(title))
    .map(({ title, markdown }) => `## ${title}\n${markdown}`)
    .join('\n\n');

/**
 * What the Tutor checks the explanation against, with the steps to go through first: the ideas of
 * the lesson, or every lesson of the `week` in a review.
 */
export const lessonReference = (
  lesson: LessonSections,
  week: readonly MarkdownLessonContent[] = [],
): string => {
  const steps = week.length > 0 ? week.map(({ title }) => title) : explainSteps(lesson);
  const text =
    week.length > 0
      ? week.map((each) => `# ${each.title}\n${lessonText(each)}`).join('\n\n')
      : lessonText(lesson);
  const list = steps.map((step, index) => `${index + 1}. ${step}`).join('\n');
  return `${list && `STEPS\n${list}\n\n`}${text}`.slice(0, MAX_REFERENCE_CHARS);
};

const explainOpening = (
  lesson: MarkdownLessonContent,
  week: readonly MarkdownLessonContent[],
): string => {
  const [firstLesson] = week;
  const [idea] = explainSteps(firstLesson ?? lesson);
  const question = idea
    ? `“${idea}”. What would you tell me about that?`
    : 'tell me just one idea from it. Which one matters most to you?';
  return [
    'Okay, you are the teacher now.',
    ...(firstLesson
      ? [
          'This is a review, so we will go through the lessons of this week one at a time, as if I have never heard of them.',
          `The first lesson is “${firstLesson.title}”. To begin: ${question}`,
        ]
      : [
          `We will go through “${lesson.title}” one step at a time, as if I have never heard of it.`,
          `${idea ? 'Step one:' : 'To begin:'} ${question}`,
        ]),
  ].join(' ');
};

/** The learner teaches the lesson back to the Tutor; in a review, the lessons of that `week`. */
export const explainPractice = (
  lesson: MarkdownLessonContent,
  week: readonly MarkdownLessonContent[] = [],
): SpokenPractice => ({
  title: 'Explain it back',
  opening: explainOpening(lesson, week),
  speaker: 'The Tutor',
  mode: 'explain-back',
  review: {
    mode: 'explain-back-review',
    modeAfter: 'explain-back',
    message:
      'I have finished explaining. What did I explain well, what did I miss, and what should I try next?',
    labels: [
      ['good', 'Explained well'],
      ['gap', 'Missed or unclear'],
      ['next', 'Try next'],
    ],
    again: true,
  },
  reference: () => lessonReference(lesson, week),
});
