import { useState, type ReactNode } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  ACCESS_OUTCOMES,
  AUTH_CASES,
  AUTH_OWN_FIELDS,
  FIELD_VERDICTS,
  FLOW_VERDICTS,
  accessRequest,
  type AuthCase,
  type FieldVerdict,
  type FlowVerdict,
} from './auth-cases.js';
import {
  type AccessOutcome,
  ACCESS_SESSIONS,
  AUTH_CHECK_ITEMS,
  AUTH_FIELDS,
  AUTH_FLOW_NAMES,
  AUTH_STAGES,
  authFlow,
  authResult,
  decideAccess,
  firstBadRule,
  parseAccessRules,
  recordRun,
  testRuns,
  tickedChecks,
  type AccessDecision,
  type AccessSession,
} from './auth-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './auth-flow-simulator.css';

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

const SESSION_LABELS: Record<AccessSession, string> = {
  valid: 'Valid session',
  expired: 'Expired session',
  none: 'No session',
};

const OUTCOME_TAGS: Record<AccessOutcome, string> = {
  allowed: 'ok',
  'sign-in': 'wa',
  denied: 'er',
};

const outcomeLabel = (outcome: AccessOutcome): string =>
  ACCESS_OUTCOMES.find((choice) => choice.id === outcome)?.label ?? outcome;

