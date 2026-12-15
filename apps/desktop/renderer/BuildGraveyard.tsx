import {
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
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
  leftovers,
  parseScan,
  retirementPrompt,
  retirementRecord,
  restoreTag,
  searchCommand,
  type GraveyardStageId,
  type ReferenceFile,
} from './graveyard.js';
import { scanForSecrets } from './secret-scan.js';
import type { GraveyardFeature, RetirementChoice, ToolsData } from './tool-storage.js';
import './build-graveyard.css';

const copyFallback = 'Clipboard access was denied. Select the text and copy it yourself.';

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
  const [selectedId, setSelectedId] = useState<string | null>(() => data.graveyard[0]?.id ?? null);
  const [openStage, setOpenStage] = useState<GraveyardStageId>(() =>
    data.graveyard[0] ? currentStage(data.graveyard[0]) : 'find',
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const addInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  const ordered = useMemo(
    () =>
      [...data.graveyard].sort((left, right) => {
        const group = (feature: GraveyardFeature) => {
          const status = graveyardStatus(feature);
          return status === 'kept' ? 2 : status === 'retired' ? 1 : 0;
        };
        return group(left) - group(right);
      }),
    [data.graveyard],
  );
  const selected = ordered.find((feature) => feature.id === selectedId) ?? ordered[0] ?? null;
  const locked = Boolean(storageError);

  const selectFeature = (feature: GraveyardFeature) => {
    setSelectedId(feature.id);
    setOpenStage(currentStage(feature));
    setConfirmDelete(false);
    setCopyStatus('');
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
    setCopyStatus('');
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
    setCopyStatus('');
    requestAnimationFrame(() => {
      if (next) nameInput.current?.focus();
      else addInput.current?.focus();
    });
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('Copied.');
    } catch {
      setCopyStatus(copyFallback);
    }
  };

  const toggleCheck = (feature: GraveyardFeature, id: string) => {
    const checks = feature.checks.includes(id)
      ? feature.checks.filter((check) => check !== id)
      : [...feature.checks, id];
    updateFeature(feature.id, { checks });
  };

  const scanStatus = (feature: GraveyardFeature, final = false) => {
    const text = final ? (feature.finalScan ?? '') : (feature.scan ?? '');
    if (!text) return null;
    const parsed = parseScan(text);
    const secret = scanForSecrets(text).findings[0];
    return (
      <>
        {secret && (
          <p className="grave-alert" role="alert">
            The pasted text holds what looks like a secret ({secret.label}, line {secret.line}).
            Remove that line here, and deal with the key in your project.
          </p>
        )}
        {parsed.files.length === 0 && parsed.mentions === 0 && (
          <p className="grave-alert" role="alert">
            This does not look like the command's output. Each line should read like
            src/app.ts:12:code.
          </p>
        )}
        {parsed.unread > 0 && (
          <p className="sm mu">
            {parsed.unread} pasted lines were not search results and were ignored.
          </p>
        )}
        {parsed.files.length > 0 && (
          <>
            <p className="grave-count sm">
              {parsed.mentions} mentions in {parsed.files.length}{' '}
              {parsed.files.length === 1 ? 'file' : 'files'}
            </p>
            {REFERENCE_AREAS.map((area) => {
              const files = parsed.files.filter((file) => file.area === area.id);
              if (!files.length) return null;
              return (
                <section className="grave-area" key={area.id} aria-label={area.label}>
                  <h4>{area.label}</h4>
                  {area.id === 'data' && (
                    <p className="grave-warning" role="alert">
                      {area.risk}
                    </p>
                  )}
                  {area.id !== 'data' && <p className="sm mu">{area.risk}</p>}
                  {files.map((file) => (
                    <ScanFile
                      key={file.path}
                      file={file}
                      final={final}
                      feature={feature}
                      updateFeature={updateFeature}
                    />
                  ))}
                </section>
              );
            })}
          </>
        )}
      </>
    );
  };

  const stages = selected ? graveyardStages(selected) : [];
  const stageIndex = stages.findIndex((stage) => stage.id === openStage);
  const nextStage = stageIndex >= 0 ? stages[stageIndex + 1] : undefined;
  const openReady = stages.find((stage) => stage.id === openStage)?.ready ?? false;

  return (
    <div className="grave">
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
              <input
                ref={nameInput}
                className="in grave-name"
                aria-label="Feature name"
                maxLength={FEATURE_NAME_MAX}
                value={selected.name}
                disabled={locked}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value.trim()) updateFeature(selected.id, { name: value });
                }}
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
                  <button className="bt sm" type="button" onClick={() => setConfirmDelete(false)}>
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

            {openReady && nextStage && (
              <button
                className="bt sm pr grave-next"
                type="button"
                onClick={() => setOpenStage(nextStage.id)}
              >
                Next: {nextStage.label}
              </button>
            )}

            {openStage !== 'find' && (
              <StillToDo stage={stages.find((stage) => stage.id === openStage)} />
            )}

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
                      terms: event.currentTarget.value
                        .split('\n')
                        .map((term) => term.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <pre aria-label="Search command">{searchCommand(selected)}</pre>
                <div className="r">
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copy(searchCommand(selected))}
                  >
                    Copy command
                  </button>
                  <span className="sp" />
                  <span className="sm mu" role="status" aria-label="Copy status">
                    {copyStatus}
                  </span>
                </div>
                <p className="sm mu">
                  Run it in your project folder. It searches every tracked file, in PowerShell, cmd
                  or Bash.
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
                      scanDone: event.currentTarget.value.length > 0,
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
                {scanStatus(selected)}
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
                      <button
                        className="bt sm"
                        type="button"
                        onClick={() => void copy(`git tag ${restoreTag(selected)}`)}
                      >
                        Copy command
                      </button>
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
                      <span className="sp" />
                      <span className="sm mu" role="status" aria-label="Copy status">
                        {copyStatus}
                      </span>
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
                <div className="r">
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copy(retirementPrompt(selected))}
                  >
                    Copy removal prompt
                  </button>
                  <span className="sp" />
                  <span className="sm mu" role="status" aria-label="Copy status">
                    {copyStatus}
                  </span>
                </div>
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
                <div className="r">
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copy(searchCommand(selected))}
                  >
                    Copy command
                  </button>
                  <span className="sp" />
                  <span className="sm mu" role="status" aria-label="Copy status">
                    {copyStatus}
                  </span>
                </div>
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
                      finalScanDone: event.currentTarget.value.length > 0,
                    })
                  }
                />
                <button
                  className="bt sm"
                  type="button"
                  disabled={locked}
                  onClick={() => updateFeature(selected.id, { finalScan: '', finalScanDone: true })}
                >
                  The search found nothing
                </button>
                {selected.finalScanDone === true && !selected.finalScan && (
                  <p className="sm grave-note">
                    The search found no mention. Check the names before you trust that.
                  </p>
                )}
                {scanStatus(selected, true)}

                {selected.finalScanDone === true && (
                  <div className="grave-verdict" role="status" aria-label="Removal check">
                    {(() => {
                      const left = leftovers(selected);
                      const kept = selected.keptFiles ?? [];
                      if (left.length === 0 && kept.length > 0) {
                        return `Clean, apart from ${kept.length} files you kept on purpose.`;
                      }
                      if (left.length === 0) return 'Clean: nothing mentions it any more.';
                      return `${left.length} files still mention it.`;
                    })()}
                  </div>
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

            {(graveyardStatus(selected) === 'retired' || graveyardStatus(selected) === 'kept') && (
              <section
                className="grave-card grave-record"
                aria-label="Record for your project notes"
              >
                <h3>Record for your project notes</h3>
                <pre aria-label="Retirement record">{retirementRecord(selected)}</pre>
                <div className="r">
                  <button
                    className="bt sm"
                    type="button"
                    onClick={() => void copy(retirementRecord(selected))}
                  >
                    Copy record
                  </button>
                  <span className="sp" />
                  <span className="sm mu" role="status" aria-label="Copy status">
                    {copyStatus}
                  </span>
                </div>
              </section>
            )}
          </>
        )}
      </section>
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

const ScanFile = ({
  file,
  final,
  feature,
  updateFeature,
}: {
  file: ReferenceFile;
  final: boolean;
  feature: GraveyardFeature;
  updateFeature: (id: string, update: Partial<GraveyardFeature>) => void;
}) => {
  const kept = (feature.keptFiles ?? []).includes(file.path);
  return (
    <details className="grave-file">
      <summary>
        <code>{file.path}</code>
      </summary>
      <pre className="grave-lines">
        {file.lines.map((line) => `${line.line}: ${line.text}`).join('\n')}
      </pre>
      {final && (
        <label className="grave-kept">
          <input
            type="checkbox"
            checked={kept}
            onChange={(event) => {
              const keptFiles = new Set(feature.keptFiles ?? []);
              if (event.currentTarget.checked) keptFiles.add(file.path);
              else keptFiles.delete(file.path);
              updateFeature(feature.id, { keptFiles: [...keptFiles] });
            }}
          />
          Kept on purpose
        </label>
      )}
    </details>
  );
};
