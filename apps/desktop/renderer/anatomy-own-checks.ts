import type { PromptPart } from './anatomy-cases.js';

/**
 * Local checks for the learner's own seven-part prompt (Week 5 Day 3, sections 3 to 5).
 * They run on this PC and never call the AI. They are a first pass, not a grade: a part can
 * pass these checks and still be wrong for the project, which is what the Guide and the
 * Scorer are for.
 */

export type PartStatus = 'empty' | 'needs-work' | 'good' | 'unsafe';

export interface PartCheck {
  readonly part: PromptPart;
  readonly status: PartStatus;
  /** Plain-language reasons, most important first. Empty when the part is good or empty. */
  readonly reasons: readonly string[];
}

export interface OwnPromptCheck {
  readonly parts: readonly PartCheck[];
  /** What the AI would still have to guess, one line per empty or weak part, in part order. */
  readonly guesses: readonly string[];
  /** True when any part looks like it holds a secret or personal data. */
  readonly unsafe: boolean;
}

export const OWN_PARTS: readonly PromptPart[] = [
  'role',
  'context',
  'task',
  'constraints',
  'examples',
  'acceptance',
  'format',
];

/** The lesson's "If missing" line for each part, as what the AI would guess. */
export const MISSING_GUESS: Readonly<Record<PromptPart, string>> = {
  role: 'No role and goal: the AI guesses what you are trying to achieve and at what level.',
  context:
    'No context: the AI guesses your stack and files, and may suggest patterns you do not use.',
  task: 'No task: the AI guesses what to change, and may change too much.',
  constraints: 'No constraints: the AI may add libraries or edit files you wanted to keep stable.',
  examples:
    'No examples: the AI guesses your naming and style, so the result may look out of place.',
  acceptance: 'No acceptance criteria: "done" becomes a feeling, and gaps are hard to notice.',
  format: 'No output format: the AI guesses whether to explain, plan or send code.',
};

const VAGUE =
  /\b(works? (well|fine|properly|correctly)|nice|clean|properly|better|good code|look good|user[- ]friendly|as needed|and so on|etc|somehow|stuff|things)\b/i;
