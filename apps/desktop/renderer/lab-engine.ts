import { PASS_MARK } from '@learn-to-vibe-code/shared';

/**
 * The lab engine: what makes a Spec Pack lab feel like its own tool and new on every round.
 * - A session format gives each lab its own shape (a case file is investigated and closed with a
 *   verdict; a mission is briefed and debriefed), instead of one Learn/Workspace/Score template.
 * - A case bank gives the tool many problems at three levels. Each round draws a case the
 *   learner has not done (never the one just done), and a harder level opens when they pass the
 *   level below. A case can carry a twist that lands once the learner is under way.
 * - A case's grading key goes to the Scorer only: never to the learner or the Guide.
 */

export type LabFormat = 'mission' | 'case-file' | 'studio' | 'role-play' | 'drill' | 'arena';

export interface LabFormatInfo {
  readonly label: string;
  /** The three steps: the brief, the work, the result. */
  readonly steps: readonly [string, string, string];
  readonly scoreAction: string;
  /** How the work step feels, for the brief's “How it works”. */
  readonly how: string;
}

export const LAB_FORMATS: Record<LabFormat, LabFormatInfo> = {
  mission: {
    label: 'Mission',
    steps: ['Briefing', 'Mission', 'Debrief'],
    scoreAction: 'Debrief me',
    how: 'Complete the objectives inside a working simulation of the real tool.',
  },
  'case-file': {
    label: 'Case file',
    steps: ['Case brief', 'Investigate', 'Verdict'],
    scoreAction: 'File my verdict',
    how: 'Investigate the evidence, mark what you find, then file your verdict.',
  },
  studio: {
    label: 'Studio',
    steps: ['Brief', 'Studio', 'Critique'],
    scoreAction: 'Get a critique',
    how: 'Build the artifact yourself; checks act as a reviewer’s margin notes.',
  },
  'role-play': {
    label: 'Role-play',
    steps: ['Brief', 'Conversation', 'Debrief'],
    scoreAction: 'Debrief me',
    how: 'Talk to a character with their own goals; what you uncover is tracked.',
  },
  drill: {
    label: 'Drill',
    steps: ['Warm-up', 'Rounds', 'Results'],
    scoreAction: 'See my results',
    how: 'Short rounds with instant feedback; keep your streak going.',
  },
  arena: {
    label: 'Arena',
    steps: ['Brief', 'Arena', 'Judgement'],
    scoreAction: 'Call the judge',
    how: 'Compare, defend or attack, then hear the judge.',
  },
};

export type CaseTier = 1 | 2 | 3;

export const TIER_NAMES: Record<CaseTier, string> = {
  1: 'Level 1',
  2: 'Level 2',
  3: 'Level 3',
};

/** What the engine knows about a case; each tool keeps the case's own data beside it. */
export interface LabCase {
  readonly id: string;
  readonly tier: CaseTier;
  readonly title: string;
  /** What the learner is told about this case. */
  readonly brief: string;
  /** What a correct answer contains, for the Scorer only. */
  readonly answerKey: string;
  /** Lands once the learner is under way, and changes the problem. */
  readonly twist?: string;
}

/** A case the learner has worked on, with its score once they file it. */
export interface CaseRecord {
  readonly caseId: string;
  readonly tier: CaseTier;
  readonly score: number | null;
  readonly at: string;
}

/** The lab's own session fields (the `lab` prefix keeps them apart from the learner's work). */
export const CASE_FIELDS = {
  current: 'labCase',
  log: 'labCaseLog',
  twist: 'labTwist',
} as const;

const MAX_LOG = 60;

const isRecords = (value: unknown): value is CaseRecord[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as CaseRecord).caseId === 'string' &&
      [1, 2, 3].includes((item as CaseRecord).tier) &&
      ((item as CaseRecord).score === null || typeof (item as CaseRecord).score === 'number') &&
      typeof (item as CaseRecord).at === 'string',
  );

export const readCaseLog = (
  session: Readonly<Record<string, string>> | undefined,
): CaseRecord[] => {
  const raw = session?.[CASE_FIELDS.log];
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return isRecords(value) ? value : [];
  } catch {
    return [];
  }
};

export const serializeCaseLog = (log: readonly CaseRecord[]): string =>
  JSON.stringify(log.slice(-MAX_LOG));

/** The case in play: the saved one if it is still in the bank, otherwise the first level-1 case. */
export const currentCase = <C extends LabCase>(
  bank: readonly C[],
  session: Readonly<Record<string, string>> | undefined,
): C | undefined =>
  bank.find((item) => item.id === session?.[CASE_FIELDS.current]) ??
  bank.find((item) => item.tier === 1) ??
  bank[0];

/**
 * The verdicts that count. A case takes one verdict, then its debrief shows the answers, so a
 * later score on the same try does not count. A record without a score marks a retry (see
 * `reopenCase`): the next score after it is a new verdict.
 */
const verdicts = (log: readonly CaseRecord[]): CaseRecord[] => {
  const closed = new Set<string>();
  return log.filter((record) => {
    if (record.score === null) {
      closed.delete(record.caseId);
      return false;
    }
    if (closed.has(record.caseId)) return false;
    closed.add(record.caseId);
    return true;
  });
};

/** Whether a case has had its verdict, and has not been reopened for a retry since. */
export const caseClosed = (log: readonly CaseRecord[], caseId: string): boolean =>
  (log.filter((record) => record.caseId === caseId).at(-1)?.score ?? null) !== null;

/**
 * Whether starting this case is a retry: it is closed, and every case at its level has had a
 * verdict, so there is no new one left to play.
 */
