import { useState, type ReactNode } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  API_CASES,
  API_OWN_FIELDS,
  VALIDATION_VERDICTS,
  REQUEST_VERDICTS,
  RESPONSE_VERDICTS,
  type ApiCase,
  type ValidationVerdict,
  type RequestVerdict,
  type ResponseVerdict,
} from './api-cases.js';
import {
  API_FIELDS,
  API_STAGES,
  apiFlow,
  apiResult,
  parseFieldRules,
  simulateRequest,
  testRuns,
  recordRun,
  type FieldRule,
  type SimStatus,
} from './api-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './api-builder.css';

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

export interface ApiPracticeProgress {
  readonly endpointRight: boolean;
  readonly validationRight: boolean;
  readonly validationCount: number;
  readonly validationTotal: number;
  readonly requestsRight: boolean;
  readonly requestsCount: number;
  readonly requestsTotal: number;
  readonly responsesRight: boolean;
  readonly responsesCount: number;
  readonly responsesTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const apiPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: ApiCase = API_CASES[0]!,
): ApiPracticeProgress => {
  const validation = readObject(next.practiceValidation);
  const requests = readObject(next.practiceRequests);
  const responses = readObject(next.practiceResponses);
  const validationCount = item.validation.filter(
    (row) => validation[row.id] === row.verdict,
  ).length;
  const requestsCount = item.requests.filter((row) => requests[row.id] === row.verdict).length;
  const responsesCount = item.responses.filter((row) => responses[row.id] === row.verdict).length;
  const endpointIndex = Number.parseInt(next.practiceEndpoint ?? '', 10);
  const endpointRight =
    next.practiceEndpointChecked === 'true' &&
    Number.isInteger(endpointIndex) &&
    endpointIndex === item.endpointAnswer;
  const validationRight =
    endpointRight &&
    next.practiceValidationChecked === 'true' &&
    item.validation.every((row) => validation[row.id] === row.verdict);
  const requestsRight =
    validationRight &&
    next.practiceRequestsChecked === 'true' &&
    item.requests.every((row) => requests[row.id] === row.verdict);
  const responsesRight =
    requestsRight &&
    next.practiceResponsesChecked === 'true' &&
    item.responses.every((row) => responses[row.id] === row.verdict);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    responsesRight &&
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
    // Bad hint data counts as no hints.
  }
  const closed = caseClosed(readCaseLog(next as Record<string, string>), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Endpoint: ${endpointRight ? 'right' : 'not right yet'}`,
    `Validation: ${validationCount}/${item.validation.length}${validationRight ? ' (right)' : ''}`,
    `Statuses: ${requestsCount}/${item.requests.length}${requestsRight ? ' (right)' : ''}`,
    `Responses: ${responsesCount}/${item.responses.length}${responsesRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    endpointRight,
    validationRight,
    validationCount,
    validationTotal: item.validation.length,
    requestsRight,
    requestsCount,
    requestsTotal: item.requests.length,
    responsesRight,
    responsesCount,
    responsesTotal: item.responses.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface ApiBuilderProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const ApiBuilder = ({ projectName, session, onChangeField }: ApiBuilderProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: API_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(() => {
    const oldOnly =
      !session?.purpose &&
      !session?.fields &&
      !session?.trace &&
      Boolean(session?.body || session?.status || session?.message);
    return oldOnly ? 'test' : API_STAGES[0]!.id;
  });
  const item =
    API_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ?? API_CASES[0]!;
  const validationChoices = readObject(session?.practiceValidation);
  const requestChoices = readObject(session?.practiceRequests);
  const responseChoices = readObject(session?.practiceResponses);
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
  const progress = apiPracticeProgress(session ?? {}, item);
  const endpointChecked = session?.practiceEndpointChecked === 'true';
  const validationChecked = session?.practiceValidationChecked === 'true';
  const requestsChecked = session?.practiceRequestsChecked === 'true';
  const responsesChecked = session?.practiceResponsesChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const endpointRevealed = endpointChecked && stepRevealed(session ?? {}, 'endpoint');
  const validationRevealed = validationChecked && stepRevealed(session ?? {}, 'validation');
  const requestsRevealed = requestsChecked && stepRevealed(session ?? {}, 'requests');
  const responsesRevealed = responsesChecked && stepRevealed(session ?? {}, 'responses');
  const twistRevealed = twistChecked && stepRevealed(session ?? {}, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', apiPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="api-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="api-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });

  const chooseEndpoint = (index: number) =>
    clearTwist({ practiceEndpoint: String(index), practiceEndpointChecked: '' });
  const checkEndpoint = () =>
    savePractice({
      practiceEndpointChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'endpoint'),
    });
  const chooseValidation = (id: string, verdict: ValidationVerdict) =>
    clearTwist({
      practiceValidation: JSON.stringify({ ...validationChoices, [id]: verdict }),
      practiceValidationChecked: '',
    });
  const checkValidation = () =>
    savePractice({
      practiceValidationChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'validation'),
    });
  const chooseRequest = (id: string, verdict: RequestVerdict) =>
    clearTwist({
      practiceRequests: JSON.stringify({ ...requestChoices, [id]: verdict }),
      practiceRequestsChecked: '',
    });
  const checkRequests = () =>
    savePractice({
      practiceRequestsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'requests'),
    });
  const chooseResponse = (id: string, verdict: ResponseVerdict) =>
    clearTwist({
      practiceResponses: JSON.stringify({ ...responseChoices, [id]: verdict }),
      practiceResponsesChecked: '',
    });
  const checkResponses = () => {
    const next = {
      ...(session ?? {}),
      practiceResponsesChecked: 'true',
      practiceResponses: session?.practiceResponses ?? '',
    };
    const fields: Record<string, string> = {
      practiceResponsesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'responses'),
    };
    if (apiPracticeProgress(next, item).responsesRight) fields[CASE_FIELDS.twist] = item.id;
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
    <aside className="api-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.endpointRight ? 'Endpoint chosen' : 'Endpoint not chosen yet'}</p>
        {progress.endpointRight && (
          <p>{progress.validationRight ? 'Rules judged' : 'Rules not judged yet'}</p>
        )}
        {progress.validationRight && (
          <p>{progress.requestsRight ? 'Statuses predicted' : 'Statuses not predicted yet'}</p>
        )}
        {progress.requestsRight && (
          <p>{progress.responsesRight ? 'Responses judged' : 'Responses not judged yet'}</p>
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
              'practiceEndpoint',
              'practiceEndpointChecked',
              'practiceValidation',
              'practiceValidationChecked',
              'practiceRequests',
              'practiceRequestsChecked',
              'practiceResponses',
              'practiceResponsesChecked',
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
    <div className={`api-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="api-practice-main">
        {progress.closed ? (
          <section className="api-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            <article className="api-debrief-row">
              <p>
                <strong>Endpoint:</strong> {item.endpoints[item.endpointAnswer]}
              </p>
              <p>{item.endpointWhy}</p>
            </article>
            {item.validation.map((row) => {
              const learner = VALIDATION_VERDICTS.find(
                (choice) => choice.id === validationChoices[row.id],
              );
              const right = VALIDATION_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="api-debrief-row" key={row.id}>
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
            {item.requests.map((row) => {
              const learner = REQUEST_VERDICTS.find(
                (choice) => choice.id === requestChoices[row.id],
              );
              const right = REQUEST_VERDICTS.find((choice) => choice.id === row.verdict);
              const response = simulateRequest(item.endpoint, item.rules.join('\n'), {
                method: row.method,
                path: row.path,
                body: row.body,
              });
              return (
                <article className="api-debrief-row" key={row.id}>
                  <p>
                    <strong>
                      {row.method} {row.path}
                    </strong>
                    {row.body ? ` with ${row.body}` : ' (no body)'}
                  </p>
                  <p>Your status: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right status: {right?.label}. {row.why}
                  </p>
                  <pre className="api-pre">{response.body}</pre>
                </article>
              );
            })}
            {item.responses.map((row) => {
              const learner = RESPONSE_VERDICTS.find(
                (choice) => choice.id === responseChoices[row.id],
              );
              const right = RESPONSE_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="api-debrief-row" key={row.id}>
                  <p>
                    <strong>{row.label}</strong>
                  </p>
                  <pre className="api-pre">{row.text}</pre>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="api-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="api-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Feature: {item.feature}</strong>
              </p>
              <div>
                <strong>Field rules</strong>
                <pre className="api-pre">{item.rules.join('\n')}</pre>
              </div>
              {(progress.endpointRight || endpointRevealed) && (
                <div>
                  <strong>The endpoint</strong>
                  <pre className="api-pre">{item.endpoints[item.endpointAnswer]}</pre>
                  {(progress.endpointRight || endpointRevealed) && <p>{item.endpointWhy}</p>}
                </div>
              )}
            </section>

            <section className="api-step" aria-label="Pick the endpoint">
              <h3>1. Pick the endpoint</h3>
              {hint('endpoint')}
              <div className="api-endpoint-options" role="radiogroup" aria-label="Endpoint choices">
                {item.endpoints.map((endpoint, index) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={session?.practiceEndpoint === String(index)}
                    className={`bt sm api-mono${session?.practiceEndpoint === String(index) ? ' pr' : ''}`}
                    key={endpoint}
                    onClick={() => chooseEndpoint(index)}
                  >
                    {endpoint}
                  </button>
                ))}
              </div>
              {progress.endpointRight ? (
                <span className="api-verdict ok">✓ Endpoint chosen</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkEndpoint}>
                  Check endpoint
                </button>
              )}
            </section>

            {progress.endpointRight && (
              <section className="api-step" aria-label="Judge the validation rules">
                <h3>2. Judge the validation rules</h3>
                {hint('validation')}
                {item.validation.map((row) => {
                  const chosen = validationChoices[row.id];
                  const right = chosen === row.verdict;
                  return (
                    <article className="api-row" aria-label={row.text} key={row.id}>
                      <p>{row.text}</p>
                      {hint(row.id)}
                      <div
                        className="api-verdict-buttons"
                        role="group"
                        aria-label={`Validation verdict for ${row.text}`}
                      >
                        {VALIDATION_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseValidation(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {validationChecked && chosen && (
                        <p className={`api-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {(progress.validationRight || validationRevealed) && (
                        <p className="api-practice-reason">
                          {VALIDATION_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                          {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.validationRight ? (
                  <span className="api-verdict ok">✓ Rules judged</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkValidation}>
                    Check rules
                  </button>
                )}
              </section>
            )}

            {progress.validationRight && (
              <section className="api-step" aria-label="Predict each status">
                <h3>3. Predict each status</h3>
                {hint('requests')}
                {item.requests.map((row, index) => {
                  const chosen = requestChoices[row.id];
                  const right = chosen === row.verdict;
                  const showAnswer =
                    (requestsChecked && right) || progress.requestsRight || requestsRevealed;
                  const response = showAnswer
                    ? simulateRequest(item.endpoint, item.rules.join('\n'), {
                        method: row.method,
                        path: row.path,
                        body: row.body,
                      })
                    : null;
                  return (
                    <article
                      className="api-row"
                      aria-label={`Request ${index + 1}: ${row.method} ${row.path}`}
                      key={row.id}
                    >
                      <p className="api-mono">
                        {row.method} {row.path}
                      </p>
                      <pre className="api-pre">{row.body || '(no body)'}</pre>
                      {hint(row.id)}
                      <div
                        className="api-verdict-buttons"
                        role="group"
                        aria-label={`Status verdict for request ${index + 1}`}
                      >
                        {REQUEST_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseRequest(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {requestsChecked && chosen && (
                        <p className={`api-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {showAnswer && (
                        <>
                          <p className="api-practice-reason">
                            {REQUEST_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                            {row.why}
                          </p>
                          <strong>Response</strong>
                          <pre className="api-pre" aria-label="Response">
                            {response?.body}
                          </pre>
                        </>
                      )}
                    </article>
                  );
                })}
                {progress.requestsRight ? (
                  <span className="api-verdict ok">✓ Statuses predicted</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkRequests}>
                    Check statuses
                  </button>
                )}
              </section>
            )}

            {progress.requestsRight && (
              <section className="api-step" aria-label="Judge the responses">
                <h3>4. Judge the responses</h3>
                {hint('responses')}
                {item.responses.map((row) => {
                  const chosen = responseChoices[row.id];
                  const right = chosen === row.verdict;
                  return (
                    <article className="api-row" aria-label={row.label} key={row.id}>
                      <span className="tag">{row.label}</span>
                      <pre className="api-pre">{row.text}</pre>
                      {hint(row.id)}
                      <div
                        className="api-verdict-buttons"
                        role="group"
                        aria-label={`Response verdict for ${row.label}`}
                      >
                        {RESPONSE_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={chosen === choice.id}
                            key={choice.id}
                            onClick={() => chooseResponse(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {responsesChecked && chosen && (
                        <p className={`api-verdict ${right ? 'ok' : 'wrong'}`}>
                          {right ? 'Right' : 'Look again…'}
                        </p>
                      )}
                      {(progress.responsesRight || responsesRevealed) && (
                        <p className="api-practice-reason">
                          {RESPONSE_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                          {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.responsesRight ? (
                  <span className="api-verdict ok">✓ Responses judged</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkResponses}>
                    Check responses
                  </button>
                )}
              </section>
            )}

            {progress.responsesRight && session?.labTwist === item.id && (
              <section className="api-step" aria-label="Twist">
                <h3>5. Twist</h3>
                {hint('twist')}
                <div className="api-twist-options" role="radiogroup" aria-label="Twist ruling">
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
                  <p className={`api-verdict ${progress.twistRight ? 'ok' : 'wrong'}`}>
                    {progress.twistRight ? 'Right' : 'Look again…'}
                  </p>
                )}
                {(progress.twistRight || twistRevealed) && <p>{item.twistWhy}</p>}
                {progress.twistRight ? (
                  <p role="status" className="api-case-complete">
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
    onChangeField('result', apiResult(next));
  };
  const flow = apiFlow(session ?? {});
  const fieldsText = session?.fields ?? '';
  const endpointMethod = session?.method?.trim().toUpperCase() || 'POST';
  const endpointRoute = session?.route?.trim() || '';

  const [testerMethod, setTesterMethod] = useState(session?.method?.trim().toUpperCase() || 'POST');
  const [testerPath, setTesterPath] = useState(session?.route?.trim() || '');
  const [testerBody, setTesterBody] = useState(session?.body ?? '{}');

  const validExample = (rules: readonly FieldRule[]): Record<string, unknown> => {
    const body: Record<string, unknown> = {};
    for (const rule of rules) {
      if (!rule.required) continue;
      let value: unknown = 'demo';
      if (rule.type === 'boolean') value = true;
      if (rule.type === 'integer' || rule.type === 'number') {
        value = rule.min ?? 1;
      }
      if (rule.type === 'string' && rule.max !== undefined)
        value = 'x'.repeat(Math.min(rule.max, 8));
      body[rule.name] = value;
    }
    return body;
  };
  const firstRequiredBody = (rules: readonly FieldRule[]): Record<string, unknown> => {
    const body = validExample(rules);
    const first = rules.find((rule) => rule.required);
    if (first) delete body[first.name];
    return body;
  };
  const setQuickFill = (kind: 'valid' | 'missing' | 'broken' | 'wrong') => {
    const rules = parseFieldRules(fieldsText);
    if (kind === 'wrong') {
      setTesterPath(`${endpointRoute || '/api/example'}-typo`);
      return;
    }
    let body = validExample(rules);
    if (kind === 'missing') body = firstRequiredBody(rules);
    let raw = JSON.stringify(body);
    if (kind === 'broken' && raw.endsWith('}')) raw = raw.slice(0, -1);
    // A body example targets the endpoint itself, so it also undoes an earlier Wrong path.
    setTesterPath(endpointRoute);
    setTesterBody(raw);
  };
  const sendTest = () => {
    const response = simulateRequest({ method: endpointMethod, route: endpointRoute }, fieldsText, {
      method: testerMethod,
      path: testerPath,
      body: testerBody,
    });
    const run = {
      method: testerMethod,
      path: testerPath,
      body: testerBody,
      status: response.status as SimStatus,
    };
    saveOwn({
      body: testerBody,
      status: String(response.status),
      message: response.reason,
      runs: recordRun(session?.runs, run),
    });
  };

  const sheet = (
    <div className="own-flow-sheet-list" aria-label="API plan sheet">
      <div className="own-flow-sheet-title">
        <strong>API plan</strong>
      </div>
      {API_STAGES.map((stage) => {
        let text: string;
        if (stage.id === 'endpoint')
          text = `${session?.method?.trim().toUpperCase() || 'POST'} ${session?.route?.trim() || 'Route not written'}`;
        else if (stage.id === 'test') text = session?.body?.split('\n')[0] || 'Not written yet';
        else if (stage.id === 'responses')
          text = session?.successBody?.split('\n')[0] || 'Not written yet';
        else if (stage.id === 'confirm')
          text = `${flow.checks.filter((check) => check.state === 'ok').length} of ${flow.checks.length} checks met`;
        else {
          const main = API_FIELDS[stage.id];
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
  if (active === 'endpoint') {
    editor = (
      <div className="api-own-editor">
        <label>
          <span>Method</span>
          <select
            className="in"
            aria-label="Method"
            value={session?.method?.trim().toUpperCase() || 'POST'}
            onChange={(event) => saveOwn({ method: event.target.value })}
          >
            {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((method) => (
              <option value={method} key={method}>
                {method}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Path</span>
          <input
            className="in api-mono"
            aria-label="Path"
            placeholder="/api/check-ins"
            value={session?.route ?? ''}
            onChange={(event) => saveOwn({ route: event.target.value })}
          />
        </label>
        <label>
          <span>Purpose</span>
          <textarea
            className="in own-flow-area"
            aria-label="Purpose"
            value={session?.purpose ?? ''}
            onChange={(event) => saveOwn({ purpose: event.target.value })}
          />
        </label>
      </div>
    );
  } else if (active === 'fields' || active === 'trace') {
    const stage = API_STAGES.find((item) => item.id === active)!;
    const field = API_FIELDS[active]!;
    editor = (
      <div className="api-own-editor">
        <textarea
          aria-label={stage.label}
          className={`in own-flow-area${active === 'fields' ? ' api-mono' : ''}`}
          placeholder={stage.help}
          value={session?.[field] ?? ''}
          onChange={(event) => saveOwn({ [field]: event.target.value })}
        />
        {active === 'fields' && (
          <table className="api-rules-table" aria-label="Parsed field rules">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Required</th>
                <th>Limit</th>
              </tr>
            </thead>
            <tbody>
              {parseFieldRules(fieldsText).map((rule) => (
                <tr key={rule.name}>
                  <td className="api-mono">{rule.name}</td>
                  <td>{rule.type}</td>
                  <td>{rule.required ? 'required' : 'optional'}</td>
                  <td>
                    {rule.min !== undefined && rule.max !== undefined
                      ? `${rule.min}-${rule.max}`
                      : rule.min !== undefined
                        ? `min ${rule.min}`
                        : rule.max !== undefined
                          ? `max ${rule.max}`
                          : 'none'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  } else if (active === 'responses') {
    editor = (
      <div className="api-own-editor">
        <label>
          <span>Success response</span>
          <textarea
            className="in own-flow-area api-mono"
            aria-label="Success response"
            value={session?.successBody ?? ''}
            onChange={(event) => saveOwn({ successBody: event.target.value })}
          />
        </label>
        <label>
          <span>Error response</span>
          <textarea
            className="in own-flow-area api-mono"
            aria-label="Error response"
            value={session?.errorBody ?? ''}
            onChange={(event) => saveOwn({ errorBody: event.target.value })}
          />
        </label>
      </div>
    );
  } else if (active === 'test') {
    const runs = testRuns(session?.runs);
    const status = session?.status ? Number(session.status) : null;
    editor = (
      <div className="api-tester">
        <div className="api-tester-request">
          <select
            className="in"
            aria-label="Tester method"
            value={testerMethod}
            onChange={(event) => setTesterMethod(event.target.value)}
          >
            {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((method) => (
              <option value={method} key={method}>
                {method}
              </option>
            ))}
          </select>
          <input
            className="in api-mono"
            aria-label="Tester path"
            value={testerPath}
            onChange={(event) => setTesterPath(event.target.value)}
          />
          <button type="button" className="bt pr" onClick={sendTest}>
            Send
          </button>
        </div>
        <label>
          <span>Body</span>
          <textarea
            className="in api-mono"
            aria-label="Body"
            value={testerBody}
            onChange={(event) => setTesterBody(event.target.value)}
          />
        </label>
        <div className="api-quick-fills" role="group" aria-label="Quick fill requests">
          <button type="button" className="bt sm" onClick={() => setQuickFill('valid')}>
            Valid example
          </button>
          <button type="button" className="bt sm" onClick={() => setQuickFill('missing')}>
            Missing field
          </button>
          <button type="button" className="bt sm" onClick={() => setQuickFill('broken')}>
            Broken JSON
          </button>
          <button type="button" className="bt sm" onClick={() => setQuickFill('wrong')}>
            Wrong path
          </button>
        </div>
        {session?.status && (
          <div className="api-tester-response">
            <span
              className={`tag ${status !== null && status >= 200 && status < 300 ? 'ok' : 'er'}`}
            >
              {session.status}
            </span>
            <p>{session.message}</p>
            <strong>Response body</strong>
            <pre className="api-pre">
              {
                simulateRequest({ method: endpointMethod, route: endpointRoute }, fieldsText, {
                  method: testerMethod,
                  path: testerPath,
                  body: testerBody,
                }).body
              }
            </pre>
          </div>
        )}
        <div className="api-run-log" aria-label="Run log">
          {[...runs].reverse().map((run, index) => (
            <p className="api-mono" key={`${run.method}-${run.path}-${index}`}>
              {run.method} {run.path} → {run.status}
            </p>
          ))}
        </div>
        <p className="sm mu">A local simulation of your rules: nothing is sent over the network.</p>
      </div>
    );
  } else if (active === 'safety') {
    editor = (
      <div className="api-own-editor">
        <label>
          <span>Never return</span>
          <textarea
            className="in own-flow-area"
            aria-label="Never return"
            value={session?.neverInclude ?? ''}
            onChange={(event) => saveOwn({ neverInclude: event.target.value })}
          />
        </label>
        <label>
          <span>Logging</span>
          <textarea
            className="in own-flow-area"
            aria-label="Logging"
            value={session?.logging ?? ''}
            onChange={(event) => saveOwn({ logging: event.target.value })}
          />
        </label>
      </div>
    );
  } else if (active === 'config') {
    editor = (
      <div className="api-own-editor">
        <label>
          <span>Settings (.env.example)</span>
          <textarea
            className="in own-flow-area api-mono"
            aria-label="Settings (.env.example)"
            placeholder="HABIT_BOARD_API_KEY=YOUR_KEY_HERE"
            value={session?.envVars ?? ''}
            onChange={(event) => saveOwn({ envVars: event.target.value })}
          />
        </label>
        <label>
          <span>Stack notes</span>
          <textarea
            className="in own-flow-area"
            aria-label="Stack notes"
            value={session?.adapt ?? ''}
            onChange={(event) => saveOwn({ adapt: event.target.value })}
          />
        </label>
      </div>
    );
  } else {
    editor = (
      <div className="api-own-editor">
        <p className="sm">
          Review the endpoint, field rules, trace, responses, test runs and safe settings before
          sharing the plan.
        </p>
      </div>
    );
  }

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="API stages"
      checksLabel="API checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="pn api-builder-panel"
      id="phase-six-api"
      aria-label={`${projectName || 'My project'} API Builder`}
    >
      <header className="ph">
        <h2>API Builder and Tester</h2>
        <div className="api-mode-toggle" role="group" aria-label="API Builder mode">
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
        {mode === 'own' ? (
          <div className="api-own-tags">
            <span className="tag">Output: API plan</span>
            <span className="tag">{stagesReady(flow)} of 8 stages ready</span>
          </div>
        ) : null}
      </header>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
