export type PromptResult = 'not-tested' | 'worked' | 'partly' | 'failed';
export type PromptMark = 'met' | 'missed';
export type RetirementChoice = 'keep' | 'archive' | 'delete';

export interface PromptNote {
  id: string;
  number: number;
  createdAt: string;
  text: string;
  result: PromptResult;
  checkpointId: string | null;
  output: string;
  /** Short name for the prompt; older prompts have none. */
  title?: string;
  /** The learner's ruling on each acceptance check, keyed by the check's text. */
  marks?: Record<string, PromptMark>;
  /** The prompt this one revises, when it is a new version. */
  parentId?: string | null;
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
  typeof value.output === 'string' &&
  (value.title === undefined || typeof value.title === 'string') &&
  (value.marks === undefined ||
    (isRecord(value.marks) &&
      Object.values(value.marks).every((mark) => mark === 'met' || mark === 'missed'))) &&
  (value.parentId === undefined || value.parentId === null || typeof value.parentId === 'string');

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
