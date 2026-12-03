import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  NOTEBOOK_BODY_MAX,
  NOTEBOOK_KINDS,
  NOTEBOOK_TITLE_MAX,
  readToolsData,
  writeToolsData,
  type NotebookKind,
  type PromptNote,
  type ToolsData,
} from './tool-storage.js';
import './quick-actions.css';

/** Fired after a quick action saves tool data, so an open Tools screen reloads it. */
export const TOOLS_DATA_CHANGED_EVENT = 'vibely:tools-data-changed';

const makeId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Read, change and save the tool data in one step. Returns an error message or null. */
export const updateToolsData = (change: (data: ToolsData) => ToolsData): string | null => {
  const stored = readToolsData();
  if (stored.error) return stored.error;
  const error = writeToolsData(change(stored.data));
  if (!error) window.dispatchEvent(new Event(TOOLS_DATA_CHANGED_EVENT));
  return error;
};

type Panel = 'menu' | 'note' | 'prompt' | null;

/**
 * The floating + button: quick ways to keep something without leaving the screen.
 * New note goes to the Notebook, Save a prompt to the Prompt Notepad, and Create
 * checkpoint saves the open lesson.
 */
export const QuickActions = ({
  contextLabel,
  lessonOpen,
  onCreateCheckpoint,
}: {
  /** Where the learner is, recorded on a new note ("From Week 1 · Day 4: …"). */
  contextLabel: string;
  lessonOpen: boolean;
  onCreateCheckpoint: () => Promise<boolean>;
}) => {
  const [panel, setPanel] = useState<Panel>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<NotebookKind>('general');
  const [body, setBody] = useState('');
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const firstField = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const open = (next: Panel): void => {
    setStatus(null);
    if (next === 'note') {
      setTitle('');
      setKind('general');
      setBody(contextLabel ? `From: ${contextLabel}\n\n` : '');
    }
    if (next === 'prompt') setPrompt('');
    setPanel(next);
  };

  const close = (): void => {
    setPanel(null);
    button.current?.focus();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        open('note');
      } else if (event.key === 'Escape' && panel !== null) {
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (panel === 'note' || panel === 'prompt') firstField.current?.focus();
  }, [panel]);

  const saveNote = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!title.trim() && !body.trim()) return;
    const now = new Date().toISOString();
    const error = updateToolsData((data) => ({
      ...data,
      notebook: [
        { id: makeId(), kind, title: title.trim(), body, createdAt: now, updatedAt: now },
        ...data.notebook,
      ],
    }));
    if (error) {
      setStatus({ text: error, ok: false });
      return;
    }
    setPanel('menu');
    setStatus({ text: 'Note saved to your Notebook.', ok: true });
  };

  const savePrompt = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!prompt.trim()) return;
    const error = updateToolsData((data) => {
      const note: PromptNote = {
        id: makeId(),
        number: Math.max(0, ...data.prompts.map((item) => item.number)) + 1,
        createdAt: new Date().toISOString(),
        text: prompt.trim(),
        result: 'not-tested',
        checkpointId: null,
        output: '',
      };
      return { ...data, prompts: [...data.prompts, note] };
    });
    if (error) {
      setStatus({ text: error, ok: false });
      return;
    }
    setPanel('menu');
    setStatus({ text: 'Prompt saved to your Prompt Notepad.', ok: true });
  };

  const createCheckpoint = async (): Promise<void> => {
    setBusy(true);
    setStatus(null);
    try {
      const saved = await onCreateCheckpoint();
      setStatus(
        saved
          ? { text: 'Checkpoint saved for this lesson.', ok: true }
          : { text: 'The checkpoint could not be saved.', ok: false },
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="quick-actions">
      {panel !== null && (
        <div
          className="quick-panel"
          role="dialog"
          aria-label={
            panel === 'note' ? 'New note' : panel === 'prompt' ? 'Save a prompt' : 'Quick actions'
          }
        >
          {panel === 'menu' && (
            <div className="quick-menu">
              <button className="quick-item" type="button" onClick={() => open('note')}>
                <strong>New note</strong>
                <span>Write a note to your Notebook · Ctrl+Shift+N</span>
              </button>
              <button className="quick-item" type="button" onClick={() => open('prompt')}>
                <strong>Save a prompt</strong>
                <span>Keep a prompt in your Prompt Notepad</span>
              </button>
              <button
                className="quick-item"
                type="button"
                disabled={!lessonOpen || busy}
                onClick={() => void createCheckpoint()}
              >
                <strong>{busy ? 'Saving…' : 'Create checkpoint'}</strong>
                <span>
                  {lessonOpen
                    ? 'Save the open lesson so you can come back to it'
                    : 'Open a lesson to save a checkpoint'}
                </span>
              </button>
            </div>
          )}
          {panel === 'note' && (
            <form className="quick-form" onSubmit={saveNote}>
              <div className="quick-form-head">
                <strong>New note</strong>
                <select
                  className="in"
                  aria-label="Kind of note"
                  value={kind}
                  onChange={(event) => setKind(event.currentTarget.value as NotebookKind)}
                >
                  {NOTEBOOK_KINDS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                ref={firstField}
                className="in"
                aria-label="Note title"
                placeholder="Title"
                maxLength={NOTEBOOK_TITLE_MAX}
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
              />
              <textarea
                className="in"
                aria-label="Note text"
                rows={7}
                maxLength={NOTEBOOK_BODY_MAX}
                value={body}
                onChange={(event) => setBody(event.currentTarget.value)}
              />
              <div className="quick-form-actions">
                <button className="bt sm" type="button" onClick={() => setPanel('menu')}>
                  Cancel
                </button>
                <button className="bt sm pr" type="submit" disabled={!title.trim() && !body.trim()}>
                  Save note
                </button>
              </div>
            </form>
          )}
          {panel === 'prompt' && (
            <form className="quick-form" onSubmit={savePrompt}>
              <strong>Save a prompt</strong>
              <textarea
                ref={firstField}
                className="in"
                aria-label="Prompt"
                rows={7}
                maxLength={20_000}
                placeholder="Paste or write the prompt…"
                value={prompt}
                onChange={(event) => setPrompt(event.currentTarget.value)}
              />
              <div className="quick-form-actions">
                <button className="bt sm" type="button" onClick={() => setPanel('menu')}>
                  Cancel
                </button>
                <button className="bt sm pr" type="submit" disabled={!prompt.trim()}>
                  Save prompt
                </button>
              </div>
            </form>
          )}
          {status && (
            <p className={`sm ${status.ok ? 'ok' : 'er'}`} role="status">
              {status.text}
            </p>
          )}
        </div>
      )}
      <button
        ref={button}
        className={`quick-fab${panel !== null ? ' open' : ''}`}
        type="button"
        aria-label={panel !== null ? 'Close quick actions' : 'Quick actions'}
        aria-expanded={panel !== null}
        onClick={() => (panel !== null ? close() : open('menu'))}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};
