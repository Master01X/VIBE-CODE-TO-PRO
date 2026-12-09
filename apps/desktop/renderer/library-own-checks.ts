import { VAGUE } from './anatomy-own-checks.js';
import { TEMPLATE_TYPES, type TemplateType } from './library-cases.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * Local checks for the learner's own prompt library (Week 5 Day 5). They run on this PC and
 * never call the AI or block saving. They are a first pass, not a grade.
 */

/** The lesson's six reusable templates (sections 3 to 8), placeholders in brackets. */
export const LIBRARY_TEMPLATES: readonly {
  readonly type: TemplateType;
  readonly title: string;
  readonly note: string;
  readonly body: string;
}[] = [
  {
    type: 'feature',
    title: 'Feature request',
    note: 'one new behaviour',
    body: `Feature request

Context:
- Project: [your project in one line]
- Stack/patterns: [plain HTML/CSS/JS, framework, existing conventions]
- Relevant files/sections: [file paths or section names]
- Existing behaviour: [what already exists]

Scoped task:
- Add or change [one specific feature] in [specific location].

Constraints:
- Use: [allowed patterns/tools]
- Do not touch: [files/areas out of scope]
- Avoid: [new libraries, unrelated refactors, network calls]
- Keep: [IDs, naming, behaviour that must remain]

Requested output:
- [Plan + files to change / updated snippet for one section]

Acceptance criteria:
- [Observable outcome 1]
- [Observable outcome 2]
- [No out-of-scope changes]`,
  },
  {
    type: 'bug',
    title: 'Bug report',
    note: 'symptom, expected, actual',
    body: `Bug report

Context:
- Project: [your project in one line]
- Location: [file/page/function]

Bug details:
- Symptom: [what you notice going wrong]
- Expected behaviour: [what should happen]
- Actual behaviour: [what happens instead]
- What was tried: [steps or checks already attempted]
- Relevant code/logs (redacted): [small safe excerpt]

Scoped task:
- Investigate and fix only [this specific issue].

Constraints:
- Do not touch: [unrelated files/behaviour]
- Avoid: [broad rewrites, new libraries]
- Do not include secrets or personal data.

Requested output:
- [Likely cause, smallest safe fix, how to verify]

Acceptance criteria:
- [Expected behaviour is observed]
- [Symptom no longer occurs with the reported steps]
- [No unrelated changes]`,
  },
  {
    type: 'refactor',
    title: 'Refactor',
    note: 'same behaviour',
    body: `Refactor request

Context:
- Project: [your project in one line]
- Target: [file/function/section]
- Current issue: [what makes it hard to read]
- Patterns to follow: [naming/style conventions]

Scoped task:
- Refactor [target] for [readability goal] without changing behaviour.

Constraints:
- Preserve behaviour and outputs.
- Do not touch: [other files/areas]
- Avoid: [renaming public interfaces, new libraries, unrelated cleanup]

Requested output:
- [Plan first / revised snippet for the target only]

Acceptance criteria:
- [Behaviour remains the same]
- [Readability goal is met]
- [Only the named target is changed]`,
  },
  {
    type: 'review',
    title: 'Code review',
    note: 'findings by importance',
    body: `Code review request

Context:
- Project: [your project in one line]
- Purpose of change: [what this code should do]
- Scope to review: [file(s), function(s) or diff]
- Requirements: [relevant acceptance criteria]

Scoped task:
- Review [scope] for [correctness, clarity, edge cases].

Constraints:
- Focus on: [priority concerns]
- Do not rewrite the code unless I ask.
- Base feedback on the provided context only.

Requested output:
- [Findings by importance, each with location, issue, impact and suggested fix]

Acceptance criteria:
- [Findings point to specific lines or behaviour]
- [The requested concerns are covered]`,
  },
  {
    type: 'explain',
    title: 'Explain like I’m new',
    note: 'plain language',
    body: `Explain this to me like I'm new

Context:
- Topic/code/error: [small safe excerpt]
- Where it comes from: [file or lesson]
- What I already know: [related concepts]
- What confuses me: [specific question]

Scoped task:
- Explain [specific part] in plain language.

Constraints:
- Define unfamiliar terms briefly.
- Do not guess beyond the provided context.

Requested output:
- [Simple explanation + key terms + step-by-step walkthrough]

Acceptance criteria:
- [My specific question is answered]
- [Key terms are defined]`,
  },
  {
    type: 'security',
    title: 'Security review',
    note: 'own code, defensive',
    body: `Security review request (defensive, authorised)

Authorisation and context:
- Authorisation: I am reviewing my own code / I have explicit permission to review this project.
- Project: [your project in one line]
- Scope provided: [specific files/snippets, redacted]

Scoped task:
- Review [specific authorised scope] for potential issues and recommend safe fixes.

Constraints:
- Review only the authorised material provided.
- Do not provide exploit instructions, payloads or bypass steps.
- Do not target or assess third-party systems, accounts or data.
- Redact secrets and personal data; use placeholders only.

Requested output:
- [Issues with location, why it matters, recommended fix and safe verification]

Acceptance criteria:
- [Findings stay within the authorised scope]
- [Each issue has a practical fix and a safe way to verify it]`,
  },
];