const FLATTERY = /\b(genius|greatest|world[’']?s best|10x|rockstar|ninja)\b/i;
const NAMES_STACK =
  /\.(html|css|js|jsx|ts|tsx|py|json|sql|md)\b|\b(html|css|javascript|typescript|react|vue|svelte|node|python|flask|django|supabase|firebase|sqlite|postgres|next\.?js|vite|electron|tailwind)\b|\bfiles?\b|\bfolder\b|\//i;
const MORE_THAN_ONE =
  /\b(and also|also add|as well as|plus add|while you are at it|and then also)\b/i;
const LIMIT = /\b(do not|don[’']t|never|only|avoid|no|without|keep|leave)\b/i;
const CONCRETE_EXAMPLE =
  /\.(html|css|js|jsx|ts|tsx|py|json|sql)\b|[<{`]|\b(like|same as|follow|existing|pattern|class|component|function)\b/i;
const CHECKABLE =
  /\d|\b(shows?|displays?|returns?|saves?|is saved|stays?|appears?|equals?|unchanged|changed|remains?|same|exists?|visible|explains?|error|message|empty|listed|sorted|shown|hidden|includes?|excludes?|no other files?|when|after|if|then|still)\b/i;
const OUTPUT_SHAPE =
  /\b(plan|steps?|bullets?|list|diff|changed (parts|lines|files)|code (block|only)|explain|explanation|table|first|then|numbered|summary|only the)\b|\d/i;

/** A secret or personal data, unless it is clearly a placeholder. */
const SENSITIVE: readonly (readonly [RegExp, string])[] = [
  [/\b(sk|pk|rk|ghp|gho|xox[abp]|nvapi|AKIA)[-_][A-Za-z0-9-]{8,}/, 'looks like an API key'],
  [
    /\b(here is|here[’']s|this is|i pasted|pasting|i[’']ve added) (my|our|the) ([\w-]+ ){0,3}(key|password|login|token|secret|credentials)\b/i,
    'shares a key or login',
  ],
  [/\b(password|passwd|pwd)\s*[:=]\s*\S+/i, 'holds a password'],
  [/\b(api[_ -]?key|secret|token)\s*[:=]\s*\S+/i, 'holds a key or token'],
  [/^[A-Z][A-Z0-9_]{2,}=\S+/m, 'looks like a line from a .env file'],
  [/[\w.+-]+@[\w-]+\.[A-Za-z][\w.-]*/, 'holds an email address'],
  [/(\+\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b/, 'holds a phone number'],
  [/\b[A-Za-z0-9]{32,}\b/, 'holds a long code that may be a key'],
];

/** `<API_KEY>`, `[your key]`, `your_api_key_here`, `x@example.com` and the like are fine. */
const PLACEHOLDER =
  /<[^>]*>|\[[^\]]*\]|\byour[_ ]\w+|\bexample\.(com|org)\b|\bxxx+\b|_here\b|-TEST-/i;

const sensitiveReason = (text: string): string | null => {
  for (const [pattern, reason] of SENSITIVE) {
    const match = text.match(pattern);
    if (match && !PLACEHOLDER.test(match[0])) return reason;
  }
  return null;
};

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;

const reasonsFor = (part: PromptPart, text: string): string[] => {
  const reasons: string[] = [];
  const vague = text.match(VAGUE);
  if (vague)
    reasons.push(`“${vague[0]}” is vague: nobody can check it. Say exactly what you mean.`);
  switch (part) {
    case 'role':
      if (FLATTERY.test(text))
        reasons.push('Praise does not help the AI. Say the job and the goal instead.');
      if (words(text) < 5) reasons.push('Say what the role is for: the job and the goal.');
      break;
    case 'context':
      if (!NAMES_STACK.test(text)) reasons.push('Name your stack or the files involved.');
      break;
    case 'task':
      if (MORE_THAN_ONE.test(text))
        reasons.push('This looks like more than one change. Keep to one small task.');
      if (words(text) > 60) reasons.push('Keep the task to one small change you can review.');
      break;
    case 'constraints':
      if (!LIMIT.test(text))
        reasons.push('Say what must not change: files to leave alone, no new libraries.');
      break;
    case 'examples':
      if (!CONCRETE_EXAMPLE.test(text))
        reasons.push('Point to a real example: a file, a component or a short snippet.');
      break;
    case 'acceptance':
      if (!CHECKABLE.test(text))
        reasons.push('Write criteria you can check, e.g. “after X, the page shows Y”.');
      break;
    case 'format':
      if (!OUTPUT_SHAPE.test(text))
        reasons.push('Say what to send back: a short plan, the changed code only, a list…');
      break;
  }
  return reasons;
};

export const checkOwnPrompt = (
  data: Readonly<Record<string, string | undefined>>,
): OwnPromptCheck => {
  const parts = OWN_PARTS.map((part): PartCheck => {
    const text = (data[part] ?? '').trim();
    if (!text) return { part, status: 'empty', reasons: [] };
    const sensitive = sensitiveReason(text);
    if (sensitive)
      return {
        part,
        status: 'unsafe',
        reasons: [
          `This part ${sensitive}. Remove it and use a placeholder such as <API_KEY> or a made-up example.`,
          ...reasonsFor(part, text),
        ],
      };
    const reasons = reasonsFor(part, text);
    return { part, status: reasons.length ? 'needs-work' : 'good', reasons };
  });
  return {
    parts,
    guesses: parts
      .filter((check) => check.status !== 'good')
      .map((check) => (check.status === 'empty' ? MISSING_GUESS[check.part] : check.reasons[0]!)),
    unsafe: parts.some((check) => check.status === 'unsafe'),
  };
};
