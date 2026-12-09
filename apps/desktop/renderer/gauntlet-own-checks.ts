import { GAUNTLET_LEVELS, type GauntletLevel } from './gauntlet-cases.js';
import { contentWords } from './interview-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * Local checks for the learner's own five prompts (Week 5 Day 6, section 3). Each level should
 * add what its name says. They run on this PC, never call the AI and never block saving.
 */

export type GauntletSignal =
  'task' | 'where' | 'context' | 'constraints' | 'acceptance' | 'format' | 'assumptions' | 'review';

export const GAUNTLET_SIGNALS: readonly {
  readonly id: GauntletSignal;
  readonly label: string;
  /** The first level that should have it. */
  readonly from: GauntletLevel;
  readonly advice: string;
  readonly pattern: RegExp;
}[] = [
  {
    id: 'task',
    label: 'Concrete task',
    from: 2,
    advice: 'Say what to build or change.',
    pattern:
      /\b(add|build|change|fix|create|implement|show|make|highlight|display|update|remove)\b/i,
  },
  {
    id: 'where',
    label: 'Which app, and where',
    from: 2,
    advice: 'Say which app and where in it, e.g. “In my habit tracker, on each habit card…”.',
    pattern: /\b(?:[Ii]n|[Oo]n|[Aa]t|[Ww]ith) (?:my|our|the|each|every|[A-Z]\w+)\b/,
  },
  {
    id: 'context',
    label: 'Project context',
    from: 3,
    advice: 'Name the project’s stack, the files, or where the data lives.',
    pattern:
      /\.(html|css|js|jsx|ts|tsx|py|json|sql|md)\b|\b(html|css|javascript|js|typescript|react|vue|svelte|node|python|flask|django|supabase|firebase|sqlite|postgres|next\.?js|vite|electron|tailwind|localstorage)\b|\/\w|\{/i,
  },
  {
    id: 'constraints',
    label: 'Limits',
    from: 3,
    advice: 'Add a limit: the only files to change, no new libraries, what not to touch.',
    pattern: /\b(no|do not|don[’']t|only|never|avoid|without|keep|reuse)\b/i,
  },
  {
    id: 'acceptance',
    label: 'Rules and acceptance',
    from: 4,
    advice: 'Add the rule and the checks: what it means, and what you would see when it works.',
    pattern: /\b(acceptance|done when|definition)\b|\bmeans\b|\brules?:/i,
  },
  {
    id: 'format',
    label: 'Reply format',
    from: 5,
    advice: 'Ask for a reply format, such as a short plan and the changes by file.',
    pattern: /\b(reply with|respond with|response format|answer with)\b|\bformat:/i,
  },
  {
    id: 'assumptions',
    label: 'Assumptions to flag',
    from: 5,
    advice: 'Ask it to list its assumptions and edge cases.',
    pattern: /\b(assumptions?|edge cases?|uncertain)/i,
  },
  {
    id: 'review',
    label: 'Review boundary',
    from: 5,
    advice: 'Say you will review and test it before you accept it.',
    pattern:
      /\bI will review\b|\breview (and test )?(it )?before\b|\bbefore (accepting|merging|using|keeping)\b/i,
  },
];

export type LevelStatus = 'empty' | 'needs-work' | 'good' | 'unsafe';

export interface LevelCheck {
  readonly level: GauntletLevel;
  readonly status: LevelStatus;
  /** Every signal, found or not, so the screen can show what each level has. */
  readonly signals: readonly {
    readonly id: GauntletSignal;
    readonly label: string;
    readonly present: boolean;
  }[];
  /** Plain-language notes, most important first. Empty when the level is good or empty. */
  readonly reasons: readonly string[];
  /** The first part this level already has that a later level should add, if any. */
  readonly ahead: GauntletSignal | null;
  /** True when the prompt shares too little with L2 to be the same feature. */
  readonly offFeature: boolean;
  readonly unsafe: boolean;
}

export interface GauntletCheck {
  readonly levels: readonly LevelCheck[];
  /** Levels that pass every check for their place in the progression. */
  readonly good: number;
  readonly unsafe: boolean;
}

/** The field the tool saves each level's prompt in. */
export const promptField = (level: GauntletLevel): string => `prompt-${level}`;

const labelOf = (level: GauntletLevel): string =>
  GAUNTLET_LEVELS.find((item) => item.id === level)?.label ?? `L${level}`;

/** Checks one level's prompt for its place in the progression. */
export const checkLevel = (level: GauntletLevel, text: string, basicGoal = ''): LevelCheck => {
  const prompt = text.trim();
  const signals = GAUNTLET_SIGNALS.map((signal) => ({
    id: signal.id,
    label: signal.label,
    present: signal.pattern.test(prompt),
  }));
  if (!prompt)
    return {
      level,
      status: 'empty',
      signals,
      reasons: [],
      ahead: null,
      offFeature: false,
      unsafe: false,
    };

  const reasons: string[] = [];
  const sensitive = sensitiveReason(prompt);
  if (sensitive)
    reasons.push(
      `This prompt ${sensitive}. Replace it with a placeholder, like <API_KEY> or user@example.com.`,
    );
  for (const signal of GAUNTLET_SIGNALS)
    if (signal.from <= level && !signal.pattern.test(prompt)) reasons.push(signal.advice);
  const ahead = GAUNTLET_SIGNALS.find(
    (signal) => signal.from > level && signal.from > 2 && signal.pattern.test(prompt),
  );
  const isAhead = ahead !== undefined && level < 5;
  if (isAhead)
    reasons.push(
      `This already has what ${labelOf(ahead!.from)} adds (${ahead!.label.toLowerCase()}). Keep each level one step up, so the difference shows.`,
    );
  let offFeature = false;
  if (level >= 3 && basicGoal.trim()) {
    const goal = new Set(contentWords(basicGoal));
    const shared = new Set(contentWords(prompt).filter((word) => goal.has(word)));
    offFeature = goal.size >= 2 && shared.size < 2;
    if (offFeature) reasons.push('This shares little with your L2 prompt. Is it the same feature?');
  }
  return {
    level,
    status: sensitive ? 'unsafe' : reasons.length ? 'needs-work' : 'good',
    signals,
    reasons,
    ahead: isAhead ? ahead!.id : null,
    offFeature,
    unsafe: sensitive !== null,
  };
};

/** Checks all five levels; L2 (the basic goal) names the feature the others must share. */
export const checkGauntlet = (
  session: Readonly<Record<string, string | undefined>>,
): GauntletCheck => {
  const basicGoal = session[promptField(2)] ?? '';
  const levels = GAUNTLET_LEVELS.map(({ id }) =>
    checkLevel(id, session[promptField(id)] ?? '', basicGoal),
  );
  return {
    levels,
    good: levels.filter((check) => check.status === 'good').length,
    unsafe: levels.some((check) => check.status === 'unsafe'),
  };
};
