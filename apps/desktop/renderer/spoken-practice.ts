import type { TutorSendRequest } from '@learn-to-vibe-code/shared';

/** `ask`: the learner's own questions. The others are spoken practice with a review at the end. */
export type VoiceActivity = 'ask' | 'explain' | 'client';

type ReviewTone = 'good' | 'gap' | 'next';
type TutorMode = TutorSendRequest['mode'];

/** The Tutor's closing review, asked for with Finish. */
export interface SpokenReview {
  readonly mode: TutorMode;
  readonly modeAfter: TutorMode;
  readonly message: string;
  /** The labels the review uses, in order. */
  readonly labels: readonly (readonly [ReviewTone, string])[];
  /** The learner can go on after the review and ask for another one. */
  readonly again: boolean;
}

/** A spoken exercise: somebody opens, then the learner talks. */
export interface SpokenPractice {
  readonly title: string;
  /** Said at once, without asking the AI provider. */
  readonly opening: string;
  /** Who the learner is talking with until the review. */
  readonly speaker: string;
  readonly mode: TutorMode;
  readonly review?: SpokenReview;
  /** What the Tutor needs to know, given how often the learner has spoken. */
  readonly reference: (asked: number, finishing: boolean) => string;
  /** The written reply to what the learner says now, if there is one. The AI is not asked. */
  readonly scripted?: (asked: number) => string | null;
  /** Said when the AI gives no reply, so the practice goes on. */
  readonly fallback?: string;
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
  labels: SpokenReview['labels'],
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

/** Points at the Finish button, which is gone once the review is shown. */
const PRESS_FINISH = [
  /\b(press|pressing|click|clicking|tap|tapping)( on)? (the )?Finish\b/i,
  /\bFinish button\b/i,
];

/** Steers the learner on in the app, or says there is nothing to note: no use in the notes. */
const NOT_A_NOTE = [
  ...PRESS_FINISH,
  /\b(move|moving) on\b/i,
  /\bnext lesson\b/i,
  /\bnothing (else )?(is |was )?(missing|missed|to add)\b/i,
];

const without = (text: string, rules: readonly RegExp[]): string =>
  text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !rules.some((rule) => rule.test(sentence)))
    .join(' ')
    .trim();

/** The review as shown: a point that only says to press Finish is left out. */
export const shownReview = (parts: readonly ReviewPart[]): readonly ReviewPart[] =>
  parts.flatMap((part) => {
    const text = without(part.text, PRESS_FINISH);
    return text ? [{ ...part, text }] : [];
  });

/**
 * The review as it goes into the lesson notes: a heading, then each point under its label. The
 * sentences that only steer the app are left out, and so is a point with nothing else in it.
 */
export const reviewNote = (title: string, parts: readonly ReviewPart[], date: Date): string => {
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const points = parts.flatMap(({ label, text }) => {
    const kept = without(text, NOT_A_NOTE);
    return kept ? [`${label}\n${kept}`] : [];
  });
  return [`${title} (${day})`, ...points].join('\n\n');
};
