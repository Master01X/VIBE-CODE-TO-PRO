import { lessonStepSections, type MarkdownLessonContent } from '@learn-to-vibe-code/shared';

/** `ask`: the learner asks. `explain`: the learner teaches the lesson back to the Tutor. */
export type VoiceActivity = 'ask' | 'explain';

const MAX_LESSON_CHARS = 60_000;

/** What the Tutor checks the explanation against. Practice and quiz answers are left out. */
export const lessonReference = ({ sections }: Pick<MarkdownLessonContent, 'sections'>): string =>
  lessonStepSections(sections)
    .map(({ title, markdown }) => `## ${title}\n${markdown}`)
    .join('\n\n')
    .slice(0, MAX_LESSON_CHARS);

/** Said at once, without asking the AI provider. */
export const explainOpening = (title: string): string =>
  `Okay, you are the teacher now. Explain “${title}” as if I have never heard of it. Start wherever you like.`;

export const FINISH_MESSAGE =
  'I have finished explaining. What did I explain well, what did I miss, and what should I try next?';

/** "I'm done", said aloud, is the same as pressing Finish. */
export const saysFinished = (heard: string): boolean =>
  /^(ok(ay)? )?((i'?m|i am|i have|i've) )?(done|finished|finish)( now| explaining)?$/.test(
    heard
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[^a-z'\s]/g, '')
      .trim(),
  );

const REVIEW_PARTS = [
  ['well', 'Explained well'],
  ['missed', 'Missed or unclear'],
  ['next', 'Try next'],
] as const;

export type ReviewPart = {
  readonly id: (typeof REVIEW_PARTS)[number][0];
  readonly label: string;
  readonly text: string;
};

/** The three labelled points of the closing review, as far as they have arrived. */
export const parseReview = (reply: string): readonly ReviewPart[] => {
  const text = reply.replace(/\*\*|__/g, '');
  const found = REVIEW_PARTS.flatMap(([id, label]) => {
    const match = new RegExp(`(?:^|\\s)${label}\\s*:`, 'i').exec(text);
    return match ? [{ id, label, start: match.index, from: match.index + match[0].length }] : [];
  }).sort((left, right) => left.start - right.start);
  return found
    .map(({ id, label, from }, index) => ({
      id,
      label,
      text: text
        .slice(from, found[index + 1]?.start)
        .replace(/[\s-]+$/, '')
        .trim(),
    }))
    .filter((part) => part.text !== '');
};

export const reviewNote = (parts: readonly ReviewPart[], date: Date): string =>
  [
    `Explain it back, ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    ...parts.map(({ label, text }) => `- ${label}: ${text}`),
  ].join('\n');
