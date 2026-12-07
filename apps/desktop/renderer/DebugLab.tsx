import { useEffect, useMemo, useState } from 'react';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, TIER_NAMES } from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import { parseSaved, StartOver } from './practice-console.js';
import { DEBUG_CASES, type DebugScenario } from './debug-cases.js';
import './debug-lab.css';

const LEGACY_FIELDS = ['checks', 'hypothesis', 'fixApplied', 'evidence'] as const;

interface TryRecord {
  readonly patchId: string;
  readonly passCount: number;
}

interface ProbeRecord {
  readonly line: number;
  readonly run: string;
}

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isTries = (value: unknown): value is TryRecord[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as TryRecord).patchId === 'string' &&
      isNumber((item as TryRecord).passCount),
  );
const isProbes = (value: unknown): value is ProbeRecord[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      isNumber((item as ProbeRecord).line) &&
      typeof (item as ProbeRecord).run === 'string',
  );

const hypothesisFormat = (text: string) =>
  text.includes('I think') &&
  text.includes('because') &&
  text.includes('If I') &&
  text.includes('then I expect');

const resultSummary = (
  item: (typeof DEBUG_CASES)[number],
  ran: readonly string[],
  pinned: string | undefined,
  cause: string,
  hypothesis: string,
  tries: readonly TryRecord[],
  kept: string | undefined,
  twistPass: boolean | null,
  hintsUsed: number,
): string =>
  [
    `Case: ${item.title} (${TIER_NAMES[item.tier]}).`,
    `Steps done: reproduce, isolate, hypothesize, test, fix, confirm${kept ? '' : ' (fix pending)'}.`,
    `Pinned run: ${pinned ?? 'none'}.`,
    `Chosen cause: ${cause || 'none'}.`,
    `Hypothesis: ${hypothesis || 'none'} (${hypothesis.length} chars).`,
    `Runs tried: ${ran.join(', ') || 'none'}.`,
    `Try log: ${tries.map((entry) => `${entry.patchId} (${entry.passCount} passes)`).join(', ') || 'none'}.`,
    `Kept patch: ${kept ?? 'none'}.`,
    `Twist: ${twistPass === null ? 'not landed' : twistPass ? 'pass' : 'fail'}.`,
    `Hints used: ${hintsUsed}.`,
  ].join('\n');

