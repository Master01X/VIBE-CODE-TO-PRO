import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  FACT_SECTIONS,
  HANDOFF_CASES,
  HANDOFF_OWN_FIELDS,
  NOTE_LINE_VERDICTS,
  SESSION_DECISIONS,
  type FactSection,
  type HandoffCase,
  type NoteLineVerdict,
  type SessionDecision,
} from './handoff-cases.js';
import {
  HANDOFF_FIELDS,
  HANDOFF_STAGES,
  handoffFlow,
  handoffFromLoop,
  handoffPrompt,
  handoffResult,
  itemLines,
} from './handoff-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';
import './handoff-notes.css';

const readObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? Object.fromEntries(Object.entries(parsed).filter(([, value]) => typeof value === 'string'))
      : {};
  } catch {
    return {};
  }
};

export interface HandoffPracticeProgress {
  readonly factsRight: boolean;
  readonly factsCount: number;
  readonly factsTotal: number;
  readonly draftRight: boolean;
  readonly draftCount: number;
  readonly draftTotal: number;
  readonly messageRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const handoffPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: HandoffCase = HANDOFF_CASES[0]!,
): HandoffPracticeProgress => {
  const facts = readObject(next.practiceFacts);
  const draft = readObject(next.practiceDraft);
  const factsCount = item.facts.filter((row) => facts[row.id] === row.section).length;
  const factsRight =
    next.practiceFactsChecked === 'true' &&
    item.facts.every((row) => facts[row.id] === row.section);
  const draftCount =
    item.draft.filter((row) => draft[row.id] === row.verdict).length +
    (next.practiceDecision === item.decision ? 1 : 0);
  const draftRight =
    factsRight &&
    next.practiceDraftChecked === 'true' &&
    item.draft.every((row) => draft[row.id] === row.verdict) &&
    next.practiceDecision === item.decision;
  const messageIndex = Number.parseInt(next.practiceMessage ?? '', 10);
  const messageRight =
    draftRight &&
    next.practiceMessageChecked === 'true' &&
    Number.isInteger(messageIndex) &&
    messageIndex === item.messageAnswer;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    messageRight &&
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
    // Invalid saved hint data counts as no hints used.
  }
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Facts: ${factsCount}/${item.facts.length}${factsRight ? ' (right)' : ''}`,
    `Draft: ${draftCount}/${item.draft.length + 1}${draftRight ? ' (right)' : ''}`,
    `Move: ${messageRight ? 'right' : 'not right yet'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    factsRight,
    factsCount,
    factsTotal: item.facts.length,
    draftRight,
    draftCount,
    draftTotal: item.draft.length + 1,
    messageRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface HandoffNotesProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly loop: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const HandoffNotes = ({ projectName, session, loop, onChangeField }: HandoffNotesProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: HANDOFF_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(HANDOFF_STAGES[0]!.id);
  const [copyStatus, setCopyStatus] = useState('');
  const [savedStatus, setSavedStatus] = useState(false);
  const item =
    HANDOFF_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    HANDOFF_CASES[0]!;
  const factChoices = readObject(session?.practiceFacts);
  const draftChoices = readObject(session?.practiceDraft);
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
  const progress = handoffPracticeProgress(session ?? {}, item);
  const factsChecked = session?.practiceFactsChecked === 'true';
  const draftChecked = session?.practiceDraftChecked === 'true';
  const messageChecked = session?.practiceMessageChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const factsRevealed = factsChecked && stepRevealed(session, 'facts');
  const draftRevealed = draftChecked && stepRevealed(session, 'draft');
  const decisionRevealed = draftChecked && stepRevealed(session, 'decision');
  const messageRevealed = messageChecked && stepRevealed(session, 'message');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', handoffPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="handoff-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="handoff-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const chooseFact = (id: string, section: FactSection) =>
    clearTwist({
      practiceFacts: JSON.stringify({ ...factChoices, [id]: section }),
      practiceFactsChecked: '',
    });
  const checkFacts = () =>
    savePractice({
      practiceFactsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'facts'),
    });
  const chooseDraft = (id: string, verdict: NoteLineVerdict) =>
    clearTwist({
      practiceDraft: JSON.stringify({ ...draftChoices, [id]: verdict }),
      practiceDraftChecked: '',
    });
  const chooseDecision = (decision: SessionDecision) =>
    clearTwist({ practiceDecision: decision, practiceDraftChecked: '' });
  const checkDraft = () =>
    savePractice({
      practiceDraftChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'draft'),
    });
  const chooseMessage = (index: number) =>
    clearTwist({ practiceMessage: String(index), practiceMessageChecked: '' });
  const checkMessage = () => {
    const isRight =
      Number.parseInt(session?.practiceMessage ?? '', 10) === item.messageAnswer && draftRight;
    savePractice({
      practiceMessageChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'message'),
      ...(isRight ? { [CASE_FIELDS.twist]: item.id } : {}),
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
  const draftRight = progress.draftRight;

  const practiceSide = (
    <aside className="handoff-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.factsRight ? 'Facts sorted' : 'Facts not sorted yet'}</p>
        {progress.factsRight && (
          <p>{progress.draftRight ? 'Note reviewed' : 'Note not reviewed yet'}</p>
        )}
        {progress.draftRight && (
          <p>{progress.messageRight ? 'Move chosen' : 'Move not chosen yet'}</p>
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
              'practiceFacts',
              'practiceFactsChecked',
              'practiceDraft',
              'practiceDecision',
              'practiceDraftChecked',
              'practiceMessage',
              'practiceMessageChecked',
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
    <div className={`handoff-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="handoff-practice-main">
        {progress.closed ? (
          <section className="handoff-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.facts.map((row) => {
              const learner = FACT_SECTIONS.find((choice) => choice.id === factChoices[row.id]);
              const right = FACT_SECTIONS.find((choice) => choice.id === row.section);
              return (
                <article className="handoff-debrief-row" key={row.id}>
                  <p>
                    <strong>{row.text}</strong>
                  </p>
                  <p>Your section: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right section: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            {item.draft.map((row) => {
              const learner = NOTE_LINE_VERDICTS.find(
                (choice) => choice.id === draftChoices[row.id],
              );
              const right = NOTE_LINE_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="handoff-debrief-row" key={row.id}>
                  <pre>{row.line}</pre>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="handoff-debrief-row">
              <p>
                <strong>Your decision:</strong>{' '}
                {SESSION_DECISIONS.find((choice) => choice.id === session?.practiceDecision)
                  ?.label ?? 'Not chosen'}
              </p>
              <p>{item.decisionWhy}</p>
            </article>
            <article className="handoff-debrief-row">
              <p>
                <strong>Your move:</strong>{' '}
                {item.messages[Number.parseInt(session?.practiceMessage ?? '', 10)] ?? 'Not chosen'}
              </p>
              <p>{item.messageWhy}</p>
            </article>
            <article className="handoff-debrief-row">
              <p>
                <strong>Twist ruling:</strong>{' '}
                {item.twistOptions[Number.parseInt(session?.practiceTwist ?? '', 10)] ??
                  'Not ruled'}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="handoff-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>What the chat said</strong>
              </p>
              <ol>
                {item.chat.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
              <p>
                <strong>What Git, the tests and the browser showed</strong>
              </p>
              <pre className="handoff-evidence">
                {item.evidence.map((line, index) => (
                  <span
                    className={
                      line.startsWith('$ ')
                        ? 'handoff-command'
                        : line.startsWith('✓')
                          ? 'handoff-pass'
                          : line.startsWith('✗')
                            ? 'handoff-fail'
                            : ''
                    }
                    key={`${line}-${index}`}
                  >
                    {line}
                    {index < item.evidence.length - 1 ? '\n' : ''}
                  </span>
                ))}
              </pre>
            </section>

            <section className="handoff-facts" aria-label="Sort the facts">
              <h3>1. Sort the facts</h3>
              {hint('facts')}
              {item.facts.map((row) => {
                const learner = factChoices[row.id];
                const rowRight = factsChecked && learner === row.section;
                const rowWrong = factsChecked && learner !== row.section;
                const revealRow = rowRight || factsRevealed;
                return (
                  <article className="handoff-fact-row" key={row.id} aria-label={row.text}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div
                      className="handoff-chips"
                      role="group"
                      aria-label={`Section for ${row.text}`}
                    >
                      {FACT_SECTIONS.map((choice) => (
                        <button
                          type="button"
                          className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                          title={choice.meaning}
                          aria-pressed={learner === choice.id}
                          key={choice.id}
                          onClick={() => chooseFact(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="handoff-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="handoff-practice-reason">
                        <strong>
                          {FACT_SECTIONS.find((choice) => choice.id === row.section)?.label}
                        </strong>
                        . {row.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.factsRight ? (
                <span className="handoff-verdict ok">✓ Facts sorted</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkFacts}>
                  Check sorting
                </button>
              )}
            </section>

            {progress.factsRight && (
              <section className="handoff-draft" aria-label="Review the drafted note">
                <h3>2. Review the drafted note</h3>
                <p>
                  <strong>The AI drafted this PROGRESS.md</strong>
                </p>
                {hint('draft')}
                {item.draft.map((row) => {
                  const learner = draftChoices[row.id];
                  const rowRight = draftChecked && learner === row.verdict;
                  const rowWrong = draftChecked && learner !== row.verdict;
                  const revealRow = rowRight || draftRevealed;
                  return (
                    <article className="handoff-draft-row" key={row.id} aria-label={row.line}>
                      <pre>{row.line}</pre>
                      {hint(row.id)}
                      <div
                        className="handoff-chips"
                        role="group"
                        aria-label={`Verdict for ${row.line}`}
                      >
                        {NOTE_LINE_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={learner === choice.id}
                            key={choice.id}
                            onClick={() => chooseDraft(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="handoff-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="handoff-practice-reason">
                          <strong>
                            {NOTE_LINE_VERDICTS.find((choice) => choice.id === row.verdict)?.label}
                          </strong>
                          . {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                <fieldset className="handoff-decision">
                  <legend>How should the next session start?</legend>
                  {hint('decision')}
                  {SESSION_DECISIONS.map((choice) => (
                    <label className="handoff-radio" key={choice.id}>
                      <input
                        type="radio"
                        name="practiceDecision"
                        checked={session?.practiceDecision === choice.id}
                        onChange={() => chooseDecision(choice.id)}
                      />
                      <span>
                        <strong>{choice.label}</strong> — {choice.meaning}
                      </span>
                    </label>
                  ))}
                </fieldset>
                {draftChecked && session?.practiceDecision !== item.decision && (
                  <p className="handoff-verdict wrong">Look again at your decision</p>
                )}
                {session?.practiceDecision === item.decision &&
                  draftChecked &&
                  (decisionRevealed ||
                  item.draft.every((row) => draftChoices[row.id] === row.verdict) ? (
                    <p className="handoff-practice-reason">{item.decisionWhy}</p>
                  ) : null)}
                {progress.draftRight ? (
                  <span className="handoff-verdict ok">✓ Note reviewed</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkDraft}>
                    Check review
                  </button>
                )}
              </section>
            )}

            {progress.draftRight && (
              <section className="handoff-message" aria-label="Your next move">
                <h3>3. Your next move</h3>
                {hint('message')}
                <div className="handoff-messages" role="group" aria-label="Next move">
                  {item.messages.map((message, index) => (
                    <button
                      type="button"
                      className={`bt${session?.practiceMessage === String(index) ? ' pr' : ''}${message.startsWith('$ ') ? ' handoff-monospace' : ''}`}
                      aria-pressed={session?.practiceMessage === String(index)}
                      key={message}
                      onClick={() => chooseMessage(index)}
                    >
                      {message}
                    </button>
                  ))}
                </div>
                {messageChecked && session?.practiceMessage !== String(item.messageAnswer) && (
                  <p className="handoff-verdict wrong">Look again…</p>
                )}
                {(messageChecked && session?.practiceMessage === String(item.messageAnswer)) ||
                messageRevealed ? (
                  <p className="handoff-practice-reason">{item.messageWhy}</p>
                ) : null}
                {progress.messageRight ? (
                  <span className="handoff-verdict ok">✓ Move chosen</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkMessage}>
                    Check move
                  </button>
                )}
              </section>
            )}

            {progress.messageRight && session?.labTwist === item.id && (
              <section className="handoff-twist" aria-label="Twist">
                <h3>4. Twist</h3>
                {hint('twist')}
                <div className="handoff-chips" role="group" aria-label="Twist ruling">
                  {item.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      className={`bt${session?.practiceTwist === String(index) ? ' pr' : ''}`}
                      aria-pressed={session?.practiceTwist === String(index)}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {twistChecked && session?.practiceTwist !== String(item.twistAnswer) && (
                  <p className="handoff-verdict wrong">Look again…</p>
                )}
                {(twistChecked && session?.practiceTwist === String(item.twistAnswer)) ||
                twistRevealed ? (
                  <p className="handoff-practice-reason">{item.twistWhy}</p>
                ) : null}
                {progress.twistRight ? (
                  <p className="handoff-case-status" role="status">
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
      {practiceSide}
    </div>
  );

  const saveOwnField = (field: string, value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', handoffResult(next));
  };
  const fillFromLoop = () => {
    const draft = handoffFromLoop(loop ?? {});
    // One patch, so the export is built from both filled sections, not from stale values.
    const patch: Record<string, string> = {};
    if (!(session?.done ?? '').trim() && draft.done) patch.done = draft.done;
    if (!(session?.next ?? '').trim() && draft.next) patch.next = draft.next;
    if (!Object.keys(patch).length) return;
    for (const [field, value] of Object.entries(patch)) onChangeField(field, value);
    onChangeField('result', handoffResult({ ...(session ?? {}), ...patch }));
  };
  const sheetText = handoffResult(session ?? {});
  const unsafe = Object.entries(session ?? {})
    .filter(
      ([field]) =>
        HANDOFF_FIELDS[field] ||
        ['done', 'state', 'decisions', 'next', 'issues', 'doNotTouch'].includes(field),
    )
    .map(([, value]) => sensitiveReason(value))
    .find(Boolean);

  const ownEditor = (
    <div className="handoff-own-editor">
      {unsafe && (
        <p className="handoff-secret-warning" role="alert">
          Secret or personal data: {unsafe}. Remove it before saving or sharing.
        </p>
      )}
      {active === 'done' || active === 'next' ? (
        <button type="button" className="bt" onClick={fillFromLoop}>
          Fill from Build Loop
        </button>
      ) : null}
      {(active === 'done' || active === 'next') &&
      (session?.done ?? '').trim() &&
      (session?.next ?? '').trim() ? (
        <p className="sm mu">
          Completed work and Next steps are already written: clear one to refill.
        </p>
      ) : null}
      {!(handoffFromLoop(loop ?? {}).done || handoffFromLoop(loop ?? {}).next) &&
      (active === 'done' || active === 'next') ? (
        <p className="sm mu">The Build Loop Tracker has no finished loop yet.</p>
      ) : null}
      {active === 'state' && (
        <p className="sm mu">
          Check before you write: run your tests and git status, and say what you saw.
        </p>
      )}
      {active === 'next' && (
        <p className="sm mu">Write the checks for your first step in the Test Writer.</p>
      )}
      <textarea
        className="in own-flow-area"
        aria-label={HANDOFF_STAGES.find((stage) => stage.id === active)?.label}
        placeholder={HANDOFF_STAGES.find((stage) => stage.id === active)?.help}
        value={session?.[HANDOFF_FIELDS[active]!] ?? ''}
        onChange={(event) => saveOwnField(HANDOFF_FIELDS[active]!, event.currentTarget.value)}
      />
      <button
        type="button"
        className="bt pr"
        onClick={() => {
          const next = { ...(session ?? {}), savedLocally: 'true' };
          onChangeField('savedLocally', 'true');
          onChangeField('result', handoffResult(next));
          setSavedStatus(true);
        }}
      >
        Save draft locally
      </button>
      {savedStatus && (
        <span className="tag ok" role="status">
          Saved with this Spec Pack
        </span>
      )}
    </div>
  );

  const ownSheet = (
    <div className="handoff-own-sheet">
      <h3>PROGRESS.md</h3>
      <div className="handoff-own-sections">
        {HANDOFF_STAGES.map((stage) => {
          const field = HANDOFF_FIELDS[stage.id]!;
          const first = itemLines(session?.[field] ?? '')[0];
          return (
            <button
              type="button"
              className="own-flow-sheet-section"
              aria-current={active === stage.id ? 'step' : undefined}
              key={stage.id}
              onClick={() => setActive(stage.id)}
            >
              <strong>{stage.label}</strong>
              <span>{first ?? 'Not written yet'}</span>
            </button>
          );
        })}
      </div>
      <div className="handoff-own-prompt">
        <strong>Start the next session with</strong>
        <p>{handoffPrompt(session ?? {})}</p>
        <button
          type="button"
          className="bt sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(handoffPrompt(session ?? {}));
              setCopyStatus('Copied');
            } catch {
              setCopyStatus('Copy failed: select the text instead');
            }
          }}
        >
          Copy
        </button>
        {copyStatus && <span role="status">{copyStatus}</span>}
      </div>
      <pre className="handoff-own-export">{sheetText}</pre>
      <p className="sm mu">
        These checks read your text. They cannot see your project: run it, and ask the Guide.
      </p>
    </div>
  );

  return (
    <section className="handoff-notes">
      <header className="ph">
        <h2>Handoff Notes</h2>
        <div className="handoff-mode-toggle" role="group" aria-label="Handoff Notes mode">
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
          <div className="handoff-own-tags">
            <span className="tag">Output: PROGRESS.md</span>
            <span className="tag">{stagesReady(handoffFlow(session ?? {}))} of 6 stages ready</span>
          </div>
        )}
      </header>
      <div className="pb">
        {mode === 'practice' ? (
          practice
        ) : (
          <OwnStageFlow
            flow={handoffFlow(session ?? {})}
            active={active}
            onSelect={setActive}
            railLabel="Handoff stages"
            checksLabel="Handoff checks"
            editor={ownEditor}
            sheet={ownSheet}
          />
        )}
      </div>
    </section>
  );
};
