export type PromptResult = 'not-tested' | 'worked' | 'partly' | 'failed';
export type RetirementChoice = 'keep' | 'archive' | 'delete';

export interface PromptNote {
  id: string;
  number: number;
  createdAt: string;
  text: string;
  result: PromptResult;
  checkpointId: string | null;
  output: string;
}

export interface GraveyardFeature {
  id: string;
  name: string;
  decision: RetirementChoice;
  archivePath: string;
  checks: string[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  reviewCount: number;
}

export const NOTEBOOK_KINDS = [
  { id: 'research', label: 'Research log' },
  { id: 'review', label: 'Review exercise' },
  { id: 'experiment', label: 'Experiment' },
  { id: 'general', label: 'General' },
] as const;

export type NotebookKind = (typeof NOTEBOOK_KINDS)[number]['id'];

export const NOTEBOOK_TITLE_MAX = 200;
export const NOTEBOOK_BODY_MAX = 100_000;

/** A free-form note in the Tools notebook. Lesson notes are separate and live with each lesson. */
export interface NotebookEntry {
  id: string;
  kind: NotebookKind;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ToolsData {
  prompts: PromptNote[];
  graveyard: GraveyardFeature[];
  flashcards: Flashcard[];
  notebook: NotebookEntry[];
}

export const TOOL_STORAGE_KEY = 'learn-to-vibe-code:tools:v1';

export const emptyToolsData = (): ToolsData => ({
  prompts: [],
  graveyard: [],
  flashcards: [],
  notebook: [],
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isPromptNote = (value: unknown): value is PromptNote =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  Number.isSafeInteger(value.number) &&
  typeof value.createdAt === 'string' &&
  typeof value.text === 'string' &&
  (value.result === 'not-tested' ||
    value.result === 'worked' ||
    value.result === 'partly' ||
    value.result === 'failed') &&
  (typeof value.checkpointId === 'string' || value.checkpointId === null) &&
  typeof value.output === 'string';

const isGraveyardFeature = (value: unknown): value is GraveyardFeature =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  (value.decision === 'keep' || value.decision === 'archive' || value.decision === 'delete') &&
  typeof value.archivePath === 'string' &&
  Array.isArray(value.checks) &&
  value.checks.every((check) => typeof check === 'string');

const isFlashcard = (value: unknown): value is Flashcard =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.front === 'string' &&
  typeof value.back === 'string' &&
  Number.isSafeInteger(value.reviewCount) &&
  Number(value.reviewCount) >= 0;

const isNotebookEntry = (value: unknown): value is NotebookEntry =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  NOTEBOOK_KINDS.some(({ id }) => id === value.kind) &&
  typeof value.title === 'string' &&
  value.title.length <= NOTEBOOK_TITLE_MAX &&
  typeof value.body === 'string' &&
  value.body.length <= NOTEBOOK_BODY_MAX &&
  typeof value.createdAt === 'string' &&
  typeof value.updatedAt === 'string';

export const isToolsData = (value: unknown): value is ToolsData =>
  isRecord(value) &&
  Array.isArray(value.prompts) &&
  value.prompts.every(isPromptNote) &&
  Array.isArray(value.graveyard) &&
  value.graveyard.every(isGraveyardFeature) &&
  Array.isArray(value.flashcards) &&
  value.flashcards.every(isFlashcard) &&
  Array.isArray(value.notebook) &&
  value.notebook.every(isNotebookEntry);

/** Tool data saved before the notebook existed has no `notebook` list; it gets an empty one. */
export const parseToolsData = (value: unknown): ToolsData | null => {
  const upgraded =
    isRecord(value) && value.notebook === undefined ? { ...value, notebook: [] } : value;
  return isToolsData(upgraded) ? upgraded : null;
};

/** Newest edit first; a search matches the title or body, ignoring case. */
export const filterNotebook = (
  notes: readonly NotebookEntry[],
  kind: NotebookKind | 'all',
  query: string,
): NotebookEntry[] => {
  const needle = query.trim().toLocaleLowerCase();
  return notes
    .filter((note) => kind === 'all' || note.kind === kind)
    .filter(
      (note) =>
        !needle ||
        note.title.toLocaleLowerCase().includes(needle) ||
        note.body.toLocaleLowerCase().includes(needle),
    )
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
};

export const readToolsData = (): { data: ToolsData; error: string | null } => {
  if (typeof window === 'undefined') return { data: emptyToolsData(), error: null };
  try {
    const raw = window.localStorage.getItem(TOOL_STORAGE_KEY);
    if (!raw) return { data: emptyToolsData(), error: null };
    const parsed = parseToolsData(JSON.parse(raw));
    if (!parsed) {
      return { data: emptyToolsData(), error: 'Saved tool data is invalid and was not loaded.' };
    }
    return { data: parsed, error: null };
  } catch {
    return { data: emptyToolsData(), error: 'Saved tool data could not be read.' };
  }
};

export const writeToolsData = (data: ToolsData): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    window.localStorage.setItem(TOOL_STORAGE_KEY, JSON.stringify(data));
    return null;
  } catch {
    return 'Tool changes could not be saved on this device.';
  }
};

export interface SecretFinding {
  line: number;
  label: string;
}

interface SecretPattern {
  label: string;
  expression: RegExp;
  replacement: string;
  placeholder?: RegExp;
}

const secretPatterns: SecretPattern[] = [
  {
    label: 'Private key',
    expression:
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
    replacement: '[REDACTED PRIVATE KEY]',
  },
  {
    label: 'GitHub token',
    expression: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
    replacement: '[REDACTED GITHUB TOKEN]',
  },
  {
    label: 'Cloud access key',
    expression: /\bAKIA[0-9A-Z]{16}\b/g,
    replacement: '[REDACTED ACCESS KEY]',
  },
  {
    label: 'Service token',
    expression:
      /\b(?:sk-(?:live|test)-[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})\b/g,
    replacement: '[REDACTED SERVICE TOKEN]',
  },
  {
    label: 'Secret-like assignment',
    expression:
      /\b(api[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token|password|secret)\b(\s*[:=]\s*['"]?)([^'"\s,;]{12,})/gi,
    replacement: '$KEY[REDACTED]',
    placeholder: /^(?:your[-_ ]|example|sample|placeholder|replace[-_ ]|<|x{3,})/i,
  },
];

export const scanForSecrets = (
  source: string,
): { findings: SecretFinding[]; redactedText: string } => {
  const findings: SecretFinding[] = [];
  const spans: { start: number; end: number; replacement: string; priority: number }[] = [];

  for (const [priority, pattern] of secretPatterns.entries()) {
    pattern.expression.lastIndex = 0;
    for (const match of source.matchAll(pattern.expression)) {
      const wholeMatch = match[0];
      const secretValue = match[3] ?? wholeMatch;
      if (pattern.placeholder?.test(secretValue)) continue;
      const index = match.index ?? 0;
      const line = source.slice(0, index).split(/\r?\n/).length;
      if (!findings.some((finding) => finding.line === line && finding.label === pattern.label)) {
        findings.push({ line, label: pattern.label });
      }
      spans.push({
        start: index,
        end: index + wholeMatch.length,
        replacement:
          pattern.replacement === '$KEY[REDACTED]'
            ? `${match[1] ?? ''}${match[2] ?? ''}[REDACTED]`
            : pattern.replacement,
        priority,
      });
    }
  }

  spans.sort((left, right) => left.start - right.start || left.priority - right.priority);
  const selected: typeof spans = [];
  for (const span of spans) {
    const previous = selected[selected.length - 1];
    if (previous && span.start < previous.end) continue;
    selected.push(span);
  }
  let redactedText = source;
  for (const span of selected.reverse()) {
    redactedText =
      redactedText.slice(0, span.start) + span.replacement + redactedText.slice(span.end);
  }

  return { findings, redactedText };
};
