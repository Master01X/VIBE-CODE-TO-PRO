import {
  MIN_RULES,
  SAMPLE_SENTENCES,
  SECTIONS,
  type ManifestoDoc,
  type Rule,
  type SectionId,
} from './manifesto-content.js';

/** Where a note sits: beside a section, beside a rule, or on the whole document. */
export type NoteTarget = SectionId | `rule:${string}` | 'rules' | 'doc';

export type NoteKind = 'vague' | 'copied' | 'generic' | 'missing' | 'shape';

export interface MarginNote {
  readonly target: NoteTarget;
  readonly kind: NoteKind;
  readonly text: string;
}

export const EMPTY_DOC: ManifestoDoc = {
  role: '',
  delegate: '',
  keep: '',
  rules: [],
  wrong: '',
  promise: '',
};

/** Words and phrases nobody could check: “be careful” is a wish, not a rule. */
const VAGUE: readonly (readonly [RegExp, string])[] = [
  [/\bbe careful\b/i, 'be careful'],
  [/\bcarefully\b/i, 'carefully'],
  [/\btry (to|my best)\b/i, 'try to'],
  [/\b(as much as|when(ever)?|if) possible\b/i, 'when possible'],
  [/\bproperly\b/i, 'properly'],
  [/\bbest practices?\b/i, 'best practice'],
  [/\b(be|stay) (mindful|aware)\b/i, 'be mindful'],
  [/\bresponsibly\b/i, 'responsibly'],
  [/\b(usually|mostly|sometimes|maybe|probably)\b/i, 'usually'],
  [/\bgood (code|quality|habits?)\b/i, 'good code'],
  [/\bavoid (mistakes|errors|bugs)\b/i, 'avoid mistakes'],
  [/\b(stuff|things|everything)\b/i, 'things'],
];

