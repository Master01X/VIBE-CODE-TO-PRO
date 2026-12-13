import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  filterNotebook,
  NOTEBOOK_BODY_MAX,
  NOTEBOOK_KINDS,
  NOTEBOOK_TITLE_MAX,
  type NotebookEntry,
  type NotebookKind,
  type ToolsData,
} from './tool-storage.js';
import { scanForSecrets } from './secret-scan.js';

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
  const [selectedId, setSelectedId] = useState<string | null>(
    () => filterNotebook(data.notebook, 'all', '')[0]?.id ?? null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleInput = useRef<HTMLInputElement>(null);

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

  const select = (id: string): void => {
    setSelectedId(id);
    setConfirmDelete(false);
  };

  const addNote = (): void => {
    if (locked) return;
    const now = new Date().toISOString();
    const note: NotebookEntry = {
      id: makeId(),
      kind: kindFilter === 'all' ? 'general' : kindFilter,
      title: '',
      body: '',
      createdAt: now,
      updatedAt: now,
    };
    setData((current) => ({ ...current, notebook: [note, ...current.notebook] }));
    setQuery('');
    select(note.id);
    requestAnimationFrame(() => titleInput.current?.focus());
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
    setSelectedId(next);
    setConfirmDelete(false);
  };

  return (
    <div className="tools-column notebook">
      <div className="tools-intro-row">
        <p className="tools-intro">
          {data.notebook.length} {data.notebook.length === 1 ? 'note' : 'notes'} · Research logs,
          review exercises, experiments or anything else. Notes stay on this PC; lesson notes stay
          with each lesson.
        </p>
        {lessonTitle && (
          <button className="bt sm" type="button" onClick={onOpenLessonNotes}>
            Open notes for {lessonTitle}
          </button>
        )}
      </div>
      <div className="notebook-layout">
        <aside className="notebook-sidebar" aria-label="Notebook entries">
          <button className="bt sm pr" type="button" onClick={addNote} disabled={locked}>
            New note
          </button>
          <input
            className="in"
            type="search"
            placeholder="Search notes"
            aria-label="Search notes"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <div className="notebook-filters" role="group" aria-label="Show notes of kind">
            {[{ id: 'all' as const, label: 'All' }, ...NOTEBOOK_KINDS].map((kind) => (
              <button
                key={kind.id}
                type="button"
                className={`notebook-filter${kindFilter === kind.id ? ' on' : ''}`}
                aria-pressed={kindFilter === kind.id}
                onClick={() => setKindFilter(kind.id)}
              >
                {kind.label}
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="mu sm notebook-empty">
              {data.notebook.length === 0
                ? 'No notes yet. Press New note to start one.'
                : 'No notes match.'}
            </p>
          ) : (
            <ul className="notebook-list">
              {visible.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    className={`notebook-item${note.id === selectedId ? ' on' : ''}`}
                    aria-current={note.id === selectedId}
                    onClick={() => select(note.id)}
                  >
                    <span className="notebook-item-title">
                      {note.title.trim() || 'Untitled note'}
                    </span>
                    <span className="notebook-item-preview">{preview(note)}</span>
                    <span className="notebook-item-meta">
                      <span className="tag">{kindLabel(note.kind)}</span>
                      <span>{formatWhen(note.updatedAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
        <section className="notebook-editor" aria-label="Note">
          {!selected ? (
            <p className="mu notebook-empty">Choose a note on the left, or start a new one.</p>
          ) : (
            <>
              <div className="notebook-editor-head">
                <input
                  ref={titleInput}
                  className="in notebook-title"
                  aria-label="Note title"
                  placeholder="Untitled note"
                  maxLength={NOTEBOOK_TITLE_MAX}
                  value={selected.title}
                  disabled={locked}
                  onChange={(event) =>
                    updateNote(selected.id, { title: event.currentTarget.value })
                  }
                />
                <select
                  className="in notebook-kind"
                  aria-label="Kind of note"
                  value={selected.kind}
                  disabled={locked}
                  onChange={(event) =>
                    updateNote(selected.id, { kind: event.currentTarget.value as NotebookKind })
                  }
                >
                  {NOTEBOOK_KINDS.map((kind) => (
                    <option key={kind.id} value={kind.id}>
                      {kind.label}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                className="in notebook-body"
                aria-label="Note text"
                placeholder="Write what you tried, what you found, and what to do next."
                maxLength={NOTEBOOK_BODY_MAX}
                value={selected.body}
                disabled={locked}
                onChange={(event) => updateNote(selected.id, { body: event.currentTarget.value })}
              />
              {secretFindings.length > 0 && (
                <p className="sm er" role="alert">
                  This note looks like it holds a key or password ({secretFindings.join('; ')}).
                  Notes are not encrypted, so keep real keys out of them.
                </p>
              )}
              <div className="notebook-editor-foot">
                <span className="mu sm">
                  {countWords(selected.body)} words · Created {formatWhen(selected.createdAt)} ·
                  Edited {formatWhen(selected.updatedAt)}
                </span>
                <span className="sp" />
                {confirmDelete ? (
                  <>
                    <span className="sm">Delete this note?</span>
                    <button
                      className="bt sm er"
                      type="button"
                      onClick={() => deleteNote(selected.id)}
                    >
                      Delete
                    </button>
                    <button className="bt sm" type="button" onClick={() => setConfirmDelete(false)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <button
                    className="bt sm"
                    type="button"
                    disabled={locked}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete note
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