export const isRetry = (
  bank: readonly LabCase[],
  log: readonly CaseRecord[],
  next: LabCase,
): boolean =>
  caseClosed(log, next.id) &&
  bank
    .filter(({ tier }) => tier === next.tier)
    .every(({ id }) => log.some((record) => record.caseId === id && record.score !== null));

/** Opens a closed case again: its next score is a new verdict, and earlier passes still count. */
export const reopenCase = (log: readonly CaseRecord[], item: LabCase, at: string): CaseRecord[] => [
  ...log,
  { caseId: item.id, tier: item.tier, score: null, at },
];

/** Level 1 is always open; a level opens when a case at the level below scored a pass. */
export const tierOpen = (log: readonly CaseRecord[], tier: CaseTier): boolean =>
  tier === 1 ||
  verdicts(log).some((record) => record.tier === tier - 1 && (record.score ?? 0) >= PASS_MARK);

export const highestOpenTier = (log: readonly CaseRecord[]): CaseTier =>
  tierOpen(log, 3) ? 3 : tierOpen(log, 2) ? 2 : 1;

/**
 * The next case at a level: one never played if there is one, otherwise the one played longest
 * ago; never the case just played. `random` picks among equals (injectable for tests).
 */
export const drawCase = <C extends LabCase>(
  bank: readonly C[],
  tier: CaseTier,
  log: readonly CaseRecord[],
  currentId: string | undefined,
  random: () => number = Math.random,
): C | undefined => {
  const atTier = bank.filter((item) => item.tier === tier);
  const pool = atTier.length > 1 ? atTier.filter((item) => item.id !== currentId) : atTier;
  if (!pool.length) return undefined;
  const lastPlayed = (id: string) => {
    for (let index = log.length - 1; index >= 0; index -= 1)
      if (log[index]!.caseId === id) return index;
    return -1;
  };
  const oldest = Math.min(...pool.map((item) => lastPlayed(item.id)));
  const candidates = pool.filter((item) => lastPlayed(item.id) === oldest);
  return candidates[Math.floor(random() * candidates.length)] ?? candidates[0];
};

/** Records a case's score, keeping one entry per scored round. */
export const recordCaseScore = (
  log: readonly CaseRecord[],
  item: LabCase,
  score: number,
  at: string,
): CaseRecord[] => [...log, { caseId: item.id, tier: item.tier, score, at }];

export interface CaseStats {
  readonly solved: number;
  readonly played: number;
  readonly best: number | null;
}

/** Distinct cases passed and played, and the best score of all. */
export const caseStats = (log: readonly CaseRecord[]): CaseStats => {
  const scored = verdicts(log);
  return {
    solved: new Set(
      scored.filter((record) => (record.score ?? 0) >= PASS_MARK).map((r) => r.caseId),
    ).size,
    played: new Set(log.map((record) => record.caseId)).size,
    best: scored.length ? Math.max(...scored.map((record) => record.score ?? 0)) : null,
  };
};

/** A closed case's latest verdict, for its marker in the case bar; none while a retry is open. */
export const caseBest = (log: readonly CaseRecord[], caseId: string): number | null =>
  caseClosed(log, caseId)
    ? (verdicts(log)
        .filter((record) => record.caseId === caseId)
        .at(-1)?.score ?? null)
    : null;

/** What a learner chose: question id → option index. */
export type Choices = Readonly<Record<string, number>>;

/** A saved map of choices; anything unreadable counts as nothing answered. */
export const readChoices = (raw: string | undefined): Record<string, number> => {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter((entry): entry is [string, number] =>
        Number.isInteger(entry[1]),
      ),
    );
  } catch {
    return {};
  }
};

/** A practice answer stays hidden until it is right, or the learner has checked this many times. */
export const REVEAL_AFTER_TRIES = 3;

/**
 * Tries are counted per practice step (a JSON map in a practice field, so Start over and
 * New case clear it): three tries at one step reveal that step's answers, never another's.
 */
export const STEP_TRIES_FIELD = 'practiceStepTries';

type PracticeSession = Readonly<Record<string, string>> | undefined;

const readStepTries = (session: PracticeSession): Record<string, number> => {
  try {
    const parsed: unknown = JSON.parse(session?.[STEP_TRIES_FIELD] ?? '{}');
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, number] => Number.isInteger(entry[1]) && entry[1] > 0,
      ),
    );
  } catch {
    return {};
  }
};

/** How many times the learner has checked this step. */
export const stepTries = (session: PracticeSession, step: string): number =>
  readStepTries(session)[step] ?? 0;

/** The field update that counts one more check of this step. */
export const countStepTry = (session: PracticeSession, step: string): Record<string, string> => ({
  [STEP_TRIES_FIELD]: JSON.stringify({
    ...readStepTries(session),
    [step]: stepTries(session, step) + 1,
  }),
});

/** True once this step has been checked often enough to show its answers. */
export const stepRevealed = (session: PracticeSession, step: string): boolean =>
  stepTries(session, step) >= REVEAL_AFTER_TRIES;

/**
 * Case content is easiest to review with the right option written first. This moves it to a
 * stable position chosen from the case id and `salt`, so the right answer is not always the
 * first button, and every learner sees the same order.
 */
export const placeAnswer = <T>(
  options: readonly T[],
  answer: number,
  caseId: string,
  salt: string,
): { readonly options: readonly T[]; readonly answer: number } => {
  if (options.length < 2 || !options[answer]) return { options, answer };
  // FNV-1a, then mixed: small moduli such as 4 need the high bits folded in.
  let hash = 0x811c9dc5;
  for (const char of `${caseId}:${salt}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d);
  hash ^= hash >>> 12;
  const at = (hash >>> 0) % options.length;
  const rest = options.filter((_, index) => index !== answer);
  return { options: [...rest.slice(0, at), options[answer], ...rest.slice(at)], answer: at };
};
