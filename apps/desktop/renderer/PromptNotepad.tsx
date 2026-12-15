import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type { PromptPart } from './anatomy-cases.js';
import {
  createPrompt,
  filterPrompts,
  fixRequest,
  formatPromptDate,
  isPromptSent,
  judgePrompt,
  markCheck,
  nextAdvice,
  openPart,
  promptNumber,
  promptTitle,
  promptVersions,
  PROMPT_RESULTS,
  PROMPT_TEXT_MAX,
  PROMPT_TITLE_MAX,
  removePrompt,
  resultMeta,
  reviewPrompt,
  selfCheckRequest,
  setOutput,
} from './prompt-notepad.js';
import {
  EXAMPLE_PROMPTS,
  hasBlank,
  nextBlank,
  promptBlanks,
  type TextRange,
} from './prompt-starters.js';
import { ImproveStep, JudgeStep, PromptCoach, StartPage, TestStep } from './PromptSteps.js';
import { scanForSecrets } from './secret-scan.js';
import type { PromptMark, PromptNote, PromptResult, ToolsData } from './tool-storage.js';
import type { LessonCheckpointSummary } from './useLessonWorkspace.js';
import './tool-kit.css';
import './prompt-notepad.css';

interface PromptDraft {
  readonly title: string;
  readonly text: string;
  readonly checkpointId: string | null;
  readonly parentId: string | null;
}

type Step = 'write' | 'test' | 'judge' | 'improve';

const STEPS: readonly { id: Step; label: string; hint: string }[] = [
  { id: 'write', label: 'Write', hint: 'Say what you want' },
  { id: 'test', label: 'Test', hint: 'Send it, paste the reply' },
  { id: 'judge', label: 'Judge', hint: 'Check the result' },
  { id: 'improve', label: 'Improve', hint: 'Fix it or keep it' },
];

/** Search and filter only earn their space once there is something to look through. */
const LIST_TOOLS_FROM = 4;

/** Waiting to open the start page, rather than a saved prompt. */
const START = '__start__';

/** A draft with typed text outlives the screen, so leaving the tool never loses it. */
let unsavedDraft: PromptDraft | null = null;
export const forgetUnsavedDraft = (): void => {
  unsavedDraft = null;
};

