import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import {
  STACK_CASES,
  STACK_LAYERS,
  STACK_OWN_FIELDS,
  type StackCase,
  type StackLayer,
} from './stack-cases.js';
import './stack-explorer.css';

const stackLayers = {
  Frontend: [
    { name: 'Plain HTML, CSS, JS', does: 'Pages with no build step', learning: 'Low', ai: 'High' },
    { name: 'React', does: 'Component-based UIs', learning: 'Medium', ai: 'Very high' },
    { name: 'Next.js', does: 'React plus routing and server code', learning: 'Medium', ai: 'High' },
    { name: 'Vue', does: 'Approachable component UIs', learning: 'Low to medium', ai: 'High' },
  ],
  Backend: [
    { name: 'Node.js', does: 'JavaScript server code', learning: 'Medium', ai: 'High' },
    {
      name: 'Python API',
      does: 'A separate service for data and rules',
      learning: 'Medium',
      ai: 'High',
    },
    {
      name: 'Hosted backend',
      does: 'Managed data and auth services',
      learning: 'Low to medium',
      ai: 'High',
    },
  ],
  Database: [
    { name: 'SQLite', does: 'A local relational database', learning: 'Low', ai: 'High' },
    {
      name: 'Postgres',
      does: 'A relational database for deployed apps',
      learning: 'Medium',
      ai: 'Very high',
    },
    {
      name: 'Document store',
      does: 'Flexible document-shaped records',
      learning: 'Medium',
      ai: 'High',
    },
  ],
  Auth: [
    { name: 'Managed provider', does: 'Sign-in and account recovery', learning: 'Low', ai: 'High' },
    { name: 'Custom auth', does: 'Your app owns identity security', learning: 'High', ai: 'High' },
  ],
  Hosting: [
    { name: 'Static hosting', does: 'Serves frontend files', learning: 'Low', ai: 'High' },
    { name: 'App platform', does: 'Runs server and frontend code', learning: 'Medium', ai: 'High' },
  ],
  Extras: [
    { name: 'Queue', does: 'Schedules work outside a request', learning: 'High', ai: 'Medium' },
    {
      name: 'Payments',
      does: 'Processes checkout through a provider',
      learning: 'High',
      ai: 'High',
    },
  ],
} as const;

const layerNames = Object.keys(stackLayers) as (keyof typeof stackLayers)[];

const readPracticeObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, item]) => typeof item === 'string')
            .map(([key, item]) => [key, String(item)]),
        )
      : {};
  } catch {
    return {};
  }
};