export const DebugLab = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(DEBUG_CASES, session)!;
  const closed = caseClosed(readCaseLog(session), item.id);
  const ran = useMemo(() => parseSaved(session?.ran, isStrings, []), [session?.ran]);
  const pinned = session?.pinned || undefined;
  const probes = useMemo(() => parseSaved(session?.probes, isProbes, []), [session?.probes]);
  const cause = session?.cause && item.causes.includes(session.cause) ? session.cause : '';
  const hypothesis = session?.hypothesis ?? '';
  const tries = useMemo(() => parseSaved(session?.tries, isTries, []), [session?.tries]);
  const kept = session?.kept || undefined;
  const hintsUsed = useMemo(() => {
    const value = parseSaved(session?.hintsUsed, isStrings, []);
    return value.length;
  }, [session?.hintsUsed]);
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const twistScenario = item.scenarios.find((scenario) => scenario.twist);
  const [step, setStep] = useState(0);
  const [probeLine, setProbeLine] = useState<number | null>(null);
  const [probeRun, setProbeRun] = useState('');
  const [hintShown, setHintShown] = useState<ReadonlySet<number>>(
    new Set(
      parseSaved(session?.hintsShown, isStrings, [])
        .map((value) => Number(value))
        .filter(Number.isFinite),
    ),
  );
  const [applied, setApplied] = useState<string | undefined>(kept);

  useEffect(() => {
    setStep(0);
    setProbeLine(null);
    setProbeRun('');
    setApplied(kept);
    setHintShown(
      new Set(
        parseSaved(session?.hintsShown, isStrings, [])
          .map((value) => Number(value))
          .filter(Number.isFinite),
      ),
    );
  }, [item.id]);

  const clearLegacy = (writing?: string) => {
    for (const field of LEGACY_FIELDS)
      if (field !== writing && session?.[field] !== undefined) onChangeField(field, '');
  };

  const save = (field: string, value: string) => {
    clearLegacy(field);
    onChangeField(field, value);
  };

  const saveState = (
    nextRan = ran,
    nextPinned = pinned,
    nextProbes = probes,
    nextCause = cause,
    nextHypothesis = hypothesis,
    nextTries = tries,
    nextKept = kept,
  ) => {
    clearLegacy();
    onChangeField('ran', JSON.stringify(nextRan));
    onChangeField('pinned', nextPinned ?? '');
    onChangeField('probes', JSON.stringify(nextProbes));
    onChangeField('cause', nextCause);
    onChangeField('hypothesis', nextHypothesis);
    onChangeField('tries', JSON.stringify(nextTries));
    onChangeField('kept', nextKept ?? '');
    const twistPass =
      twisted && twistScenario && nextKept
        ? item.outcomes.results[nextKept]?.[twistScenario.id] === twistScenario.expected
        : null;
    onChangeField(
      'result',
      resultSummary(
        item,
        nextRan,
        nextPinned,
        nextCause,
        nextHypothesis,
        nextTries,
        nextKept,
        twistPass,
        hintsUsed,
      ),
    );
  };

  const failing = (scenario: DebugScenario) =>
    item.outcomes.results.none?.[scenario.id] !== scenario.expected;
  const pinnedScenario = item.scenarios.find((scenario) => scenario.id === pinned);
  const reproductionDone = Boolean(
    pinnedScenario && ran.includes(pinnedScenario.id) && failing(pinnedScenario),
  );
  const isolateDone = probes.some((entry) => {
    const scenario = item.scenarios.find((candidate) => candidate.id === entry.run);
    return Boolean(
      scenario &&
      failing(scenario) &&
      item.outcomes.probes[scenario.id]?.[String(entry.line)] !== undefined,
    );
  });
  const hypothesisDone =
    Boolean(cause) && hypothesis.trim().length >= 40 && hypothesisFormat(hypothesis);
  const testDone = tries.length > 0;
  const twistPass =
    twisted && twistScenario && kept
      ? item.outcomes.results[kept]?.[twistScenario.id] === twistScenario.expected
      : null;
  const fixDone = Boolean(kept);
  const confirmDone = twisted && twistPass !== null;
  const done = [reproductionDone, isolateDone, hypothesisDone, testDone, fixDone, confirmDone];

  const runScenario = (scenario: DebugScenario) => {
    const nextRan = ran.includes(scenario.id) ? ran : [...ran, scenario.id];
    saveState(nextRan);
  };

  const pinScenario = (scenario: DebugScenario) => {
    if (!failing(scenario)) return;
    saveState(ran.includes(scenario.id) ? ran : [...ran, scenario.id], scenario.id);
  };

  const applyPatch = (patchId: string) => {
    if (closed) return;
    setApplied(patchId);
    const scenarios = item.scenarios.filter((scenario) => !scenario.twist || twisted);
    const passCount = scenarios.filter(
      (scenario) => item.outcomes.results[patchId]?.[scenario.id] === scenario.expected,
    ).length;
    const nextTries = [...tries, { patchId, passCount }];
    saveState(ran, pinned, probes, cause, hypothesis, nextTries, kept);
  };

  const keepFix = () => {
    if (!applied || closed) return;
    saveState(ran, pinned, probes, cause, hypothesis, tries, applied);
    onChangeField(CASE_FIELDS.twist, item.id);
    const keptTwist = item.scenarios.find((scenario) => scenario.twist);
    const keptTwistPass = keptTwist
      ? item.outcomes.results[applied]?.[keptTwist.id] === keptTwist.expected
      : null;
    onChangeField(
      'result',
      resultSummary(item, ran, pinned, cause, hypothesis, tries, applied, keptTwistPass, hintsUsed),
    );
  };

  const showHint = (stepIndex: number) => {
    if (item.tier !== 2 || hintShown.has(stepIndex)) return;
    const next = new Set(hintShown);
    next.add(stepIndex);
    setHintShown(next);
    save('hintsShown', JSON.stringify([...next].map(String)));
    save('hintsUsed', JSON.stringify([...next].map(String)));
  };

  const hintFor = (stepIndex: number) => {
    if (item.tier === 3 || !item.hints) return null;
    if ([0, 1, 2, 4].includes(stepIndex))
      return item.hints[
        (['reproduce', 'isolate', 'hypothesize', 'fix'] as const)[[0, 1, 2, 4].indexOf(stepIndex)]!
      ];
    return null;
  };

  const steps = ['Reproduce', 'Isolate', 'Hypothesize', 'Test', 'Fix', 'Confirm'];
  const visibleRuns = item.scenarios.filter((scenario) => !scenario.twist || twisted);
  const activeHint = hintFor(step);

  return (
    <section className="pn lab-fill debug-lab" aria-label="Debug Lab">
      <div className="debug-lab-layout">
        <main className="debug-work">
          <div className="debug-head">
            <div>
              <span className="tag ac">{TIER_NAMES[item.tier]}</span>
              <strong>{item.title}</strong>
            </div>
            {twisted && (
              <span className="tag er" role="alert">
                Twist landed
              </span>
            )}
          </div>

          {step === 0 && (
            <div className="debug-step">
              <p className="debug-report">
                <strong>{item.report.from}</strong>
                <span>{item.report.says}</span>
              </p>
              <div className="debug-code" aria-label="Code">
                {item.code.map((line, index) => (
                  <div className="debug-code-line" key={index}>
                    <span className="debug-line-no">{index + 1}</span>
                    <code>{line}</code>
                  </div>
                ))}
              </div>
              <div className="debug-runs">
                {visibleRuns.map((scenario) => {
                  const actual = item.outcomes.results.none?.[scenario.id];
                  const hasRun = ran.includes(scenario.id);
                  return (
                    <div className="debug-run" key={scenario.id}>
                      <div>
                        <strong>{scenario.label}</strong>
                        <code>{scenario.call}</code>
                      </div>
                      {hasRun && (
                        <span className={`tag ${actual === scenario.expected ? 'ok' : 'er'}`}>
                          {actual === scenario.expected ? 'Pass' : 'Fail'} · {actual}
                        </span>
                      )}
                      <button type="button" className="bt sm" onClick={() => runScenario(scenario)}>
                        Run
                      </button>
                      {hasRun && (
                        <button
                          type="button"
                          className="bt sm pr"
                          disabled={!failing(scenario) || closed}
                          onClick={() => pinScenario(scenario)}
                        >
                          Pin reproduction
                        </button>
                      )}
                      {pinned === scenario.id && (
                        <span className="tag ac">Reproduction pinned</span>
                      )}
                      {hasRun && actual === scenario.expected && (
                        <span className="sm mu">This run passes — it does not show the bug</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="debug-step">
              <div className="debug-code" aria-label="Probed code">
                {item.code.map((line, index) => {
                  const lineNumber = index + 1;
                  const probe = item.probes.find((candidate) => candidate.line === lineNumber);
                  return (
                    <div className="debug-code-line" key={index}>
                      <span className="debug-line-no">{lineNumber}</span>
                      {probe ? (
                        <button
                          type="button"
                          className={`debug-probe-line${probeLine === lineNumber ? ' active' : ''}`}
                          onClick={() => setProbeLine(lineNumber)}
                        >
                          <span aria-label={`Probe line ${lineNumber}`} className="debug-probe-dot">
                            •
                          </span>
                          <code>{line}</code>
                        </button>
                      ) : (
                        <code>{line}</code>
                      )}
                    </div>
                  );
                })}
              </div>
              {probeLine && (
                <div>
                  <label className="lbl" htmlFor="debug-probe-run">
                    Run to watch
                  </label>
                  <select
                    id="debug-probe-run"
                    className="in"
                    value={probeRun}
                    onChange={(event) => {
                      setProbeRun(event.target.value);
                      if (event.target.value) {
                        const next = [
                          ...probes.filter(
                            (entry) => entry.line !== probeLine || entry.run !== event.target.value,
                          ),
                          { line: probeLine, run: event.target.value },
                        ];
                        saveState(ran, pinned, next);
                      }
                    }}
                  >
                    <option value="">Choose a run</option>
                    {item.scenarios
                      .filter((scenario) => !scenario.twist)
                      .map((scenario) => (
                        <option key={scenario.id} value={scenario.id}>
                          {scenario.label}
                        </option>
                      ))}
                  </select>
                  {probeRun &&
                    (() => {
                      const snapshots = item.outcomes.probes[probeRun]?.[String(probeLine)];
                      const probe = item.probes.find((candidate) => candidate.line === probeLine);
                      if (!snapshots) return <p className="msg er">line {probeLine} never ran</p>;
                      return (
                        <table className="tbl debug-probe-table">
                          <thead>
                            <tr>
                              {probe?.watch.map((name) => (
                                <th key={name}>{name}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {snapshots.map((snapshot, index) => (
                              <tr key={index}>
                                {probe?.watch.map((name) => (
                                  <td key={name}>{snapshot[name] ?? '—'}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    })()}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="debug-step">
              <span className="lbl">Choose one cause</span>
              <div className="debug-causes">
                {item.causes.map((candidate) => (
                  <button
                    type="button"
                    key={candidate}
                    className={`bt${cause === candidate ? ' pr' : ''}`}
                    aria-pressed={cause === candidate}
                    onClick={() => saveState(ran, pinned, probes, candidate, hypothesis)}
                  >
                    {candidate}
                  </button>
                ))}
              </div>
              <label className="lbl" htmlFor="debug-hypothesis">
                Hypothesis
              </label>
              <textarea
                id="debug-hypothesis"
                className="in"
                rows={4}
                value={hypothesis}
                onChange={(event) => saveState(ran, pinned, probes, cause, event.target.value)}
                placeholder="I think … because … If I … then I expect …"
              />
              <p className={`sm ${hypothesisDone ? 'ok' : 'mu'}`}>
                {hypothesisDone
                  ? 'Hypothesis complete.'
                  : 'At least 40 characters using the four-part format.'}
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="debug-step">
              <div className="debug-patches">
                {item.patches.map((patch) => (
                  <div className="debug-patch" key={patch.id}>
                    <div className="debug-patch-head">
                      <strong>Patch: {patch.id}</strong>
                      {patch.ai && <span className="tag ac">Suggested by the AI assistant</span>}
                    </div>
                    {Object.entries(patch.lines).map(([lineText, newText]) => {
                      const line = Number(lineText);
                      const oldText = item.code[line - 1] ?? '';
                      return (
                        <div className="debug-diff" key={line}>
                          <code className="del">- {oldText}</code>
                          <code className={newText ? 'add' : 'del'}>
                            {newText ? `+ ${newText}` : '+ (line deleted)'}
                          </code>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      className={`bt sm ${applied === patch.id ? 'pr' : ''}`}
                      onClick={() => applyPatch(patch.id)}
                    >
                      {applied === patch.id ? 'Applied' : 'Apply patch'}
                    </button>
                  </div>
                ))}
              </div>
              {applied && (
                <div>
                  <span className="lbl">Before / after</span>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Run</th>
                        <th>Before</th>
                        <th>After</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.scenarios
                        .filter((scenario) => !scenario.twist || twisted)
                        .map((scenario) => {
                          const before = item.outcomes.results.none?.[scenario.id];
                          const after = item.outcomes.results[applied]?.[scenario.id];
                          return (
                            <tr key={scenario.id}>
                              <td>{scenario.label}</td>
                              <td className={before === scenario.expected ? 'ok' : 'er'}>
                                {before}
                              </td>
                              <td className={after === scenario.expected ? 'ok' : 'er'}>{after}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="debug-step">
              {applied ? (
                <>
                  <p>
                    Currently applied: <strong>{applied}</strong>
                  </p>
                  <button type="button" className="bt pr" disabled={closed} onClick={keepFix}>
                    Keep this fix
                  </button>
                </>
              ) : (
                <p className="msg er">Apply and test one patch before keeping a fix.</p>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="debug-step">
              {closed ? (
                <div className="debug-debrief">
                  <h3>Debrief</h3>
                  <p>
                    <strong>Cause:</strong> {item.cause}
                  </p>
                  <p>
                    <strong>Right patches:</strong> {item.fixes.join(', ')}
                  </p>
                </div>
              ) : (
                <>
                  {twisted && (
                    <p className="debug-twist">
                      <strong>Twist:</strong> {item.twist}
                    </p>
                  )}
                  {pinned && (
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Regression run</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRuns
                          .filter(
                            (scenario) =>
                              scenario.id === pinned ||
                              (scenario.id !== pinned &&
                                ['reset', 'once', 'after-reset'].includes(scenario.id)),
                          )
                          .map((scenario) => {
                            const result = kept
                              ? item.outcomes.results[kept]?.[scenario.id]
                              : item.outcomes.results.none?.[scenario.id];
                            return (
                              <tr key={scenario.id}>
                                <td>{scenario.label}</td>
                                <td className={result === scenario.expected ? 'ok' : 'er'}>
                                  {result ?? 'not run'} ·{' '}
                                  {result === scenario.expected ? 'pass' : 'fail'}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  )}
                  {twisted && twistScenario && kept && (
                    <p className={`msg ${twistPass ? 'ok' : 'er'}`}>
                      Twist run: {twistScenario.label} — {twistPass ? 'pass' : 'fail'} ·{' '}
                      {item.outcomes.results[kept]?.[twistScenario.id]}
                    </p>
                  )}
                  {twisted && twistPass === false && (
                    <button type="button" className="bt pr" onClick={() => setStep(3)}>
                      Go back to Test
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>

      <LabSide>
        <aside className="debug-side" aria-label="Debug Lab steps">
          <div className="debug-side-card">
            <div className="debug-side-head">
              <span className="lbl">Case steps</span>
              <span className="tag">{done.filter(Boolean).length} / 6</span>
            </div>
            <ol className="debug-steps">
              {steps.map((name, index) => (
                <li key={name} className={done[index] ? 'done' : index === step ? 'open' : ''}>
                  <button
                    type="button"
                    disabled={
                      (index === 3 && !hypothesisDone) ||
                      (index === 4 && !testDone) ||
                      (index === 5 && !fixDone)
                    }
                    onClick={() => setStep(index)}
                  >
                    <span>{done[index] ? '✓' : index + 1}</span>
                    <strong>{name}</strong>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          {item.tier !== 3 && activeHint && (
            <div className="debug-side-card">
              {item.tier === 1 ? (
                <p className="debug-hint">{activeHint}</p>
              ) : hintShown.has(step) ? (
                <p className="debug-hint">{activeHint}</p>
              ) : (
                <button type="button" className="bt sm" onClick={() => showHint(step)}>
                  Hint
                </button>
              )}
            </div>
          )}
          {tries.length > 0 && (
            <div className="debug-side-card">
              <span className="lbl">Try log</span>
              <ol className="debug-tries">
                {tries.map((entry, index) => (
                  <li key={`${entry.patchId}-${index}`}>
                    {index + 1}. {entry.patchId} — {entry.passCount} passes
                  </li>
                ))}
              </ol>
            </div>
          )}
          <StartOver
            what="this case"
            onConfirm={() => {
              for (const field of [
                'ran',
                'pinned',
                'probes',
                'cause',
                'hypothesis',
                'tries',
                'kept',
                'hintsShown',
                'hintsUsed',
                'result',
              ])
                onChangeField(field, '');
              onChangeField(CASE_FIELDS.twist, '');
              setApplied(undefined);
              setStep(0);
            }}
          />
        </aside>
      </LabSide>
    </section>
  );
};
