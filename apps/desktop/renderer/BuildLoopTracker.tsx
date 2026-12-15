import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { ReadingNote } from './ReadingNote.js';
import { StartOver } from './practice-console.js';
import {
  BUILD_LOOP_CASES,
  BUILD_LOOP_OWN_FIELDS,
  PLAN_VERDICTS,
  EVIDENCE_VERDICTS,
  LOOP_MOVES,
  type EvidenceVerdict,
  type PlanVerdict,
  type BuildLoopCase,
} from './build-loop-cases.js';
import {
  LOOP_STEPS,
  buildLoopFlow,
  buildLoopResult,
  canFinishLoop,
  completedSteps,
  finishLoop,
  loopField,
  pastLoops,
} from './build-loop-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './build-loop-tracker.css';

const readObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === 'string'))
      : {};
  } catch {
    return {};
  }
};

export interface BuildLoopPracticeProgress {
  readonly planRight: boolean;
  readonly planCount: number;
  readonly evidenceRight: boolean;
  readonly evidenceCount: number;
  readonly evidenceTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const buildLoopPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: BuildLoopCase = BUILD_LOOP_CASES[0]!,
): BuildLoopPracticeProgress => {
  const plan = readObject(next.practicePlan);
  const evidence = readObject(next.practiceEvidence);
  const planCount = item.plan.filter((row) => plan[row.id] === row.verdict).length;
  const planRight =
    next.practicePlanChecked === 'true' && item.plan.every((row) => plan[row.id] === row.verdict);
  const evidenceCount =
    item.evidence.filter((row) => evidence[row.id] === row.verdict).length +
    (next.practiceMove === item.move ? 1 : 0);
  const evidenceRight =
    planRight &&
    next.practiceEvidenceChecked === 'true' &&
    item.evidence.every((row) => evidence[row.id] === row.verdict) &&
    next.practiceMove === item.move;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    evidenceRight &&
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  let hintsUsed = 0;
  try {
    const parsed: unknown = JSON.parse(next.practiceHints ?? '[]');
    if (Array.isArray(parsed))
      hintsUsed = parsed.filter((value): value is string => typeof value === 'string').length;
  } catch {
    // Damaged hint data counts as no hints used.
  }
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Plan: ${planCount}/${item.plan.length}${planRight ? ' (right)' : ''}`,
    `Evidence: ${evidenceCount}/${item.evidence.length + 1}${evidenceRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    planRight,
    planCount,
    evidenceRight,
    evidenceCount,
    evidenceTotal: item.evidence.length + 1,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface BuildLoopTrackerProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const BuildLoopTracker = ({
  projectName,
  session,
  onChangeField,
}: BuildLoopTrackerProps) => {
  const slots = useLabSlots();
  const lab = { keepFields: BUILD_LOOP_OWN_FIELDS };
  const mode = labModeOf(lab, session) ?? 'own';
  const [active, setActive] = useState<string>(LOOP_STEPS[0]!.id);
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    BUILD_LOOP_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    BUILD_LOOP_CASES[0]!;
  const planChoices = readObject(session?.practicePlan);
  const evidenceChoices = readObject(session?.practiceEvidence);
  const hints = (() => {
    try {
      const parsed: unknown = JSON.parse(session?.practiceHints ?? '[]');
      return Array.isArray(parsed)
        ? parsed.filter((value): value is string => typeof value === 'string')
        : [];
    } catch {
      return [];
    }
  })();
  const progress = buildLoopPracticeProgress(session ?? {}, item);
  const planChecked = session?.practicePlanChecked === 'true';
  const evidenceChecked = session?.practiceEvidenceChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const planRevealed = planChecked && stepRevealed(session, 'plan');
  const evidenceRevealed = evidenceChecked && stepRevealed(session, 'evidence');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', buildLoopPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="build-loop-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="build-loop-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const clearTwistAndChoice = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const choosePlan = (id: string, verdict: PlanVerdict) =>
    clearTwistAndChoice({
      practicePlan: JSON.stringify({ ...planChoices, [id]: verdict }),
      practicePlanChecked: '',
    });
  const checkPlan = () =>
    savePractice({
      practicePlanChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'plan'),
    });
  const chooseEvidence = (id: string, verdict: EvidenceVerdict) =>
    clearTwistAndChoice({
      practiceEvidence: JSON.stringify({ ...evidenceChoices, [id]: verdict }),
      practiceEvidenceChecked: '',
    });
  const chooseMove = (move: string) =>
    clearTwistAndChoice({ practiceMove: move, practiceEvidenceChecked: '' });
  const checkEvidence = () => {
    const right =
      progress.planRight &&
      item.evidence.every((row) => evidenceChoices[row.id] === row.verdict) &&
      session?.practiceMove === item.move;
    savePractice({
      practiceEvidenceChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'evidence'),
      ...(right ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'twist'),
    });

  const practiceSide = (
    <aside className="build-loop-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.planRight ? 'Plan adjusted' : 'Plan not adjusted yet'}</p>
        {progress.planRight && (
          <p>{progress.evidenceRight ? 'Evidence judged' : 'Evidence not judged yet'}</p>
        )}
        {session?.labTwist === item.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <StartOver
          what="this practice"
          onConfirm={() => {
            for (const field of [
              'practicePlan',
              'practicePlanChecked',
              'practiceEvidence',
              'practiceEvidenceChecked',
              'practiceMove',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceResult',
              'practiceStepTries',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
          }}
        />
      </div>
    </aside>
  );

  const evidenceDetail = (row: (typeof item.evidence)[number]) => (
    <pre className="build-loop-evidence-pre">
      {row.detail.map((line, index) => {
        const className =
          line.startsWith('+') && !line.startsWith('+++')
            ? 'build-loop-added'
            : line.startsWith('-') && !line.startsWith('---')
              ? 'build-loop-removed'
              : line.startsWith('@@') || line.startsWith('diff --git')
                ? 'build-loop-muted'
                : line.startsWith('$ ')
                  ? 'build-loop-command'
                  : '';
        return (
          <span className={className} key={`${line}-${index}`}>
            {line}
            {index < row.detail.length - 1 ? '\n' : ''}
          </span>
        );
      })}
    </pre>
  );

  const practice = (
    <div className={`build-loop-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="build-loop-practice-main">
        {progress.closed ? (
          <section className="build-loop-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.plan.map((row) => {
              const learner = PLAN_VERDICTS.find((verdict) => verdict.id === planChoices[row.id]);
              const right = PLAN_VERDICTS.find((verdict) => verdict.id === row.verdict);
              return (
                <article className="build-loop-debrief-row" key={row.id}>
                  <p>
                    <strong>{row.text}</strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            {item.evidence.map((row) => {
              const learner = EVIDENCE_VERDICTS.find(
                (verdict) => verdict.id === evidenceChoices[row.id],
              );
              const right = EVIDENCE_VERDICTS.find((verdict) => verdict.id === row.verdict);
              return (
                <article className="build-loop-debrief-row" key={row.id}>
                  <p>
                    <strong>{row.text}</strong>
                  </p>
                  {evidenceDetail(row)}
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="build-loop-debrief-row">
              <p>
                <strong>Your next move:</strong>{' '}
                {LOOP_MOVES.find((move) => move.id === session?.practiceMove)?.label ??
                  'Not chosen'}
              </p>
              <p>{item.moveWhy}</p>
            </article>
            <article className="build-loop-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="build-loop-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Slice: {item.slice}</strong>
              </p>
              <div>
                <strong>Acceptance checks</strong>
                <ul>
                  {item.acceptance.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>Out of scope</strong>
                <ul>
                  {item.outOfScope.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="build-loop-plan" aria-label="Approve or adjust the plan">
              <h3>1. Approve or adjust the plan</h3>
              {hint('plan')}
              {item.plan.map((row) => {
                const learner = planChoices[row.id];
                const rowRight = planChecked && learner === row.verdict;
                const rowWrong = planChecked && learner !== row.verdict;
                const revealRow = rowRight || planRevealed;
                return (
                  <article className="build-loop-plan-row" key={row.id} aria-label={row.text}>
                    <strong>{row.text}</strong>
                    {hint(row.id)}
                    <div
                      className="build-loop-verdict-buttons"
                      role="group"
                      aria-label={`Verdict for ${row.text}`}
                    >
                      {PLAN_VERDICTS.map((verdict) => (
                        <button
                          type="button"
                          className={`bt sm${learner === verdict.id ? ' pr' : ''}`}
                          title={verdict.meaning}
                          aria-pressed={learner === verdict.id}
                          key={verdict.id}
                          onClick={() => choosePlan(row.id, verdict.id)}
                        >
                          {verdict.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="build-loop-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="build-loop-practice-reason">
                        <strong>
                          {PLAN_VERDICTS.find((verdict) => verdict.id === row.verdict)?.label}
                        </strong>
                        . {row.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.planRight ? (
                <span className="build-loop-verdict ok">✓ Plan adjusted</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkPlan}>
                  Check plan
                </button>
              )}
            </section>

            {progress.planRight && (
              <section className="build-loop-evidence" aria-label="Judge the evidence">
                <h3>2. Judge the evidence</h3>
                <ReadingNote commands />
                {hint('evidence')}
                {item.evidence.map((row) => {
                  const learner = evidenceChoices[row.id];
                  const rowRight = evidenceChecked && learner === row.verdict;
                  const rowWrong = evidenceChecked && learner !== row.verdict;
                  const revealRow = rowRight || evidenceRevealed;
                  return (
                    <article className="build-loop-evidence-row" key={row.id} aria-label={row.text}>
                      <strong>
                        {row.kind === 'run' ? 'Run' : 'Diff'}: {row.text}
                      </strong>
                      {evidenceDetail(row)}
                      {hint(row.id)}
                      <div
                        className="build-loop-verdict-buttons"
                        role="group"
                        aria-label={`Evidence verdict for ${row.text}`}
                      >
                        {EVIDENCE_VERDICTS.map((verdict) => (
                          <button
                            type="button"
                            className={`bt sm${learner === verdict.id ? ' pr' : ''}`}
                            title={verdict.meaning}
                            aria-pressed={learner === verdict.id}
                            key={verdict.id}
                            onClick={() => chooseEvidence(row.id, verdict.id)}
                          >
                            {verdict.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="build-loop-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="build-loop-practice-reason">
                          <strong>
                            {EVIDENCE_VERDICTS.find((verdict) => verdict.id === row.verdict)?.label}
                          </strong>
                          . {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                <fieldset className="build-loop-move">
                  <legend>Your next move</legend>
                  {hint('move')}
                  {LOOP_MOVES.map((move) => (
                    <label className="build-loop-radio" key={move.id}>
                      <input
                        type="radio"
                        name="practiceMove"
                        checked={session?.practiceMove === move.id}
                        onChange={() => chooseMove(move.id)}
                      />
                      <span>
                        <strong>{move.label}</strong> — {move.meaning}
                      </span>
                    </label>
                  ))}
                </fieldset>
                {evidenceChecked &&
                  !progress.evidenceRight &&
                  session?.practiceMove !== item.move && (
                    <p className="build-loop-verdict wrong">Look again at your move</p>
                  )}
                {(progress.evidenceRight || evidenceRevealed) && (
                  <p className="build-loop-practice-reason">
                    <strong>{LOOP_MOVES.find((move) => move.id === item.move)?.label}</strong>.{' '}
                    {item.moveWhy}
                  </p>
                )}
                {progress.evidenceRight ? (
                  <span className="build-loop-verdict ok">✓ Evidence judged</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkEvidence}>
                    Check evidence
                  </button>
                )}
              </section>
            )}

            {progress.evidenceRight && (
              <section className="build-loop-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <div
                  className="build-loop-twist-options"
                  role="radiogroup"
                  aria-label="Twist ruling"
                >
                  {item.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session?.practiceTwist === String(index)}
                      className={`bt${session?.practiceTwist === String(index) ? ' pr' : ''}`}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {twistChecked && (twistRevealed || progress.twistRight) && (
                  <p className="build-loop-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="build-loop-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="build-loop-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const flow = buildLoopFlow(session ?? {});
  const done = completedSteps(session ?? {});
  const past = pastLoops(session ?? {});
  const activeIndex = Math.max(
    0,
    LOOP_STEPS.findIndex((step) => step.id === active),
  );
  const activeStep = LOOP_STEPS[activeIndex]!;
  const field = loopField(activeIndex);
  const saveOwnField = (value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', buildLoopResult(next));
  };
  const toggleStep = (checked: boolean) => {
    const next = checked
      ? [...done, activeIndex].sort((a, b) => a - b)
      : done.filter((index) => index !== activeIndex);
    const patch = { ...(session ?? {}), completed: JSON.stringify(next) };
    onChangeField('completed', JSON.stringify(next));
    onChangeField('result', buildLoopResult(patch));
  };
  const finish = () => {
    const patch = finishLoop(session ?? {});
    if (!patch) return;
    for (const [fieldName, value] of Object.entries(patch)) onChangeField(fieldName, value);
    setActive(LOOP_STEPS[0]!.id);
  };
  const earlier = past[past.length - 1];
  const plannedNext = earlier?.fields.note?.trim().split('\n')[0];
  const editor = (
    <>
      <textarea
        aria-label={`${activeStep.label} notes`}
        className="in own-flow-area"
        placeholder={activeStep.help}
        value={session?.[field] ?? ''}
        onChange={(event) => saveOwnField(event.currentTarget.value)}
      />
      <label className="build-loop-done-check">
        <input
          type="checkbox"
          checked={done.includes(activeIndex)}
          onChange={(event) => toggleStep(event.currentTarget.checked)}
        />
        I have done this step
      </label>
      {activeStep.id === 'slice' && plannedNext && (
        <p className="sm mu">Planned next: {plannedNext}</p>
      )}
      {activeStep.id === 'diff' && (
        <p className="sm mu">
          For a deeper review of this diff, use the Diff Reviewer (Week 11 Day 2).
        </p>
      )}
      {activeStep.id === 'run' && (
        <p className="sm mu">
          Name the command you ran and where you looked: browser, console or network tab.
        </p>
      )}
      {(activeStep.id === 'commit' || activeStep.id === 'repeat') && (
        <div className="build-loop-finish">
          <button
            type="button"
            className="bt pr"
            disabled={!canFinishLoop(session ?? {})}
            onClick={finish}
          >
            Finish this loop
          </button>
          {!canFinishLoop(session ?? {}) && (
            <p className="sm mu">Tick Commit and write your checkpoint message first.</p>
          )}
        </div>
      )}
    </>
  );
  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your loop log</strong>
        <span className="tag">Loop {past.length + 1}</span>
      </div>
      {LOOP_STEPS.map((step, index) => (
        <button
          type="button"
          key={step.id}
          className={`own-flow-sheet-section${active === step.id ? ' on' : ''}`}
          aria-current={active === step.id ? 'true' : undefined}
          onClick={() => setActive(step.id)}
        >
          <span className="own-flow-sheet-h">
            {index + 1} {step.label}
          </span>
          <span className="own-flow-sheet-body">
            {done.includes(index) ? 'Done' : 'Not done'} ·{' '}
            {session?.[loopField(index)]?.trim() || 'Not written yet'}
          </span>
        </button>
      ))}
      {past.length > 0 && (
        <div className="build-loop-history">
          <strong>Earlier loops</strong>
          {[...past].reverse().map((loop, reverseIndex) => {
            const number = past.length - reverseIndex;
            const title =
              loop.fields['step-7']?.trim().split('\n')[0] ||
              loop.fields['step-1']?.trim().split('\n')[0] ||
              'Untitled loop';
            return (
              <p key={`${number}-${title}`} className="sm mu">
                {number}. {title} — {loop.done} of 8 steps
              </p>
            );
          })}
        </div>
      )}
      <p className="sm mu build-loop-sheet-note">
        These checks look for the parts of the lesson&apos;s loop log. They cannot tell whether your
        slice really works: run it, read the diff, and ask the Guide.
      </p>
    </div>
  );
  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Loop steps"
      checksLabel="Loop checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="build-loop-tracker pn"
      aria-label={`${projectName || 'My project'} Build Loop Tracker`}
    >
      <div className="ph">
        <h2>Build Loop Tracker</h2>
        <div className="build-loop-mode-toggle" role="group" aria-label="Build Loop Tracker mode">
          <button
            type="button"
            className={`bt sm${mode === 'own' ? ' pr' : ''}`}
            aria-pressed={mode === 'own'}
            onClick={() => setMode('own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={`bt sm${mode === 'practice' ? ' pr' : ''}`}
            aria-pressed={mode === 'practice'}
            onClick={() => setMode('practice')}
          >
            Practice cases
          </button>
        </div>
        {mode === 'own' && (
          <div className="build-loop-own-tags">
            <span className="tag">Output: Loop log</span>
            <span className="tag">{stagesReady(flow)} of 8 steps ready</span>
          </div>
        )}
      </div>
      <div className="pb">{mode === 'practice' ? practice : own}</div>
    </section>
  );
};