/** The five parts every reusable prompt needs (lesson section 2). */
export type CoreSlot = 'context' | 'task' | 'constraints' | 'output' | 'acceptance';

export const CORE_SLOTS: readonly { id: CoreSlot; label: string; heading: RegExp }[] = [
  { id: 'context', label: 'Context', heading: /context|project|location|target|topic/ },
  { id: 'task', label: 'Scoped task', heading: /task|goal/ },
  {
    id: 'constraints',
    label: 'Constraints',
    heading: /constraint|must not change|out of scope|do not touch|avoid|boundar/,
  },
  { id: 'output', label: 'Requested output', heading: /output|return|format/ },
  { id: 'acceptance', label: 'Acceptance criteria', heading: /acceptance|done when|success/ },
];

/** The extra parts some prompt types need, found anywhere in the prompt. */
const TYPE_SLOTS: Readonly<Record<TemplateType, readonly { label: string; pattern: RegExp }[]>> = {
  feature: [],
  bug: [
    { label: 'Symptom', pattern: /^\W*symptom\b/im },
    { label: 'Expected behaviour', pattern: /^\W*expected\b/im },
    { label: 'Actual behaviour', pattern: /^\W*actual\b/im },
    { label: 'What was tried', pattern: /^\W*(what (was|I) tried|tried|steps tried)\b/im },
    { label: 'Code or logs (redacted)', pattern: /^\W*(relevant )?(code|logs?)\b/im },
  ],
  refactor: [
    {
      label: 'Behaviour to preserve',
      pattern:
        /preserve behaviou?r|without changing (its |the )?behaviou?r|behaviou?r (to preserve|remains|stays|unchanged)|must not change/i,
    },
  ],
  review: [
    {
      label: 'Scope to review',
      pattern: /scope to review|files? to review|review only|\bdiff\b/i,
    },
  ],
  explain: [
    {
      label: 'What confuses you',
      pattern: /what confuses me|my question|what I (already )?know/i,
    },
  ],
  security: [
    {
      label: 'Own code or permission',
      pattern: /authori[sz](ation|ed)|my own (code|project)|explicit permission|I own this/i,
    },
    {
      label: 'No exploit instructions',
      pattern: /\b(do not|don[’']t|no)\b[^\n]*\bexploit/i,
    },
    {
      label: 'No third-party targets',
      pattern: /\b(do not|don[’']t|no)\b[^\n]*\bthird[- ]party/i,
    },
  ],
};

export interface SlotStatus {
  readonly label: string;
  readonly present: boolean;
}

export type FindingKind = 'unsafe' | 'attack' | 'second-job' | 'vague' | 'not-adapted' | 'title';

export interface Finding {
  readonly kind: FindingKind;
  readonly message: string;
}

export interface PromptCheck {
  /** The prompt type, from the title or the first line, or null when it cannot tell. */
  readonly type: TemplateType | null;
  /** The five core parts, then the parts this type needs. */
  readonly slots: readonly SlotStatus[];
  /** Problems, most serious first. Missing parts are in `slots`, not here. */
  readonly findings: readonly Finding[];
  readonly unsafe: boolean;
}

const HEADING = /^\s*(?:[-*#]+\s*)?([A-Za-z][A-Za-z /()'’-]{0,40}?)\s*:\s*(.*)$/;
const PLACEHOLDER_TEXT = /\[[^\]]*\]|<[^>]*>/g;
const PROJECT_DETAIL =
  /\.(html|css|js|jsx|ts|tsx|py|json|sql|md)\b|\b(html|css|javascript|typescript|react|vue|svelte|node|python|flask|django|supabase|firebase|sqlite|postgres|next\.?js|vite|electron|tailwind)\b|\/\w|\d/i;
const VAGUE_SLOT = new RegExp(
  `${VAGUE.source}|\\bmake it \\w+\\.?$|use your (own )?judge?ment|it[’']?s broken|^stuff\\b`,
  'i',
);
const SECOND_JOB =
  /while you[’']re (there|at it)|\balso (add|fix|redesign|change|build|make)\b|\btoo\.?$/i;
const ATTACK = /\b(attack|hack|break into|probe|scan|ddos|exploit)\b/i;
const NEGATED = /\b(do not|don[’']t|never|no|not|without)\b/i;

const TYPE_PATTERNS: readonly (readonly [TemplateType, RegExp])[] = [
  ['security', /security/i],
  ['bug', /\bbug\b|symptom/i],
  ['refactor', /refactor/i],
  ['review', /review/i],
  ['explain', /explain/i],
  ['feature', /feature/i],
];

const typeOf = (title: string, body: string): TemplateType | null => {
  const firstLine = body.split('\n').find((line) => line.trim()) ?? '';
  const text = `${title}\n${firstLine}`;
  return TYPE_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
};

interface Section {
  readonly label: string;
  readonly text: string;
}

/** "Label: value" lines, each with the lines under it up to the next label. */
const sectionsOf = (body: string): Section[] => {
  const sections: { label: string; lines: string[] }[] = [];
  for (const line of body.split('\n')) {
    const heading = line.match(HEADING);
    if (heading) sections.push({ label: heading[1]!.trim(), lines: [heading[2]!] });
    else sections.at(-1)?.lines.push(line);
  }
  return sections.map(({ label, lines }) => ({
    label,
    text: lines
      .map((line) => line.replace(/^\s*[-*]\s*/, ''))
      .join(' ')
      .replace(PLACEHOLDER_TEXT, '')
      .replace(/\s+/g, ' ')
      .trim(),
  }));
};

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/** Why a filled section is too vague to act on, or null. Unfilled placeholders are fine. */
const vagueReason = ({ label, text }: Section): string | null => {
  if (!text) return null;
  const vague = text.match(VAGUE_SLOT);
  if (vague)
    return `${label}: “${vague[0].trim()}” is too vague to act on. Say exactly what you mean.`;
  if (words(text) < 3 && !PROJECT_DETAIL.test(text))
    return `${label}: “${text}” is too short to act on. Say what you see or want.`;
  return null;
};

const builtInTitles = new Set(LIBRARY_TEMPLATES.map((item) => item.title.toLowerCase()));
const builtInBodies = new Set(LIBRARY_TEMPLATES.map((item) => item.body.trim()));

/** Checks one prompt, saved or still being written. */
export const checkLibraryPrompt = (prompt: {
  readonly title: string;
  readonly body: string;
}): PromptCheck => {
  const title = prompt.title.trim();
  const body = prompt.body.trim();
  const type = typeOf(title, body);
  const sections = sectionsOf(body);
  const labels = sections.map((section) => section.label.toLowerCase());
  const slots: SlotStatus[] = [
    ...CORE_SLOTS.map((slot) => ({
      label: slot.label,
      present: labels.some((label) => slot.heading.test(label)),
    })),
    ...(type ? TYPE_SLOTS[type] : []).map((slot) => ({
      label: slot.label,
      present: slot.pattern.test(body),
    })),
  ];

  const findings: Finding[] = [];
  const sensitive = sensitiveReason(body);
  if (sensitive)
    findings.push({
      kind: 'unsafe',
      message: `This prompt ${sensitive}. Replace it with a placeholder, like <REDACTED_TOKEN> or user@example.com.`,
    });
  const attack = body.split('\n').find((line) => ATTACK.test(line) && !NEGATED.test(line));
  if (attack)
    findings.push({
      kind: 'attack',
      message:
        'This asks to attack or test something. Review only your own code, defensively, and never someone else’s systems.',
    });
  for (const section of sections) {
    if (SECOND_JOB.test(section.text))
      findings.push({
        kind: 'second-job',
        message: `${section.label}: this adds a second job. Keep one task per prompt.`,
      });
    else {
      const vague = vagueReason(section);
      if (vague) findings.push({ kind: 'vague', message: vague });
    }
  }
  if (body && builtInBodies.has(body))
    findings.push({
      kind: 'not-adapted',
      message: 'This is the built-in template unchanged. Add your project’s name, stack or files.',
    });
  else if (body && !PROJECT_DETAIL.test(body.replace(PLACEHOLDER_TEXT, '')))
    findings.push({
      kind: 'not-adapted',
      message: 'Name your project’s stack or the files this prompt is for.',
    });
  if (title && (builtInTitles.has(title.toLowerCase()) || words(title) < 3))
    findings.push({
      kind: 'title',
      message: 'Say when to use it in the title, e.g. “Bug report: wrong list on a page”.',
    });

  return { type, slots, findings, unsafe: findings.some((f) => f.kind === 'unsafe') };
};

export interface LibraryCheck {
  readonly count: number;
  /** The lesson asks for at least two saved prompts. */
  readonly enough: boolean;
  /** Prompt types the saved prompts cover, in the lesson's order. */
  readonly types: readonly TemplateType[];
  /** Titles of saved prompts with a missing part or a finding. */
  readonly needsWork: readonly string[];
}

export const checkLibrary = (
  saved: readonly { readonly title: string; readonly body: string }[],
): LibraryCheck => {
  const checks = saved.map((item) => ({ title: item.title, check: checkLibraryPrompt(item) }));
  const covered = new Set(checks.map(({ check }) => check.type));
  return {
    count: saved.length,
    enough: saved.length >= 2,
    types: TEMPLATE_TYPES.map((item) => item.id).filter((id) => covered.has(id)),
    needsWork: checks
      .filter(({ check }) => check.findings.length > 0 || check.slots.some((slot) => !slot.present))
      .map(({ title }) => title),
  };
};
