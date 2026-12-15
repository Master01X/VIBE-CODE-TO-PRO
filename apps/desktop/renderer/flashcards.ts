import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import type { Flashcard } from './tool-storage.js';
import { lessonPositionLabel } from './lesson-progress.js';

/**
 * Flashcards with spaced review: a card the learner knows comes back after a longer gap each
 * time, and a forgotten one starts again. The learner grades their own recall; the app only
 * compares key words and suggests a grade.
 */

export const CARD_FRONT_MAX = 500;
export const CARD_BACK_MAX = 1_000;
/** New cards in one session, so a big import does not bury the reviews. */
export const NEW_CARDS_PER_SESSION = 15;

export type CardGrade = 'again' | 'hard' | 'good' | 'easy';

/** Days until the next review for each box. Box 0 is new or forgotten. */
const BOX_DAYS = [0, 1, 3, 7, 14, 30, 60] as const;
const LAST_BOX = BOX_DAYS.length - 1;
/** A card in this box or higher is remembered for a week or more. */
const SOLID_BOX = 3;

const boxOf = (card: Flashcard): number => Math.min(card.box ?? 0, LAST_BOX);

const nextBox = (card: Flashcard, grade: CardGrade): number => {
  const box = boxOf(card);
  if (grade === 'again') return 0;
  if (grade === 'hard') return Math.max(1, box);
  return Math.min(LAST_BOX, box + (grade === 'good' ? 1 : 2));
};

/** Cards come due at the start of a day, whatever time they were last studied. */
const startOfDay = (now: Date, days: number): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);

export const CARD_GRADES: readonly { id: CardGrade; label: string; meaning: string }[] = [
  { id: 'again', label: 'Again', meaning: 'I did not know it' },
  { id: 'hard', label: 'Hard', meaning: 'I got it, with effort' },
  { id: 'good', label: 'Good', meaning: 'I knew it' },
  { id: 'easy', label: 'Easy', meaning: 'I knew it at once' },
];

/** When a card would come back for a grade: "this session", "tomorrow" or "in 7 days". */
export const gradeGap = (card: Flashcard, grade: CardGrade): string => {
  const days = BOX_DAYS[nextBox(card, grade)]!;
  return days === 0 ? 'this session' : days === 1 ? 'tomorrow' : `in ${days} days`;
};

export const isNewCard = (card: Flashcard): boolean => !card.lastReviewedAt;

export type CardStage = 'new' | 'learning' | 'solid';

export const cardStage = (card: Flashcard): CardStage =>
  isNewCard(card) ? 'new' : boxOf(card) >= SOLID_BOX ? 'solid' : 'learning';

export const gradeCard = (card: Flashcard, grade: CardGrade, now: Date): Flashcard => {
  const box = nextBox(card, grade);
  return {
    ...card,
    box,
    reviewCount: card.reviewCount + (grade === 'again' ? 0 : 1),
    lapses: (card.lapses ?? 0) + (grade === 'again' && !isNewCard(card) ? 1 : 0),
    lastReviewedAt: now.toISOString(),
    dueAt: (box === 0 ? now : startOfDay(now, BOX_DAYS[box]!)).toISOString(),
  };
};

const dueTime = (card: Flashcard): number => {
  const time = card.dueAt ? Date.parse(card.dueAt) : 0;
  return Number.isNaN(time) ? 0 : time;
};

/** The ids to study now: reviews due (longest waiting first), then a limited number of new cards. */
export const studyQueue = (cards: readonly Flashcard[], now: Date): string[] => [
  ...cards
    .filter((card) => !isNewCard(card) && dueTime(card) <= now.getTime())
    .sort((left, right) => dueTime(left) - dueTime(right))
    .map(({ id }) => id),
  ...cards
    .filter(isNewCard)
    .slice(0, NEW_CARDS_PER_SESSION)
    .map(({ id }) => id),
];

