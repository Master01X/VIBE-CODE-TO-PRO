import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { scanForSecrets } from './secret-scan.js';
import { count, focusOnMount } from './tool-kit.js';
import {
  filterNotebook,
  NOTEBOOK_BODY_MAX,
  NOTEBOOK_KINDS,
  NOTEBOOK_TITLE_MAX,
  type NotebookEntry,
  type NotebookKind,
  type ToolsData,
} from './tool-storage.js';
import './tool-kit.css';
import './notebook.css';

/** A new note of each kind starts with its usual parts; a general note starts empty. */
const STARTERS: readonly {
  kind: NotebookKind;
  label: string;
  text: string;
  body: string;
  icon: ReactNode;
}[] = [
  {
    kind: 'research',
    label: 'Research log',
    text: 'A question, what you found, and where.',
    body: 'Question:\n\nWhat I found:\n\nSource:\n\nNext:\n',
    icon: <path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5" />,
  },
  {
    kind: 'experiment',
    label: 'Experiment',
    text: 'What you tried, and what happened.',
    body: 'I think:\n\nI tried:\n\nWhat happened:\n\nSo next time:\n',
    icon: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8" />,
  },
  {
    kind: 'review',
    label: 'Review exercise',
    text: 'Look back and explain it yourself.',
    body: 'In my own words:\n\nWhat was hard:\n\nWhat I will practise:\n',
    icon: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4M9 12l2 2 4-4" />,
  },
  {
    kind: 'general',
    label: 'Blank note',
    text: 'An empty page for anything else.',
    body: '',
    icon: <path d="M6 3h8l4 4v14H6zM14 3v4h4" />,
  },
];

const kindLabel = (kind: NotebookKind): string =>
  NOTEBOOK_KINDS.find(({ id }) => id === kind)?.label ?? 'General';

const formatWhen = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        parsed,
      );
};

const preview = (note: NotebookEntry): string =>
  note.body
    .split(/\r?\n/)
    .find((line) => line.trim())
    ?.trim() ?? 'Empty note';

const countWords = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

/**
 * The learner's own notebook: research logs, review exercises, experiments or anything else.
 * Unlike lesson notes, entries are not tied to a lesson.
 */
