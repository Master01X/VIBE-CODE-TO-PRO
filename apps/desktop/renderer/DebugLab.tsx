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

const hypothesisFormat = (text: string): readonly string[] => {
  const normal = text.toLowerCase();
  return [
    !/\bi\s*think\b/.test(normal) ? 'I think' : '',
    !/\bbecause\b/.test(normal) ? 'because' : '',
    !/\bif\s+i\b/.test(normal) ? 'If I' : '',
    !/\bthen\s+i\s+expect\b/.test(normal) ? 'then I expect' : '',
  ].filter(Boolean);
};

const STEP_NAMES = ['reproduce', 'isolate', 'hypothesize', 'test', 'fix', 'confirm'] as const;

export const resultSummary = (
  item: (typeof DEBUG_CASES)[number],
  ran: readonly string[],
  pinned: string | undefined,
  cause: string,
  theory: string,
  tries: readonly TryRecord[],
  kept: string | undefined,
  twistPass: boolean | null,
  hintsUsed: number,
  done: readonly boolean[] = [false, false, false, false, false, false],
): string =>
  [
    `Case: ${item.title} (${TIER_NAMES[item.tier]}).`,
    `Steps done: ${
      STEP_NAMES.filter((_, index) => done[index]).join(', ') || 'none'
    } (${done.filter(Boolean).length} of 6).`,
    `Pinned run: ${pinned ?? 'none'}.`,
    `Chosen cause: ${cause || 'none'}.`,
    `Hypothesis: ${theory || 'none'} (${theory.length} chars).`,
    `Runs tried: ${ran.join(', ') || 'none'}.`,
    `Try log: ${
      tries
        .map((entry) => {
          const failed = item.scenarios
            .filter(
              (scenario) =>
                item.outcomes.results[entry.patchId]?.[scenario.id] !== scenario.expected,
            )
            .map((scenario) => scenario.id);
          return `${entry.patchId} (${entry.passCount} passes; fails ${failed.join(', ') || 'none'})`;
        })
        .join(', ') || 'none'
    }.`,
    `Kept patch: ${kept ?? 'none'}.`,
    kept
      ? `Kept patch passes all runs: ${
          item.scenarios.every(
            (scenario) => item.outcomes.results[kept]?.[scenario.id] === scenario.expected,
          )
            ? 'yes'
            : 'no'
        }.`
      : 'Kept patch passes all runs: not kept.',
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
  const theory = session?.theory ?? '';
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
  const [pinRefused, setPinRefused] = useState<string | null>(null);
  const [hintShown, setHintShown] = useState<ReadonlySet<number>>(
    new Set(
      parseSaved(session?.hintsShown, isStrings, [])
        .map((value) => Number(value))
        .filter(Number.isFinite),
    ),
  );
  const [applied, setApplied] = useState<string | undefined>(kept);

  useEffect(() => {
    for (const field of LEGACY_FIELDS) if (session?.[field] !== undefined) onChangeField(field, '');
    setStep(0);
    setProbeLine(null);
    setProbeRun(pinned ?? '');
    setPinRefused(null);
    setApplied(kept);
    setHintShown(
      new Set(
        parseSaved(session?.hintsShown, isStrings, [])
          .map((value) => Number(value))
          .filter(Number.isFinite),
      ),
    );
  }, [item.id]);

  useEffect(() => {
    if (step === 1 && pinned && probeRun === '') setProbeRun(pinned);
  }, [step, pinned, probeRun]);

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
    nextTheory = theory,
    nextTries = tries,
    nextKept = kept,
    nextDone: readonly boolean[] = [false, false, false, false, false, false],
  ) => {
    clearLegacy();
    onChangeField('ran', JSON.stringify(nextRan));
    onChangeField('pinned', nextPinned ?? '');
    onChangeField('probes', JSON.stringify(nextProbes));
    onChangeField('cause', nextCause);
    onChangeField('theory', nextTheory);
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
        nextTheory,
        nextTries,
        nextKept,
        twistPass,
        hintsUsed,
        nextDone,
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
  const theoryDone =
    Boolean(cause) && theory.trim().length >= 40 && hypothesisFormat(theory).length === 0;
  const testDone = tries.length > 0;
  const twistPass =
    twisted && twistScenario && kept
      ? item.outcomes.results[kept]?.[twistScenario.id] === twistScenario.expected
      : null;
  const fixDone = Boolean(kept);
  const visibleRuns = item.scenarios.filter((scenario) => !scenario.twist || twisted);
  const confirmDone =
    Boolean(kept) &&
    visibleRuns.every((scenario) => {
      const keptResult = kept ? item.outcomes.results[kept]?.[scenario.id] : undefined;
      return keptResult === scenario.expected;
    });
  const done = [reproductionDone, isolateDone, theoryDone, testDone, fixDone, confirmDone];

  const runScenario = (scenario: DebugScenario) => {
    const nextRan = ran.includes(scenario.id) ? ran : [...ran, scenario.id];
    saveState(nextRan, pinned, probes, cause, theory, tries, kept, done);
  };

  const pinScenario = (scenario: DebugScenario) => {
    if (!failing(scenario)) {
      setPinRefused(scenario.id);
      return;
    }
    setPinRefused(null);
    setProbeRun(scenario.id);
    const nextDone = [...done];
    nextDone[0] = true;
    saveState(
      ran.includes(scenario.id) ? ran : [...ran, scenario.id],
      scenario.id,
      probes,
      cause,
      theory,
      tries,
      kept,
      nextDone,
    );
  };

  const applyPatch = (patchId: string) => {
    if (closed) return;
    setApplied(patchId);
    const scenarios = item.scenarios.filter((scenario) => !scenario.twist || twisted);
    const passCount = scenarios.filter(
      (scenario) => item.outcomes.results[patchId]?.[scenario.id] === scenario.expected,
    ).length;
    const nextTries = [...tries, { patchId, passCount }];
    saveState(ran, pinned, probes, cause, theory, nextTries, kept, done);
  };

  const keepFix = () => {
    if (!applied || closed) return;
    clearLegacy();
    onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('ran', JSON.stringify(ran));
    onChangeField('pinned', pinned ?? '');
    onChangeField('probes', JSON.stringify(probes));
    onChangeField('cause', cause);
    onChangeField('theory', theory);
    onChangeField('tries', JSON.stringify(tries));
    onChangeField('kept', applied);
    const keptTwist = item.scenarios.find((scenario) => scenario.twist);
    const keptTwistPass = keptTwist
      ? item.outcomes.results[applied]?.[keptTwist.id] === keptTwist.expected
      : null;
    onChangeField(
      'result',
      resultSummary(item, ran, pinned, cause, theory, tries, applied, keptTwistPass, hintsUsed, [
        reproductionDone,
        isolateDone,
        theoryDone,
        testDone,
        true,
        item.scenarios
          .filter((scenario) => !scenario.twist || scenario.twist)
          .every((scenario) => item.outcomes.results[applied]?.[scenario.id] === scenario.expected),
      ]),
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
            {twisted && <span className="tag er">Twist landed</span>}
          </div>
          {twisted && (
            <p className="debug-twist" role="alert">
              <strong>Twist:</strong> {item.twist}
            </p>
          )}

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
                          disabled={closed}
                          onClick={() => pinScenario(scenario)}
                        >
                          Pin reproduction
                        </button>
                      )}
                      {pinned === scenario.id && (
                        <span className="tag ac">Reproduction pinned</span>
                      )}
                      {pinRefused === scenario.id && (
                        <span className="sm mu">This run passes — it does not show the bug</span>
                      )}
                    </div>
                  );
                })}
              </div>
              {reproductionDone && (
                <button type="button" className="bt pr debug-next" onClick={() => setStep(1)}>
                  Next: Isolate
                </button>
              )}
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
                        saveState(ran, pinned, next, cause, theory, tries, kept, done);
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
              {isolateDone && (
                <button type="button" className="bt pr debug-next" onClick={() => setStep(2)}>
                  Next: Hypothesize
                </button>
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
                    onClick={() =>
                      saveState(ran, pinned, probes, candidate, theory, tries, kept, done)
                    }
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
                value={theory}
                onChange={(event) =>
                  saveState(ran, pinned, probes, cause, event.target.value, tries, kept, done)
                }
                placeholder="I think … because … If I … then I expect …"
              />
              <p className={`sm ${theoryDone ? 'ok' : 'mu'}`}>
                {theoryDone
                  ? 'Hypothesis complete.'
                  : hypothesisFormat(theory).length
                    ? `Missing: ${hypothesisFormat(theory).join(', ')}`
                    : 'The hypothesis must be at least 40 characters.'}
              </p>
              {theoryDone && (
                <button type="button" className="bt pr debug-next" onClick={() => setStep(3)}>
                  Next: Test
                </button>
              )}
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
              {testDone && (
                <button type="button" className="bt pr debug-next" onClick={() => setStep(4)}>
                  Next: Fix
                </button>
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
                  <p className="msg">
                    This patch passes{' '}
                    <strong>
                      {
                        visibleRuns.filter(
                          (scenario) =>
                            item.outcomes.results[applied]?.[scenario.id] === scenario.expected,
                        ).length
                      }{' '}
                      of {visibleRuns.length}
                    </strong>{' '}
                    visible runs.
                  </p>
                  <button type="button" className="bt pr" disabled={closed} onClick={keepFix}>
                    Keep this fix
                  </button>
                  {fixDone && (
                    <button type="button" className="bt pr debug-next" onClick={() => setStep(5)}>
                      Next: Confirm
                    </button>
                  )}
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
                  <div className="debug-code" aria-label="Cause code">
                    {item.code.map((line, index) => (
                      <div
                        className={`debug-code-line${index + 1 === item.bugLine ? ' bug-line' : ''}`}
                        key={index}
                      >
                        <span className="debug-line-no">{index + 1}</span>
                        <code>{line}</code>
                      </div>
                    ))}
                  </div>
                  <div className="debug-debrief-tries">
                    {tries.map((entry) => {
                      const patch = item.patches.find(
                        (candidate) => candidate.id === entry.patchId,
                      );
                      const failed = item.scenarios
                        .filter(
                          (scenario) =>
                            item.outcomes.results[entry.patchId]?.[scenario.id] !==
                            scenario.expected,
                        )
                        .map((scenario) => scenario.id);
                      const trap = item.traps.find((note) => note.includes(entry.patchId));
                      const diff = patch
                        ? Object.entries(patch.lines)
                            .map(([line, text]) => {
                              const lineNumber = Number(line);
                              return `line ${lineNumber}: ${item.code[lineNumber - 1]} → ${text || '(deleted)'}`;
                            })
                            .join('; ')
                        : '';
                      return (
                        <div className="debug-debrief-try" key={entry.patchId}>
                          <strong>{entry.patchId}</strong>
                          <code>{diff}</code>
                          <span>Fails: {failed.join(', ') || 'no runs'}</span>
                          {trap && <span>{trap}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {pinned && (
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Regression run</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...visibleRuns]
                          .sort(
                            (first, second) =>
                              Number(second.id === pinned) - Number(first.id === pinned),
                          )
                          .map((scenario) => {
                            const result = kept
                              ? item.outcomes.results[kept]?.[scenario.id]
                              : item.outcomes.results.none?.[scenario.id];
                            return (
                              <tr key={scenario.id}>
                                <td>
                                  {scenario.label}
                                  {scenario.id === pinned && (
                                    <span className="tag ac"> your reproduction</span>
                                  )}
                                </td>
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
                      (index === 1 && !reproductionDone) ||
                      (index === 2 && !isolateDone) ||
                      (index === 3 && !theoryDone) ||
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
                'theory',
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
