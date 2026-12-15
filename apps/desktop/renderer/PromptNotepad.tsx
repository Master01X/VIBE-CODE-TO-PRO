import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { PROMPT_PARTS } from './anatomy-cases.js';
import {
  changesFromParent,
  createPrompt,
  filterPrompts,
  fixRequest,
  isPromptSent,
  judgePrompt,
  markCheck,
  promptCriteria,
  promptNumber,
  promptTitle,
  promptVersions,
  PROMPT_OUTPUT_MAX,
  PROMPT_RESULTS,
  PROMPT_TEMPLATE,
  PROMPT_TEXT_MAX,
  PROMPT_TITLE_MAX,
  removePrompt,
  reviewPrompt,
  selfCheckRequest,
  setOutput,
} from './prompt-notepad.js';
import { scanForSecrets } from './secret-scan.js';
import type { PromptNote, PromptResult, ToolsData } from './tool-storage.js';
import type { LessonCheckpointSummary } from './useLessonWorkspace.js';
import './prompt-notepad.css';

interface PromptDraft {
  readonly title: string;
  readonly text: string;
  readonly checkpointId: string | null;
  readonly parentId: string | null;
}

const BLANK_DRAFT: PromptDraft = { title: '', text: '', checkpointId: null, parentId: null };

/** Waiting to open a blank draft, rather than a saved prompt. */
const NEW_DRAFT = '__new__';

/** A draft with typed text outlives the screen, so leaving the tool never loses it. */
let unsavedDraft: PromptDraft | null = null;
export const forgetUnsavedDraft = (): void => {
  unsavedDraft = null;
};

const formatDate = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
};

const resultMeta = (result: PromptResult) =>
  PROMPT_RESULTS.find((item) => item.id === result) ?? PROMPT_RESULTS[0]!;