export const NotebookPanel = ({
  data,
  setData,
  storageError,
  makeId,
  lessonTitle,
  onOpenLessonNotes,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
  makeId: () => string;
  lessonTitle: string | null;
  onOpenLessonNotes: () => void;
}) => {
  const [kindFilter, setKindFilter] = useState<NotebookKind | 'all'>('all');
  const [query, setQuery] = useState('');
  // null is the start page, where a new note begins.
  const [selectedId, setSelectedId] = useState<string | null>(
    () => filterNotebook(data.notebook, 'all', '')[0]?.id ?? null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  // What gets focus when the button that was pressed is gone afterwards.
  const [focus, setFocus] = useState<'start' | 'title' | 'delete' | null>(null);

  const visible = useMemo(
    () => filterNotebook(data.notebook, kindFilter, query),
    [data.notebook, kindFilter, query],
  );
  const selected = data.notebook.find((note) => note.id === selectedId) ?? null;
  const secretFindings = useMemo(
    () =>
      selected
        ? [
            ...scanForSecrets(selected.title).findings.map(({ label }) => `${label} in the title`),
            ...scanForSecrets(selected.body).findings.map(
              ({ label, line }) => `${label}, line ${line}`,
            ),
          ]
        : [],
    [selected],
  );
  const locked = Boolean(storageError);

  const open = (id: string | null, target: typeof focus): void => {
    setSelectedId(id);
    setConfirmDelete(false);
    setFocus(target);
  };

  const addNote = (kind: NotebookKind, body: string): void => {
    if (locked) return;
    const now = new Date().toISOString();
    const note: NotebookEntry = {
      id: makeId(),
      kind,
      title: '',
      body,
      createdAt: now,
      updatedAt: now,
    };
    setData((current) => ({ ...current, notebook: [note, ...current.notebook] }));
    // A filter must not hide the note that was just made.
    setQuery('');
    setKindFilter('all');
    open(note.id, 'title');
  };

  const updateNote = (
    id: string,
    update: Partial<Pick<NotebookEntry, 'kind' | 'title' | 'body'>>,
  ) =>
    setData((current) => ({
      ...current,
      notebook: current.notebook.map((note) =>
        note.id === id ? { ...note, ...update, updatedAt: new Date().toISOString() } : note,
      ),
    }));

  const deleteNote = (id: string): void => {
    const next = visible.find((note) => note.id !== id)?.id ?? null;
    setData((current) => ({
      ...current,
      notebook: current.notebook.filter((note) => note.id !== id),
    }));
    open(next, next ? 'title' : 'start');
  };

  const start = (
    <div className="tk-start">
      <div className="tk-hero">
        <h2 ref={focus === 'start' ? focusOnMount : undefined} tabIndex={-1}>
          What do you want to write down?
        </h2>
        <p>Your own notes, outside the lessons. They stay on this PC.</p>
      </div>
      <div className="tk-cards nb-cards">
        {STARTERS.map(({ kind, label, text, body, icon }) => (
          <button
            key={kind}
            type="button"
            className={`tk-card ${body ? '' : 'plain'}`}
            aria-label={label}
            disabled={locked}
            onClick={() => addNote(kind, body)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {icon}
            </svg>
            <strong>{label}</strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
      {lessonTitle && (
        <button className="tk-link nb-lesson" type="button" onClick={onOpenLessonNotes}>
          Open notes for {lessonTitle}
        </button>
      )}
    </div>
  );

  const page = (note: NotebookEntry) => (
    <div className="tk-main">
      <section className="nb-page" aria-label="Note">
        <div className="nb-head">
          <input
            key={note.id}
            ref={focus === 'title' ? focusOnMount : undefined}
            className="tk-title"
            aria-label="Note title"
            placeholder="Untitled note"
            maxLength={NOTEBOOK_TITLE_MAX}
            value={note.title}
            disabled={locked}
            onChange={(event) => updateNote(note.id, { title: event.currentTarget.value })}
          />
          <select
            className="in"
            aria-label="Kind of note"
            value={note.kind}
            disabled={locked}
            onChange={(event) =>
              updateNote(note.id, { kind: event.currentTarget.value as NotebookKind })
            }
          >
            {NOTEBOOK_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </select>
        </div>
        {secretFindings.length > 0 && (
          <p className="tk-alert" role="alert">
            This note looks like it holds a key or password ({secretFindings.join('; ')}). Notes are
            not encrypted, so keep real keys out of them.
          </p>
        )}
        <textarea
          key={`${note.id}-body`}
          className="in nb-body"
          aria-label="Note text"
          placeholder="Write what you tried, what you found, and what to do next."
          maxLength={NOTEBOOK_BODY_MAX}
          value={note.body}
          disabled={locked}
          onChange={(event) => updateNote(note.id, { body: event.currentTarget.value })}
        />
      </section>
      <div className="tk-foot">
        {confirmDelete ? (
          <div className="tk-confirm" role="group" aria-label="Confirm delete">
            <span>Delete this note?</span>
            <button className="bt er" type="button" onClick={() => deleteNote(note.id)}>
              Delete
            </button>
            <button
              className="bt"
              type="button"
              autoFocus
              onClick={() => {
                setConfirmDelete(false);
                setFocus('delete');
              }}
            >
              Keep
            </button>
          </div>
        ) : (
          <button
            ref={focus === 'delete' ? focusOnMount : undefined}
            className="tk-link"
            type="button"
            disabled={locked}
            onClick={() => setConfirmDelete(true)}
          >
            Delete note
          </button>
        )}
        <span className="tk-hint nb-foot">
          {count(countWords(note.body), 'word')} · Edited {formatWhen(note.updatedAt)}
        </span>
      </div>
    </div>
  );

  return (
    <div className="tk">
      <div className={`tk-grid ${data.notebook.length > 0 ? 'with-rail' : ''}`}>
        {data.notebook.length > 0 && (
          <aside className="tk-rail" aria-label="Your notes">
            <button type="button" className="bt tk-new" onClick={() => open(null, 'start')}>
              + New note
            </button>
            <div className="tk-find">
              <input
                className="in"
                type="search"
                placeholder="Search notes"
                aria-label="Search notes"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
              <select
                className="in"
                aria-label="Show notes of kind"
                value={kindFilter}
                onChange={(event) =>
                  setKindFilter(event.currentTarget.value as NotebookKind | 'all')
                }
              >
                <option value="all">All</option>
                {NOTEBOOK_KINDS.map((kind) => (
                  <option key={kind.id} value={kind.id}>
                    {kind.label}
                  </option>
                ))}
              </select>
            </div>
            {visible.length === 0 ? (
              <p className="tk-hint">No notes match.</p>
            ) : (
              <ul className="tk-list">
                {visible.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      className="tk-item"
                      aria-current={note.id === selectedId ? 'true' : undefined}
                      onClick={() => open(note.id, null)}
                    >
                      <strong>{note.title.trim() || 'Untitled note'}</strong>
                      <span className="nb-item-text">{preview(note)}</span>
                      <span>{kindLabel(note.kind)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {lessonTitle && selected && (
              <button className="tk-link" type="button" onClick={onOpenLessonNotes}>
                Open notes for {lessonTitle}
              </button>
            )}
          </aside>
        )}
        {selected ? page(selected) : start}
      </div>
    </div>
  );
};
