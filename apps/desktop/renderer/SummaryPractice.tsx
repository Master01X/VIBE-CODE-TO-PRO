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
  SPEC_ARTIFACTS,
  SUMMARY_CASES,
  SUMMARY_CHECKS,
  type SummaryCheck,
  type SpecArtifact,
} from './spec-review-cases.js';
import {
  practiceScore,
  readPracticeArray,
  readPracticeFirstChecks,
  readPracticeObject,
  recordPracticeFirstCheck,
} from './spec-review-practice.js';
import './spec-review-practice.css';

export const SUMMARY_OWN_FIELDS = ['conversation', 'result'];

interface SummaryPracticeProps {
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  ownContent?: ReactNode;
}

const artifactLabel = (id: SpecArtifact) =>
  SPEC_ARTIFACTS.find((artifact) => artifact.id === id)?.label ?? id;

export const SummaryPractice = ({ session, onChangeField, ownContent }: SummaryPracticeProps) => {
  const mode = labModeOf({ keepFields: SUMMARY_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const log: CaseRecord[] = readCaseLog(session);
  const item = currentCase(SUMMARY_CASES, session) ?? SUMMARY_CASES[0]!;
  const closed = caseClosed(log, item.id);
  const lines = readPracticeObject(session?.practiceLines);
  const sources = readPracticeObject(session?.practiceSources);
  const hints = readPracticeArray(session?.practiceHints);
  const linesChecked = session?.practiceLinesChecked === 'true';
  const sourcesChecked = session?.practiceSourcesChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const linesRight = item.lines.every((line) => lines[line.id] === line.check);
  const citedLines = item.lines.filter(
    (line) => line.check === 'confirmed' || line.check === 'contradicts',
  );
  const sourcesRight =
    linesRight &&
    citedLines.every((line) => line.sources.includes(sources[line.id] as SpecArtifact));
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
      'practiceLines',
      'practiceLinesChecked',
      'practiceSources',
      'practiceSourcesChecked',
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
  const chooseLine = (lineId: string, check: SummaryCheck) =>
    save({
      practiceLines: JSON.stringify({ ...lines, [lineId]: check }),
      practiceLinesChecked: '',
    });
  const checkLines = () => {
    const right = item.lines.filter((line) => lines[line.id] === line.check).length;
    const fields = countStepTry(session, 'lines');
    const nextFirst = recordPracticeFirstCheck(
      session?.practiceFirstChecks,
      'lines',
      right,
      item.lines.length,
    );
    save({
      practiceLinesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(nextFirst),
      ...fields,
    });
  };
  const chooseSource = (lineId: string, artifact: SpecArtifact) =>
    save({
      practiceSources: JSON.stringify({ ...sources, [lineId]: artifact }),
      practiceSourcesChecked: '',
    });
  const checkSources = () => {
    const right = citedLines.filter((line) =>
      line.sources.includes(sources[line.id] as SpecArtifact),
    ).length;
    const fields = countStepTry(session, 'sources');
    const nextFirst = recordPracticeFirstCheck(
      session?.practiceFirstChecks,
      'sources',
      right,
      citedLines.length,
    );
    const shouldClose = sourcesRight;
    save({
      practiceSourcesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(nextFirst),
      ...fields,
      ...(shouldClose ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    save({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () => {
    const right = Number.parseInt(session?.practiceTwist ?? '', 10) === item.twistAnswer;
    const nextTries =
      (session?.practiceStepTries
        ? (() => {
            try {
              const value = JSON.parse(session.practiceStepTries) as Record<string, unknown>;
              return typeof value.twist === 'number' ? value.twist : 0;
            } catch {
              return 0;
            }
          })()
        : 0) + 1;
    const fields = countStepTry(session, 'twist');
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
      ...fields,
    });
  };

  const practiceSide = (
    <aside className="spec-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{linesRight ? 'Lines checked' : 'Lines not checked yet'}</p>
        {linesRight && <p>{sourcesRight ? 'Sources cited' : 'Sources not cited yet'}</p>}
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
      {item.lines.map((line) => {
        const learner = SUMMARY_CHECKS.find((check) => check.id === lines[line.id]);
        const right = SUMMARY_CHECKS.find((check) => check.id === line.check);
        return (
          <article className="spec-practice-debrief-row" key={line.id}>
            <p>
              <strong>{line.text}</strong>
            </p>
            <p>Your label: {learner?.label ?? 'Not checked'}</p>
            <p>
              Right label: {right?.label}. Accepted sources:{' '}
              {line.sources.length ? line.sources.map(artifactLabel).join(' or ') : 'None'}.{' '}
              {line.why}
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
        <h4>The corrected summary</h4>
        {item.lines.map((line) => {
          if (line.check === 'unsupported') return null;
          const prefix =
            line.check === 'open'
              ? 'question'
              : line.check === 'contradicts'
                ? 'fix: the pack says otherwise'
                : 'confirmed';
          const source = line.sources.length
            ? ` — ${line.sources.map(artifactLabel).join(' or ')}`
            : '';
          return (
            <p key={line.id}>
              {prefix}: {line.text}
              {source}
            </p>
          );
        })}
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
              cases={SUMMARY_CASES}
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
                <section className="spec-practice-step" aria-label="Check each line">
                  <h3>1. Check each line</h3>
                  <h4>The AI&apos;s draft summary</h4>
                  {hint('lines')}
                  {item.lines.map((line) => {
                    const rowRight = linesChecked && lines[line.id] === line.check;
                    const rowWrong = linesChecked && lines[line.id] !== line.check;
                    const reveal = rowRight || (linesChecked && stepRevealed(session, 'lines'));
                    return (
                      <article className="spec-practice-row" key={line.id}>
                        <strong>{line.text}</strong>
                        {hint(line.id)}
                        <div
                          className="spec-practice-buttons"
                          role="group"
                          aria-label={`Check ${line.text}`}
                        >
                          {SUMMARY_CHECKS.map((check) => (
                            <button
                              type="button"
                              className={`bt sm${lines[line.id] === check.id ? ' pr' : ''}`}
                              title={check.meaning}
                              aria-label={check.label}
                              aria-pressed={lines[line.id] === check.id}
                              key={check.id}
                              onClick={() => chooseLine(line.id, check.id)}
                            >
                              {check.label}
                            </button>
                          ))}
                        </div>
                        {rowWrong && <p className="spec-practice-wrong">Look again…</p>}
                        {reveal && (
                          <p className="spec-practice-reason">
                            <strong>
                              {SUMMARY_CHECKS.find((check) => check.id === line.check)?.label}
                            </strong>
                            . {line.why}
                          </p>
                        )}
                      </article>
                    );
                  })}
                  {linesRight ? (
                    <span className="spec-practice-done">✓ Lines checked</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkLines}>
                      Check lines
                    </button>
                  )}
                </section>
                {linesRight && (
                  <section className="spec-practice-step" aria-label="Cite the source">
                    <h3>2. Cite the source</h3>
                    {hint('sources')}
                    {citedLines.map((line) => {
                      const rowRight =
                        sourcesChecked && line.sources.includes(sources[line.id] as SpecArtifact);
                      const rowWrong =
                        sourcesChecked && !line.sources.includes(sources[line.id] as SpecArtifact);
                      const reveal =
                        rowRight || (sourcesChecked && stepRevealed(session, 'sources'));
                      return (
                        <article className="spec-practice-row" key={line.id}>
                          <strong>{line.text}</strong>
                          {hint(line.id)}
                          <div
                            className="spec-practice-buttons"
                            role="group"
                            aria-label={`Sources for ${line.text}`}
                          >
                            {SPEC_ARTIFACTS.map((artifact) => (
                              <button
                                type="button"
                                className={`bt sm${sources[line.id] === artifact.id ? ' pr' : ''}`}
                                aria-pressed={sources[line.id] === artifact.id}
                                key={artifact.id}
                                onClick={() => chooseSource(line.id, artifact.id)}
                              >
                                {artifact.label}
                              </button>
                            ))}
                          </div>
                          {rowWrong && <p className="spec-practice-wrong">Look again…</p>}
                          {reveal && (
                            <p className="spec-practice-reason">
                              {line.sources.map(artifactLabel).join(' or ')}. {line.why}
                            </p>
                          )}
                        </article>
                      );
                    })}
                    {sourcesRight ? (
                      <span className="spec-practice-done">✓ Sources cited</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkSources}>
                        Check sources
                      </button>
                    )}
                  </section>
                )}
                {sourcesRight && session?.labTwist === item.id && (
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
                    {!twistChecked || !twistRight ? (
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check ruling
                      </button>
                    ) : null}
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