/** The queue after grading its first card: a forgotten card returns at the end. */
export const advanceQueue = (queue: readonly string[], grade: CardGrade): string[] =>
  grade === 'again' ? [...queue.slice(1), ...queue.slice(0, 1)] : queue.slice(1);

/** When a reviewed card comes back: "today", "tomorrow" or "in 3 days". */
export const nextReviewText = (card: Flashcard, now: Date): string => {
  const due = new Date(dueTime(card));
  const days = Math.round(
    (Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
      86_400_000,
  );
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
};

/** When the first card that is not waiting yet comes back, or null when none is planned. */
export const nextReviewLine = (cards: readonly Flashcard[], now: Date): string | null => {
  const next = cards
    .filter((card) => !isNewCard(card) && dueTime(card) > now.getTime())
    .sort((left, right) => dueTime(left) - dueTime(right))[0];
  return next ? `The next review is ${nextReviewText(next, now)}.` : null;
};

export interface DeckStats {
  readonly total: number;
  readonly due: number;
  readonly fresh: number;
  readonly learning: number;
  readonly solid: number;
  /** Reviews coming back on each of the next seven days, starting tomorrow. */
  readonly week: readonly number[];
}

export const deckStats = (cards: readonly Flashcard[], now: Date): DeckStats => {
  const seen = cards.filter((card) => !isNewCard(card));
  const solid = seen.filter((card) => cardStage(card) === 'solid').length;
  return {
    total: cards.length,
    due: seen.filter((card) => dueTime(card) <= now.getTime()).length,
    fresh: cards.length - seen.length,
    learning: seen.length - solid,
    solid,
    week: Array.from({ length: 7 }, (_, index) => {
      const from = startOfDay(now, index + 1).getTime();
      const to = startOfDay(now, index + 2).getTime();
      return seen.filter((card) => dueTime(card) >= from && dueTime(card) < to).length;
    }),
  };
};

const STOP = new Set(
  'the and for with that this from are was has have its any all can will you your which when what they them their into than then also such used use'.split(
    ' ',
  ),
);
const NEGATION = /\b(not|no|never|cannot|without|\w+n['’]t)\b/i;

/** The words that carry the meaning: stem → the word as it was written first. */
const keywords = (text: string): Map<string, string> => {
  const found = new Map<string, string>();
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    if ((word.length <= 2 && !/\d/.test(word)) || STOP.has(word)) continue;
    const stem = word.replace(/(?:ing|ed|es|s)$/, '') || word;
    if (!found.has(stem)) found.set(stem, word);
  }
  return found;
};

const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export interface RecallCheck {
  readonly exact: boolean;
  readonly covered: number;
  readonly total: number;
  /** Key words of the answer that the learner's words do not contain. */
  readonly missing: readonly string[];
  /** One says "not" and the other does not, so the meaning may be reversed. */
  readonly reversed: boolean;
  readonly suggested: CardGrade;
}

/** Compares a typed answer with the card's. It suggests a grade; the learner gives it. */
export const checkRecall = (answer: string, back: string): RecallCheck => {
  const exact = answer.trim() !== '' && plain(answer) === plain(back);
  const wanted = keywords(back);
  const given = keywords(answer);
  const missing = exact
    ? []
    : [...wanted].filter(([stem]) => !given.has(stem)).map(([, word]) => word);
  const covered = wanted.size - missing.length;
  const reversed = !exact && covered > 0 && NEGATION.test(answer) !== NEGATION.test(back);
  const share = wanted.size ? covered / wanted.size : 0;
  return {
    exact,
    covered,
    total: wanted.size,
    missing,
    reversed,
    suggested: exact || (share >= 0.7 && !reversed) ? 'good' : share >= 0.4 ? 'hard' : 'again',
  };
};

export type NewCard = Pick<Flashcard, 'front' | 'back'> & { readonly source?: string };

const plainMarkdown = (text: string): string =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .replace(/(^|[\s("“])\*(\S(?:[^*]*\S)?)\*(?=$|[\s)"”.,;:!?])/g, '$1$2')
    .replace(/\\\|/g, '|')
    .trim();

const clip = (text: string, max: number): string =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/** The lines under the section's "Key terms" heading, or the whole section when it is one. */
const keyTermLines = (title: string, markdown: string): string[] => {
  const lines = markdown.split(/\r?\n/);
  const heading = lines.findIndex((line) => /^#+\s.*\bkey terms\b/i.test(line));
  if (heading < 0 && !/\bkey terms\b/i.test(title)) return [];
  const body = lines.slice(heading + 1);
  const end = body.findIndex((line) => /^#+\s/.test(line));
  return end < 0 ? body : body.slice(0, end);
};

/** The term and its meaning: a table row, or a `- **Term:** meaning` bullet. */
const termCells = (line: string): string[] => {
  const row = /^\s*\|(.*)\|\s*$/.exec(line);
  if (row) return row[1]!.split(/(?<!\\)\|/).map(plainMarkdown);
  const bullet = /^\s*[-*]\s+\*\*([^*]+?):?\*\*:?\s+(.+)$/.exec(line);
  return bullet ? [plainMarkdown(bullet[1]!), plainMarkdown(bullet[2]!)] : [];
};

/**
 * Cards the open lesson offers: its key terms, and the quiz questions whose model answer the
 * learner has already revealed (so adding cards never gives a quiz answer away).
 */
export const cardsFromLesson = (
  lesson: Pick<MarkdownLessonContent, 'id' | 'week' | 'day' | 'sections' | 'quizQuestions'>,
  quizAnswers: LessonPlayerState['quizAnswers'],
): NewCard[] => {
  const place = lessonPositionLabel(lesson);
  const terms = lesson.sections
    .flatMap((section) => keyTermLines(section.title, section.markdown))
    .map(termCells)
    .filter(
      ([term, meaning]) =>
        term && meaning && !/^:?-+:?$/.test(term) && !/^(key )?terms?$/i.test(term),
    )
    .map(([term, meaning]) => ({
      front: clip(`What does “${term}” mean?`, CARD_FRONT_MAX),
      back: clip(meaning!, CARD_BACK_MAX),
      source: `${place} · Key terms`,
    }));
  const revealed = new Set(
    (quizAnswers ?? []).filter((item) => item.modelAnswerRevealed).map((item) => item.questionId),
  );
  const quiz = (lesson.quizQuestions ?? [])
    .filter((question) => revealed.has(question.id))
    .map((question) => ({
      front: clip(plainMarkdown(question.prompt), CARD_FRONT_MAX),
      back: clip(plainMarkdown(question.modelAnswer), CARD_BACK_MAX),
      source: `${place} · Quiz`,
    }));
  return [...terms, ...quiz];
};

/** The offered cards whose question is not in the deck yet (and not offered twice). */
export const cardsToAdd = (offered: readonly NewCard[], deck: readonly Flashcard[]): NewCard[] => {
  const known = new Set(deck.map((card) => plain(card.front)));
  return offered.filter((card) => {
    const key = plain(card.front);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
};

export const createCard = (id: string, card: NewCard): Flashcard => ({
  id,
  front: card.front.trim(),
  back: card.back.trim(),
  reviewCount: 0,
  ...(card.source ? { source: card.source } : {}),
});

export type CardFilter = 'all' | CardStage | 'forgotten';

const passes = (card: Flashcard, filter: CardFilter): boolean =>
  filter === 'all' ||
  (filter === 'forgotten' ? (card.lapses ?? 0) > 0 : cardStage(card) === filter);

export const filterCards = (
  cards: readonly Flashcard[],
  query: string,
  filter: CardFilter = 'all',
): Flashcard[] => {
  const needle = query.trim().toLowerCase();
  return cards.filter(
    (card) =>
      passes(card, filter) &&
      [card.front, card.back, card.source ?? ''].some((text) =>
        text.toLowerCase().includes(needle),
      ),
  );
};
