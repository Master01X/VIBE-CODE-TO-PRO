/** What Vibely remembers of the learner's Explain it back for one lesson, on this PC only. */
export interface ExplainHistory {
  /** How often the learner started it. */
  readonly attempts: number;
  /** The steps (0-based) the last review said were missed or unclear. */
  readonly missed: readonly number[];
}

const EMPTY: ExplainHistory = { attempts: 0, missed: [] };
const key = (lessonId: string) => `vibely.explain-back.${lessonId}`;

const isIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 100;

export const loadExplainHistory = (lessonId: string): ExplainHistory => {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key(lessonId)) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return EMPTY;
    const { attempts, missed } = saved as Record<string, unknown>;
    return {
      attempts: isIndex(attempts) ? attempts : 0,
      missed: Array.isArray(missed) ? missed.filter(isIndex).slice(0, 20) : [],
    };
  } catch {
    return EMPTY;
  }
};

export const saveExplainHistory = (lessonId: string, history: ExplainHistory): void => {
  try {
    window.localStorage.setItem(key(lessonId), JSON.stringify(history));
  } catch {
    // Without storage every attempt starts as the first one.
  }
};

const NUMBER_WORDS = [
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const SMALL_WORDS = new Set([
  'what',
  'when',
  'with',
  'your',
  'that',
  'this',
  'from',
  'into',
  'they',
  'them',
  'their',
  'does',
  'have',
  'about',
  'more',
  'than',
  'actually',
  'works',
  'work',
]);

const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !SMALL_WORDS.has(word));

/**
 * The steps a review names as missed: "step two" or "step 2", or else most of a step's own words.
 * A review that finds nothing missing names none.
 */
export const missedSteps = (steps: readonly string[], missedText: string): number[] => {
  const text = missedText.toLowerCase();
  if (/nothing (is )?(missing|left)|no gaps?|all (the )?steps/.test(text)) return [];
  const found = new Set<number>();
  for (const match of text.matchAll(
    /\bsteps? ((?:\d+|[a-z]+)(?:(?:,\s*|\s+and\s+)(?:\d+|[a-z]+))*)/g,
  )) {
    for (const part of match[1]!.split(/,\s*|\s+and\s+/)) {
      const index = /^\d+$/.test(part) ? Number(part) - 1 : NUMBER_WORDS.indexOf(part);
      if (index >= 0 && index < steps.length) found.add(index);
    }
  }
  // A review that names the steps is clear; their words are only looked at without a number.
  if (found.size > 0) return [...found].sort((left, right) => left - right);
  const said = new Set(words(text).map((word) => word.replace(/s$/, '')));
  steps.forEach((step, index) => {
    const own = [...new Set(words(step).map((word) => word.replace(/s$/, '')))];
    const hits = own.filter((word) => said.has(word)).length;
    if (own.length > 0 && hits >= Math.max(1, Math.ceil(own.length / 2))) found.add(index);
  });
  return [...found].sort((left, right) => left - right);
};
