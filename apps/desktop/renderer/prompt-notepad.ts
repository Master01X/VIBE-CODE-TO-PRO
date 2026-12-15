import type { PromptPart } from './anatomy-cases.js';
import { checkOwnPrompt, MISSING_GUESS, type OwnPromptCheck } from './anatomy-own-checks.js';
import { diffWords, type DiffPart } from './manifesto-lint.js';
import { hasBlank, promptBlanks, TEMPLATE_SECTIONS, type TextRange } from './prompt-starters.js';
import type { PromptMark, PromptNote, PromptResult } from './tool-storage.js';

/**
 * The Prompt Notepad's rules: a prompt log where each prompt is written, sent, judged against
 * its own acceptance checks, and revised as a new version. Everything here is local and pure.
 * The app never claims a check passed: it points at evidence and the learner rules.
 */

export const PROMPT_TEXT_MAX = 10_000;
export const PROMPT_OUTPUT_MAX = 20_000;
export const PROMPT_TITLE_MAX = 120;

export const PROMPT_RESULTS: readonly { id: PromptResult; label: string; tag: string }[] = [
  { id: 'not-tested', label: 'Not tested', tag: '' },
  { id: 'worked', label: 'Worked', tag: 'ok' },
  { id: 'partly', label: 'Partly worked', tag: 'ac' },
  { id: 'failed', label: 'Failed', tag: 'er' },
];

export const resultMeta = (result: PromptResult) =>
  PROMPT_RESULTS.find((item) => item.id === result) ?? PROMPT_RESULTS[0]!;

export const formatPromptDate = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
};

const HEADINGS: readonly (readonly [PromptPart, RegExp])[] = [
  ['role', /^(role and goal|role|goal)$/i],
  ['context', /^(relevant )?context$/i],
  ['task', /^(one )?(specific )?(scoped )?task$/i],
  ['constraints', /^(constraints?|scope|limits?)$/i],
  ['examples', /^(concrete )?(codebase )?examples?$/i],
  ['acceptance', /^(acceptance( criteria| checks?)?|done when)$/i],
  ['format', /^(requested )?(output )?format$/i],
];