export const PromptNotepad = ({
  data,
  setData,
  checkpoints,
  storageError,
  makeId,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  checkpoints: LessonCheckpointSummary[];
  storageError: string | null;
  makeId: () => string;
}) => {
  const [resultFilter, setResultFilter] = useState<PromptResult | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    unsavedDraft ? null : (filterPrompts(data.prompts, 'all', '')[0]?.id ?? null),
  );
  const [draft, setDraft] = useState<PromptDraft | null>(
    () => unsavedDraft ?? (data.prompts.length ? null : BLANK_DRAFT),
  );
  const [draftDirty, setDraftDirty] = useState(unsavedDraft !== null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [pendingSelection, setPendingSelection] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const newButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    unsavedDraft = draft && draftDirty ? draft : null;
  }, [draft, draftDirty]);

  const locked = Boolean(storageError);
  const visible = useMemo(
    () => filterPrompts(data.prompts, resultFilter, query),
    [data.prompts, resultFilter, query],
  );
  const selected = data.prompts.find((note) => note.id === selectedId) ?? null;
  const writingText = draft?.text ?? selected?.text ?? '';
  const deferredText = useDeferredValue(writingText);
  const review = useMemo(() => reviewPrompt(deferredText), [deferredText]);
  const criteriaCount = promptCriteria(deferredText).length;
  const secretResult = useMemo(
    () => (writingText ? scanForSecrets(writingText) : null),
    [writingText],
  );
  const secretFindings = secretResult?.findings ?? [];

  const openPrompt = (id: string | null): void => {
    setSelectedId(id);
    setDraft(null);
    setDraftDirty(false);
    setDraftNotice(null);
    setPendingSelection(null);
    setConfirmDelete(false);
    setCopied(null);
  };

  const choosePrompt = (id: string): void => {
    if (draftDirty) {
      setPendingSelection(id);
      return;
    }
    openPrompt(id);
  };

  const openBlankDraft = (): void => {
    openPrompt(null);
    setDraft(BLANK_DRAFT);
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  const startDraft = (): void => {
    if (locked) return;
    if (draftDirty) setPendingSelection(NEW_DRAFT);
    else openBlankDraft();
  };

  const discardDraft = (): void => {
    if (pendingSelection === NEW_DRAFT) openBlankDraft();
    else openPrompt(pendingSelection);
  };

  const keepWriting = (): void => setPendingSelection(null);

  const saveDraft = (): void => {
    if (locked || !draft) return;
    if (!draft.text.trim()) {
      setDraftNotice('Write a prompt before saving.');
      return;
    }
    if (draft.parentId) {
      const parent = data.prompts.find((note) => note.id === draft.parentId);
      if (parent && parent.text.trim() === draft.text.trim()) {
        setDraftNotice('Change something first, then save this version.');
        return;
      }
    }
    const id = makeId();
    setData((current) => ({
      ...current,
      prompts: [
        createPrompt(current.prompts, {
          id,
          now: new Date().toISOString(),
          text: draft.text,
          title: draft.title,
          checkpointId: draft.checkpointId,
          parentId: draft.parentId,
        }),
        ...current.prompts,
      ],
    }));
    openPrompt(id);
  };

  const updateSelected = (update: Partial<Pick<PromptNote, 'title' | 'text' | 'checkpointId'>>) => {
    if (!selected || locked) return;
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((note) =>
        note.id === selected.id ? { ...note, ...update } : note,
      ),
    }));
  };

  const writeVersion = (): void => {
    if (!selected || locked) return;
    setDraft({
      title: selected.title ?? '',
      text: selected.text,
      checkpointId: selected.checkpointId,
      parentId: selected.id,
    });
    setDraftDirty(false);
    setDraftNotice(null);
    setSelectedId(null);
  };

  const deletePrompt = (): void => {
    if (!selected || locked) return;
    const next = visible.find((note) => note.id !== selected.id)?.id ?? null;
    setData((current) => ({
      ...current,
      prompts: removePrompt(current.prompts, selected.id),
    }));
    if (next) {
      openPrompt(next);
      newButtonRef.current?.focus();
    } else openBlankDraft();
  };

  const copyText = async (text: string, label: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied.`);
    } catch {
      setCopied('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };

  const updateOutput = (output: string): void => {
    if (!selected || locked) return;
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((note) =>
        note.id === selected.id ? setOutput(note, output) : note,
      ),
    }));
  };

  const updateMark = (check: string, met: 'met' | 'missed'): void => {
    if (!selected || locked) return;
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((note) => {
        if (note.id !== selected.id) return note;
        return markCheck(note, check, note.marks?.[check] === met ? null : met);
      }),
    }));
  };

  const updateResult = (result: PromptResult): void => {
    if (!selected || locked) return;
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((note) =>
        note.id === selected.id ? { ...note, result } : note,
      ),
    }));
  };

  const sent = selected ? isPromptSent(selected) : false;
  const verdict = selected ? judgePrompt(selected) : null;
  const fixes = selected ? fixRequest(selected) : '';
  const versions = selected ? promptVersions(selected, data.prompts) : [];

  return (
    <div className="prompt-pad">
      <div className="prompt-layout">
        <aside className="prompt-sidebar" aria-label="Saved prompts">
          <button
            ref={newButtonRef}
            className="bt sm pr"
            type="button"
            onClick={startDraft}
            disabled={locked}
          >
            New prompt
          </button>
          <input
            className="in"
            type="search"
            aria-label="Search prompts"
            placeholder="Search prompts"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <div className="prompt-filters" role="group" aria-label="Filter prompts">
            {[{ id: 'all' as const, label: 'All' }, ...PROMPT_RESULTS].map((result) => (
              <button
                key={result.id}
                type="button"
                className={`prompt-filter${resultFilter === result.id ? ' on' : ''}`}
                aria-pressed={resultFilter === result.id}
                onClick={() => setResultFilter(result.id)}
              >
                {result.label}
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="mu sm prompt-empty">
              {data.prompts.length === 0
                ? 'No prompts yet. Write one on the right.'
                : 'No prompts match.'}
            </p>
          ) : (
            <ul className="prompt-list">
              {visible.map((note) => {
                const meta = resultMeta(note.result);
                const family = promptVersions(note, data.prompts);
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      className={`prompt-item${note.id === selectedId ? ' on' : ''}`}
                      aria-current={note.id === selectedId}
                      onClick={() => choosePrompt(note.id)}
                    >
                      <span className="prompt-item-head">
                        <strong>{promptNumber(note)}</strong>
                        {family.length > 1 && (
                          <span className="sm mu">Version {family.indexOf(note) + 1}</span>
                        )}
                      </span>
                      <span className="prompt-item-title">{promptTitle(note)}</span>
                      <span className={`tag${meta.tag ? ` ${meta.tag}` : ''}`}>{meta.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="prompt-editor" aria-label="Prompt editor">
          {draft ? (
            <>
              {pendingSelection && (
                <div className="prompt-inline-confirm" role="group" aria-label="Discard draft">
                  <span>Discard this draft?</span>
                  <button className="bt sm er" type="button" onClick={discardDraft}>
                    Discard
                  </button>
                  <button className="bt sm" type="button" autoFocus onClick={keepWriting}>
                    Keep writing
                  </button>
                </div>
              )}
              {draft.parentId && (
                <p className="sm mu prompt-sent-note">
                  A new version of{' '}
                  {promptNumber(
                    data.prompts.find((note) => note.id === draft.parentId) ?? { number: 0 },
                  )}
                  . Change what let the last one down.
                </p>
              )}
              <div className="prompt-editor-head">
                <label className="prompt-field">
                  <span>Title (optional)</span>
                  <input
                    ref={titleRef}
                    className="in"
                    aria-label="Title (optional)"
                    maxLength={PROMPT_TITLE_MAX}
                    value={draft.title}
                    disabled={locked}
                    onChange={(event) => {
                      setDraft({ ...draft, title: event.currentTarget.value });
                      setDraftDirty(true);
                      setDraftNotice(null);
                    }}
                  />
                </label>
              </div>
              {checkpoints.length > 0 && (
                <label className="prompt-field prompt-checkpoint">
                  <span>Link a checkpoint</span>
                  <select
                    className="in"
                    aria-label="Link a checkpoint"
                    value={draft.checkpointId ?? ''}
                    disabled={locked}
                    onChange={(event) => {
                      setDraft({
                        ...draft,
                        checkpointId: event.currentTarget.value || null,
                      });
                      setDraftDirty(true);
                    }}
                  >
                    <option value="">No checkpoint</option>
                    {checkpoints.map((checkpoint) => (
                      <option key={checkpoint.id} value={checkpoint.id}>
                        Checkpoint {checkpoint.sequence} · {formatDate(checkpoint.createdAt)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="prompt-write">
                <label className="prompt-field">
                  <span>Prompt</span>
                  <textarea
                    className="in prompt-text"
                    aria-label="Prompt"
                    maxLength={PROMPT_TEXT_MAX}
                    value={draft.text}
                    disabled={locked}
                    onChange={(event) => {
                      setDraft({ ...draft, text: event.currentTarget.value });
                      setDraftDirty(true);
                      setDraftNotice(null);
                    }}
                    onKeyDown={(event) => {
                      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                        event.preventDefault();
                        saveDraft();
                      }
                    }}
                  />
                </label>
                <div className="prompt-review">
                  <PromptReview
                    review={review}
                    criteriaCount={criteriaCount}
                    secretFindings={secretFindings}
                  />
                </div>
              </div>
              {draft.text.length === 0 && (
                <button
                  className="bt sm"
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    setDraft({ ...draft, text: PROMPT_TEMPLATE });
                    setDraftDirty(true);
                    setDraftNotice(null);
                  }}
                >
                  Use the template
                </button>
              )}
              {draftNotice && (
                <p className="sm er" role="alert">
                  {draftNotice}
                </p>
              )}
              <div className="prompt-editor-foot r">
                <span className="sp" />
                <button className="bt sm pr" type="button" onClick={saveDraft} disabled={locked}>
                  Save prompt
                </button>
              </div>
            </>
          ) : selected ? (
            <>
              <div className="prompt-editor-head">
                <label className="prompt-field">
                  <span>Title (optional)</span>
                  <input
                    ref={titleRef}
                    className="in"
                    aria-label="Title (optional)"
                    maxLength={PROMPT_TITLE_MAX}
                    value={selected.title ?? ''}
                    disabled={locked}
                    onChange={(event) => updateSelected({ title: event.currentTarget.value })}
                  />
                </label>
              </div>
              {checkpoints.length > 0 && (
                <label className="prompt-field prompt-checkpoint">
                  <span>Link a checkpoint</span>
                  <select
                    className="in"
                    aria-label="Link a checkpoint"
                    value={selected.checkpointId ?? ''}
                    disabled={locked || sent}
                    onChange={(event) =>
                      updateSelected({ checkpointId: event.currentTarget.value || null })
                    }
                  >
                    <option value="">No checkpoint</option>
                    {checkpoints.map((checkpoint) => (
                      <option key={checkpoint.id} value={checkpoint.id}>
                        Checkpoint {checkpoint.sequence} · {formatDate(checkpoint.createdAt)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="prompt-write">
                <label className="prompt-field">
                  <span>Prompt</span>
                  <textarea
                    className="in prompt-text"
                    aria-label="Prompt"
                    maxLength={PROMPT_TEXT_MAX}
                    value={selected.text}
                    readOnly={sent}
                    disabled={locked}
                    onChange={(event) => updateSelected({ text: event.currentTarget.value })}
                  />
                </label>
                {!sent && (
                  <div className="prompt-review">
                    <PromptReview
                      review={review}
                      criteriaCount={criteriaCount}
                      secretFindings={secretFindings}
                    />
                  </div>
                )}
              </div>
              {sent && (
                <p className="sm mu prompt-sent-note">
                  This is the prompt you sent, so it is kept as it was. Improve it as a new version.
                </p>
              )}
              <div className="r prompt-copy-row">
                <button
                  className="bt sm"
                  type="button"
                  onClick={() => void copyText(selected.text, 'Prompt')}
                >
                  Copy prompt
                </button>
                <span className="sp" />
                {sent && (
                  <button
                    className="bt sm pr"
                    type="button"
                    disabled={locked}
                    onClick={writeVersion}
                  >
                    Write version {versions.length + 1}
                  </button>
                )}
              </div>
              {copied && (
                <p className="sm mu" role="status" aria-label="Copied status">
                  {copied}
                </p>
              )}

              <section className="prompt-testing" aria-label="Prompt testing">
                <label className="prompt-field">
                  <span>The AI&apos;s reply</span>
                  <span className="sm mu">Changing the reply clears your rulings.</span>
                  <textarea
                    className="in prompt-output"
                    aria-label="The AI's reply"
                    maxLength={PROMPT_OUTPUT_MAX}
                    value={selected.output}
                    disabled={locked}
                    onChange={(event) => updateOutput(event.currentTarget.value)}
                  />
                </label>
                <h3>Acceptance checks</h3>
                <p className="sm mu">
                  The app only shows you where to look. You decide by checking the real result.
                </p>
                {verdict && verdict.rows.length > 0 ? (
                  <ul className="prompt-checks">
                    {verdict.rows.map((row) => (
                      <li key={row.text}>
                        <strong>{row.text}</strong>
                        <span className="sm mu">
                          {row.evidence
                            ? `Look at line ${row.evidence.line}: ${row.evidence.text}`
                            : selected.output
                              ? 'Nothing in the reply mentions this. Check the app itself.'
                              : ''}
                        </span>
                        <span className="prompt-check-actions">
                          {(['met', 'missed'] as const).map((mark) => (
                            <button
                              key={mark}
                              type="button"
                              className={`bt sm${row.mark === mark ? ' pr' : ''}`}
                              aria-label={`${mark === 'met' ? 'Met' : 'Missed'}: ${row.text}`}
                              aria-pressed={row.mark === mark}
                              disabled={locked}
                              onClick={() => updateMark(row.text, mark)}
                            >
                              {mark === 'met' ? 'Met' : 'Missed'}
                            </button>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mu sm">
                    This prompt has no acceptance checks, so there is nothing to rule on.
                  </p>
                )}
                {verdict && verdict.rows.length > 0 && (
                  <p className="prompt-verdict sm" role="status" aria-label="Verdict">
                    {verdict.met} met · {verdict.missed} missed · {verdict.open} to check
                  </p>
                )}
                {verdict?.suggested &&
                  verdict.suggested !== selected.result &&
                  (() => {
                    const suggested = resultMeta(verdict.suggested!);
                    return (
                      <div className="prompt-suggestion r">
                        <span className="sm">Your rulings add up to: {suggested.label}</span>
                        <button
                          className="bt sm"
                          type="button"
                          disabled={locked}
                          onClick={() => updateResult(verdict.suggested!)}
                        >
                          Record as {suggested.label}
                        </button>
                      </div>
                    );
                  })()}
                <label className="prompt-field prompt-result">
                  <span>Result</span>
                  <select
                    className="in"
                    aria-label="Result"
                    value={selected.result}
                    disabled={locked}
                    onChange={(event) => updateResult(event.currentTarget.value as PromptResult)}
                  >
                    {PROMPT_RESULTS.map((result) => (
                      <option key={result.id} value={result.id}>
                        {result.label}
                      </option>
                    ))}
                  </select>
                </label>
                {verdict && verdict.missed > 0 && fixes && (
                  <section className="prompt-fix" aria-label="Ask for the fix">
                    <h3>Ask for the fix</h3>
                    <pre>{fixes}</pre>
                    <button
                      className="bt sm"
                      type="button"
                      onClick={() => void copyText(fixes, 'Fix request')}
                    >
                      Copy fix request
                    </button>
                  </section>
                )}
                {verdict && verdict.rows.length > 0 && (
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copyText(selfCheckRequest(selected), 'Self-check request')}
                  >
                    Copy self-check request
                  </button>
                )}
              </section>

              {versions.length > 1 && (
                <section className="prompt-versions" aria-label="Versions">
                  <h3>Versions</h3>
                  <ol>
                    {versions.map((version) => {
                      const meta = resultMeta(version.result);
                      const change = changesFromParent(version, data.prompts);
                      return (
                        <li key={version.id}>
                          <div className="r">
                            <strong>
                              Version {versions.indexOf(version) + 1} · {promptNumber(version)}
                            </strong>
                            <span className={`tag${meta.tag ? ` ${meta.tag}` : ''}`}>
                              {meta.label}
                            </span>
                            <span className="sm mu">{formatDate(version.createdAt)}</span>
                            <span className="sp" />
                            <button
                              className="bt sm"
                              type="button"
                              onClick={() => choosePrompt(version.id)}
                            >
                              Open
                            </button>
                          </div>
                          {change && (
                            <details open={version.id === selected.id}>
                              <summary className="sm mu">
                                Changed from {promptNumber(change.parent)}
                              </summary>
                              <pre
                                className="prompt-diff"
                                aria-label={`Diff from ${promptNumber(change.parent)}`}
                              >
                                {change.parts.map((part, index) =>
                                  part.kind === 'added' ? (
                                    <ins key={index}>{part.text}</ins>
                                  ) : part.kind === 'removed' ? (
                                    <del key={index}>{part.text}</del>
                                  ) : (
                                    <span key={index}>{part.text}</span>
                                  ),
                                )}
                              </pre>
                            </details>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              <div className="prompt-editor-foot r">
                {confirmDelete ? (
                  <>
                    <span className="sm">Delete this prompt?</span>
                    <button
                      className="bt sm er"
                      type="button"
                      onClick={deletePrompt}
                      disabled={locked}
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
                    onClick={() => setConfirmDelete(true)}
                    disabled={locked}
                  >
                    Delete prompt
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="mu sm prompt-empty">Choose a prompt on the left, or start a new one.</p>
          )}
        </section>
      </div>
    </div>
  );
};

const PromptReview = ({
  review,
  criteriaCount,
  secretFindings,
}: {
  review: ReturnType<typeof reviewPrompt>;
  criteriaCount: number;
  secretFindings: readonly ReturnType<typeof scanForSecrets>['findings'][number][];
}) => (
  <div className="prompt-review-card" aria-label="Live prompt review">
    <h3>Live review</h3>
    <ul>
      {review.parts.map((part) => {
        const label = PROMPT_PARTS.find((item) => item.id === part.part)?.label ?? part.part;
        const tag =
          part.status === 'good'
            ? ['ok', 'Good']
            : part.status === 'needs-work'
              ? ['ac', 'Needs work']
              : part.status === 'empty'
                ? ['tu', 'Missing']
                : ['er', 'Remove this'];
        return (
          <li key={part.part}>
            <div className="prompt-review-row">
              <strong>{label}</strong>
              <span className={`tag ${tag[0]}`}>{tag[1]}</span>
            </div>
            {(part.status === 'needs-work' || part.status === 'unsafe') &&
              part.reasons.map((reason) => (
                <p className="sm mu" key={reason}>
                  {reason}
                </p>
              ))}
          </li>
        );
      })}
    </ul>
    {review.guesses.length > 0 && (
      <div className="prompt-guesses">
        <h3>What the AI would have to guess</h3>
        <ul>
          {review.guesses.map((guess) => (
            <li className="sm mu" key={guess}>
              {guess}
            </li>
          ))}
        </ul>
      </div>
    )}
    <p className="sm">
      {criteriaCount > 0
        ? `${criteriaCount} acceptance ${criteriaCount === 1 ? 'check' : 'checks'} found`
        : 'No acceptance checks yet. Add “Acceptance criteria:” with one bullet per check, so you can judge the reply.'}
    </p>
    {secretFindings.map((finding) => (
      <p className="sm er prompt-secret" role="alert" key={finding.id}>
        This looks like it holds a secret ({finding.label}, line {finding.line}). Replace it before
        you send or save this prompt.
      </p>
    ))}
  </div>
);
