import {
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from 'react';
import {
  FEATURE_NAME_MAX,
  GRAVEYARD_STATUS,
  REFERENCE_AREAS,
  REMOVAL_CHECKS,
  SCAN_MAX,
  VERIFY_CHECK,
  currentStage,
  defaultTerms,
  graveyardStages,
  graveyardStatus,
  parseScan,
  removalVerdict,
  retirementPrompt,
  retirementRecord,
  restoreTag,
  searchCommand,
  type GraveyardStageId,
} from './graveyard.js';
import { scanForSecrets } from './secret-scan.js';
import type { GraveyardFeature, RetirementChoice, ToolsData } from './tool-storage.js';
import './build-graveyard.css';

const statusParts = (feature: GraveyardFeature): [string, number, number] => {
  const stages = graveyardStages(feature);
  const ready = stages.filter((stage) => stage.ready).length;
  return [GRAVEYARD_STATUS[graveyardStatus(feature)].label, ready, stages.length];
};

export const BuildGraveyard = ({
  data,
  setData,
  storageError,
  makeId,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
  makeId: () => string;
}) => {
  const [featureName, setFeatureName] = useState('');
  const ordered = useMemo(() => {
    const group = (feature: GraveyardFeature): number =>
      ({ planning: 0, removing: 0, retired: 1, kept: 2 })[graveyardStatus(feature)];
    return [...data.graveyard].sort((left, right) => group(left) - group(right));
  }, [data.graveyard]);
  const [selectedId, setSelectedId] = useState<string | null>(() => ordered[0]?.id ?? null);
  const [openStage, setOpenStage] = useState<GraveyardStageId>(() =>
    ordered[0] ? currentStage(ordered[0]) : 'find',
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const addInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  const selected = ordered.find((feature) => feature.id === selectedId) ?? ordered[0] ?? null;
  const locked = Boolean(storageError);

  const selectFeature = (feature: GraveyardFeature) => {
    setSelectedId(feature.id);
    setOpenStage(currentStage(feature));
    setConfirmDelete(false);
  };

  const updateFeature = (id: string, update: Partial<GraveyardFeature>) => {
    if (locked) return;
    setData((current) => ({
      ...current,
      graveyard: current.graveyard.map((feature) =>
        feature.id === id ? { ...feature, ...update } : feature,
      ),
    }));
  };

  const addFeature = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    const name = featureName.trim();
    if (!name) return;
    const feature: GraveyardFeature = {
      id: makeId(),
      name,
      decision: 'archive',
      archivePath: '',
      checks: [],
    };
    setData((current) => ({
      ...current,
      graveyard: [feature, ...current.graveyard],
    }));
    setFeatureName('');
    setSelectedId(feature.id);
    setOpenStage('find');
    setConfirmDelete(false);
  };

  const deleteFeature = (id: string) => {
    if (locked) return;
    const index = ordered.findIndex((feature) => feature.id === id);
    const next = ordered[index + 1] ?? ordered[index - 1] ?? null;
    setData((current) => ({
      ...current,
      graveyard: current.graveyard.filter((feature) => feature.id !== id),
    }));
    setSelectedId(next?.id ?? null);
    setOpenStage(next ? currentStage(next) : 'find');
    setConfirmDelete(false);
    requestAnimationFrame(() => {
      if (next) nameInput.current?.focus();
      else addInput.current?.focus();
    });
  };

  const toggleCheck = (feature: GraveyardFeature, id: string) => {
    const checks = feature.checks.includes(id)
      ? feature.checks.filter((check) => check !== id)
      : [...feature.checks, id];
    updateFeature(feature.id, { checks });
  };

  const stages = selected ? graveyardStages(selected) : [];
  const stageIndex = stages.findIndex((stage) => stage.id === openStage);
  const nextStage = stageIndex >= 0 ? stages[stageIndex + 1] : undefined;
  const verdict = selected ? removalVerdict(selected) : null;
  const openReady = stages.find((stage) => stage.id === openStage)?.ready ?? false;

  return (
    <div className="grave">
      <div className="grave-layout">
        <aside className="grave-sidebar" aria-label="Features">
          <form className="grave-add" onSubmit={addFeature}>
            <label htmlFor="grave-feature-name">Feature to retire</label>
            <input
              ref={addInput}
              id="grave-feature-name"
              className="in"
              maxLength={FEATURE_NAME_MAX}
              value={featureName}
              disabled={locked}
              onChange={(event) => setFeatureName(event.currentTarget.value)}
            />
            <button className="bt sm pr" type="submit" disabled={locked || !featureName.trim()}>
              Add feature
            </button>
          </form>
          {ordered.length === 0 ? (
            <p className="mu sm">Nothing to retire yet. Add a feature you no longer want.</p>
          ) : (
            <ul className="grave-list">
              {ordered.map((feature) => {
                const [label, ready, total] = statusParts(feature);
                const status = GRAVEYARD_STATUS[graveyardStatus(feature)];
                return (
                  <li key={feature.id}>
                    <button
                      type="button"
                      className={`grave-item${feature.id === selected?.id ? ' on' : ''}`}
                      aria-current={feature.id === selected?.id}
                      onClick={() => selectFeature(feature)}
                    >
                      <strong>{feature.name}</strong>
                      <span className="grave-item-meta">
                        <span className={`tag ${status.tag}`}>{label}</span>
                        <span className="sm mu">
                          {ready} of {total} stages done
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="grave-editor" aria-label="Retirement plan">
          {!selected ? (
            <p className="mu">Choose a feature on the left, or add one.</p>
          ) : (
            <>
              <div className="grave-heading">
                <NameField
                  key={selected.id}
                  inputRef={nameInput}
                  name={selected.name}
                  disabled={locked}
                  onSave={(name) => updateFeature(selected.id, { name })}
                />
                <span className={`tag ${GRAVEYARD_STATUS[graveyardStatus(selected)].tag}`}>
                  {GRAVEYARD_STATUS[graveyardStatus(selected)].label}
                </span>
                {confirmDelete ? (
                  <div
                    className="grave-delete-confirm r"
                    role="group"
                    aria-label="Delete plan confirmation"
                  >
                    <span className="sm">Delete this plan? Your project is not touched.</span>
                    <button
                      className="bt sm er"
                      type="button"
                      disabled={locked}
                      onClick={() => deleteFeature(selected.id)}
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
                  </div>
                ) : (
                  <button
                    className="bt sm"
                    type="button"
                    disabled={locked}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete plan
                  </button>
                )}
              </div>

              <nav className="grave-stage-nav" aria-label="Retirement stages">
                {stages.map((stage, index) => (
                  <button
                    key={stage.id}
                    type="button"
                    className={`grave-stage${openStage === stage.id ? ' on' : ''}`}
                    aria-current={openStage === stage.id}
                    onClick={() => setOpenStage(stage.id)}
                  >
                    <span>{index + 1}</span>
                    <strong>{stage.label}</strong>
                    <span className="sm">{stage.ready ? 'done' : 'to do'}</span>
                  </button>
                ))}
              </nav>

              {openStage === 'find' && (
                <section className="grave-card" aria-label="Find it">
                  <h3>Find it</h3>
                  <label htmlFor="grave-terms">Names to search for</label>
                  <textarea
                    id="grave-terms"
                    className="in grave-text"
                    aria-label="Names to search for"
                    value={(selected.terms ?? []).join('\n')}
                    disabled={locked}
                    placeholder={defaultTerms(selected.name).join('\n')}
                    onChange={(event) =>
                      updateFeature(selected.id, {
                        terms: event.currentTarget.value.split('\n'),
                      })
                    }
                  />
                  <pre aria-label="Search command">{searchCommand(selected)}</pre>
                  <CopyButton
                    key={searchCommand(selected)}
                    text={searchCommand(selected)}
                    label="Copy command"
                  />
                  <p className="sm mu">
                    Run it in your project folder. It searches every tracked file, in PowerShell,
                    cmd or Bash.
                  </p>
                  <label htmlFor="grave-scan">What the search found</label>
                  <textarea
                    id="grave-scan"
                    className="in grave-text"
                    aria-label="What the search found"
                    maxLength={SCAN_MAX}
                    value={selected.scan ?? ''}
                    disabled={locked}
                    onChange={(event) =>
                      updateFeature(selected.id, {
                        scan: event.currentTarget.value,
                        scanDone: event.currentTarget.value.trim() !== '',
                      })
                    }
                  />
                  <button
                    className="bt sm"
                    type="button"
                    disabled={locked}
                    onClick={() => updateFeature(selected.id, { scan: '', scanDone: true })}
                  >
                    The search found nothing
                  </button>
                  {selected.scanDone === true && !selected.scan && (
                    <p className="sm grave-note">
                      The search found no mention. Check the names before you trust that.
                    </p>
                  )}
                  <ScanResults text={selected.scan ?? ''} />
                </section>
              )}

              {openStage === 'decide' && (
                <section className="grave-card" aria-label="Decide">
                  <h3>Decide</h3>
                  <fieldset className="grave-decisions">
                    <legend>Decision</legend>
                    {(
                      [
                        [
                          'archive',
                          'Archive',
                          'Copy its files somewhere else, then remove them from the project',
                        ],
                        ['delete', 'Delete', 'Remove it. Git history is the only copy'],
                        ['keep', 'Keep', 'It stays. Record why'],
                      ] as const
                    ).map(([value, label, detail]) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name={`decision-${selected.id}`}
                          value={value}
                          checked={selected.decision === value}
                          disabled={locked}
                          onChange={() =>
                            updateFeature(selected.id, { decision: value as RetirementChoice })
                          }
                        />
                        <span>
                          <strong>{label}</strong>
                          <span className="sm mu">{detail}</span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <label htmlFor="grave-reason">Why</label>
                  <textarea
                    id="grave-reason"
                    className="in grave-text small"
                    value={selected.reason ?? ''}
                    disabled={locked}
                    onChange={(event) =>
                      updateFeature(selected.id, { reason: event.currentTarget.value })
                    }
                  />
                  {selected.decision !== 'keep' && (
                    <>
                      <label htmlFor="grave-must">What must still work afterwards</label>
                      <textarea
                        id="grave-must"
                        className="in grave-text small"
                        value={selected.mustKeep ?? ''}
                        disabled={locked}
                        onChange={(event) =>
                          updateFeature(selected.id, { mustKeep: event.currentTarget.value })
                        }
                      />
                      <label htmlFor="grave-restore">Restore point</label>
                      <input
                        id="grave-restore"
                        className="in"
                        value={selected.restorePoint ?? ''}
                        disabled={locked}
                        onChange={(event) =>
                          updateFeature(selected.id, { restorePoint: event.currentTarget.value })
                        }
                      />
                      <pre aria-label="Restore tag command">{`git tag ${restoreTag(selected)}`}</pre>
                      <div className="r">
                        <CopyButton
                          key={restoreTag(selected)}
                          text={`git tag ${restoreTag(selected)}`}
                          label="Copy command"
                        />
                        <button
                          className="bt sm"
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            updateFeature(selected.id, { restorePoint: restoreTag(selected) })
                          }
                        >
                          Use this tag
                        </button>
                      </div>
                      {selected.decision === 'archive' && (
                        <>
                          <label htmlFor="grave-archive">Archive location</label>
                          <input
                            id="grave-archive"
                            className="in"
                            value={selected.archivePath}
                            placeholder="A folder outside the project"
                            disabled={locked}
                            onChange={(event) =>
                              updateFeature(selected.id, { archivePath: event.currentTarget.value })
                            }
                          />
                        </>
                      )}
                    </>
                  )}
                </section>
              )}

              {openStage === 'remove' && selected.decision !== 'keep' && (
                <section className="grave-card" aria-label="Remove">
                  <h3>Remove</h3>
                  <pre aria-label="Removal prompt">{retirementPrompt(selected)}</pre>
                  <CopyButton
                    key={retirementPrompt(selected)}
                    text={retirementPrompt(selected)}
                    label="Copy removal prompt"
                  />
                  <p className="sm mu">
                    Give this to your AI tool. It asks for a plan first and waits for your approval.
                  </p>
                  <div className="grave-checks">
                    {REMOVAL_CHECKS.map((check) => (
                      <label key={check.id}>
                        <input
                          type="checkbox"
                          checked={selected.checks.includes(check.id)}
                          disabled={locked}
                          onChange={() => toggleCheck(selected, check.id)}
                        />
                        {check.label}
                      </label>
                    ))}
                  </div>
                </section>
              )}

              {openStage === 'verify' && selected.decision !== 'keep' && (
                <section className="grave-card" aria-label="Verify">
                  <h3>Verify</h3>
                  <pre aria-label="Verification search command">{searchCommand(selected)}</pre>
                  <CopyButton
                    key={searchCommand(selected)}
                    text={searchCommand(selected)}
                    label="Copy command"
                  />
                  <label htmlFor="grave-final-scan">What the search finds now</label>
                  <textarea
                    id="grave-final-scan"
                    className="in grave-text"
                    aria-label="What the search finds now"
                    maxLength={SCAN_MAX}
                    value={selected.finalScan ?? ''}
                    disabled={locked}
                    onChange={(event) =>
                      updateFeature(selected.id, {
                        finalScan: event.currentTarget.value,
                        finalScanDone: event.currentTarget.value.trim() !== '',
                      })
                    }
                  />
                  <button
                    className="bt sm"
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      updateFeature(selected.id, { finalScan: '', finalScanDone: true })
                    }
                  >
                    The search found nothing
                  </button>
                  <ScanResults
                    text={selected.finalScan ?? ''}
                    kept={selected.keptFiles ?? []}
                    locked={locked}
                    onKeep={(keptFiles) => updateFeature(selected.id, { keptFiles })}
                  />
                  {verdict && (
                    <p
                      className={`grave-verdict${verdict.clean ? '' : ' left'}`}
                      role="status"
                      aria-label="Removal check"
                    >
                      {verdict.text}
                    </p>
                  )}
                  <label className="grave-check">
                    <input
                      type="checkbox"
                      checked={selected.checks.includes(VERIFY_CHECK.id)}
                      disabled={locked}
                      onChange={() => toggleCheck(selected, VERIFY_CHECK.id)}
                    />
                    {VERIFY_CHECK.label}
                  </label>
                </section>
              )}

              {openStage !== 'remove' && (
                <StillToDo stage={stages.find((stage) => stage.id === openStage)} />
              )}
              {openReady && nextStage && (
                <button
                  className="bt sm pr grave-next"
                  type="button"
                  onClick={() => setOpenStage(nextStage.id)}
                >
                  Next: {nextStage.label}
                </button>
              )}

              {(graveyardStatus(selected) === 'retired' ||
                graveyardStatus(selected) === 'kept') && (
                <section
                  className="grave-card grave-record"
                  aria-label="Record for your project notes"
                >
                  <h3>Record for your project notes</h3>
                  <pre aria-label="Retirement record">{retirementRecord(selected)}</pre>
                  <CopyButton
                    key={retirementRecord(selected)}
                    text={retirementRecord(selected)}
                    label="Copy record"
                  />
                </section>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

const StillToDo = ({ stage }: { stage: { todo: readonly string[] } | undefined }) => {
  if (!stage?.todo.length) return null;
  return (
    <section className="grave-card grave-todo" aria-label="Still to do">
      <h3>Still to do</h3>
      <ul>
        {stage.todo.map((item) => (
          <li key={item} className="sm">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
};

const CopyButton = ({ text, label }: { text: string; label: string }) => {
  const [status, setStatus] = useState('');
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
    } catch {
      setStatus('Clipboard access was denied. Select the text and copy it yourself.');
    }
  };
  return (
    <div className="r">
      <button className="bt sm" type="button" disabled={!text} onClick={() => void copy()}>
        {label}
      </button>
      <span className="sm mu" role="status" aria-label="Copy status">
        {status}
      </span>
    </div>
  );
};

/** Can be emptied while typing; a blank name is never saved and comes back on leaving. */
const NameField = ({
  name,
  disabled,
  inputRef,
  onSave,
}: {
  name: string;
  disabled: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSave: (name: string) => void;
}) => {
  const [text, setText] = useState(name);
  return (
    <input
      ref={inputRef}
      className="in grave-name"
      aria-label="Feature name"
      maxLength={FEATURE_NAME_MAX}
      value={text}
      disabled={disabled}
      onChange={(event) => {
        const value = event.currentTarget.value;
        setText(value);
        if (value.trim()) onSave(value.trim());
      }}
      onBlur={() => setText(name)}
    />
  );
};

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

/** A pasted search, by area. With `onKeep`, each file can be marked as kept on purpose. */
const ScanResults = ({
  text,
  kept = [],
  locked = false,
  onKeep,
}: {
  text: string;
  kept?: readonly string[];
  locked?: boolean;
  onKeep?: (keptFiles: string[]) => void;
}) => {
  const scan = useMemo(() => parseScan(text), [text]);
  const secret = useMemo(() => (text ? scanForSecrets(text).findings[0] : undefined), [text]);
  if (!text.trim()) return null;
  return (
    <>
      {secret && (
        <p className="grave-alert" role="alert">
          The pasted text holds what looks like a secret ({secret.label}, line {secret.line}).
          Remove that line here, and deal with the key in your project.
        </p>
      )}
      {text.length >= SCAN_MAX && (
        <p className="grave-alert" role="alert">
          The paste was cut off at {SCAN_MAX.toLocaleString()} characters, so some mentions are
          missing. Search for a more exact name.
        </p>
      )}
      {scan.mentions === 0 ? (
        <p className="grave-alert" role="alert">
          This does not look like the command’s output. Each line should read like
          src/app.ts:12:code.
        </p>
      ) : (
        <p className="grave-count sm">
          {plural(scan.mentions, 'mention')} in {plural(scan.files.length, 'file')}
        </p>
      )}
      {scan.mentions > 0 && scan.unread > 0 && (
        <p className="sm mu">
          {scan.unread === 1
            ? '1 pasted line was not a search result and was ignored.'
            : `${scan.unread} pasted lines were not search results and were ignored.`}
        </p>
      )}
      {REFERENCE_AREAS.map((area) => {
        const files = scan.files.filter((file) => file.area === area.id);
        if (!files.length) return null;
        return (
          <section className="grave-area" key={area.id} aria-label={area.label}>
            <h4>{area.label}</h4>
            <p className={area.id === 'data' ? 'grave-warning' : 'sm mu'}>{area.risk}</p>
            {files.map((file) => (
              <div className="grave-file" key={file.path}>
                <details>
                  <summary>
                    <code>{file.path}</code>{' '}
                    <span className="sm mu">{plural(file.lines.length, 'mention')}</span>
                  </summary>
                  <pre className="grave-lines">
                    {file.lines.map((line) => `${line.line}: ${line.text}`).join('\n')}
                  </pre>
                </details>
                {onKeep && (
                  <label className="grave-kept sm">
                    <input
                      type="checkbox"
                      aria-label={`Kept on purpose: ${file.path}`}
                      checked={kept.includes(file.path)}
                      disabled={locked}
                      onChange={(event) =>
                        onKeep(
                          event.currentTarget.checked
                            ? [...kept, file.path]
                            : kept.filter((path) => path !== file.path),
                        )
                      }
                    />
                    Kept on purpose
                  </label>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
};
