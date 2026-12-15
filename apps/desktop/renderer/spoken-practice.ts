import type { TutorSendRequest } from '@learn-to-vibe-code/shared';

/** `ask`: the learner's own questions. The others are spoken practice with a review at the end. */
export type VoiceActivity = 'ask' | 'explain' | 'client';

type ReviewTone = 'good' | 'gap' | 'next';
type TutorMode = TutorSendRequest['mode'];

/** A spoken exercise: somebody opens, the learner talks, and Finish brings the Tutor's review. */
export interface SpokenPractice {
  readonly title: string;
  /** Said at once, without asking the AI provider. */
  readonly opening: string;
  /** Who the learner is talking with until the review. */
  readonly speaker: string;
  readonly mode: TutorMode;
  readonly reviewMode: TutorMode;
  readonly modeAfterReview: TutorMode;
  readonly finishMessage: string;
  /** The labels the review uses, in order. */
  readonly reviewLabels: readonly (readonly [ReviewTone, string])[];
  /** What the Tutor needs to know, given how often the learner has spoken. */
  readonly reference: (asked: number, finishing: boolean) => string;
}

/** "I'm done", said aloud, is the same as pressing Finish. */
export const saysFinished = (heard: string): boolean =>
  /^(ok(ay)? )?((i'?m|i am|i have|i've) )?(done|finished|finish)( now| explaining)?$/.test(
    heard
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[^a-z'\s]/g, '')
      .trim(),
  );

export interface ReviewPart {
  readonly tone: ReviewTone;
  readonly label: string;
  readonly text: string;
}

/** The labelled points of the closing review, as far as they have arrived. */
export const parseReview = (
  reply: string,
  labels: SpokenPractice['reviewLabels'],
): readonly ReviewPart[] => {
  const text = reply.replace(/\*\*|__/g, '');
  const found = labels
    .flatMap(([tone, label]) => {
      const match = new RegExp(`(?:^|\\s)${label}\\s*:`, 'i').exec(text);
      return match
        ? [{ tone, label, start: match.index, from: match.index + match[0].length }]
        : [];
    })
    .sort((left, right) => left.start - right.start);
  return found
    .map(({ tone, label, from }, index) => ({
      tone,
      label,
      text: text
        .slice(from, found[index + 1]?.start)
        .replace(/[\s-]+$/, '')
        .trim(),
    }))
    .filter((part) => part.text !== '');
};

export const reviewNote = (title: string, parts: readonly ReviewPart[], date: Date): string =>
  [
    `${title}, ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    ...parts.map(({ label, text }) => `- ${label}: ${text}`),
  ].join('\n');
