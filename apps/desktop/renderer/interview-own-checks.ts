import { sensitiveReason } from './sensitive-text.js';

/**
 * Local checks beside the learner's own interviews (Week 5 Days 1 and 2). They read what the
 * learner is typing or has saved and never call the AI or change the AI conversation
 * (AGENTS.md 2.2). They are a first pass, not a grade.
 */

export type QuestionFlag = 'double' | 'leading' | 'solution';

export interface Flag<T extends string> {
  readonly flag: T;
  readonly reason: string;
}

const DOUBLE =
  /\?.*\?|\b(and|or) (what|how|who|which|when|why|where|do|does|did|is|are|would|will|can|could|should)\b/i;
const LEADING =
  /\b(right|yes|correct|ok|okay|agreed)\?\s*$|\b(surely|obviously)\b|\b(isn|aren|don|doesn|didn|wouldn|won|can|couldn|shouldn)[’']t (it|they|you|we|he|she|there)\?/i;
const SOLUTION =
  /\b(should we|shall we|how about (an?|adding|using)|what about (an?|adding|using)|do you want (an?|me to)|would you like (an?|me to)|we (could|should|can) (add|build|use|make)|i[’']ll (add|build))\b/i;

/** Part B: what is wrong with a question the learner is about to ask the client. */
export const checkClientQuestion = (text: string): Flag<QuestionFlag>[] => {
  const question = text.trim();
  if (!question) return [];
  const flags: Flag<QuestionFlag>[] = [];
  if (DOUBLE.test(question))
    flags.push({
      flag: 'double',
      reason: 'Two questions in one: the client will answer one half. Ask them one at a time.',
    });
  if (LEADING.test(question))
    flags.push({
      flag: 'leading',
      reason: 'Leading: it invites a “yes”. Ask an open question instead (what, how, who, when).',
    });
  if (SOLUTION.test(question))
    flags.push({
      flag: 'solution',
      reason: 'It suggests a solution. Ask about the need first; solutions come later.',
    });
  return flags;
};

export type AnswerFlag = 'short' | 'vague' | 'unsafe';

const VAGUE_ANSWER =
  /\b(maybe|stuff|things|normal|whatever|not sure|i guess|kind of|sort of|etc|anything|everyone|everything|someday|some ?time)\b/i;

/** Part A: what would help an answer the learner is about to give the Tutor. */
export const checkTutorAnswer = (text: string): Flag<AnswerFlag>[] => {
  const answer = text.trim();
  if (!answer) return [];
  const flags: Flag<AnswerFlag>[] = [];
  const sensitive = sensitiveReason(answer);
  if (sensitive)
    flags.push({
      flag: 'unsafe',
      reason: `This answer ${sensitive}. Remove it and use a made-up example instead.`,
    });
  const vague = answer.match(VAGUE_ANSWER);
  if (vague)
    flags.push({
      flag: 'vague',
      reason: `“${vague[0]}” is vague: name the people, a number or a real example.`,
    });
  if (answer.split(/\s+/).length < 4)
    flags.push({
      flag: 'short',
      reason: 'A very short answer leaves the Tutor guessing. Add one concrete detail.',
    });
  return flags;
};

export type TraceStatus = 'found' | 'not-found' | 'too-short';

export interface TracedLine {
  readonly line: string;
  readonly status: TraceStatus;
}

const COMMON = new Set([
  'that',
  'this',
  'with',
  'have',
  'will',
  'they',
  'their',
  'them',
  'from',
  'would',
  'should',
  'could',
  'what',
  'when',
  'which',
  'about',
  'there',
  'been',
  'were',
  'into',
  'your',
  'more',
  'only',
  'also',
  'some',
  'than',
  'then',
  'each',
  'want',
  'wants',
  'need',
  'needs',
]);

/** A plural "s" is dropped, so "plots" and "plot" match. */
const stem = (word: string): string =>
  word.length > 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;

/** Words of four letters or more, without common ones; shared with the other own checks. */
export const contentWords = (text: string): string[] =>
  (text.toLowerCase().match(/[a-z][a-z’'-]{3,}/g) ?? [])
    .filter((word) => !COMMON.has(word))
    .map(stem);

/** A line counts as a summary line unless it is blank or a heading. */
const summaryLines = (summary: string): string[] =>
  summary
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line && !line.startsWith('#') && !line.endsWith(':'));

/**
 * Part C: each line of the draft summary, and whether what the people said backs it: at least
 * two of its words appear in their replies. Lines with fewer than two such words are too short
 * to judge.
 */
export const traceSummary = (summary: string, said: readonly string[]): TracedLine[] => {
  const heard = new Set(said.flatMap(contentWords));
  return summaryLines(summary).map((line) => {
    const words = [...new Set(contentWords(line))];
    if (words.length < 2) return { line, status: 'too-short' };
    return {
      line,
      status: words.filter((word) => heard.has(word)).length >= 2 ? 'found' : 'not-found',
    };
  });
};
