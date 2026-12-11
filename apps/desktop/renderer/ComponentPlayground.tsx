import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  COMPONENT_CASES,
  COMPONENT_OWN_FIELDS,
  SPLIT_VERDICTS,
  TRACE_VERDICTS,
  FEEDBACK_VERDICTS,
  type ComponentCase,
  type SplitVerdict,
  type TraceVerdict,
  type FeedbackVerdict,
} from './component-cases.js';
import {
  COMPONENT_FIELDS,
  COMPONENT_STAGES,
  PREVIEW_STATES,
  PREVIEW_WIDTHS,
  componentFlow,
  componentNames,
  componentResult,
  markPreviewed,
  previewedPairs,
  stateLine,
  type PreviewState,
  type PreviewWidth,
} from './component-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './component-playground.css';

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

export interface ComponentPracticeProgress {
  readonly splitRight: boolean;
  readonly splitCount: number;
  readonly splitTotal: number;
  readonly traceRight: boolean;
  readonly traceCount: number;
  readonly traceTotal: number;
  readonly ownerRight: boolean;
  readonly feedbackRight: boolean;
  readonly feedbackCount: number;
  readonly feedbackTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const componentPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: ComponentCase = COMPONENT_CASES[0]!,
): ComponentPracticeProgress => {
  const split = readObject(next.practiceSplit);
  const trace = readObject(next.practiceTrace);
  const feedback = readObject(next.practiceFeedback);
  const splitCount = item.split.filter((row) => split[row.id] === row.verdict).length;
  const splitRight =
    next.practiceSplitChecked === 'true' &&
    item.split.every((row) => split[row.id] === row.verdict);
  const traceCount = item.trace.filter((row) => trace[row.id] === row.verdict).length;
  const traceRight =
    splitRight &&
    next.practiceTraceChecked === 'true' &&
    item.trace.every((row) => trace[row.id] === row.verdict);
  const ownerIndex = Number.parseInt(next.practiceOwner ?? '', 10);
  const ownerRight =
    traceRight &&
    next.practiceOwnerChecked === 'true' &&
    Number.isInteger(ownerIndex) &&
    ownerIndex === item.ownerAnswer;
  const feedbackCount = item.feedback.filter((row) => feedback[row.id] === row.verdict).length;
  const feedbackRight =
    ownerRight &&
    next.practiceFeedbackChecked === 'true' &&
    item.feedback.every((row) => feedback[row.id] === row.verdict);
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    feedbackRight &&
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
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Split: ${splitCount}/${item.split.length}${splitRight ? ' (right)' : ''}`,
    `Trace: ${traceCount}/${item.trace.length}${traceRight ? ' (right)' : ''}`,
    `Owner: ${ownerRight ? 'right' : 'not right yet'}`,
    `Feedback: ${feedbackCount}/${item.feedback.length}${feedbackRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    splitRight,
    splitCount,
    splitTotal: item.split.length,
    traceRight,
    traceCount,
    traceTotal: item.trace.length,
    ownerRight,
    feedbackRight,
    feedbackCount,
    feedbackTotal: item.feedback.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface ComponentPlaygroundProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const ComponentPlayground = ({
  projectName,
  session,
  onChangeField,
}: ComponentPlaygroundProps) => {
  const slots = useLabSlots();
  const lab = { keepFields: COMPONENT_OWN_FIELDS };
  const mode = labModeOf(lab, session) ?? 'own';
  const [active, setActive] = useState<string>(COMPONENT_STAGES[0]!.id);
  const item =
    COMPONENT_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    COMPONENT_CASES[0]!;
  const splitChoices = readObject(session?.practiceSplit);
  const traceChoices = readObject(session?.practiceTrace);
  const feedbackChoices = readObject(session?.practiceFeedback);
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
  const progress = componentPracticeProgress(session ?? {}, item);
  const splitChecked = session?.practiceSplitChecked === 'true';
  const traceChecked = session?.practiceTraceChecked === 'true';
  const ownerChecked = session?.practiceOwnerChecked === 'true';
  const feedbackChecked = session?.practiceFeedbackChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const splitRevealed = splitChecked && stepRevealed(session, 'split');
  const traceRevealed = traceChecked && stepRevealed(session, 'trace');
  const ownerRevealed = ownerChecked && stepRevealed(session, 'owner');
  const feedbackRevealed = feedbackChecked && stepRevealed(session, 'feedback');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', componentPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="component-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="component-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const chooseSplit = (id: string, verdict: SplitVerdict) =>
    clearTwist({
      practiceSplit: JSON.stringify({ ...splitChoices, [id]: verdict }),
      practiceSplitChecked: '',
    });
  const checkSplit = () =>
    savePractice({
      practiceSplitChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'split'),
    });
  const chooseTrace = (id: string, verdict: TraceVerdict) =>
    clearTwist({
      practiceTrace: JSON.stringify({ ...traceChoices, [id]: verdict }),
      practiceTraceChecked: '',
    });
  const checkTrace = () =>
    savePractice({
      practiceTraceChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'trace'),
    });
  const chooseOwner = (index: number) =>
    clearTwist({ practiceOwner: String(index), practiceOwnerChecked: '' });
  const checkOwner = () =>
    savePractice({
      practiceOwnerChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'owner'),
    });
  const chooseFeedback = (id: string, verdict: FeedbackVerdict) =>
    clearTwist({
      practiceFeedback: JSON.stringify({ ...feedbackChoices, [id]: verdict }),
      practiceFeedbackChecked: '',
    });
  const checkFeedback = () => {
    const fields: Record<string, string> = {
      practiceFeedbackChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'feedback'),
    };
    if (
      componentPracticeProgress(
        {
          ...(session ?? {}),
          practiceFeedbackChecked: 'true',
          practiceFeedback: session?.practiceFeedback ?? '',
        },
        item,
      ).feedbackRight
    )
      fields[CASE_FIELDS.twist] = item.id;
    savePractice(fields);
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
    <aside className="component-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.splitRight ? 'Screen split' : 'Screen not split yet'}</p>
        {progress.splitRight && (
          <p>{progress.traceRight ? 'Data traced' : 'Data not traced yet'}</p>
        )}
        {progress.traceRight && (
          <p>{progress.ownerRight ? 'Owner chosen' : 'Owner not chosen yet'}</p>
        )}
        {progress.ownerRight && (
          <p>{progress.feedbackRight ? 'States judged' : 'States not judged yet'}</p>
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
              'practiceSplit',
              'practiceSplitChecked',
              'practiceTrace',
              'practiceTraceChecked',
              'practiceOwner',
              'practiceOwnerChecked',
              'practiceFeedback',
              'practiceFeedbackChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceStepTries',
              'practiceResult',
              CASE_FIELDS.twist,
              'labTwist',
            ])
              onChangeField(field, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className={`component-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="component-practice-main">
        {progress.closed ? (
          <section className="component-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.split.map((row) => (
              <article className="component-debrief-row" key={row.id}>
                <p><strong>{row.text}</strong></p>
                <p>Your verdict: {SPLIT_VERDICTS.find((choice) => choice.id === splitChoices[row.id])?.label ?? 'Not chosen'}</p>
                <p>Right verdict: {SPLIT_VERDICTS.find((choice) => choice.id === row.verdict)?.label}. {row.why}</p>
              </article>
            ))}
            {item.trace.map((row) => (
              <article className="component-debrief-row" key={row.id}>
                <p><strong>{row.text}</strong></p>
                <p>Your verdict: {TRACE_VERDICTS.find((choice) => choice.id === traceChoices[row.id])?.label ?? 'Not chosen'}</p>
                <p>Right verdict: {TRACE_VERDICTS.find((choice) => choice.id === row.verdict)?.label}. {row.why}</p>
              </article>
            ))}
            <article className="component-debrief-row">
              <p><strong>{item.ownerQuestion}</strong></p>
              <p>Your choice: {item.owners[Number.parseInt(session?.practiceOwner ?? '', 10)] ?? 'Not chosen'}</p>
              <p>{item.ownerWhy}</p>
            </article>
            {item.feedback.map((row) => (
              <article className="component-debrief-row" key={row.id}>
                <p><strong>{row.state}: {row.text}</strong></p>
                <p>Your verdict: {FEEDBACK_VERDICTS.find((choice) => choice.id === feedbackChoices[row.id])?.label ?? 'Not chosen'}</p>
                <p>Right verdict: {FEEDBACK_VERDICTS.find((choice) => choice.id === row.verdict)?.label}. {row.why}</p>
              </article>
            ))}
            <article className="component-debrief-row">
              <p><strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}</p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="component-practice-card" aria-label="Case card">
              <p><strong>Project: {item.project}</strong></p>
              <p><strong>Screen: {item.screen}</strong></p>
              <div><strong>Title: {item.title}</strong><p>{item.brief}</p></div>
              <div><strong>The sketch</strong><pre className="component-pre">{item.sketch.join('\n')}</pre></div>
              <div>
                <strong>What a user can see and do</strong>
                <ul>{item.behaviour.map((text) => <li key={text}>{text}</li>)}</ul>
              </div>
            </section>
            {hint('split')}
            <section className="component-step" aria-label="Split the screen">
              <h3>Split the screen</h3>
              {item.split.map((row) => {
                const chosen = splitChoices[row.id];
                const right = chosen === row.verdict;
                return (
                  <article className="component-row" aria-label={row.text} key={row.id}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div className="component-verdict-buttons" role="group" aria-label={`Split verdict for ${row.text}`}>
                      {SPLIT_VERDICTS.map((choice) => (
                        <button type="button" className="bt sm" title={choice.meaning} aria-pressed={chosen === choice.id} key={choice.id} onClick={() => chooseSplit(row.id, choice.id)}>{choice.label}</button>
                      ))}
                    </div>
                    {splitChecked && chosen && <p className={`component-verdict ${right ? 'ok' : 'wrong'}`}>{right ? 'Right' : 'Look again…'}</p>}
                    {(progress.splitRight || splitRevealed) && <p className="component-practice-reason">{SPLIT_VERDICTS.find((c) => c.id === row.verdict)?.label}. {row.why}</p>}
                  </article>
                );
              })}
              <button type="button" className="bt pr" onClick={checkSplit}>{progress.splitRight ? '✓ Screen split' : 'Check split'}</button>
            </section>
            {progress.splitRight && (
              <>
                {hint('trace')}
                <section className="component-step" aria-label="Trace data and events">
                  <h3>Trace data and events</h3>
                  {item.trace.map((row) => {
                    const chosen = traceChoices[row.id];
                    const right = chosen === row.verdict;
                    return (
                      <article className="component-row" aria-label={row.text} key={row.id}>
                        <p>{row.text}</p>
                        {hint(row.id)}
                        <div className="component-verdict-buttons" role="group" aria-label={`Trace verdict for ${row.text}`}>
                          {TRACE_VERDICTS.map((choice) => (
                            <button type="button" className="bt sm" title={choice.meaning} aria-pressed={chosen === choice.id} key={choice.id} onClick={() => chooseTrace(row.id, choice.id)}>{choice.label}</button>
                          ))}
                        </div>
                        {traceChecked && chosen && <p className={`component-verdict ${right ? 'ok' : 'wrong'}`}>{right ? 'Right' : 'Look again…'}</p>}
                        {(progress.traceRight || traceRevealed) && <p className="component-practice-reason">{TRACE_VERDICTS.find((c) => c.id === row.verdict)?.label}. {row.why}</p>}
                      </article>
                    );
                  })}
                  <button type="button" className="bt pr" onClick={checkTrace}>{progress.traceRight ? '✓ Data traced' : 'Check trace'}</button>
                </section>
                {progress.traceRight && (
                  <>
                    {hint('owner')}
                    <section className="component-step" aria-label="Who owns the data">
                      <h3>Who owns the data?</h3>
                      <p>{item.ownerQuestion}</p>
                      <fieldset className="component-owner-options">
                        {item.owners.map((owner, index) => (
                          <label className="component-radio" key={owner}>
                            <input type="radio" name="component-owner" checked={session?.practiceOwner === String(index)} onChange={() => chooseOwner(index)} />
                            <span>{owner}</span>
                          </label>
                        ))}
                      </fieldset>
                      {ownerChecked && <p className={`component-verdict ${progress.ownerRight ? 'ok' : 'wrong'}`}>{progress.ownerRight ? 'Right' : 'Look again…'}</p>}
                      {(progress.ownerRight || ownerRevealed) && <p className="component-practice-reason">{item.ownerWhy}</p>}
                      <button type="button" className="bt pr" onClick={checkOwner}>{progress.ownerRight ? '✓ Owner chosen' : 'Check owner'}</button>
                    </section>
                    {progress.ownerRight && (
                      <>
                        {hint('feedback')}
                        <section className="component-step" aria-label="Judge what each state shows">
                          <h3>Judge what each state shows</h3>
                          {item.feedback.map((row) => {
                            const chosen = feedbackChoices[row.id];
                            const right = chosen === row.verdict;
                            return (
                              <article className="component-row" aria-label={row.state} key={row.id}>
                                <p><span className="tag">{row.state}</span> {row.text}</p>
                                {hint(row.id)}
                                <div className="component-verdict-buttons" role="group" aria-label={`Feedback verdict for ${row.state}`}>
                                  {FEEDBACK_VERDICTS.map((choice) => (
                                    <button type="button" className="bt sm" title={choice.meaning} aria-pressed={chosen === choice.id} key={choice.id} onClick={() => chooseFeedback(row.id, choice.id)}>{choice.label}</button>
                                  ))}
                                </div>
                                {feedbackChecked && chosen && <p className={`component-verdict ${right ? 'ok' : 'wrong'}`}>{right ? 'Right' : 'Look again…'}</p>}
                                {(progress.feedbackRight || feedbackRevealed) && <p className="component-practice-reason">{FEEDBACK_VERDICTS.find((c) => c.id === row.verdict)?.label}. {row.why}</p>}
                              </article>
                            );
                          })}
                          <button type="button" className="bt pr" onClick={checkFeedback}>{progress.feedbackRight ? '✓ States judged' : 'Check states'}</button>
                        </section>
                        {progress.feedbackRight && session?.labTwist === item.id && (
                          <section className="component-step" aria-label="Twist">
                            <h3>Twist</h3>
                            <p className="component-twist-banner">{item.twist}</p>
                            <fieldset className="component-owner-options">
                              {item.twistOptions.map((option, index) => (
                                <label className="component-radio" key={option}>
                                  <input type="radio" name="component-twist" checked={session?.practiceTwist === String(index)} onChange={() => chooseTwist(index)} />
                                  <span>{option}</span>
                                </label>
                              ))}
                            </fieldset>
                            {twistChecked && <p className={`component-verdict ${progress.twistRight ? 'ok' : 'wrong'}`}>{progress.twistRight ? 'Right' : 'Look again…'}</p>}
                            {(progress.twistRight || twistRevealed) && <p className="component-practice-reason">{item.twistWhy}</p>}
                            <button type="button" className="bt pr" onClick={checkTwist}>Check ruling</button>
                            {progress.twistRight && <p role="status" className="component-case-status">Case complete — File my verdict</p>}
                          </section>
                        )}
                      </>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const flow = componentFlow(session ?? {});
  const saveOwnField = (field: string, value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', componentResult(next));
  };
  const state = PREVIEW_STATES.includes(session?.state as PreviewState)
    ? (session!.state as PreviewState)
    : 'Loaded';
  const viewport = PREVIEW_WIDTHS.includes(session?.viewport as PreviewWidth)
    ? (session!.viewport as PreviewWidth)
    : '390';
  const name = session?.name ?? '';
  const previewLine = stateLine(session ?? {}, state);
  const pairs = previewedPairs(session ?? {});

  const preview = (
    <div className="component-preview-controls">
      <div role="group" aria-label="Preview state" className="component-preview-buttons">
        {PREVIEW_STATES.map((previewState) => (
          <button
            type="button"
            className="bt sm"
            aria-pressed={state === previewState}
            key={previewState}
            onClick={() => {
              const next = {
                ...(session ?? {}),
                state: previewState,
                viewport,
                previewed: markPreviewed(session ?? {}, previewState, viewport),
              };
              onChangeField('state', previewState);
              onChangeField('viewport', viewport);
              onChangeField('previewed', next.previewed);
              onChangeField('result', componentResult(next));
            }}
          >
            {previewState}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Preview width" className="component-preview-buttons">
        {PREVIEW_WIDTHS.map((previewWidth) => (
          <button
            type="button"
            className="bt sm"
            aria-pressed={viewport === previewWidth}
            key={previewWidth}
            onClick={() => {
              const next = {
                ...(session ?? {}),
                state,
                viewport: previewWidth,
                previewed: markPreviewed(session ?? {}, state, previewWidth),
              };
              onChangeField('state', state);
              onChangeField('viewport', previewWidth);
              onChangeField('previewed', next.previewed);
              onChangeField('result', componentResult(next));
            }}
          >
            {previewWidth} px
          </button>
        ))}
      </div>
      <article
        className={`component-preview-frame ${viewport === '390' ? 'narrow' : 'wide'}`}
        aria-label={`${name || 'Untitled component'} preview, ${state}, ${viewport} px`}
      >
        <strong>{name || 'Untitled component'}</strong>
        {state === 'Loading' && (
          <div className="component-skeletons" aria-hidden="true">
            <span />
            <span />
          </div>
        )}
        {state === 'Error' && <span className="tag er">Error</span>}
        {previewLine ? <p>{previewLine}</p> : <p className="sm mu">Write what {state} shows above</p>}
      </article>
      <p className="sm mu">Previewed {pairs.length} of 8</p>
      <p className="sm mu">A local mock of your plan: no component code runs.</p>
    </div>
  );

  const stage = flow.stages.find((candidate) => candidate.id === active) ?? flow.stages[0]!;
  const textField = COMPONENT_FIELDS[stage.id] ?? stage.id;
  const names = componentNames(session ?? {});
  const editor = (
    <>
      {stage.id === 'states' && (
        <>
          <label className="c">
            <span className="lbl">Component name</span>
            <input
              className="in"
              aria-label="Component name"
              placeholder="HabitCard"
              value={name}
              onChange={(event) => saveOwnField('name', event.currentTarget.value)}
            />
          </label>
          {names.length > 0 && (
            <div className="component-name-buttons" aria-label="Components from plan">
              {names.map((componentName) => (
                <button
                  type="button"
                  className="bt sm"
                  key={componentName}
                  onClick={() => saveOwnField('name', componentName)}
                >
                  {componentName}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <textarea
        aria-label={stage.label}
        className="in own-flow-area"
        placeholder={stage.help}
        value={session?.[textField] ?? ''}
        onChange={(event) => saveOwnField(textField, event.currentTarget.value)}
      />
      {stage.id === 'states' && preview}
    </>
  );
  const sheet = (
    <>
      <div className="own-flow-sheet-title">
        <strong>Component plan</strong>
      </div>
      {flow.stages.map((sheetStage) => {
        const field = COMPONENT_FIELDS[sheetStage.id] ?? sheetStage.id;
        const text = session?.[field]?.trim() ?? '';
        const firstLine = text.split('\n').find((line) => line.trim())?.trim();
        return (
          <button
            type="button"
            className={`own-flow-sheet-section${sheetStage.id === active ? ' on' : ''}`}
            aria-current={sheetStage.id === active ? 'true' : undefined}
            key={sheetStage.id}
            onClick={() => setActive(sheetStage.id)}
          >
            <span>{sheetStage.label}</span>
            {firstLine ? <small>{firstLine}</small> : <small className="own-flow-sheet-empty">Not written yet</small>}
          </button>
        );
      })}
      <p className="component-sheet-note sm mu">
        These checks read your text. They cannot see your project: open it, and ask the Guide.
      </p>
    </>
  );

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Component stages"
      checksLabel="Component checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="pn component-playground"
      id="phase-six-components"
      aria-label={`${projectName || 'My project'} Component Playground`}
    >
      <div className="ph">
        <h2>Component Playground</h2>
        <div className="component-mode-toggle" role="group" aria-label="Component Playground mode">
          <button
            type="button"
            className="bt sm"
            aria-pressed={mode === 'own'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'own')}
          >
            Own project
          </button>
          <button
            type="button"
            className="bt sm"
            aria-pressed={mode === 'practice'}
            onClick={() => onChangeField(LAB_MODE_FIELD, 'practice')}
          >
            Practice cases
          </button>
        </div>
      </div>
      {mode === 'own' ? (
        <div className="pb component-own">
          <div className="component-own-tags">
            <span className="tag">Output: Component plan</span>
            <span className="tag">{stagesReady(flow)} of 7 stages ready</span>
          </div>
          {own}
        </div>
      ) : (
        <div className="pb component-practice-pb">
          {practice}
        </div>
      )}
    </section>
  );
};
        ) : (
          <>
            <section className="component-practice-card" aria-label="Case card">
              <p><strong>Project: {item.project}</strong></p>
              <p><strong>Screen: {item.screen}</strong></p>
              <div>
                <strong>Title: {item.title}</strong>
                <p>{item.brief}</p>
              </div>
              <div>
                <strong>The sketch</strong>
                <pre className="component-pre">{item.sketch.join('\n')}</pre>
              </div>
              <div>
                <strong>What a user can see and do</strong>
                <ul>
                  {item.behaviour.map((text) => <li key={text}>{text}</li>)}
                </ul>
              </div>
            </section>

            {hint('split')}
            <section className="component-step" aria-label="Split the screen">
              <h3>Split the screen</h3>
              {item.split.map((row) => {
                const chosen = splitChoices[row.id];
                const right = chosen === row.verdict;
                const revealed = splitRevealed;
                return (
                  <article className="component-row" aria-label={row.text} key={row.id}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div className="component-verdict-buttons" role="group" aria-label={`Split verdict for ${row.text}`}>
                      {SPLIT_VERDICTS.map((choice) => (
                        <button
                          type="button"
                          className="bt sm"
                          title={choice.meaning}
                          aria-pressed={chosen === choice.id}
                          key={choice.id}
                          onClick={() => chooseSplit(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {splitChecked && chosen && (
                      <p className={`component-verdict ${right ? 'ok' : 'wrong'}`}>
                        {right ? 'Right' : 'Look again…'}
                      </p>
                    )}
                    {(progress.splitRight || revealed) && (
                      <p className="component-practice-reason">{SPLIT_VERDICTS.find((c) => c.id === row.verdict)?.label}. {row.why}</p>
                    )}
                  </article>
                );
              })}
              <button type="button" className="bt pr" onClick={checkSplit}>
                {progress.splitRight ? '✓ Screen split' : 'Check split'}
              </button>
            </section>

            {progress.splitRight && (
              <>
                {hint('trace')}
                <section className="component-step" aria-label="Trace data and events">
                  <h3>Trace data and events</h3>
                  {item.trace.map((row) => {
                    const chosen = traceChoices[row.id];
                    const right = chosen === row.verdict;
                    return (
                      <article className="component-row" aria-label={row.text} key={row.id}>
                        <p>{row.text}</p>
                        {hint(row.id)}
                        <div className="component-verdict-buttons" role="group" aria-label={`Trace verdict for ${row.text}`}>
                          {TRACE_VERDICTS.map((choice) => (
                            <button
                              type="button"
                              className="bt sm"
                              title={choice.meaning}
                              aria-pressed={chosen === choice.id}
                              key={choice.id}
                              onClick={() => chooseTrace(row.id, choice.id)}
                            >
                              {choice.label}
                            </button>
                          ))}
                        </div>
                        {traceChecked && chosen && (
                          <p className={`component-verdict ${right ? 'ok' : 'wrong'}`}>
                            {right ? 'Right' : 'Look again…'}
                          </p>
                        )}
                        {(progress.traceRight || traceRevealed) && (
                          <p className="component-practice-reason">{TRACE_VERDICTS.find((c) => c.id === row.verdict)?.label}. {row.why}</p>
                        )}
                      </article>
                    );
                  })}
                  <button type="button" className="bt pr" onClick={checkTrace}>
                    {progress.traceRight ? '✓ Data traced' : 'Check trace'}
                  </button>
                </section>

                {progress.traceRight && (
                  <>
                    {hint('owner')}
                    <section className="component-step" aria-label="Who owns the data">
                      <h3>Who owns the data?</h3>
                      <p>{item.ownerQuestion}</p>
                      <fieldset className="component-owner-options">
                        {item.owners.map((owner, index) => (
                          <label className="component-radio" key={owner}>
                            <input
                              type="radio"
                              name="component-owner"
                              checked={session?.practiceOwner === String(index)}
                              onChange={() => chooseOwner(index)}
                            />
                            <span>{owner}</span>
                          </label>
                        ))}
                      </fieldset>
                      {ownerChecked && (progress.ownerRight
                        ? <p className="component-verdict ok">Right</p>
                        : <p className="component-verdict wrong">Look again…</p>)}
                      {(progress.ownerRight || ownerRevealed) && (
                        <p className="component-practice-reason">{item.ownerWhy}</p>
                      )}
                      <button type="button" className="bt pr" onClick={checkOwner}>
                        {progress.ownerRight ? '✓ Owner chosen' : 'Check owner'}
                      </button>
                    </section>