/** A heading line such as `Constraints:`, `## Constraints` or `**Task:** add a button`. */
const readHeading = (line: string): { part: PromptPart; rest: string } | null => {
  const hashed = /^\s*#{1,6}\s+/.test(line);
  const plain = line
    .replace(/^\s*#{1,6}\s+/, '')
    .replace(/\*\*|__/g, '')
    .trim();
  const colon = plain.indexOf(':');
  if (colon < 0 && !hashed) return null;
  const name = (colon < 0 ? plain : plain.slice(0, colon)).trim().replace(/\s+/g, ' ');
  const part = HEADINGS.find(([, pattern]) => pattern.test(name))?.[0];
  return part ? { part, rest: colon < 0 ? '' : plain.slice(colon + 1).trim() } : null;
};

export interface PromptSections {
  readonly parts: Readonly<Partial<Record<PromptPart, string>>>;
  /** Text before the first heading; the whole prompt when it has no headings. */
  readonly unlabelled: string;
}

/** Splits a prompt at its headings. “Done when:” is also found in the middle of a line. */
export const promptSections = (text: string): PromptSections => {
  const parts: Partial<Record<PromptPart, string[]>> = {};
  const loose: string[] = [];
  let current = loose;
  for (const line of text.replace(/([^\s#*-])[ \t]+(?=done\s+when\s*:)/gi, '$1\n').split(/\r?\n/)) {
    const heading = readHeading(line);
    if (heading) {
      current = parts[heading.part] ??= [];
      if (heading.rest) current.push(heading.rest);
    } else current.push(line);
  }
  return {
    parts: Object.fromEntries(
      Object.entries(parts).map(([part, lines]) => [part, lines.join('\n').trim()]),
    ),
    unlabelled: loose.join('\n').trim(),
  };
};

const PLACEHOLDER = /^\[[^\]]*\]$/;
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/;

/**
 * The prompt's own acceptance checks, from “Acceptance criteria:” or “Done when:”. One per
 * bullet (an indented line continues it); a single plain line may separate checks with `;`.
 * Unfilled template placeholders are not checks.
 */
export const promptCriteria = (text: string): string[] => {
  const lines = (promptSections(text).parts.acceptance ?? '').split('\n').filter((l) => l.trim());
  const items: string[] = [];
  for (const line of lines) {
    if (!BULLET.test(line) && /^\s{2,}/.test(line) && items.length)
      items[items.length - 1] += ` ${line.trim()}`;
    else items.push(line.replace(BULLET, '').trim());
  }
  const split =
    lines.length === 1 && !BULLET.test(lines[0]!)
      ? items[0]!.split(';').map((item) => item.trim())
      : items;
  return [...new Set(split.filter((item) => item && !PLACEHOLDER.test(item) && !hasBlank(item)))];
};

/** Reads the prompt against the seven parts; text without headings counts as the task. */
export const reviewPrompt = (text: string): OwnPromptCheck => {
  const { parts, unlabelled } = promptSections(text);
  const filled = Object.fromEntries(
    Object.entries(parts).map(([part, value]) => [
      part,
      value
        .split('\n')
        .filter((line) => !hasBlank(line) && !PLACEHOLDER.test(line.replace(BULLET, '').trim()))
        .join('\n'),
    ]),
  );
  return checkOwnPrompt({ ...filled, task: filled.task || unlabelled });
};

/** The order in which a missing part costs the learner most. */
const PART_PRIORITY: readonly PromptPart[] = [
  'task',
  'acceptance',
  'context',
  'constraints',
  'examples',
  'role',
  'format',
];

export interface PromptAdvice {
  readonly part: PromptPart;
  readonly reason: string;
}

/** The one thing to improve next: a secret first, then a missing part, then a weak one. */
export const nextAdvice = (review: OwnPromptCheck): PromptAdvice | null => {
  for (const status of ['unsafe', 'empty', 'needs-work'] as const) {
    const part = PART_PRIORITY.find((id) =>
      review.parts.some((check) => check.part === id && check.status === status),
    );
    if (part) {
      const check = review.parts.find((item) => item.part === part)!;
      return { part, reason: check.reasons[0] ?? MISSING_GUESS[part] };
    }
  }
  return null;
};

/**
 * Takes the learner to a part: its first blank, or the end of its section. A part the prompt
 * does not have yet is added at the end.
 */
export const openPart = (text: string, part: PromptPart): { text: string; range: TextRange } => {
  const lines = text.split('\n');
  const offsets: number[] = [];
  lines.reduce((offset, line) => (offsets.push(offset), offset + line.length + 1), 0);
  const first = lines.findIndex((line) => readHeading(line)?.part === part);
  if (first >= 0) {
    const after = lines.findIndex((line, index) => index > first && readHeading(line));
    const from = offsets[first]!;
    const section = text.slice(from, after < 0 ? text.length : offsets[after]!).trimEnd();
    const blank = promptBlanks(section)[0];
    const end = from + section.length;
    return {
      text,
      range: blank ? { start: from + blank.start, end: from + blank.end } : { start: end, end },
    };
  }
  const added = TEMPLATE_SECTIONS.find((section) => section.part === part)!.text;
  const before = text.trimEnd();
  const lead = before ? `${before}\n\n` : '';
  const blank = promptBlanks(added)[0]!;
  return {
    text: `${lead}${added}\n`,
    range: { start: lead.length + blank.start, end: lead.length + blank.end },
  };
};

/** The learner's title, or the first real line of the task. */
export const promptTitle = (note: Pick<PromptNote, 'title' | 'text'>): string => {
  if (note.title?.trim()) return note.title.trim();
  const { parts, unlabelled } = promptSections(note.text);
  const source = [parts.task, unlabelled, parts.role].find((value) => value?.trim()) ?? note.text;
  const line = source.split('\n').find((item) => item.trim()) ?? '';
  const clean = line.replace(BULLET, '').trim();
  return clean.length > 80 ? `${clean.slice(0, 79).trimEnd()}…` : clean || 'Untitled prompt';
};

const STOP = new Set(
  'the and for with that this from when then than only into are was has have not but its each any all can will should must after before other their there which shows show page'.split(
    ' ',
  ),
);
const keywords = (text: string): string[] => [
  ...new Set(
    (text.toLowerCase().match(/[a-z0-9][a-z0-9_.-]*[a-z0-9]/g) ?? [])
      .filter((word) => word.length > 2 && !STOP.has(word))
      .map((word) => word.replace(/(?:ing|ed|es|s)$/, '') || word),
  ),
];

export interface Evidence {
  /** 1-based line in the AI's reply. */
  readonly line: number;
  readonly text: string;
}

/**
 * The line of the reply that talks most about a check, or null. It shows where to look and
 * proves nothing: a reply can mention a check and still fail it.
 */
export const findEvidence = (criterion: string, output: string): Evidence | null => {
  const wanted = keywords(criterion);
  if (!wanted.length) return null;
  let best: { score: number; evidence: Evidence } | null = null;
  output.split(/\r?\n/).forEach((raw, index) => {
    const found = new Set(keywords(raw));
    const score = wanted.filter((word) => found.has(word)).length;
    if (score > (best?.score ?? 0))
      best = { score, evidence: { line: index + 1, text: raw.trim().slice(0, 200) } };
  });
  const top = best as { score: number; evidence: Evidence } | null;
  return top && top.score >= Math.max(Math.min(2, wanted.length), Math.ceil(wanted.length / 2))
    ? top.evidence
    : null;
};

export interface CheckRow {
  readonly text: string;
  readonly mark: PromptMark | null;
  readonly evidence: Evidence | null;
}

export interface PromptVerdict {
  readonly rows: readonly CheckRow[];
  readonly met: number;
  readonly missed: number;
  readonly open: number;
  /** The result the rulings add up to, once every check is ruled on. */
  readonly suggested: PromptResult | null;
}

export const judgePrompt = (note: PromptNote): PromptVerdict => {
  const rows = promptCriteria(note.text).map((text): CheckRow => ({
    text,
    mark: note.marks && Object.hasOwn(note.marks, text) ? note.marks[text]! : null,
    evidence: findEvidence(text, note.output),
  }));
  const met = rows.filter((row) => row.mark === 'met').length;
  const missed = rows.filter((row) => row.mark === 'missed').length;
  const open = rows.length - met - missed;
  const suggested = !rows.length || open ? null : !missed ? 'worked' : met ? 'partly' : 'failed';
  return { rows, met, missed, open, suggested };
};

/** Rules on one check; null takes the ruling back. */
export const markCheck = (
  note: PromptNote,
  criterion: string,
  mark: PromptMark | null,
): PromptNote => {
  const kept = Object.entries(note.marks ?? {}).filter(([text]) => text !== criterion);
  return { ...note, marks: Object.fromEntries(mark ? [...kept, [criterion, mark]] : kept) };
};

/** A different reply needs new rulings, so changing it clears them. */
export const setOutput = (note: PromptNote, output: string): PromptNote =>
  output === note.output ? note : { ...note, output, marks: {} };

/** A tested prompt is a record of what was sent: it is revised as a new version, not edited. */
export const isPromptSent = (note: PromptNote): boolean =>
  note.result !== 'not-tested' || note.output.trim() !== '';

/** Asks the AI to fix only the missed checks; '' when nothing was missed. */
export const fixRequest = (note: PromptNote): string => {
  const { rows } = judgePrompt(note);
  const missed = rows.filter((row) => row.mark === 'missed');
  const met = rows.filter((row) => row.mark === 'met');
  if (!missed.length) return '';
  return [
    'Your last change did not meet these acceptance criteria:',
    ...missed.map((row) => `- ${row.text}`),
    ...(met.length
      ? ['', 'These already work and must stay as they are:', ...met.map((row) => `- ${row.text}`)]
      : []),
    '',
    'Say why each one was missed, then make the smallest change that fixes only those. Do not change anything else.',
  ].join('\n');
};

/** Asks the AI to check its own work against the list, with proof. */
export const selfCheckRequest = (note: PromptNote): string => {
  const criteria = promptCriteria(note.text);
  if (!criteria.length) return '';
  return [
    'Before I accept this, check your last change against each acceptance criterion:',
    ...criteria.map((item, index) => `${index + 1}. ${item}`),
    '',
    'For each one say met or not met, and point to the file and line or the output that proves it. Do not change any code yet.',
  ].join('\n');
};

const nextNumber = (notes: readonly PromptNote[]): number =>
  Math.max(0, ...notes.map((note) => note.number)) + 1;

export const createPrompt = (
  notes: readonly PromptNote[],
  values: {
    readonly id: string;
    readonly now: string;
    readonly text: string;
    readonly title?: string;
    readonly checkpointId?: string | null;
    readonly parentId?: string | null;
  },
): PromptNote => ({
  id: values.id,
  number: nextNumber(notes),
  createdAt: values.now,
  text: values.text.trim(),
  result: 'not-tested',
  checkpointId: values.checkpointId ?? null,
  output: '',
  title: values.title?.trim() ?? '',
  marks: {},
  parentId: values.parentId ?? null,
});

const rootOf = (note: PromptNote, byId: ReadonlyMap<string, PromptNote>): string => {
  const seen = new Set([note.id]);
  let current = note;
  for (;;) {
    const parent = current.parentId ? byId.get(current.parentId) : undefined;
    if (!parent || seen.has(parent.id)) return current.id;
    seen.add(parent.id);
    current = parent;
  }
};

/** Every version of the same prompt, oldest first, including this one. */
export const promptVersions = (note: PromptNote, notes: readonly PromptNote[]): PromptNote[] => {
  const byId = new Map(notes.map((item) => [item.id, item]));
  const root = rootOf(note, byId);
  return notes
    .filter((item) => item.id === note.id || rootOf(item, byId) === root)
    .sort((left, right) => left.number - right.number);
};

/** Removes a prompt; its later versions now follow the version before it. */
export const removePrompt = (notes: readonly PromptNote[], id: string): PromptNote[] => {
  const parentId = notes.find((note) => note.id === id)?.parentId ?? null;
  return notes
    .filter((note) => note.id !== id)
    .map((note) => (note.parentId === id ? { ...note, parentId } : note));
};

/** What changed since the version this one revises; null when it revises nothing. */
export const changesFromParent = (
  note: PromptNote,
  notes: readonly PromptNote[],
): { parent: PromptNote; parts: DiffPart[] } | null => {
  const parent = notes.find((item) => item.id === note.parentId);
  return parent ? { parent, parts: diffWords(parent.text, note.text) } : null;
};

/** Newest first; a search matches the title, the text or the number (P-003), ignoring case. */
export const filterPrompts = (
  notes: readonly PromptNote[],
  result: PromptResult | 'all',
  query: string,
): PromptNote[] => {
  const needle = query.trim().toLowerCase();
  return notes
    .filter((note) => result === 'all' || note.result === result)
    .filter(
      (note) =>
        !needle ||
        [promptTitle(note), note.text, promptNumber(note)].some((value) =>
          value.toLowerCase().includes(needle),
        ),
    )
    .sort((left, right) => right.number - left.number);
};

export const promptNumber = (note: Pick<PromptNote, 'number'>): string =>
  `P-${String(note.number).padStart(3, '0')}`;
