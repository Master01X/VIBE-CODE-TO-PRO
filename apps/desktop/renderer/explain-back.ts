import { lessonStepSections, type MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import type { SpokenPractice } from './spoken-practice.js';

const MAX_LESSON_CHARS = 60_000;

/** What the Tutor checks the explanation against. Practice and quiz answers are left out. */
export const lessonReference = ({ sections }: Pick<MarkdownLessonContent, 'sections'>): string =>
  lessonStepSections(sections)
    .map(({ title, markdown }) => `## ${title}\n${markdown}`)
    .join('\n\n')
    .slice(0, MAX_LESSON_CHARS);

/** The learner teaches the lesson back to the Tutor. */
export const explainPractice = (lesson: MarkdownLessonContent): SpokenPractice => ({
  title: 'Explain it back',
  opening: `Okay, you are the teacher now. Explain “${lesson.title}” as if I have never heard of it. Start wherever you like.`,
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
  reference: () => lessonReference(lesson),
});
