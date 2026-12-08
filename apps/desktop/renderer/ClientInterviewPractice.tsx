import { LabCaseBar } from './LabCaseBar.js';
import { StartOver } from './practice-console.js';
import {
  CASE_FIELDS,
  caseClosed,
  countStepTry,
  readCaseLog,
  serializeCaseLog,
  stepRevealed,
  recordCaseScore,
} from './lab-engine.js';
import {
  CLIENT_INTERVIEW_CASES,
  REQUIREMENT_VERDICTS,
  type ClientInterviewCase,
  type RequirementVerdict,
} from './interview-cases.js';
import {
  buildClientRequirementsSummary,
  clientInterviewPracticeProgress,
  interviewPracticeLocalScore,
} from './interview-practice.js';
import './interview-practice.css';

export interface ClientInterviewPracticeProps {
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

const readObject = (raw: string | undefined): Record<string, unknown> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const readArray = (raw: string | undefined): string[] => {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export const ClientInterviewPractice = ({
  session,
  onChangeField,
}: ClientInterviewPracticeProps) => {
  const item =
    CLIENT_INTERVIEW_CASES.find((caseItem) => caseItem.id === session?.labCase) ??
    CLIENT_INTERVIEW_CASES[0]!;
  const followUps = readObject(session?.practiceFollowUps) as Record<string, string>;
  const requirements = readObject(session?.practiceRequirements) as Record<
    string,
    RequirementVerdict
  >;
  const hints = readArray(session?.practiceHints);
  const progress = clientInterviewPracticeProgress(session ?? {}, item);
  const followUpsChecked = session?.practiceFollowUpsChecked === 'true';
  const requirementsChecked = session?.practiceRequirementsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const followUpsRevealed = followUpsChecked && stepRevealed(session, 'followups');
  const requirementsRevealed = requirementsChecked && stepRevealed(session, 'requirements');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');
  const log = readCaseLog(session);

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', clientInterviewPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="interview-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="interview-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const chooseFollowUp = (id: string, index: number) =>
    savePractice({
      practiceFollowUps: JSON.stringify({ ...followUps, [id]: String(index) }),
      practiceFollowUpsChecked: '',
    });
  const checkFollowUps = () => {
    const right = item.followUps.filter(
      (followUp) => followUps[followUp.id] === String(followUp.answer),
    ).length;
    const existing = readObject(session?.practiceFirstChecks);
    const first = {
      ...existing,
      ...(existing.followups === undefined ? { followups: right } : {}),
    };
    savePractice({
      practiceFollowUpsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'followups'),
    });
  };

  const chooseRequirement = (id: string, verdict: RequirementVerdict) =>
    savePractice({
      practiceRequirements: JSON.stringify({ ...requirements, [id]: verdict }),
      practiceRequirementsChecked: '',
    });
  const checkRequirements = () => {
    const right = item.requirements.filter(
      (requirement) => requirements[requirement.id] === requirement.verdict,
    ).length;
    const existing = readObject(session?.practiceFirstChecks);
    const first = {
      ...existing,
      ...(existing.requirements === undefined ? { requirements: right } : {}),
    };
    savePractice({
      practiceRequirementsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'requirements'),
      ...(right === item.requirements.length ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };

  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () => {
    const rightNow = session?.practiceTwist === String(item.twistAnswer);
    const existing = readObject(session?.practiceFirstChecks);
    const twistFirst = rightNow ? 1 : 0;
    const first: Record<string, unknown> = {
      ...existing,
      ...(existing.twist === undefined ? { twist: twistFirst } : {}),
    };
    const nextSession = {
      ...(session ?? {}),
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'twist'),
    };
    const closes = rightNow || stepRevealed(nextSession, 'twist');
    const fields: Record<string, string> = {
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'twist'),
    };
    if (closes && !caseClosed(log, item.id)) {
      const allRows = item.followUps.length + item.requirements.length;
      const score = interviewPracticeLocalScore(
        {
          followups: typeof first.followups === 'number' ? first.followups : 0,
          requirements: typeof first.requirements === 'number' ? first.requirements : 0,
          ...(twistFirst ? { twist: 1 } : {}),
        },
        allRows,
        twistFirst === 1,
      );
      fields[CASE_FIELDS.log] = serializeCaseLog(
        recordCaseScore(log, item, score, new Date().toISOString()),
      );
    }
    savePractice(fields);
  };

  const clearPractice = () => {
    for (const field of Object.keys(session ?? {})) {
      if (field.startsWith('practice')) onChangeField(field, '');
    }
    onChangeField(CASE_FIELDS.twist, '');
  };
  const startCase = (next: ClientInterviewCase) => {
    clearPractice();
    onChangeField(CASE_FIELDS.current, next.id);
  };
  const hasWork =
    Object.entries(session ?? {}).some(
      ([field, value]) => field.startsWith('practice') && value.trim(),
    ) || session?.labTwist === item.id;

  return (
    <div className="interview-practice">
      <LabCaseBar
        cases={CLIENT_INTERVIEW_CASES}
        current={item}
        log={log}
        twisted={session?.labTwist === item.id}
        hasWork={hasWork}
        onStart={startCase}
      />
      <div className="interview-practice-layout">
        <div className="interview-practice-main">
          {progress.closed ? (
            <section className="interview-practice-debrief" aria-label="Case debrief">
              <p className="interview-practice-case-status" role="status">
                Case complete: {progress.score}/100 on first checks. The debrief is below.
              </p>
              <h3>{item.title} debrief</h3>
              {item.followUps.map((followUp) => {
                const learner = item.followUps
                  ? item.followUps.find((candidate) => candidate.id === followUp.id)?.options[
                      Number(followUps[followUp.id])
                    ]
                  : undefined;
                const best = followUp.options[followUp.answer];
                return (
                  <article className="interview-practice-debrief-row" key={followUp.id}>
                    <p>
                      <strong>Client:</strong> “{followUp.clientSays}”
                    </p>
                    <p>
                      Your follow-up: {learner ?? 'Not chosen'}; Best: {best}. {followUp.why}
                    </p>
                  </article>
                );
              })}
              {item.requirements.map((requirement) => {
                const learner = REQUIREMENT_VERDICTS.find(
                  (verdict) => verdict.id === requirements[requirement.id],
                );
                const right = REQUIREMENT_VERDICTS.find(
                  (verdict) => verdict.id === requirement.verdict,
                );
                return (
                  <article className="interview-practice-debrief-row" key={requirement.id}>
                    <p>
                      <strong>{requirement.text}</strong>
                    </p>
                    <p>
                      Your verdict: {learner?.label ?? 'Not judged'}; Right: {right?.label}.{' '}
                      {requirement.why}
                    </p>
                  </article>
                );
              })}
              <article className="interview-practice-debrief-row">
                <p>
                  <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
                </p>
                <p>{item.twistWhy}</p>
              </article>
              <section className="interview-practice-corrected">
                <h3>Requirements to keep</h3>
                <pre>{buildClientRequirementsSummary(item.requirements)}</pre>
              </section>
            </section>
          ) : (
            <>
              <section className="interview-practice-card" aria-label="Case card">
                <h3>
                  {item.client.name}, {item.client.role}
                </h3>
                <p>Client profile: {item.profile}</p>
                <p>
                  <strong>{item.goal}</strong>
                </p>
              </section>

              <section className="interview-practice-step" aria-label="Pick the follow-up">
                <h3>1. Pick the follow-up</h3>
                {hint('followups')}
                {item.followUps.map((followUp) => {
                  const answer = followUps[followUp.id];
                  const rowRight = followUpsChecked && answer === String(followUp.answer);
                  const rowWrong = followUpsChecked && answer !== String(followUp.answer);
                  const revealRow = rowRight || followUpsRevealed;
                  return (
                    <article
                      className="interview-practice-followup"
                      key={followUp.id}
                      aria-label={followUp.id}
                    >
                      <p>
                        <strong>Client:</strong> “{followUp.clientSays}”
                      </p>
                      <div
                        className="interview-practice-twist-options"
                        role="radiogroup"
                        aria-label={`Follow-up for ${followUp.id}`}
                      >
                        {followUp.options.map((option, index) => (
                          <button
                            type="button"
                            role="radio"
                            aria-checked={answer === String(index)}
                            className={`bt${answer === String(index) ? ' pr' : ''}`}
                            key={option}
                            onClick={() => chooseFollowUp(followUp.id, index)}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                      {hint(followUp.id)}
                      {rowWrong && <p className="interview-practice-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="interview-practice-reason">
                          <strong>{followUp.options[followUp.answer]}</strong>. {followUp.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.followUpsRight ? (
                  <span className="interview-practice-verdict ok">✓ Follow-ups chosen</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkFollowUps}>
                    Check follow-ups
                  </button>
                )}
              </section>

              {progress.followUpsRight && (
                <section className="interview-practice-step" aria-label="Judge the requirements">
                  <h3>2. Judge the requirements</h3>
                  {hint('requirements')}
                  {item.requirements.map((requirement) => {
                    const rowRight =
                      requirementsChecked && requirements[requirement.id] === requirement.verdict;
                    const rowWrong =
                      requirementsChecked && requirements[requirement.id] !== requirement.verdict;
                    const revealRow = rowRight || requirementsRevealed;
                    return (
                      <article
                        className="interview-practice-summary-row"
                        key={requirement.id}
                        aria-label={requirement.id}
                      >
                        <p>
                          <strong>{requirement.text}</strong>
                        </p>
                        <div
                          className="interview-practice-buttons"
                          role="group"
                          aria-label={`Verdict for ${requirement.id}`}
                        >
                          {REQUIREMENT_VERDICTS.map((verdict) => (
                            <button
                              type="button"
                              className={`bt sm${requirements[requirement.id] === verdict.id ? ' pr' : ''}`}
                              title={verdict.meaning}
                              aria-label={verdict.label}
                              aria-pressed={requirements[requirement.id] === verdict.id}
                              key={verdict.id}
                              onClick={() => chooseRequirement(requirement.id, verdict.id)}
                            >
                              {verdict.label}
                            </button>
                          ))}
                        </div>
                        {hint(requirement.id)}
                        {rowWrong && (
                          <p className="interview-practice-verdict wrong">Look again…</p>
                        )}
                        {revealRow && (
                          <p className="interview-practice-reason">
                            <strong>
                              {
                                REQUIREMENT_VERDICTS.find(
                                  (verdict) => verdict.id === requirement.verdict,
                                )?.label
                              }
                            </strong>
                            . {requirement.why}
                          </p>
                        )}
                      </article>
                    );
                  })}
                  {progress.requirementsRight ? (
                    <span className="interview-practice-verdict ok">✓ Requirements judged</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkRequirements}>
                      Check requirements
                    </button>
                  )}
                </section>
              )}

              {progress.requirementsRight && (
                <section className="interview-practice-step" aria-label="Twist">
                  <h3>3. Twist</h3>
                  <p>{item.twist}</p>
                  <div
                    className="interview-practice-twist-options"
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
                  {progress.twistRight ? (
                    <p className="interview-practice-case-status" role="status">
                      ✓ Twist right
                    </p>
                  ) : (
                    <>
                      {twistChecked && (
                        <p className="interview-practice-verdict wrong">Look again…</p>
                      )}
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check ruling
                      </button>
                    </>
                  )}
                  {(progress.twistRight || twistRevealed) && (
                    <p className="interview-practice-reason">{item.twistWhy}</p>
                  )}
                  {progress.closed && (
                    <p className="interview-practice-case-status" role="status">
                      Case complete: {progress.score}/100 on first checks. The debrief is below.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </div>
        <aside className="interview-practice-side" aria-label="Practice progress">
          <div className="term-card">
            <div className="term-card-head">
              <span className="lbl">Practice progress</span>
              <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
            </div>
            <p>{progress.followUpsRight ? 'Follow-ups chosen' : 'Follow-ups not chosen yet'}</p>
            {progress.followUpsRight && (
              <p>
                {progress.requirementsRight ? 'Requirements judged' : 'Requirements not judged yet'}
              </p>
            )}
            {session?.labTwist === item.id && (
              <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
            )}
            <p>{progress.attempts} attempts</p>
            <p>{progress.hintsUsed} hints used</p>
            <StartOver what="this practice" onConfirm={clearPractice} />
          </div>
        </aside>
      </div>
    </div>
  );
};
