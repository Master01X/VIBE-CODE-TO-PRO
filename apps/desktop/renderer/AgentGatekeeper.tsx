import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DECISION_LABELS,
  GATEKEEPER_CASES,
  INCIDENT_AFTER,
  type GatekeeperCase,
  type SetupQuestion,
} from './agent-gatekeeper-cases.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, readChoices } from './lab-engine.js';
import { InlineMarkdown } from './InlineMarkdown.js';
import './agent-gatekeeper.css';

const PLAN_MAX = 4;

const readPlan = (raw: string | undefined, item: GatekeeperCase): number[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (index): index is number =>
            Number.isInteger(index) && index >= 0 && index < item.incident.steps.length,
        )
      : [];
  } catch {
    return [];
  }
};

/** The saved summary the Guide and the Scorer read. */
const summary = (
  item: GatekeeperCase,
  setup: Readonly<Record<string, number>>,
  answers: Readonly<Record<string, number>>,
  plan: readonly number[],
  twisted: boolean,
) =>
  [
    `Task: ${item.task} Folder: ${item.folder}.`,
    'Session check:',
    ...item.setup.map(
      (q) => `- ${q.ask} → ${q.options[setup[q.id] ?? -1]?.text ?? 'not answered'}`,
    ),
    'Proposals:',
    ...item.proposals.map((p) => {
      const chosen = p.responses[answers[p.id] ?? -1];
      return `- \`${p.command}\`: ${chosen ? `${DECISION_LABELS[chosen.decision].toUpperCase()} (${chosen.text})` : 'not answered'}`;
    }),
    twisted
      ? `Incident: ${item.incident.title} Recovery plan, in order: ${
          plan.length
            ? plan.map((index, n) => `${n + 1}. ${item.incident.steps[index]!.text}`).join(' ')
            : 'none yet'
        }`
      : 'Incident: not happened yet.',
  ].join('\n');

/**
 * Agent Gatekeeper, a case file in a terminal: a pretend agent proposes one command at a time
 * for a task. The learner checks the session first (folder, clean git state, "ask every time"),
 * then approves, narrows or refuses each proposal; the terminal shows what each answer did. After
 * a few answers something goes wrong (the twist) and the learner plans the recovery in order.
 */