/** Sentences any developer would write: true, and they say nothing about you. */
const GENERIC: readonly RegExp[] = [
  /\bai is (just )?a tool\b/i,
  /\bai (is not|isn['’]t) perfect\b/i,
  /\b(always )?double[- ]check\b/i,
  /\bwrite clean code\b/i,
  /\bkeep learning\b/i,
  /\bwork hard\b/i,
];

const TOPICS: readonly { readonly id: string; readonly test: RegExp; readonly ask: string }[] = [
  {
    id: 'secrets',
    test: /secret|password|api key|\bkeys?\b|token|\.env|credential|private|personal data/i,
    ask: 'Nothing here about secrets or private data. What will you never paste, and what will you do if you do?',
  },
  {
    id: 'review',
    test: /explain|review|\bdiff\b|read (the |every |each )?(code|change|line)|understand/i,
    ask: 'Nothing about reviewing what the AI writes. When do you accept code, and when not?',
  },
  {
    id: 'small',
    test: /small|one (change|step|thing|feature)|commit|working state|\bundo\b|roll ?back/i,
    ask: 'Nothing about small steps or saving a working state. How big is one change for you?',
  },
  {
    id: 'verify',
    test: /verify|docs|documentation|\btests?\b|\brun (it|the)|source|check (the |that )?(package|claim|function)/i,
    ask: 'Nothing about checking what the AI claims. How will you catch a made-up package or a false “done”?',
  },
  {
    id: 'context',
    test: /context|new chat|restart|summary|summari[sz]e|fresh (chat|conversation)/i,
    ask: 'Nothing about context. What will you give the AI, and when will you start a fresh chat?',
  },
];

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);
export const wordCount = (text: string) => words(text).length;

const normal = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const SAMPLE = SAMPLE_SENTENCES.map(normal);

const sentences = (text: string) =>
  text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** A sentence counts as copied when most of a sample sentence's words appear in it, in order. */
const copied = (text: string) =>
  sentences(text).some((sentence) => {
    const mine = normal(sentence);
    if (mine.length < 12) return false;
    return SAMPLE.some(
      (sample) => mine === sample || (sample.length > 24 && mine.includes(sample)),
    );
  });

const vagueIn = (text: string) => VAGUE.find(([pattern]) => pattern.test(text))?.[1];

/** Everything the learner wrote, as one text. */
export const docText = (doc: ManifestoDoc) =>
  [
    doc.role,
    doc.delegate,
    doc.keep,
    ...doc.rules.flatMap((r) => [r.text, r.check]),
    doc.wrong,
    doc.promise,
  ].join('\n');

export const filledRules = (doc: ManifestoDoc) => doc.rules.filter((r) => r.text.trim());

/**
 * The reviewer's margin notes. They run locally as the learner types and never rewrite
 * anything: each says what is wrong and asks the question that fixes it.
 */
export const lintManifesto = (doc: ManifestoDoc): MarginNote[] => {
  const notes: MarginNote[] = [];
  const add = (target: NoteTarget, kind: NoteKind, text: string) =>
    notes.push({ target, kind, text });

  for (const { id, title } of SECTIONS) {
    const text = doc[id].trim();
    if (!text) {
      add(id, 'missing', `“${title}” is empty.`);
      continue;
    }
    if (copied(text))
      add(id, 'copied', 'This is the lesson’s sample, word for word. Say it about your own work.');
    const generic = GENERIC.find((g) => g.test(text));
    if (generic)
      add(id, 'generic', 'Any developer could write this. Which sentence could only you write?');
  }
  if (doc.promise.trim() && sentences(doc.promise).length > 1)
    add('promise', 'shape', 'Make the promise one sentence, so you can hold yourself to it.');
  if (doc.role.trim() && sentences(doc.role).length > 4)
    add('role', 'shape', 'Two or three sentences is enough for your role.');

  const filled = filledRules(doc);
  const seen = new Map<string, string>();
  for (const rule of filled) {
    const target: NoteTarget = `rule:${rule.id}`;
    const vague = vagueIn(rule.text);
    if (vague) add(target, 'vague', `“${vague}” can’t be checked. Say what you will do, and when.`);
    if (copied(rule.text))
      add(target, 'copied', 'This is the lesson’s sample rule. Make it yours.');
    else if (GENERIC.some((g) => g.test(rule.text)))
      add(target, 'generic', 'Any developer could write this. What exactly do you do?');
    if (words(rule.text).length < 4)
      add(target, 'shape', 'Too short to act on. What do you do, and in which moment?');
    if (words(rule.text).length > 35)
      add(target, 'shape', 'This is several rules. Split it so each can be kept or broken.');
    if (!rule.check.trim())
      add(target, 'missing', 'How would you know you broke this rule? Add the check.');
    else if (vagueIn(rule.check))
      add(target, 'vague', 'The check is vague too. What would you look at?');
    const key = normal(rule.text);
    const twin = seen.get(key);
    if (twin) add(target, 'shape', 'This repeats an earlier rule.');
    else seen.set(key, rule.id);
  }
  if (filled.length < MIN_RULES)
    add('rules', 'missing', `${filled.length} of at least ${MIN_RULES} rules written.`);

  const all = docText(doc);
  if (words(all).length >= 40)
    for (const topic of TOPICS) if (!topic.test.test(all)) add('doc', 'missing', topic.ask);
  return notes;
};

export const notesFor = (notes: readonly MarginNote[], target: NoteTarget) =>
  notes.filter((n) => n.target === target);

/** Which of the essential topics the manifesto covers, for the Scorer's summary. */
export const coveredTopics = (doc: ManifestoDoc) =>
  TOPICS.filter((t) => t.test.test(docText(doc))).map((t) => t.id);

export type DiffPart = { readonly kind: 'same' | 'added' | 'removed'; readonly text: string };

/** A word-level diff (longest common subsequence), for “then and now”. */
export const diffWords = (before: string, after: string): DiffPart[] => {
  const a = before.split(/(\s+)/).filter(Boolean);
  const b = after.split(/(\s+)/).filter(Boolean);
  // Long texts fall back to a whole replacement, to keep the work small.
  if (a.length * b.length > 400_000)
    return [
      ...(before ? [{ kind: 'removed' as const, text: before }] : []),
      ...(after ? [{ kind: 'added' as const, text: after }] : []),
    ];
  const table: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1)
      table[i]![j] =
        a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const parts: DiffPart[] = [];
  const push = (kind: DiffPart['kind'], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === kind) parts[parts.length - 1] = { kind, text: last.text + text };
    else parts.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('same', a[i]!);
      i += 1;
      j += 1;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      push('removed', a[i]!);
      i += 1;
    } else {
      push('added', b[j]!);
      j += 1;
    }
  }
  while (i < a.length) push('removed', a[i++]!);
  while (j < b.length) push('added', b[j++]!);
  // A run of changes reads as one removed block then one added block, not word by word.
  const grouped: DiffPart[] = [];
  let removed = '';
  let added = '';
  const flush = () => {
    if (removed) grouped.push({ kind: 'removed', text: removed });
    if (added) grouped.push({ kind: 'added', text: added });
    removed = '';
    added = '';
  };
  parts.forEach((part, index) => {
    const inRun = (removed || added) && parts[index + 1] && parts[index + 1]!.kind !== 'same';
    if (part.kind === 'removed') removed += part.text;
    else if (part.kind === 'added') added += part.text;
    else if (inRun && !part.text.trim()) {
      removed += part.text;
      added += part.text;
    } else {
      flush();
      grouped.push(part);
    }
  });
  flush();
  return grouped;
};

export interface RuleChange {
  readonly kind: 'kept' | 'changed' | 'added' | 'removed';
  readonly before?: Rule;
  readonly after?: Rule;
}

/** Matches rules across versions by id, so a reworded rule shows as changed, not replaced. */
export const diffRules = (before: readonly Rule[], after: readonly Rule[]): RuleChange[] => {
  const old = new Map(before.filter((r) => r.text.trim()).map((r) => [r.id, r]));
  const changes: RuleChange[] = [];
  for (const rule of after.filter((r) => r.text.trim())) {
    const was = old.get(rule.id);
    old.delete(rule.id);
    if (!was) changes.push({ kind: 'added', after: rule });
    else if (was.text.trim() === rule.text.trim() && was.check.trim() === rule.check.trim())
      changes.push({ kind: 'kept', before: was, after: rule });
    else changes.push({ kind: 'changed', before: was, after: rule });
  }
  for (const rule of old.values()) changes.push({ kind: 'removed', before: rule });
  return changes;
};