const readPracticeArray = (raw: string | undefined): string[] => {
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

export interface StackPracticeProgress {
  readonly jobsRight: boolean;
  readonly jobsCount: number;
  readonly jobsTotal: number;
  readonly flowRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const stackPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: StackCase = STACK_CASES[0]!,
): StackPracticeProgress => {
  const jobs = readPracticeObject(next.practiceJobs);
  const jobsCount = item.jobs.filter((job) => jobs[job.id] === job.layer).length;
  const jobsRight =
    next.practiceJobsChecked === 'true' && item.jobs.every((job) => jobs[job.id] === job.layer);
  const order = readPracticeArray(next.practiceOrder);
  const flowRight =
    next.practiceOrderChecked === 'true' &&
    order.length === item.flow.length &&
    item.flow.every((step, index) => order[index] === step.id);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === item.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readPracticeArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Jobs: ${jobsCount}/${item.jobs.length}${jobsRight ? ' (right)' : ''}`,
    `Request trace: ${flowRight ? 'right' : next.practiceOrderChecked === 'true' ? 'checked, not right yet' : 'not traced'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    jobsRight,
    jobsCount,
    jobsTotal: item.jobs.length,
    flowRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

export const StackExplorer = ({
  projectName,
  session,
  onChangeField,
}: {
  projectName: string;
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: STACK_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const [activeLayer, setActiveLayer] = useState<keyof typeof stackLayers>(
    layerNames.find((layer) => layer === session?.layer) ?? 'Frontend',
  );

  const item =
    STACK_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    STACK_CASES[0]!;
  const jobs = readPracticeObject(session?.practiceJobs);
  const hints = readPracticeArray(session?.practiceHints);
  const parsedOrder = readPracticeArray(session?.practiceOrder);
  const order =
    parsedOrder.length === item.flow.length &&
    item.flow.every((step) => parsedOrder.includes(step.id))
      ? parsedOrder
      : item.flowShown.filter((id) => item.flow.some((step) => step.id === id));
  const progress = stackPracticeProgress(session ?? {}, item);
  const jobsChecked = session?.practiceJobsChecked === 'true';
  const flowChecked = session?.practiceOrderChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const jobsRevealed = jobsChecked && stepRevealed(session, 'jobs');
  const flowRevealed = flowChecked && stepRevealed(session, 'flow');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', stackPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="stack-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="stack-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const chooseJob = (jobId: string, layer: StackLayer) =>
    savePractice({
      practiceJobs: JSON.stringify({ ...jobs, [jobId]: layer }),
      practiceJobsChecked: '',
    });
  const checkJobs = () => {
    const right = item.jobs.every((job) => jobs[job.id] === job.layer);
    savePractice({
      practiceJobsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'jobs'),
      ...(right ? { practiceOrder: JSON.stringify(order) } : {}),
    });
  };

  const moveStep = (stepId: string, delta: -1 | 1) => {
    const index = order.indexOf(stepId);
    const nextIndex = index + delta;
    if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return;
    const next = [...order];
    [next[index], next[nextIndex]] = [next[nextIndex]!, next[index]!];
    savePractice({ practiceOrder: JSON.stringify(next), practiceOrderChecked: '' });
  };
  const checkFlow = () => {
    const right = item.flow.every((step, index) => order[index] === step.id);
    savePractice({
      practiceOrderChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'flow'),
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
    <aside className="stack-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>
          {progress.jobsRight
            ? 'Jobs placed'
            : `${progress.jobsCount}/${progress.jobsTotal} jobs right`}
        </p>
        {progress.jobsRight && (
          <p>{progress.flowRight ? 'Request traced' : 'Request not traced yet'}</p>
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
              'practiceJobs',
              'practiceJobsChecked',
              'practiceOrder',
              'practiceOrderChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceStepTries',
              'practiceResult',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className="stack-practice-layout">
      <div className="stack-practice-main">
        {progress.closed ? (
          <section className="stack-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.jobs.map((job) => {
              const learnerLayer = STACK_LAYERS.find((layer) => layer.id === jobs[job.id]);
              const rightLayer = STACK_LAYERS.find((layer) => layer.id === job.layer);
              return (
                <article className="stack-debrief-row" key={job.id}>
                  <p>
                    <strong>{job.text}</strong>
                  </p>
                  <p>Your layer: {learnerLayer?.label ?? 'Not chosen'}</p>
                  <p>
                    Right layer: {rightLayer?.label}. {job.why}
                  </p>
                </article>
              );
            })}
            <section className="stack-debrief-row" aria-label="Right flow">
              <p>
                <strong>Right request trace</strong>
              </p>
              {item.flow.map((step, index) => {
                const layer = STACK_LAYERS.find((candidate) => candidate.id === step.layer);
                return (
                  <p key={step.id}>
                    {index + 1}. {step.text} — {layer?.label}.
                  </p>
                );
              })}
              <p>{item.flowWhy}</p>
            </section>
            <article className="stack-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="stack-practice-card" aria-label="Case card">
              <h3>{item.title}</h3>
              <p>
                <strong>{item.client.name}</strong> — {item.client.product}
              </p>
              <table className="stack-app-table">
                <tbody>
                  {STACK_LAYERS.map((layer) => (
                    <tr key={layer.id}>
                      <th scope="row">{layer.label}</th>
                      <td>{item.stack[layer.id]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="stack-jobs" aria-label="Who is responsible">
              <h3>1. Who is responsible?</h3>
              {item.jobs.map((job) => {
                const learnerLayer = jobs[job.id];
                const rowRight = jobsChecked && learnerLayer === job.layer;
                const rowWrong = jobsChecked && learnerLayer !== job.layer;
                const revealRow = rowRight || jobsRevealed;
                return (
                  <article className="stack-job-row" key={job.id} aria-label={job.text}>
                    <div className="stack-job-head">
                      <strong>{job.text}</strong>
                      {hint(job.id)}
                    </div>
                    <div
                      className="stack-layer-buttons"
                      role="group"
                      aria-label={`Layer for ${job.text}`}
                    >
                      {STACK_LAYERS.map((layer) => (
                        <button
                          type="button"
                          className={`bt sm${learnerLayer === layer.id ? ' pr' : ''}`}
                          title={layer.meaning}
                          aria-label={`${layer.label} for ${job.text}`}
                          aria-pressed={learnerLayer === layer.id}
                          key={layer.id}
                          onClick={() => chooseJob(job.id, layer.id)}
                        >
                          {layer.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="stack-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="stack-practice-reason">
                        <strong>
                          {STACK_LAYERS.find((layer) => layer.id === job.layer)?.label}
                        </strong>
                        . {job.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.jobsRight ? (
                <span className="stack-verdict ok">✓ Jobs placed</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkJobs}>
                  Check
                </button>
              )}
            </section>

            {progress.jobsRight && (
              <section className="stack-flow" aria-label="Trace the request">
                <h3>2. Trace the request</h3>
                <p className="stack-action">
                  <strong>{item.action}</strong>
                </p>
                {hint('flow')}
                {order.map((stepId, index) => {
                  const step = item.flow.find((candidate) => candidate.id === stepId);
                  if (!step) return null;
                  const rightPlace = flowChecked && item.flow[index]?.id === stepId;
                  const revealRow = progress.flowRight || flowRevealed;
                  return (
                    <article className="stack-flow-row" key={step.id} aria-label={step.text}>
                      <div className="stack-flow-copy">
                        <strong>{step.text}</strong>
                        {flowChecked && (
                          <span className={`stack-verdict${rightPlace ? ' ok' : ' wrong'}`}>
                            {rightPlace ? '✓' : 'Look again'}
                          </span>
                        )}
                      </div>
                      {revealRow && (
                        <p className="stack-practice-reason">
                          {STACK_LAYERS.find((layer) => layer.id === step.layer)?.label}
                          {rightPlace
                            ? '.'
                            : `. Belongs at step ${item.flow.findIndex((candidate) => candidate.id === step.id) + 1}.`}
                        </p>
                      )}
                      <div className="stack-flow-moves">
                        <button
                          type="button"
                          className="bt sm"
                          aria-label={`Move up ${step.text}`}
                          disabled={index === 0}
                          onClick={() => moveStep(step.id, -1)}
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          className="bt sm"
                          aria-label={`Move down ${step.text}`}
                          disabled={index === order.length - 1}
                          onClick={() => moveStep(step.id, 1)}
                        >
                          Move down
                        </button>
                      </div>
                    </article>
                  );
                })}
                {(progress.flowRight || flowRevealed) && (
                  <p className="stack-practice-reason">{item.flowWhy}</p>
                )}
                {progress.flowRight ? (
                  <span className="stack-verdict ok">✓ Request traced</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkFlow}>
                    Check order
                  </button>
                )}
              </section>
            )}

            {progress.flowRight && (
              <section className="stack-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div className="stack-twist-options" role="radiogroup" aria-label="Twist ruling">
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
                  <p className="stack-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="stack-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
                {(progress.twistRight || twistRevealed) && (
                  <p className="stack-practice-reason">{item.twistWhy}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const updateQuiz = (answer: string) => {
    onChangeField('quizAnswer', answer);
    onChangeField(
      'result',
      answer === 'Database'
        ? 'Quick check: correct — the database stores persistent application data.'
        : `Quick check: ${answer} is not the layer responsible for persistent application data.`,
    );
  };
  const updateLayer = (nextLayer: keyof typeof stackLayers) => {
    setActiveLayer(nextLayer);
    onChangeField('layer', nextLayer);
    onChangeField('result', `Selected layer: ${nextLayer}`);
  };

  const quizAnswer = session?.quizAnswer ?? '';
  const own = (
    <div className={`stack-explorer-own${slots.side ? '' : ' with-side'}`}>
      <div className="stack-explorer-main">
        <section className="pn" aria-labelledby="p3-stack-explorer-heading">
          <header className="ph">
            <h2 className="h2" id="p3-stack-explorer-heading">
              Layer cards
            </h2>
            <div className="r wr" role="group" aria-label="Technology layer">
              {layerNames.map((layer) => (
                <button
                  className={`tag${activeLayer === layer ? ' ac' : ''}`}
                  type="button"
                  aria-pressed={activeLayer === layer}
                  key={layer}
                  onClick={() => updateLayer(layer)}
                >
                  {layer}
                </button>
              ))}
            </div>
          </header>
          <div className="pb">
            <div className="g4 p3-stack-cards">
              {stackLayers[activeLayer].map(({ name, does, learning, ai }) => (
                <article className="card c" key={name}>
                  <strong>{name}</strong>
                  <span className="sm mu">Does: {does}</span>
                  <span className="sm">
                    Learning curve: {learning} · AI familiarity: {ai}
                  </span>
                  <span className="sm mu">Research current costs and docs before choosing.</span>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="pn">
          <header className="ph">
            <h2 className="h2">Knowledge check</h2>
            <span className="tag">Local practice</span>
          </header>
          <div className="pb">
            <p className="b">Which layer stores data permanently?</p>
            {['Frontend', 'Database', 'Auth'].map((answer) => (
              <button
                className={`card p3-answer${quizAnswer === answer ? ' on' : ''}`}
                type="button"
                aria-pressed={quizAnswer === answer}
                key={answer}
                onClick={() => updateQuiz(answer)}
              >
                {answer}
              </button>
            ))}
            {quizAnswer && (
              <p className={`msg${quizAnswer === 'Database' ? ' ok' : ' tu'}`} role="status">
                {quizAnswer === 'Database'
                  ? 'Correct: the database stores persistent application data.'
                  : 'Not quite: the database stores persistent application data.'}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <section
      className="pn stack-explorer"
      aria-label={`${projectName || 'My project'} Stack Explorer`}
    >
      <div className="ph">
        <h2 className="h2">Stack Explorer</h2>
        <div className="stack-mode-toggle" role="group" aria-label="Stack Explorer mode">
          <button
            type="button"
            className={mode === 'own' ? 'bt sm pr' : 'bt sm'}
            aria-pressed={mode === 'own'}
            onClick={() => setMode('own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={mode === 'practice' ? 'bt sm pr' : 'bt sm'}
            aria-pressed={mode === 'practice'}
            onClick={() => setMode('practice')}
          >
            Practice cases
          </button>
        </div>
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