export interface AuthPracticeProgress {
  readonly fieldsRight: boolean;
  readonly fieldsCount: number;
  readonly fieldsTotal: number;
  readonly flowRight: boolean;
  readonly flowCount: number;
  readonly flowTotal: number;
  readonly accessRight: boolean;
  readonly accessCount: number;
  readonly accessTotal: number;
  readonly kindRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const authPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: AuthCase = AUTH_CASES[0]!,
): AuthPracticeProgress => {
  const fields = readObject(next.practiceFields);
  const flow = readObject(next.practiceFlow);
  const access = readObject(next.practiceAccess);
  const fieldsCount = item.fields.filter((row) => fields[row.id] === row.verdict).length;
  const flowCount = item.flow.filter((row) => flow[row.id] === row.verdict).length;
  const accessCount = item.access.filter((row) => access[row.id] === row.verdict).length;
  const fieldsRight =
    next.practiceFieldsChecked === 'true' &&
    item.fields.every((row) => fields[row.id] === row.verdict);
  const flowRight =
    fieldsRight &&
    next.practiceFlowChecked === 'true' &&
    item.flow.every((row) => flow[row.id] === row.verdict);
  const accessRight =
    flowRight &&
    next.practiceAccessChecked === 'true' &&
    item.access.every((row) => access[row.id] === row.verdict);
  const kindIndex = Number.parseInt(next.practiceKind ?? '', 10);
  const kindRight =
    accessRight &&
    next.practiceKindChecked === 'true' &&
    Number.isInteger(kindIndex) &&
    kindIndex === item.kindAnswer;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    kindRight &&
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
    hintsUsed = 0;
  }
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Fields: ${fieldsCount}/${item.fields.length}${fieldsRight ? ' (right)' : ''}`,
    `Flows: ${flowCount}/${item.flow.length}${flowRight ? ' (right)' : ''}`,
    `Requests: ${accessCount}/${item.access.length}${accessRight ? ' (right)' : ''}`,
    `Kind: ${kindRight ? 'right' : 'not right yet'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    fieldsRight,
    fieldsCount,
    fieldsTotal: item.fields.length,
    flowRight,
    flowCount,
    flowTotal: item.flow.length,
    accessRight,
    accessCount,
    accessTotal: item.access.length,
    kindRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface AuthFlowSimulatorProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const AuthFlowSimulator = ({
  projectName,
  session,
  onChangeField,
}: AuthFlowSimulatorProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: AUTH_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(() => {
    const newFields = [
      'app',
      'collect',
      'exclude',
      'provider',
      'signup',
      'login',
      'sessionValid',
      'sessionExpired',
      'rules',
      'accessRuns',
      'reset',
    ];
    return !newFields.some((field) => session?.[field]?.trim()) &&
      (session?.flow || session?.checks)
      ? 'confirm'
      : AUTH_STAGES[0]!.id;
  });
  const [testerWho, setTesterWho] = useState('Maya');
  const [testerSession, setTesterSession] = useState<AccessSession>('valid');
  const [testerRoles, setTesterRoles] = useState('');
  const [testerResource, setTesterResource] = useState('');
  const [testerOwner, setTesterOwner] = useState('');
  const [testerDecision, setTesterDecision] = useState<AccessDecision | null>(null);
  const item =
    AUTH_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ?? AUTH_CASES[0]!;
  const fieldsChoices = readObject(session?.practiceFields);
  const flowChoices = readObject(session?.practiceFlow);
  const accessChoices = readObject(session?.practiceAccess);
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
  const progress = authPracticeProgress(session ?? {}, item);
  const caseRules = parseAccessRules(item.rules.join('\n'));
  const fieldsChecked = session?.practiceFieldsChecked === 'true';
  const flowChecked = session?.practiceFlowChecked === 'true';
  const accessChecked = session?.practiceAccessChecked === 'true';
  const kindChecked = session?.practiceKindChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const fieldsRevealed = fieldsChecked && stepRevealed(session ?? {}, 'fields');
  const flowRevealed = flowChecked && stepRevealed(session ?? {}, 'flow');
  const accessRevealed = accessChecked && stepRevealed(session ?? {}, 'access');
  const kindRevealed = kindChecked && stepRevealed(session ?? {}, 'kind');
  const twistRevealed = twistChecked && stepRevealed(session ?? {}, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', authPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="auth-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="auth-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });

  const chooseField = (id: string, verdict: FieldVerdict) =>
    clearTwist({
      practiceFields: JSON.stringify({ ...fieldsChoices, [id]: verdict }),
      practiceFieldsChecked: '',
    });
  const checkFields = () =>
    savePractice({
      practiceFieldsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'fields'),
    });
  const chooseFlow = (id: string, verdict: FlowVerdict) =>
    clearTwist({
      practiceFlow: JSON.stringify({ ...flowChoices, [id]: verdict }),
      practiceFlowChecked: '',
    });
  const checkFlow = () =>
    savePractice({
      practiceFlowChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'flow'),
    });
  const chooseAccess = (id: string, verdict: AccessOutcome) =>
    clearTwist({
      practiceAccess: JSON.stringify({ ...accessChoices, [id]: verdict }),
      practiceAccessChecked: '',
    });
  const checkAccess = () =>
    savePractice({
      practiceAccessChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'access'),
    });
  const chooseKind = (index: number) =>
    clearTwist({ practiceKind: String(index), practiceKindChecked: '' });
  const checkKind = () => {
    const next = {
      ...(session ?? {}),
      practiceKindChecked: 'true',
      practiceKind: session?.practiceKind ?? '',
    };
    const fields: Record<string, string> = {
      practiceKindChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'kind'),
    };
    if (authPracticeProgress(next, item).kindRight) fields[CASE_FIELDS.twist] = item.id;
    savePractice(fields);
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'twist'),
    });

  const practiceSide = (
    <aside className="auth-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.fieldsRight ? 'Fields judged' : 'Fields not judged yet'}</p>
        {progress.fieldsRight && (
          <p>{progress.flowRight ? 'Flows judged' : 'Flows not judged yet'}</p>
        )}
        {progress.flowRight && (
          <p>{progress.accessRight ? 'Requests predicted' : 'Requests not predicted yet'}</p>
        )}
        {progress.accessRight && (
          <p>{progress.kindRight ? 'Kind answered' : 'Kind not answered yet'}</p>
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
              'practiceFields',
              'practiceFieldsChecked',
              'practiceFlow',
              'practiceFlowChecked',
              'practiceAccess',
              'practiceAccessChecked',
              'practiceKind',
              'practiceKindChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceStepTries',
              'practiceResult',
              CASE_FIELDS.twist,
            ])
              onChangeField(field, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className={`auth-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="auth-practice-main">
        {progress.closed ? (
          <section className="auth-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.fields.map((row, index) => {
              const learner = FIELD_VERDICTS.find((choice) => choice.id === fieldsChoices[row.id]);
              const right = FIELD_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article
                  className="auth-debrief-row"
                  key={row.id}
                  aria-label={`Field ${index + 1} debrief`}
                >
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
            {item.flow.map((row, index) => {
              const learner = FLOW_VERDICTS.find((choice) => choice.id === flowChoices[row.id]);
              const right = FLOW_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article
                  className="auth-debrief-row"
                  key={row.id}
                  aria-label={`Step ${index + 1} debrief`}
                >
                  <p>
                    <strong>
                      {row.flow}: {row.text}
                    </strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            {item.access.map((row, index) => {
              const learner = ACCESS_OUTCOMES.find((choice) => choice.id === accessChoices[row.id]);
              const right = ACCESS_OUTCOMES.find((choice) => choice.id === row.verdict);
              return (
                <article
                  className="auth-debrief-row"
                  key={row.id}
                  aria-label={`Request ${index + 1} debrief`}
                >
                  <p>
                    <strong>
                      {row.who || 'Nobody signed in'} · {row.resource}
                    </strong>
                  </p>
                  <p>Your outcome: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right outcome: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="auth-debrief-row" aria-label="Kind debrief">
              <p>
                <strong>{item.kindQuestion}</strong>
              </p>
              <p>{item.kindWhy}</p>
            </article>
            <article className="auth-debrief-row" aria-label="Twist debrief">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="auth-practice-card" aria-label="Case card">
              <p>
                <strong>App: {item.app}</strong>
              </p>
              <div>
                <strong>Who is who</strong>
                <ul>
                  {item.cast.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>Access rules</strong>
                <pre className="auth-pre">{item.rules.join('\n')}</pre>
              </div>
            </section>

            <section className="auth-step" aria-label="Judge the sign-up fields">
              <h3>1. Judge the sign-up fields</h3>
              {hint('fields')}
              {item.fields.map((row, index) => {
                const chosen = fieldsChoices[row.id];
                const right = chosen === row.verdict;
                return (
                  <article className="auth-row" aria-label={`Field ${index + 1}`} key={row.id}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div
                      className="auth-verdict-buttons"
                      role="group"
                      aria-label={`Field verdict ${index + 1}`}
                    >
                      {FIELD_VERDICTS.map((choice) => (
                        <button
                          type="button"
                          className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                          title={choice.meaning}
                          aria-pressed={chosen === choice.id}
                          key={choice.id}
                          onClick={() => chooseField(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {fieldsChecked && chosen && (
                      <p className={`auth-verdict ${right ? 'ok' : 'wrong'}`}>
                        {right ? 'Right' : 'Look again…'}
                      </p>
                    )}
                    {((fieldsChecked && right) || fieldsRevealed) && (
                      <p>
                        Right verdict:{' '}
                        {FIELD_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                        {row.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.fieldsRight ? (
                <span className="auth-verdict ok">✓ Fields judged</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkFields}>
                  Check fields
                </button>
              )}
            </section>

            {progress.fieldsRight && (
              <section className="auth-step" aria-label="Judge the flow steps">
                <h3>2. Judge the flow steps</h3>
                {hint('flow')}
                {item.flow.map((row, index) => {
                  const chosen = flowChoices[row.id];
                  const right = chosen === row.verdict;
                  return (
                    <article className="auth-row" aria-label={`Step ${index + 1}`} key={row.id}>
                      <span className="tag">{row.flow}</span>
                      <p>{row.text}</p>
                      {hint(row.id)}
                      <div
                        className="auth-verdict-buttons"
                        role="group"
                        aria-label={`Flow verdict ${index + 1}`}
                      >
                        {FLOW_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseFlow(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {flowChecked && chosen && (
                        <p className={`auth-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {((flowChecked && right) || flowRevealed) && (
                        <p>
                          Right verdict:{' '}
                          {FLOW_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                          {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.flowRight ? (
                  <span className="auth-verdict ok">✓ Steps judged</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkFlow}>
                    Check steps
                  </button>
                )}
              </section>
            )}

            {progress.flowRight && (
              <section className="auth-step" aria-label="Predict each request">
                <h3>3. Predict each request</h3>
                {hint('access')}
                {item.access.map((row, index) => {
                  const chosen = accessChoices[row.id];
                  const right = chosen === row.verdict;
                  const showAnswer = (accessChecked && right) || accessRevealed;
                  const decision = showAnswer
                    ? decideAccess(caseRules, accessRequest(item, row))
                    : null;
                  return (
                    <article className="auth-row" aria-label={`Request ${index + 1}`} key={row.id}>
                      <p>{row.who ? row.who : 'Nobody signed in'}</p>
                      <p>{SESSION_LABELS[row.session]}</p>
                      <p className="auth-mono">{row.resource}</p>
                      {row.owner && <p>Owned by {row.owner}</p>}
                      {hint(row.id)}
                      <div
                        className="auth-verdict-buttons"
                        role="group"
                        aria-label={`Access verdict ${index + 1}`}
                      >
                        {ACCESS_OUTCOMES.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseAccess(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {accessChecked && chosen && (
                        <p className={`auth-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {showAnswer && (
                        <>
                          <p>
                            Right outcome: {outcomeLabel(row.verdict)}. {row.why}
                          </p>
                          <p>
                            <strong>Decided by:</strong> {decision?.reason}
                          </p>
                        </>
                      )}
                    </article>
                  );
                })}
                {progress.accessRight ? (
                  <span className="auth-verdict ok">✓ Requests predicted</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkAccess}>
                    Check requests
                  </button>
                )}
              </section>
            )}

            {progress.accessRight && (
              <section className="auth-step" aria-label="Authentication or authorisation">
                <h3>4. Authentication or authorisation?</h3>
                {hint('kind')}
                <p>{item.kindQuestion}</p>
                <div role="radiogroup" aria-label="Kind answer" className="auth-kind-options">
                  {item.kindOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session?.practiceKind === String(index)}
                      className={`bt sm${session?.practiceKind === String(index) ? ' pr' : ''}`}
                      key={option}
                      onClick={() => chooseKind(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {kindChecked && session?.practiceKind && (
                  <p className={`auth-verdict ${progress.kindRight ? 'ok' : 'wrong'}`}>
                    {progress.kindRight ? 'Right' : 'Look again…'}
                  </p>
                )}
                {(progress.kindRight || kindRevealed) && <p>{item.kindWhy}</p>}
                {progress.kindRight ? (
                  <span className="auth-verdict ok">✓ Answered</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkKind}>
                    Check answer
                  </button>
                )}
              </section>
            )}

            {progress.kindRight && session?.labTwist === item.id && (
              <section className="auth-step" aria-label="Twist">
                <h3>5. Twist</h3>
                {hint('twist')}
                <div role="radiogroup" aria-label="Twist ruling" className="auth-twist-options">
                  {item.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session?.practiceTwist === String(index)}
                      className={`bt sm${session?.practiceTwist === String(index) ? ' pr' : ''}`}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {twistChecked && session?.practiceTwist && (
                  <p className={`auth-verdict ${progress.twistRight ? 'ok' : 'wrong'}`}>
                    {progress.twistRight ? 'Right' : 'Look again…'}
                  </p>
                )}
                {(progress.twistRight || twistRevealed) && <p>{item.twistWhy}</p>}
                {progress.twistRight ? (
                  <p role="status" className="auth-case-complete">
                    Case complete — File my verdict
                  </p>
                ) : (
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
  );

  const saveOwn = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('result', authResult(next));
  };

  const flow = authFlow(session ?? {});
  const rulesText = session?.rules ?? '';
  const parsedRules = parseAccessRules(rulesText);
  const badRule = firstBadRule(rulesText);
  const runs = testRuns(session?.accessRuns);

  /**
   * A quick fill is a whole request: a signed-in user and a resource are filled in when blank (the
   * resource from the first owner-only rule, :id parts as 42), then the case's owner and session.
   */
  const quickFill = (kind: 'own' | 'other' | 'expired' | 'signed-out') => {
    if (!testerResource.trim()) {
      const rule = parsedRules.find((item) => item.who === 'owner') ?? parsedRules[0];
      if (rule) setTesterResource(rule.resource.replace(/\/:[^/]+/g, '/42'));
    }
    if (kind === 'signed-out') {
      setTesterWho('');
      setTesterSession('none');
      return;
    }
    const who = testerWho.trim() || 'Maya';
    setTesterWho(who);
    setTesterSession(kind === 'expired' ? 'expired' : 'valid');
    setTesterOwner(kind === 'other' ? (who === 'Sam' ? 'Maya' : 'Sam') : who);
  };
  const sendTest = () => {
    const roles = testerRoles
      .split(',')
      .map((role) => role.trim())
      .filter(Boolean);
    const request = {
      user: testerWho.trim() || null,
      session: testerSession,
      roles,
      resource: testerResource.trim(),
      ...(testerOwner.trim() ? { owner: testerOwner.trim() } : {}),
    };
    const decision = decideAccess(parsedRules, request);
    setTesterDecision(decision);
    saveOwn({
      accessRuns: recordRun(session?.accessRuns, {
        user: testerWho.trim(),
        session: testerSession,
        resource: testerResource.trim(),
        owner: testerOwner.trim(),
        outcome: decision.outcome,
      }),
    });
  };

  const sheet = (
    <div className="own-flow-sheet-list" aria-label="Auth plan sheet">
      <div className="own-flow-sheet-title">
        <strong>Auth plan</strong>
      </div>
      {AUTH_STAGES.map((stage) => {
        let text: string;
        if (stage.id === 'access') text = `${parsedRules.length} rules · ${runs.length} test runs`;
        else if (stage.id === 'confirm') text = `${tickedChecks(session ?? {}).length} of 4 ticked`;
        else {
          const main = AUTH_FIELDS[stage.id];
          text = main ? session?.[main]?.split('\n')[0] || 'Not written yet' : 'Not written yet';
        }
        return (
          <button
            type="button"
            key={stage.id}
            className={`own-flow-sheet-section${active === stage.id ? ' on' : ''}`}
            aria-current={active === stage.id ? 'true' : undefined}
            onClick={() => setActive(stage.id)}
          >
            <span className="own-flow-sheet-h">{stage.label}</span>
            <span
              className={
                !text || text === 'Not written yet' ? 'own-flow-sheet-empty' : 'own-flow-sheet-body'
              }
            >
              {text}
            </span>
          </button>
        );
      })}
      <p className="sm mu">
        These checks read your text. They cannot see your project: open it, and ask the Guide.
      </p>
    </div>
  );

  let editor: ReactNode;
  if (active === 'data') {
    editor = (
      <div className="auth-own-editor">
        <textarea
          className="in own-flow-area"
          aria-label="App and purpose"
          placeholder="App and purpose"
          value={session?.app ?? ''}
          onChange={(event) => saveOwn({ app: event.target.value })}
        />
        <textarea
          className="in own-flow-area"
          aria-label="Personal data I will collect, and why"
          placeholder="Personal data I will collect, and why"
          value={session?.collect ?? ''}
          onChange={(event) => saveOwn({ collect: event.target.value })}
        />
        <textarea
          className="in own-flow-area"
          aria-label="Personal data I will NOT collect"
          placeholder="Personal data I will NOT collect"
          value={session?.exclude ?? ''}
          onChange={(event) => saveOwn({ exclude: event.target.value })}
        />
      </div>
    );
  } else if (active === 'provider') {
    editor = (
      <div className="auth-own-editor">
        <textarea
          className="in own-flow-area"
          aria-label="Provider"
          placeholder="Provider"
          value={session?.provider ?? ''}
          onChange={(event) => saveOwn({ provider: event.target.value })}
        />
      </div>
    );
  } else if (active === 'signup' || active === 'login' || active === 'reset') {
    const stage = AUTH_STAGES.find((item) => item.id === active)!;
    editor = (
      <div className="auth-own-editor">
        <textarea
          className="in own-flow-area"
          aria-label={stage.label}
          placeholder={stage.help}
          value={session?.[active] ?? ''}
          onChange={(event) => saveOwn({ [active]: event.target.value })}
        />
      </div>
    );
  } else if (active === 'session') {
    editor = (
      <div className="auth-own-editor">
        <textarea
          className="in own-flow-area"
          aria-label="When the session is valid"
          placeholder="When the session is valid"
          value={session?.sessionValid ?? ''}
          onChange={(event) => saveOwn({ sessionValid: event.target.value })}
        />
        <textarea
          className="in own-flow-area"
          aria-label="When it has expired or is invalid"
          placeholder="When it has expired or is invalid"
          value={session?.sessionExpired ?? ''}
          onChange={(event) => saveOwn({ sessionExpired: event.target.value })}
        />
      </div>
    );
  } else if (active === 'access') {
    editor = (
      <div className="auth-own-editor">
        <textarea
          className="auth-mono in own-flow-area"
          aria-label="Access rules"
          placeholder="GET /lists/:listId: owner only"
          value={rulesText}
          onChange={(event) => saveOwn({ rules: event.target.value })}
        />
        <table className="auth-rules-table" aria-label="Parsed access rules">
          <thead>
            <tr>
              <th>Resource</th>
              <th>Who</th>
            </tr>
          </thead>
          <tbody>
            {parsedRules.map((rule, index) => (
              <tr key={`${index}-${rule.line}`}>
                <td className="auth-mono">{rule.resource}</td>
                <td>
                  {rule.who}
                  {rule.role ? ` ${rule.role}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {badRule && (
          <p className="auth-verdict wrong" role="alert">
            Bad rule: {badRule}
          </p>
        )}
        <div className="auth-tester">
          <label>
            <span>Who</span>
            <input
              className="in"
              aria-label="Who"
              value={testerWho}
              onChange={(event) => setTesterWho(event.target.value)}
            />
          </label>
          <label>
            <span>Session</span>
            <select
              className="in"
              aria-label="Session"
              value={testerSession}
              onChange={(event) => setTesterSession(event.target.value as AccessSession)}
            >
              {ACCESS_SESSIONS.map((sessionName) => (
                <option value={sessionName} key={sessionName}>
                  {SESSION_LABELS[sessionName]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Roles</span>
            <input
              className="in"
              aria-label="Roles"
              value={testerRoles}
              onChange={(event) => setTesterRoles(event.target.value)}
            />
          </label>
          <label>
            <span>Resource</span>
            <input
              className="in auth-mono"
              aria-label="Resource"
              placeholder="GET /lists/7"
              value={testerResource}
              onChange={(event) => setTesterResource(event.target.value)}
            />
          </label>
          <label>
            <span>Owner</span>
            <input
              className="in"
              aria-label="Owner"
              value={testerOwner}
              onChange={(event) => setTesterOwner(event.target.value)}
            />
          </label>
          <div className="auth-quick-fills" role="group" aria-label="Quick fill requests">
            <button type="button" className="bt sm" onClick={() => quickFill('own')}>
              Own item
            </button>
            <button type="button" className="bt sm" onClick={() => quickFill('other')}>
              Someone else&apos;s item
            </button>
            <button type="button" className="bt sm" onClick={() => quickFill('expired')}>
              Expired session
            </button>
            <button type="button" className="bt sm" onClick={() => quickFill('signed-out')}>
              Signed out
            </button>
          </div>
          <button
            type="button"
            className="bt pr"
            disabled={!testerResource.trim()}
            onClick={sendTest}
          >
            Send
          </button>
          {testerDecision && (
            <div className="auth-tester-response">
              <span className={`tag ${OUTCOME_TAGS[testerDecision.outcome]}`}>
                {outcomeLabel(testerDecision.outcome)}
              </span>
              <p>{testerDecision.reason}</p>
            </div>
          )}
          <div className="auth-run-log" aria-label="Run log">
            {[...runs].reverse().map((run, index) => (
              <p className="auth-mono" key={`${run.resource}-${index}`}>
                {run.user || 'Nobody'} · {SESSION_LABELS[run.session]} · {run.resource} →{' '}
                {outcomeLabel(run.outcome)}
              </p>
            ))}
          </div>
          <p className="sm mu">
            A local simulation of your rules: no account, session or request is created.
          </p>
        </div>
      </div>
    );
  } else if (active === 'confirm') {
    const ticked = tickedChecks(session ?? {});
    editor = (
      <div className="auth-own-editor">
        {AUTH_CHECK_ITEMS.map(([id, label]) => (
          <label key={id}>
            <input
              type="checkbox"
              aria-label={label}
              checked={ticked.includes(id)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...ticked, id]
                  : ticked.filter((item) => item !== id);
                saveOwn({
                  checks: JSON.stringify(
                    AUTH_CHECK_ITEMS.map(([checkId]) => checkId).filter((checkId) =>
                      next.includes(checkId),
                    ),
                  ),
                });
              }}
            />
            <span>{label}</span>
          </label>
        ))}
        <div className="auth-own-tags" role="group" aria-label="Walk through flows">
          {AUTH_FLOW_NAMES.map((name, index) => (
            <button
              type="button"
              className="bt sm"
              key={name}
              onClick={() => {
                saveOwn({ flow: name });
                setActive(['signup', 'login', 'reset'][index]!);
              }}
            >
              Walk through: {name}
            </button>
          ))}
        </div>
      </div>
    );
  } else {
    editor = (
      <div className="auth-own-editor">
        <p className="sm">Review your auth plan stage by stage.</p>
      </div>
    );
  }

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Auth stages"
      checksLabel="Auth checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="pn auth-sim-panel"
      id="phase-six-auth"
      aria-label={`${projectName || 'My project'} Auth Flow Simulator`}
    >
      <header className="ph">
        <h2>Auth Flow Simulator</h2>
        <div className="auth-mode-toggle" role="group" aria-label="Auth Simulator mode">
          <button
            type="button"
            className={`bt sm${mode === 'own' ? ' pr' : ''}`}
            aria-pressed={mode === 'own'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={`bt sm${mode === 'practice' ? ' pr' : ''}`}
            aria-pressed={mode === 'practice'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'practice')}
          >
            Practice cases
          </button>
        </div>
        {mode === 'own' && (
          <div className="auth-own-tags">
            <span className="tag">Output: Auth plan</span>
            <span className="tag">{stagesReady(flow)} of 8 stages ready</span>
          </div>
        )}
      </header>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
