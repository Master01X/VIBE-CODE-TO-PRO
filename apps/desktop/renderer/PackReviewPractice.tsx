import type { ReactNode } from 'react';
import { LabCaseBar } from './LabCaseBar.js';
import { LabSide } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  CASE_FIELDS,
  caseClosed,
  countStepTry,
  currentCase,
  readCaseLog,
  recordCaseScore,
  serializeCaseLog,
  stepRevealed,
  type CaseRecord,
} from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import {
  CHECK_RESULTS,
  FINDING_VERDICTS,
  REVIEW_CASES,
  REVIEW_CHECKS,
  SPEC_ARTIFACTS,
  type CheckResult,
  type FindingVerdict,
  type ReviewCheckId,
} from './spec-review-cases.js';
import {
  practiceScore,
  readPracticeArray,
  readPracticeFirstChecks,
  readPracticeObject,
  recordPracticeFirstCheck,
} from './spec-review-practice.js';
import './spec-review-practice.css';

export const REVIEW_OWN_FIELDS = ['conversation', 'passedAt'];

interface PackReviewPracticeProps {
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  ownContent?: ReactNode;
}

export const PackReviewPractice = ({
  session,
  onChangeField,
  ownContent,
}: PackReviewPracticeProps) => {
  const mode = labModeOf({ keepFields: REVIEW_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const log: CaseRecord[] = readCaseLog(session);
  const item = currentCase(REVIEW_CASES, session) ?? REVIEW_CASES[0]!;
  const closed = caseClosed(log, item.id);
  const checks = readPracticeObject(session?.practiceChecks);
  const findings = readPracticeObject(session?.practiceFindings);
  const hints = readPracticeArray(session?.practiceHints);
  const checksChecked = session?.practiceChecksChecked === 'true';
  const findingsChecked = session?.practiceFindingsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const checksRight = item.checks.every((row) => checks[row.id] === row.result);
  const findingsRight =
    checksRight && item.findings.every((finding) => findings[finding.id] === finding.verdict);
  const twistIndex = Number.parseInt(session?.practiceTwist ?? '', 10);
  const twistRight =
    twistChecked && Number.isInteger(twistIndex) && twistIndex === item.twistAnswer;
  const score = practiceScore(readPracticeFirstChecks(session?.practiceFirstChecks));

  const save = (fields: Record<string, string>) => {
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="spec-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="spec-practice-hint">Hint: {text}</p>
    ) : (
      <button
        type="button"
        className="bt sm"
        onClick={() => save({ practiceHints: JSON.stringify([...hints, key]) })}
      >
        Hint
      </button>
    );
  };
  const clearPractice = () => {
    for (const field of [
      'practiceChecks',
      'practiceChecksChecked',
      'practiceFindings',
      'practiceFindingsChecked',
      'practiceTwist',
      'practiceTwistChecked',
      'practiceHints',
      'practiceAttempts',
      'practiceFirstChecks',
      'practiceResult',
      'practiceStepTries',
    ])
      onChangeField(field, '');
    onChangeField(CASE_FIELDS.twist, '');
  };
  const chooseCheck = (checkId: ReviewCheckId, result: CheckResult) =>
    save({
      practiceChecks: JSON.stringify({ ...checks, [checkId]: result }),
      practiceChecksChecked: '',
    });
  const checkResults = () => {
    const right = item.checks.filter((row) => checks[row.id] === row.result).length;
    const nextFirst = recordPracticeFirstCheck(
      session?.practiceFirstChecks,
      'checks',
      right,
      item.checks.length,
    );
    save({
      practiceChecksChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(nextFirst),
      ...countStepTry(session, 'checks'),
    });
  };
  const chooseFinding = (findingId: string, verdict: FindingVerdict) =>
    save({
      practiceFindings: JSON.stringify({ ...findings, [findingId]: verdict }),
      practiceFindingsChecked: '',
    });
  const checkFindings = () => {
    const right = item.findings.filter(
      (finding) => findings[finding.id] === finding.verdict,
    ).length;
    const nextFirst = recordPracticeFirstCheck(
      session?.practiceFirstChecks,
      'findings',
      right,
      item.findings.length,
    );
    save({
      practiceFindingsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(nextFirst),
      ...countStepTry(session, 'findings'),
      ...(findingsRight ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    save({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () => {
    const right = Number.parseInt(session?.practiceTwist ?? '', 10) === item.twistAnswer;
    let nextTries: number;
    try {
      const value = JSON.parse(session?.practiceStepTries ?? '{}') as Record<string, unknown>;
      nextTries = typeof value.twist === 'number' ? value.twist : 0;
    } catch {
      nextTries = 0;
    }
    nextTries += 1;
    const nextFirst = recordPracticeFirstCheck(
      session?.practiceFirstChecks,
      'twist',
      right ? 1 : 0,
      1,
    );
    const shouldClose = right || nextTries >= 3;
    const nextLog =
      shouldClose && !caseClosed(log, item.id)
        ? recordCaseScore(
            log,
            item,
            practiceScore(readPracticeFirstChecks(JSON.stringify(nextFirst))),
            new Date().toISOString(),
          )
        : log;
    save({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(nextFirst),
      practiceResult: shouldClose
        ? `Case complete: ${practiceScore(readPracticeFirstChecks(JSON.stringify(nextFirst)))}/100 on first checks. The debrief is below.`
        : '',
      [CASE_FIELDS.log]: serializeCaseLog(nextLog),
      ...countStepTry(session, 'twist'),
    });
  };

  const practiceSide = (
    <aside className="spec-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{checksRight ? 'Pack checked' : 'Pack not checked yet'}</p>
        {checksRight && <p>{findingsRight ? 'Critic judged' : 'Critic not judged yet'}</p>}
        {session?.labTwist === item.id && (
          <p>{twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{attempts()} attempts</p>
        <p>{hints.length} hints used</p>
        <StartOver what="this practice" onConfirm={clearPractice} />
      </div>
    </aside>
  );

  const debrief = (
    <section className="spec-practice-debrief" aria-label="Case debrief">
      <h3>{item.title} debrief</h3>
      {closed && (
        <p className="spec-practice-case-status">
          Case complete: {score}/100 on first checks. The debrief is below.
        </p>
      )}
      {item.checks.map((row) => {
        const learner = CHECK_RESULTS.find((result) => result.id === checks[row.id]);
        const right = CHECK_RESULTS.find((result) => result.id === row.result);
        const check = REVIEW_CHECKS.find((candidate) => candidate.id === row.id);
        return (
          <article className="spec-practice-debrief-row" key={row.id}>
            <p>
              <strong>{check?.label}</strong>
            </p>
            <p>Your result: {learner?.label ?? 'Not checked'}</p>
            <p>
              Right result: {right?.label}. {row.why}
            </p>
          </article>
        );
      })}
      {item.findings.map((finding) => {
        const learner = FINDING_VERDICTS.find((verdict) => verdict.id === findings[finding.id]);
        const right = FINDING_VERDICTS.find((verdict) => verdict.id === finding.verdict);
        return (
          <article className="spec-practice-debrief-row" key={finding.id}>
            <p>
              <strong>{finding.text}</strong>
            </p>
            <p>Your verdict: {learner?.label ?? 'Not judged'}</p>
            <p>
              Right verdict: {right?.label}. {finding.why}
            </p>
          </article>
        );
      })}
      <article className="spec-practice-debrief-row">
        <p>
          <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
        </p>
        <p>{item.twistWhy}</p>
      </article>
      <article className="spec-practice-debrief-row">
        <h4>What to fix</h4>
        {item.checks
          .filter((row) => row.result === 'conflict')
          .map((row) => (
            <p key={row.id}>{row.why}</p>
          ))}
      </article>
    </section>
  );

  return (
    <div className="spec-review-practice">
      <div className="spec-practice-mode-toggle" role="group" aria-label="Practice mode">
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
      {mode === 'own' ? (
        ownContent
      ) : (
        <div className="spec-practice-layout">
          <div className="spec-practice-main">
            <LabCaseBar
              cases={REVIEW_CASES}
              current={item}
              log={log}
              twisted={session?.labTwist === item.id}
              hasWork={Object.entries(session ?? {}).some(
                ([field, value]) => field.startsWith('practice') && value.trim(),
              )}
              onStart={(next) => {
                clearPractice();
                onChangeField(CASE_FIELDS.current, next.id);
              }}
            />
            <section className="spec-practice-pack" aria-label="Spec Pack">
              <p>
                <strong>
                  {item.pack.project}: {item.pack.pitch}
                </strong>
              </p>
              {SPEC_ARTIFACTS.map((artifact) => {
                const sections = item.pack.sections.filter(
                  (section) => section.artifact === artifact.id,
                );
                if (!sections.length) return null;
                return (
                  <details open key={artifact.id}>
                    <summary>{artifact.label}</summary>
                    <dl>
                      {sections.map((section) => (
                        <div key={section.ref}>
                          <dt>
                            <strong>{section.ref}</strong>
                          </dt>
                          <dd>{section.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                );
              })}
            </section>
            {closed ? (
              debrief
            ) : (
              <>
                <section className="spec-practice-step" aria-label="Run the checks">
                  <h3>1. Run the checks</h3>
                  {hint('checks')}
                  {item.checks.map((row) => {
                    const check = REVIEW_CHECKS.find((candidate) => candidate.id === row.id)!;
                    const rowRight = checksChecked && checks[row.id] === row.result;
                    const rowWrong = checksChecked && checks[row.id] !== row.result;
                    const reveal = rowRight || (checksChecked && stepRevealed(session, 'checks'));
                    return (
                      <article className="spec-practice-row" key={row.id}>
                        <strong>{check.label}</strong>
                        <p>{check.question}</p>
                        {hint(row.id)}
                        <div
                          className="spec-practice-buttons"
                          role="group"
                          aria-label={`Check ${check.label}`}
                        >
                          {CHECK_RESULTS.map((result) => (
                            <button
                              type="button"
                              className={`bt sm${checks[row.id] === result.id ? ' pr' : ''}`}
                              title={result.meaning}
                              aria-label={result.label}
                              aria-pressed={checks[row.id] === result.id}
                              key={result.id}
                              onClick={() => chooseCheck(row.id, result.id)}
                            >
                              {result.label}
                            </button>
                          ))}
                        </div>
                        {rowWrong && <p className="spec-practice-wrong">Look again…</p>}
                        {reveal && (
                          <p className="spec-practice-reason">
                            <strong>
                              {CHECK_RESULTS.find((result) => result.id === row.result)?.label}
                            </strong>
                            . {row.why}
                          </p>
                        )}
                      </article>
                    );
                  })}
                  {checksRight ? (
                    <span className="spec-practice-done">✓ Pack checked</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkResults}>
                      Check results
                    </button>
                  )}
                </section>
                {checksRight && (
                  <section className="spec-practice-step" aria-label="Judge the critic">
                    <h3>2. Judge the critic</h3>
                    <h4>What the AI critic reported</h4>
                    {hint('findings')}
                    {item.findings.map((finding) => {
                      const rowRight = findingsChecked && findings[finding.id] === finding.verdict;
                      const rowWrong = findingsChecked && findings[finding.id] !== finding.verdict;
                      const reveal =
                        rowRight || (findingsChecked && stepRevealed(session, 'findings'));
                      return (
                        <article className="spec-practice-row" key={finding.id}>
                          <strong>{finding.text}</strong>
                          {hint(finding.id)}
                          <div
                            className="spec-practice-buttons"
                            role="group"
                            aria-label={`Verdict for ${finding.text}`}
                          >
                            {FINDING_VERDICTS.map((verdict) => (
                              <button
                                type="button"
                                className={`bt sm${findings[finding.id] === verdict.id ? ' pr' : ''}`}
                                title={verdict.meaning}
                                aria-label={verdict.label}
                                aria-pressed={findings[finding.id] === verdict.id}
                                key={verdict.id}
                                onClick={() => chooseFinding(finding.id, verdict.id)}
                              >
                                {verdict.label}
                              </button>
                            ))}
                          </div>
                          {rowWrong && <p className="spec-practice-wrong">Look again…</p>}
                          {reveal && (
                            <p className="spec-practice-reason">
                              <strong>
                                {
                                  FINDING_VERDICTS.find((verdict) => verdict.id === finding.verdict)
                                    ?.label
                                }
                              </strong>
                              . {finding.why}
                            </p>
                          )}
                        </article>
                      );
                    })}
                    {findingsRight ? (
                      <span className="spec-practice-done">✓ Critic judged</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkFindings}>
                        Check verdicts
                      </button>
                    )}
                  </section>
                )}
                {findingsRight && session?.labTwist === item.id && (
                  <section className="spec-practice-step" aria-label="Twist">
                    <h3>3. Twist</h3>
                    <p>{item.twist}</p>
                    {hint('twist')}
                    <div className="spec-practice-buttons" role="group" aria-label="Twist ruling">
                      {item.twistOptions.map((option, index) => (
                        <button
                          type="button"
                          className={`bt sm${session?.practiceTwist === String(index) ? ' pr' : ''}`}
                          aria-pressed={session?.practiceTwist === String(index)}
                          key={option}
                          onClick={() => chooseTwist(index)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    {twistChecked && stepRevealed(session, 'twist') && (
                      <p className="spec-practice-reason">
                        <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                      </p>
                    )}
                    {twistRight && <span className="spec-practice-done">✓ Twist ruled</span>}
                    {(!twistChecked || !twistRight) && (
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check ruling
                      </button>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
          <LabSide>{practiceSide}</LabSide>
        </div>
      )}
    </div>
  );
};