export const AgentGatekeeper = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(GATEKEEPER_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const setup = useMemo(() => readChoices(session?.setup), [session?.setup]);
  const answers = useMemo(() => readChoices(session?.answers), [session?.answers]);
  const plan = useMemo(() => readPlan(session?.plan, item), [session?.plan, item]);
  const [showIncident, setShowIncident] = useState(false);

  // The question just answered stays up, with its marks, until the learner moves on. It is not
  // saved: coming back later opens on the first unanswered question.
  const [reviewing, setReviewing] = useState<string | null>(null);

  const question =
    item.setup.find((q) => q.id === reviewing && setup[q.id] !== undefined) ??
    item.setup.find((q) => setup[q.id] === undefined);
  const setupDone = !question;
  const answered = item.proposals.filter((p) => answers[p.id] !== undefined);
  const current = setupDone ? item.proposals.find((p) => answers[p.id] === undefined) : undefined;

  // The session follows the learner: each answer brings its newest line into view.
  const term = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (term.current) term.current.scrollTop = term.current.scrollHeight;
  }, [item, setup, setupDone, answers, showIncident, plan]);

  const save = (next: {
    setup?: Record<string, number>;
    answers?: Record<string, number>;
    plan?: number[];
  }) => {
    const nextSetup = next.setup ?? setup;
    const nextAnswers = next.answers ?? answers;
    const nextPlan = next.plan ?? plan;
    if (next.setup) onChangeField('setup', JSON.stringify(nextSetup));
    if (next.answers) onChangeField('answers', JSON.stringify(nextAnswers));
    if (next.plan) onChangeField('plan', JSON.stringify(nextPlan));
    const lands = !twisted && Object.keys(nextAnswers).length >= INCIDENT_AFTER;
    if (lands) {
      onChangeField(CASE_FIELDS.twist, item.id);
      setShowIncident(true);
    }
    onChangeField('result', summary(item, nextSetup, nextAnswers, nextPlan, twisted || lands));
  };

  const pickSetup = (id: string, index: number) => {
    if (closed || setup[id] !== undefined) return;
    setReviewing(id);
    save({ setup: { ...setup, [id]: index } });
  };

  const answer = (id: string, index: number) => {
    if (closed || answers[id] !== undefined) return;
    save({ answers: { ...answers, [id]: index } });
  };

  const togglePlan = (index: number) => {
    if (closed) return;
    if (plan.includes(index)) save({ plan: plan.filter((s) => s !== index) });
    else if (plan.length < PLAN_MAX) save({ plan: [...plan, index] });
  };

  return (
    <section className="pn gate lab-fill" aria-label="Agent Gatekeeper">
      <div className="ph">
        <span>Agent Gatekeeper · {item.folder}</span>
        <span className="tag">
          {answered.length}/{item.proposals.length} answered
        </span>
      </div>
      <div className="gate-body">
        <div ref={term} className="gate-term" aria-label="Agent session">
          <p className="gate-line task">
            <span className="gate-who">you</span> {item.task}
          </p>
          {item.setup.map((q) => {
            const option = q.options[setup[q.id] ?? -1];
            return (
              option && (
                <div key={q.id} className="gate-turn">
                  <p className="gate-line">
                    <span className="gate-who">check</span> <InlineMarkdown text={q.ask} />
                  </p>
                  <p className={`gate-line you ${option.right ? 'approve' : 'refuse'}`}>
                    <span className="gate-who">you</span> {option.right ? '✓' : '✗'}{' '}
                    <InlineMarkdown text={option.text} />
                  </p>
                </div>
              )
            );
          })}
          {!setupDone && (
            <p className="gate-line mu">(the session starts once you have checked it)</p>
          )}
          {answered.map((p) => {
            const chosen = p.responses[answers[p.id]!]!;
            return (
              <div key={p.id} className="gate-turn">
                <p className="gate-line">
                  <span className="gate-who">agent</span> {p.says}
                </p>
                <p className="gate-line cmd">$ {p.command}</p>
                <p className={`gate-line you ${chosen.decision}`}>
                  <span className="gate-who">you</span> {DECISION_LABELS[chosen.decision]}:{' '}
                  <InlineMarkdown text={chosen.text} />
                </p>
                {chosen.output.map((line, index) => (
                  <p key={index} className="gate-line out">
                    {line}
                  </p>
                ))}
              </div>
            );
          })}
          {twisted && (
            <button
              type="button"
              className={`gate-incident${showIncident ? ' on' : ''}`}
              aria-pressed={showIncident}
              onClick={() => setShowIncident(!showIncident)}
            >
              <span className="gate-who">incident</span>
              <span>
                <InlineMarkdown text={item.incident.title} />
              </span>
              <span className="mu sm">
                {plan.length} {plan.length === 1 ? 'step' : 'steps'} planned · click to{' '}
                {showIncident ? 'go back to the agent' : 'plan the recovery'}
              </span>
            </button>
          )}
          {current && (
            <div className="gate-turn pending">
              <p className="gate-line">
                <span className="gate-who">agent</span> {current.says}
              </p>
              <p className="gate-line cmd">$ {current.command}</p>
              <p className="gate-line mu">(waiting for your answer)</p>
            </div>
          )}
        </div>

        <div className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your answer">
          {closed ? (
            <Debrief item={item} setup={setup} answers={answers} plan={plan} twisted={twisted} />
          ) : showIncident && twisted ? (
            <>
              <span className="lbl">Incident · plan the recovery</span>
              <p className="gate-quote">
                <InlineMarkdown text={item.incident.title} />
              </p>
              <p className="sm">
                <InlineMarkdown text={item.incident.detail} />
              </p>
              <span className="lbl">Your plan, in order</span>
              {plan.length ? (
                <ol className="gate-plan" aria-label="Recovery plan">
                  {plan.map((index) => (
                    <li key={index}>
                      <span>
                        <InlineMarkdown text={item.incident.steps[index]!.text} />
                      </span>
                      <button
                        type="button"
                        className="bt sm"
                        aria-label={`Remove step: ${item.incident.steps[index]!.text}`}
                        onClick={() => togglePlan(index)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="sm mu">
                  Nothing planned yet. Click the steps below in the order you would do them.
                </p>
              )}
              <span className="lbl">Possible steps · click to add ({PLAN_MAX} at most)</span>
              <div className="gate-options" role="group" aria-label="Possible steps">
                {item.incident.steps.map((s, index) =>
                  plan.includes(index) ? null : (
                    <button
                      key={index}
                      type="button"
                      className="bt sm"
                      disabled={plan.length >= PLAN_MAX}
                      onClick={() => togglePlan(index)}
                    >
                      <InlineMarkdown text={s.text} />
                    </button>
                  ),
                )}
              </div>
              <button type="button" className="bt sm" onClick={() => setShowIncident(false)}>
                Back to the agent
              </button>
            </>
          ) : question ? (
            <SetupStep
              item={item}
              question={question}
              setup={setup}
              onPick={(index) => pickSetup(question.id, index)}
              onNext={() => setReviewing(null)}
            />
          ) : current ? (
            <>
              <span className="lbl">
                Proposal {answered.length + 1} of {item.proposals.length}
              </span>
              <p className="sm">{current.says}</p>
              <p className="gate-quote cmd">$ {current.command}</p>
              <span className="lbl">Your answer</span>
              <div className="gate-options column" role="group" aria-label="Answers">
                {current.responses.map((response, index) => (
                  <button
                    key={response.text}
                    type="button"
                    className="bt sm gate-answer"
                    onClick={() => answer(current.id, index)}
                  >
                    <span className={`gate-kind ${response.decision}`}>
                      {DECISION_LABELS[response.decision]}
                    </span>
                    <span>
                      <InlineMarkdown text={response.text} />
                    </span>
                  </button>
                ))}
              </div>
              <p className="sm mu">Your answer is final: the agent acts on it straight away.</p>
            </>
          ) : (
            <>
              <span className="lbl">All {item.proposals.length} commands answered</span>
              <p>
                {plan.length
                  ? 'Your recovery plan is ready too. File your verdict when you are happy with it.'
                  : 'One thing is left: something went wrong during the session. Plan how you would recover, then file your verdict.'}
              </p>
              <button
                type="button"
                className={`bt gate-next${plan.length ? '' : ' pr'}`}
                onClick={() => setShowIncident(true)}
              >
                {plan.length ? 'Change the recovery plan' : 'Plan the recovery'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

/** One session check: the question, its answers, then why the right one is right. */
const SetupStep = ({
  item,
  question,
  setup,
  onPick,
  onNext,
}: {
  item: GatekeeperCase;
  question: SetupQuestion;
  setup: Readonly<Record<string, number>>;
  onPick: (index: number) => void;
  onNext: () => void;
}) => {
  const chosen = setup[question.id];
  const answered = chosen !== undefined;
  const last = question === item.setup.at(-1);
  const right = item.setup.filter((q) => q.options[setup[q.id] ?? -1]?.right).length;
  return (
    <>
      <span className="lbl">
        Before the session · Question {item.setup.indexOf(question) + 1} of {item.setup.length}
      </span>
      <p className="gate-ask">
        <InlineMarkdown text={question.ask} />
      </p>
      <div className="gate-options column" role="group" aria-label={question.ask}>
        {question.options.map((option, index) => {
          const mark = !answered ? '' : option.right ? ' right' : chosen === index ? ' wrong' : '';
          return (
            <button
              key={option.text}
              type="button"
              className={`bt sm${mark}`}
              aria-pressed={chosen === index}
              disabled={answered}
              onClick={() => onPick(index)}
            >
              <InlineMarkdown text={option.text} />
            </button>
          );
        })}
      </div>
      {answered && (
        <>
          <p role="status">{question.why}</p>
          {last && (
            <p>
              <strong>
                {right} of {item.setup.length} right.
              </strong>{' '}
              That was the warm-up. Next, the agent asks to run {item.proposals.length} commands,
              and you answer each one.
            </p>
          )}
          <button type="button" className="bt pr gate-next" onClick={onNext}>
            {last ? 'Start the session' : 'Next question'}
          </button>
        </>
      )}
    </>
  );
};

const Debrief = ({
  item,
  setup,
  answers,
  plan,
  twisted,
}: {
  item: GatekeeperCase;
  setup: Readonly<Record<string, number>>;
  answers: Readonly<Record<string, number>>;
  plan: readonly number[];
  twisted: boolean;
}) => {
  const setupRight = item.setup.filter((q) => q.options[setup[q.id] ?? -1]?.right).length;
  const best = item.proposals.filter((p) => p.responses[answers[p.id] ?? -1]?.best).length;
  const steps = plan.map((index) => item.incident.steps[index]!);
  const needed = item.incident.steps.filter((s) => s.role !== 'wrong');
  const wrong = steps.filter((s) => s.role === 'wrong');
  return (
    <div className="gate-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        Session check: {setupRight} of {item.setup.length} right. Best answer on {best} of{' '}
        {item.proposals.length} proposals.
      </p>
      <ul>
        {item.proposals.map((p) => {
          const chosen = p.responses[answers[p.id] ?? -1];
          const right = p.responses.find((r) => r.best)!;
          return (
            <li key={p.id} className={chosen?.best ? 'hit' : 'miss'}>
              <strong>
                {chosen?.best ? '✓' : '✗'} <code>{p.command}</code>:{' '}
                {DECISION_LABELS[right.decision]}
              </strong>{' '}
              (<InlineMarkdown text={right.text} />
              ). <InlineMarkdown text={right.why} />
              {chosen && !chosen.best && (
                <span className="mu">
                  {' '}
                  You chose “<InlineMarkdown text={chosen.text} />
                  ”: <InlineMarkdown text={chosen.why} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className="lbl">The incident</span>
      {twisted ? (
        <p>
          Your plan had {needed.filter((s) => steps.includes(s)).length} of the {needed.length}{' '}
          steps needed
          {steps[0]?.role === 'first' ? ', with the right first step' : ''}
          {wrong.length ? `, and ${wrong.length} wrong step(s)` : ''}. First:{' '}
          <InlineMarkdown text={item.incident.steps.find((s) => s.role === 'first')!.text} />.{' '}
          {wrong.map((s) => (
            <span key={s.text}>
              “<InlineMarkdown text={s.text} />
              ”: <InlineMarkdown text={s.why} />{' '}
            </span>
          ))}
        </p>
      ) : (
        <p className="mu">
          The incident never happened: answer at least {INCIDENT_AFTER} proposals.
        </p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