/** A saved prompt opens at the step that comes next for it. */
const stepFor = (note: PromptNote | undefined): Step => {
  if (!note || !isPromptSent(note)) return 'write';
  return note.result === 'not-tested' ? 'judge' : 'improve';
};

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
  const [draft, setDraft] = useState<PromptDraft | null>(() => unsavedDraft);
  const [draftDirty, setDraftDirty] = useState(unsavedDraft !== null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [pendingSelection, setPendingSelection] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [step, setStep] = useState<Step>(() =>
    stepFor(data.prompts.find((note) => note.id === selectedId)),
  );
  const textRef = useRef<HTMLTextAreaElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLHeadingElement>(null);
  const newButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    unsavedDraft = draft && draftDirty ? draft : null;
  }, [draft, draftDirty]);

  const isExample = EXAMPLE_PROMPTS.some((note) => note.id === selectedId);
  const notes = isExample ? EXAMPLE_PROMPTS : data.prompts;
  const cannotSave = Boolean(storageError);
  const locked = cannotSave || isExample;
  const visible = useMemo(
    () => filterPrompts(data.prompts, resultFilter, query),
    [data.prompts, resultFilter, query],
  );
  const selected = notes.find((note) => note.id === selectedId) ?? null;
  const writingText = draft?.text ?? selected?.text ?? '';
  const deferredText = useDeferredValue(writingText);
  const secretFindings = useMemo(
    () => (deferredText ? scanForSecrets(deferredText).findings : []),
    [deferredText],
  );
  const blanks = useMemo(() => promptBlanks(deferredText).length, [deferredText]);
  const verdict = useMemo(() => (selected ? judgePrompt(selected) : null), [selected]);
  const versions = useMemo(
    () => (selected ? promptVersions(selected, notes) : []),
    [selected, notes],
  );
  const draftParent = draft?.parentId
    ? (data.prompts.find((note) => note.id === draft.parentId) ?? null)
    : null;
  const missedBefore = useMemo(
    () => (draftParent ? judgePrompt(draftParent).rows.filter((row) => row.mark === 'missed') : []),
    [draftParent],
  );
  const named = selected ?? draftParent;
  const sent = selected ? isPromptSent(selected) : false;

  const goTo = (next: Step): void => {
    setStep(next);
    setCopied(null);
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  const openPrompt = (id: string | null, at?: Step): void => {
    setSelectedId(id);
    setDraft(null);
    setDraftDirty(false);
    setDraftNotice(null);
    setPendingSelection(null);
    setConfirmDelete(false);
    setCopied(null);
    setStep(at ?? stepFor(notes.find((note) => note.id === id)));
  };

  const openStart = (): void => {
    openPrompt(null);
    requestAnimationFrame(() => startRef.current?.focus());
  };

  const openTarget = (id: string): void => {
    if (id === START) openStart();
    else openPrompt(id, stepFor([...data.prompts, ...notes].find((note) => note.id === id)));
  };

  const choosePrompt = (id: string): void => {
    if (draftDirty) setPendingSelection(id);
    else openTarget(id);
  };

  const select = (range: TextRange): void => {
    requestAnimationFrame(() => {
      const box = textRef.current;
      if (!box) return;
      // Focusing again with the selection already set makes the browser scroll to it.
      box.blur();
      box.setSelectionRange(range.start, range.end);
      box.focus();
    });
  };

  const beginDraft = (next: PromptDraft): void => {
    openPrompt(null, 'write');
    setDraft(next);
    // A half-written prompt opens at the blank the “Do this next” tip is about.
    const advice = hasBlank(next.text) ? nextAdvice(reviewPrompt(next.text)) : null;
    const end = next.text.length;
    select(advice ? openPart(next.text, advice.part).range : { start: end, end });
  };

  const startFrom = (text: string): void =>
    beginDraft({ title: '', text, checkpointId: null, parentId: null });

  const saveDraft = (): void => {
    if (cannotSave || !draft) return;
    if (!draft.text.trim()) {
      setDraftNotice('Write a prompt before saving.');
      return;
    }
    if (draftParent && draftParent.text.trim() === draft.text.trim()) {
      setDraftNotice('Change something first, then save this version.');
      return;
    }
    const id = makeId();
    setData((current) => ({
      ...current,
      prompts: [
        createPrompt(current.prompts, { ...draft, id, now: new Date().toISOString() }),
        ...current.prompts,
      ],
    }));
    openPrompt(id, 'test');
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  const changeSelected = (change: (note: PromptNote) => PromptNote): void => {
    if (!selected || locked) return;
    setData((current) => ({
      ...current,
      prompts: current.prompts.map((note) => (note.id === selected.id ? change(note) : note)),
    }));
  };

  const updateWriting = (update: Partial<Omit<PromptDraft, 'parentId'>>): void => {
    if (draft) {
      setDraft({ ...draft, ...update });
      setDraftDirty(true);
      setDraftNotice(null);
    } else changeSelected((note) => ({ ...note, ...update }));
  };

  const goToPart = (part: PromptPart): void => {
    const next = openPart(writingText, part);
    if (next.text.length > PROMPT_TEXT_MAX) return;
    if (next.text !== writingText) updateWriting({ text: next.text });
    select(next.range);
  };

  const writeVersion = (): void => {
    if (!selected || locked) return;
    beginDraft({
      title: selected.title ?? '',
      text: selected.text,
      checkpointId: selected.checkpointId,
      parentId: selected.id,
    });
  };

  const deletePrompt = (): void => {
    if (!selected || locked) return;
    const next = visible.find((note) => note.id !== selected.id)?.id ?? null;
    setData((current) => ({ ...current, prompts: removePrompt(current.prompts, selected.id) }));
    if (next) {
      openPrompt(next);
      newButtonRef.current?.focus();
    } else openStart();
  };

  const copyText = async (text: string, label: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied.`);
    } catch {
      setCopied('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };

  const updateMark = (check: string, mark: PromptMark): void =>
    changeSelected((note) => markCheck(note, check, note.marks?.[check] === mark ? null : mark));

  const record = (result: PromptResult): void => {
    changeSelected((note) => ({ ...note, result }));
    goTo('improve');
  };

  const copySelected = (): void => {
    if (selected) void copyText(selected.text, 'Prompt');
  };

  const tested = selected !== null && selected.result !== 'not-tested';
  const open: Readonly<Record<Step, boolean>> = {
    write: true,
    test: selected !== null,
    judge: selected !== null,
    improve: tested,
  };
  const done: Readonly<Record<Step, boolean>> = {
    write: selected !== null,
    test: sent,
    judge: tested,
    improve: selected?.result === 'worked',
  };

  /** The step's one main button. */
  const renderMainAction = () => {
    if (draft)
      return (
        <button className="bt tk-big pr" type="button" onClick={saveDraft} disabled={cannotSave}>
          Save and test →
        </button>
      );
    if (!selected || !verdict || step === 'improve') return null;
    if (step === 'write')
      return (
        <button className="bt tk-big pr" type="button" onClick={() => goTo('test')}>
          {sent ? 'Next: the test →' : 'Test it →'}
        </button>
      );
    if (step === 'test') {
      const replied = selected.output.trim() !== '';
      return (
        <button
          className={`bt tk-big${replied ? ' pr' : ''}`}
          type="button"
          onClick={() => goTo('judge')}
        >
          {replied ? 'Judge the reply →' : 'Judge without a reply →'}
        </button>
      );
    }
    const { suggested } = verdict;
    if (suggested && suggested !== selected.result)
      return (
        <button
          className="bt tk-big pr"
          type="button"
          disabled={locked}
          onClick={() => record(suggested)}
        >
          Record as {resultMeta(suggested).label} →
        </button>
      );
    const waiting = verdict.open
      ? `${verdict.open} ${verdict.open === 1 ? 'check' : 'checks'} left to rule on`
      : 'Choose a result first';
    return (
      <button
        className="bt tk-big pr"
        type="button"
        disabled={!tested}
        onClick={() => goTo('improve')}
      >
        {tested ? 'Next: improve it →' : waiting}
      </button>
    );
  };

  const showRail = data.prompts.length > 0;

  return (
    <div className="tk">
      <div className={`tk-grid${showRail ? ' with-rail' : ''}`}>
        {showRail && (
          <aside className="tk-rail" aria-label="Saved prompts">
            <button
              ref={newButtonRef}
              className="bt tk-new"
              type="button"
              aria-label="New prompt"
              onClick={() => choosePrompt(START)}
              disabled={cannotSave}
            >
              + New prompt
            </button>
            {data.prompts.length >= LIST_TOOLS_FROM && (
              <div className="tk-find">
                <input
                  className="in"
                  type="search"
                  aria-label="Search prompts"
                  placeholder="Search"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
                <select
                  className="in"
                  aria-label="Filter prompts"
                  value={resultFilter}
                  onChange={(event) =>
                    setResultFilter(event.currentTarget.value as PromptResult | 'all')
                  }
                >
                  <option value="all">All results</option>
                  {PROMPT_RESULTS.map((result) => (
                    <option key={result.id} value={result.id}>
                      {result.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {visible.length === 0 ? (
              <p className="tk-hint">No prompts match.</p>
            ) : (
              <ul className="tk-list">
                {visible.map((note) => {
                  const family = promptVersions(note, data.prompts);
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        className={`tk-item ${note.result}`}
                        aria-current={note.id === selectedId}
                        onClick={() => choosePrompt(note.id)}
                      >
                        <strong>{promptTitle(note)}</strong>
                        <span>
                          {promptNumber(note)}
                          {family.length > 1 && ` · Version ${family.indexOf(note) + 1}`} ·{' '}
                          {resultMeta(note.result).label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        )}

        {!draft && !selected ? (
          <StartPage
            locked={cannotSave}
            headingRef={startRef}
            onStart={startFrom}
            onExample={() => openPrompt('example-1', 'write')}
          />
        ) : (
          <section className="tk-main" aria-label="Prompt editor">
            {isExample && (
              <div className="tk-note example">
                <span>
                  <strong>Example.</strong> Walk through the four steps. Nothing here is saved.
                </span>
                <button
                  className="bt sm"
                  type="button"
                  disabled={cannotSave}
                  onClick={() => startFrom(EXAMPLE_PROMPTS[0]!.text)}
                >
                  Start from this prompt
                </button>
                <button className="bt sm" type="button" onClick={openStart}>
                  Close example
                </button>
              </div>
            )}
            {pendingSelection && (
              <div className="tk-note" role="group" aria-label="Discard draft">
                <span>Discard this draft?</span>
                <button
                  className="bt sm er"
                  type="button"
                  onClick={() => openTarget(pendingSelection)}
                >
                  Discard
                </button>
                <button
                  className="bt sm"
                  type="button"
                  autoFocus
                  onClick={() => setPendingSelection(null)}
                >
                  Keep writing
                </button>
              </div>
            )}

            <header className="tk-head">
              <div className="tk-name">
                <input
                  className="tk-title"
                  aria-label="Title (optional)"
                  placeholder={named ? promptTitle({ text: named.text }) : 'Name this prompt'}
                  maxLength={PROMPT_TITLE_MAX}
                  value={draft ? draft.title : (selected?.title ?? '')}
                  disabled={cannotSave}
                  readOnly={isExample}
                  onChange={(event) => updateWriting({ title: event.currentTarget.value })}
                />
                <p className="tk-meta">
                  {draft &&
                    `${draftParent ? `New version of ${promptNumber(draftParent)}` : 'New prompt'} · not saved yet`}
                  {selected && (
                    <>
                      {promptNumber(selected)}
                      {versions.length > 1 && ` · Version ${versions.indexOf(selected) + 1}`} ·{' '}
                      {formatPromptDate(selected.createdAt)} · {resultMeta(selected.result).label}
                    </>
                  )}
                </p>
              </div>
              <nav className="tk-steps" aria-label="Steps">
                {STEPS.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className={done[item.id] ? 'done' : ''}
                    aria-label={item.label}
                    aria-current={step === item.id ? 'step' : undefined}
                    disabled={!open[item.id]}
                    onClick={() => goTo(item.id)}
                  >
                    <i aria-hidden="true">{done[item.id] ? '✓' : index + 1}</i>
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                ))}
              </nav>
            </header>

            <div
              className="tk-body"
              ref={stepRef}
              tabIndex={-1}
              role="group"
              aria-label={`${STEPS.find((item) => item.id === step)!.label} step`}
            >
              {step === 'write' && (
                <div className={`np-write${sent ? ' sent' : ''}`}>
                  <div className="np-sheet">
                    {missedBefore.length > 0 && (
                      <div className="np-missed">
                        <strong>The last version missed</strong>
                        <ul>
                          {missedBefore.map((row) => (
                            <li key={row.text}>{row.text}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sent && (
                      <p className="np-kept">
                        This is the prompt as it was sent, so it is kept. Improve it as a new
                        version.
                      </p>
                    )}
                    <textarea
                      ref={textRef}
                      className="np-text"
                      aria-label="Prompt"
                      placeholder="Say what you want in your own words. You can add the missing parts one by one."
                      maxLength={PROMPT_TEXT_MAX}
                      value={writingText}
                      readOnly={sent}
                      disabled={cannotSave}
                      onChange={(event) => updateWriting({ text: event.currentTarget.value })}
                      onKeyDown={(event) => {
                        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                          event.preventDefault();
                          if (draft) saveDraft();
                          else goTo('test');
                        }
                      }}
                    />
                    {blanks > 0 && !sent && (
                      <div className="np-blanks">
                        <span>
                          {blanks} {blanks === 1 ? 'blank' : 'blanks'} left to fill in
                        </span>
                        <button
                          className="bt"
                          type="button"
                          disabled={locked}
                          onClick={() => {
                            const range = nextBlank(
                              writingText,
                              textRef.current?.selectionEnd ?? 0,
                            );
                            if (range) select(range);
                          }}
                        >
                          Next blank
                        </button>
                      </div>
                    )}
                  </div>
                  {!sent && (
                    <PromptCoach
                      text={deferredText}
                      secretFindings={secretFindings}
                      locked={locked}
                      onOpenPart={goToPart}
                    />
                  )}
                </div>
              )}
              {step === 'test' && selected && (
                <TestStep
                  note={selected}
                  locked={locked}
                  onCopy={copySelected}
                  onOutput={(output) => changeSelected((note) => setOutput(note, output))}
                />
              )}
              {step === 'judge' && selected && verdict && (
                <JudgeStep
                  note={selected}
                  verdict={verdict}
                  locked={locked}
                  onMark={updateMark}
                  onResult={(result) => changeSelected((note) => ({ ...note, result }))}
                  onCopySelfCheck={() =>
                    void copyText(selfCheckRequest(selected), 'Self-check request')
                  }
                />
              )}
              {step === 'improve' && selected && verdict && (
                <ImproveStep
                  note={selected}
                  verdict={verdict}
                  versions={versions}
                  isExample={isExample}
                  locked={locked}
                  onCopy={copySelected}
                  onCopyFix={() => void copyText(fixRequest(selected), 'Fix request')}
                  onVersion={writeVersion}
                  onOpen={choosePrompt}
                />
              )}
            </div>

            <footer className="tk-foot">
              {draft && (
                <button
                  className="tk-link"
                  type="button"
                  onClick={() => choosePrompt(draft.parentId ?? START)}
                >
                  Discard draft
                </button>
              )}
              {selected &&
                !isExample &&
                (confirmDelete ? (
                  <span className="tk-confirm">
                    Delete this prompt?
                    <button
                      className="bt sm er"
                      type="button"
                      onClick={deletePrompt}
                      disabled={locked}
                    >
                      Delete
                    </button>
                    <button
                      className="bt sm"
                      type="button"
                      autoFocus
                      onClick={() => setConfirmDelete(false)}
                    >
                      Keep
                    </button>
                  </span>
                ) : (
                  <button
                    className="tk-link"
                    type="button"
                    disabled={locked}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete prompt
                  </button>
                ))}
              {step === 'write' && checkpoints.length > 0 && !isExample && (
                <select
                  className="in np-checkpoint"
                  aria-label="Link a checkpoint"
                  value={(draft ?? selected)?.checkpointId ?? ''}
                  disabled={locked || sent}
                  onChange={(event) =>
                    updateWriting({ checkpointId: event.currentTarget.value || null })
                  }
                >
                  <option value="">No checkpoint linked</option>
                  {checkpoints.map((checkpoint) => (
                    <option key={checkpoint.id} value={checkpoint.id}>
                      Checkpoint {checkpoint.sequence} · {formatPromptDate(checkpoint.createdAt)}
                    </option>
                  ))}
                </select>
              )}
              {draftNotice && (
                <span className="er" role="alert">
                  {draftNotice}
                </span>
              )}
              <span className="tk-status" role="status" aria-label="Copied status">
                {copied}
              </span>
              {renderMainAction()}
            </footer>
          </section>
        )}
      </div>
    </div>
  );
};
