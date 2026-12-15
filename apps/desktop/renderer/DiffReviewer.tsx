import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { ReadingNote } from './ReadingNote.js';
import { StartOver } from './practice-console.js';
import {
  DIFF_REVIEW_CASES,
  DIFF_REVIEW_OWN_FIELDS,
  FILE_VERDICTS,
  HUNK_VERDICTS,
  REVIEW_DECISIONS,
  type DiffReviewCase,
  type FileVerdict,
  type HunkVerdict,
  type ReviewDecision,
} from './diff-review-cases.js';
import {
  DIFF_DECISIONS,
  DIFF_REVIEW_FIELDS,
  DIFF_REVIEW_STAGES,
  diffReviewFlow,
  diffReviewResult,
  inspectDiff,
  plannedFiles,
  statusFiles,
} from './diff-review-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './diff-reviewer.css';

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

export interface DiffReviewPracticeProgress {
  readonly statusRight: boolean;
  readonly statusCount: number;
  readonly statusTotal: number;
  readonly diffRight: boolean;
  readonly diffCount: number;
  readonly diffTotal: number;
  readonly messageRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const diffReviewPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: DiffReviewCase = DIFF_REVIEW_CASES[0]!,
): DiffReviewPracticeProgress => {
  const status = readObject(next.practiceStatus);
  const hunks = readObject(next.practiceHunks);
  const statusCount = item.status.filter((row) => status[row.id] === row.verdict).length;
  const statusRight =
    next.practiceStatusChecked === 'true' &&
    item.status.every((row) => status[row.id] === row.verdict);
  const diffCount =
    item.hunks.filter((row) => hunks[row.id] === row.verdict).length +
    (next.practiceDecision === item.decision ? 1 : 0);
  const diffRight =
    statusRight &&
    next.practiceDiffChecked === 'true' &&
    item.hunks.every((row) => hunks[row.id] === row.verdict) &&
    next.practiceDecision === item.decision;
  const messageIndex = Number.parseInt(next.practiceMessage ?? '', 10);
  const messageRight =
    diffRight &&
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
    // Damaged hint data counts as no hints used.
  }
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Status: ${statusCount}/${item.status.length}${statusRight ? ' (right)' : ''}`,
    `Diff: ${diffCount}/${item.hunks.length + 1}${diffRight ? ' (right)' : ''}`,
    `Message: ${messageRight ? 'right' : 'not right yet'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    statusRight,
    statusCount,
    statusTotal: item.status.length,
    diffRight,
    diffCount,
    diffTotal: item.hunks.length + 1,
    messageRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface DiffReviewerProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const DiffReviewer = ({ projectName, session, onChangeField }: DiffReviewerProps) => {
  const slots = useLabSlots();
  const lab = { keepFields: DIFF_REVIEW_OWN_FIELDS };
  const mode = labModeOf(lab, session) ?? 'own';
  const [active, setActive] = useState<string>(DIFF_REVIEW_STAGES[0]!.id);
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    DIFF_REVIEW_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    DIFF_REVIEW_CASES[0]!;
  const statusChoices = readObject(session?.practiceStatus);
  const hunkChoices = readObject(session?.practiceHunks);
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
  const progress = diffReviewPracticeProgress(session ?? {}, item);
  const statusChecked = session?.practiceStatusChecked === 'true';
  const diffChecked = session?.practiceDiffChecked === 'true';
  const messageChecked = session?.practiceMessageChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const statusRevealed = statusChecked && stepRevealed(session, 'status');
  const diffRevealed = diffChecked && stepRevealed(session, 'diff');
  const messageRevealed = messageChecked && stepRevealed(session, 'message');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', diffReviewPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="diff-review-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="diff-review-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const chooseStatus = (id: string, verdict: FileVerdict) =>
    clearTwist({
      practiceStatus: JSON.stringify({ ...statusChoices, [id]: verdict }),
      practiceStatusChecked: '',
    });
  const checkStatus = () =>
    savePractice({
      practiceStatusChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'status'),
    });
  const chooseHunk = (id: string, verdict: HunkVerdict) =>
    clearTwist({
      practiceHunks: JSON.stringify({ ...hunkChoices, [id]: verdict }),
      practiceDiffChecked: '',
    });
  const chooseDecision = (decision: ReviewDecision) =>
    clearTwist({ practiceDecision: decision, practiceDiffChecked: '' });
  const checkDiff = () =>
    savePractice({
      practiceDiffChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'diff'),
    });
  const chooseMessage = (index: number) =>
    clearTwist({ practiceMessage: String(index), practiceMessageChecked: '' });
  const checkMessage = () =>
    savePractice({
      practiceMessageChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'message'),
      ...(diffReviewPracticeProgress(
        {
          ...(session ?? {}),
          practiceMessageChecked: 'true',
          practiceMessage: session?.practiceMessage ?? '',
        },
        item,
      ).messageRight
        ? { [CASE_FIELDS.twist]: item.id }
        : {}),
    });
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'twist'),
    });

  const practiceSide = (
    <aside className="diff-review-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.statusRight ? 'Status sorted' : 'Status not sorted yet'}</p>
        {progress.statusRight && (
          <p>{progress.diffRight ? 'Diff reviewed' : 'Diff not reviewed yet'}</p>
        )}
        {progress.diffRight && (
          <p>{progress.messageRight ? 'Message chosen' : 'Message not chosen yet'}</p>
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
              'practiceStatus',
              'practiceStatusChecked',
              'practiceHunks',
              'practiceDiffChecked',
              'practiceDecision',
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
    <div className={`diff-review-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="diff-review-practice-main">
        {progress.closed ? (
          <section className="diff-review-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.status.map((row) => {
              const learner = FILE_VERDICTS.find((choice) => choice.id === statusChoices[row.id]);
              const right = FILE_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="diff-review-debrief-row" key={row.id}>
                  <p>
                    <strong>{row.line}</strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            {item.hunks.map((row) => {
              const learner = HUNK_VERDICTS.find((choice) => choice.id === hunkChoices[row.id]);
              const right = HUNK_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="diff-review-debrief-row" key={row.id}>
                  <p>
                    <strong>
                      diff --git a/{row.file} b/{row.file}
                    </strong>
                  </p>
                  <pre className="diff-review-pre">
                    {row.lines.map((line, index) => (
                      <span
                        className={
                          line.startsWith('+')
                            ? 'diff-review-added'
                            : line.startsWith('-')
                              ? 'diff-review-removed'
                              : line.startsWith('@@')
                                ? 'diff-review-muted'
                                : ''
                        }
                        key={`${line}-${index}`}
                      >
                        {line}
                        {index < row.lines.length - 1 ? '\n' : ''}
                      </span>
                    ))}
                  </pre>
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="diff-review-debrief-row">
              <p>
                <strong>Your decision:</strong>{' '}
                {REVIEW_DECISIONS.find((choice) => choice.id === session?.practiceDecision)
                  ?.label ?? 'Not chosen'}
              </p>
              <p>{item.decisionWhy}</p>
            </article>
            <article className="diff-review-debrief-row">
              <p>
                <strong>Commit message:</strong> {item.messages[item.messageAnswer]}
              </p>
              <p>{item.messageWhy}</p>
            </article>
            <article className="diff-review-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="diff-review-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Slice: {item.slice}</strong>
              </p>
              <div>
                <strong>Planned files</strong>
                <div className="diff-review-chips">
                  {item.scope.map((file) => (
                    <code key={file}>{file}</code>
                  ))}
                </div>
              </div>
              <div>
                <strong>Acceptance checks</strong>
                <ul>
                  {item.acceptance.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>What running it showed</strong>
                <pre className="diff-review-run">
                  {item.run.map((line, index) => (
                    <span
                      className={line.startsWith('$ ') ? 'diff-review-command' : ''}
                      key={`${line}-${index}`}
                    >
                      {line}
                      {index < item.run.length - 1 ? '\n' : ''}
                    </span>
                  ))}
                </pre>
              </div>
            </section>

            <section className="diff-review-status" aria-label="Read git status">
              <h3>1. Read git status</h3>
              {hint('status')}
              <pre className="diff-review-status-command">$ git status --short</pre>
              {item.status.map((row) => {
                const learner = statusChoices[row.id];
                const rowRight = statusChecked && learner === row.verdict;
                const rowWrong = statusChecked && learner !== row.verdict;
                const revealRow = rowRight || statusRevealed;
                return (
                  <article className="diff-review-status-row" key={row.id} aria-label={row.line}>
                    <code>{row.line}</code>
                    {hint(row.id)}
                    <div
                      className="diff-review-verdict-buttons"
                      role="group"
                      aria-label={`Verdict for ${row.line}`}
                    >
                      {FILE_VERDICTS.map((choice) => (
                        <button
                          type="button"
                          className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                          title={choice.meaning}
                          aria-pressed={learner === choice.id}
                          key={choice.id}
                          onClick={() => chooseStatus(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="diff-review-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="diff-review-practice-reason">
                        <strong>
                          {FILE_VERDICTS.find((choice) => choice.id === row.verdict)?.label}
                        </strong>
                        . {row.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.statusRight ? (
                <span className="diff-review-verdict ok">✓ Status sorted</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkStatus}>
                  Check status
                </button>
              )}
            </section>

            {progress.statusRight && (
              <section className="diff-review-diff" aria-label="Read the diff">
                <h3>2. Read the diff</h3>
                <ReadingNote commands />
                {hint('diff')}
                {item.hunks.map((row) => {
                  const learner = hunkChoices[row.id];
                  const rowRight = diffChecked && learner === row.verdict;
                  const rowWrong = diffChecked && learner !== row.verdict;
                  const revealRow = rowRight || diffRevealed;
                  return (
                    <article
                      className="diff-review-hunk-row"
                      key={row.id}
                      aria-label={`Hunk ${row.id} in ${row.file}`}
                    >
                      <strong>
                        diff --git a/{row.file} b/{row.file}
                      </strong>
                      <pre className="diff-review-pre">
                        {row.lines.map((line, index) => (
                          <span
                            className={
                              line.startsWith('+')
                                ? 'diff-review-added'
                                : line.startsWith('-')
                                  ? 'diff-review-removed'
                                  : line.startsWith('@@')
                                    ? 'diff-review-muted'
                                    : ''
                            }
                            key={`${line}-${index}`}
                          >
                            {line}
                            {index < row.lines.length - 1 ? '\n' : ''}
                          </span>
                        ))}
                      </pre>
                      {hint(row.id)}
                      <div
                        className="diff-review-verdict-buttons"
                        role="group"
                        aria-label={`Verdict for hunk ${row.id}`}
                      >
                        {HUNK_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={learner === choice.id}
                            key={choice.id}
                            onClick={() => chooseHunk(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="diff-review-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="diff-review-practice-reason">
                          <strong>
                            {HUNK_VERDICTS.find((choice) => choice.id === row.verdict)?.label}
                          </strong>
                          . {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                <fieldset className="diff-review-decision">
                  <legend>Your decision</legend>
                  {hint('decision')}
                  {REVIEW_DECISIONS.map((choice) => (
                    <label className="diff-review-radio" key={choice.id}>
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
                {diffChecked &&
                  !progress.diffRight &&
                  session?.practiceDecision !== item.decision && (
                    <p className="diff-review-verdict wrong">Look again at your decision</p>
                  )}
                {(progress.diffRight || diffRevealed) && (
                  <p className="diff-review-practice-reason">
                    <strong>
                      {REVIEW_DECISIONS.find((choice) => choice.id === item.decision)?.label}
                    </strong>
                    . {item.decisionWhy}
                  </p>
                )}
                {progress.diffRight ? (
                  <span className="diff-review-verdict ok">✓ Diff reviewed</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkDiff}>
                    Check review
                  </button>
                )}
              </section>
            )}

            {progress.diffRight && (
              <section className="diff-review-message" aria-label="Commit message">
                <h3>3. Commit message</h3>
                {hint('message')}
                <div className="diff-review-messages" role="radiogroup" aria-label="Commit message">
                  {item.messages.map((message, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session?.practiceMessage === String(index)}
                      className={`bt${session?.practiceMessage === String(index) ? ' pr' : ''}`}
                      key={message}
                      onClick={() => chooseMessage(index)}
                    >
                      <code>{message}</code>
                    </button>
                  ))}
                </div>
                {messageChecked && (messageRevealed || progress.messageRight) && (
                  <p className="diff-review-practice-reason">
                    <strong>{item.messages[item.messageAnswer]}</strong>. {item.messageWhy}
                  </p>
                )}
                {progress.messageRight ? (
                  <span className="diff-review-verdict ok">✓ Message chosen</span>
                ) : (
                  <>
                    <button type="button" className="bt pr" onClick={checkMessage}>
                      Check message
                    </button>
                    {messageChecked && <p className="diff-review-verdict wrong">Look again…</p>}
                  </>
                )}
              </section>
            )}

            {progress.messageRight && (
              <section className="diff-review-twist" aria-label="Twist">
                <h3>4. Twist</h3>
                <div
                  className="diff-review-twist-options"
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
                  <p className="diff-review-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="diff-review-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                    {twistChecked && <p className="diff-review-verdict wrong">Look again…</p>}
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

  const flow = diffReviewFlow(session ?? {});
  const saveOwnField = (field: string, value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', diffReviewResult(next));
  };
  const stage = flow.stages.find((candidate) => candidate.id === active) ?? flow.stages[0]!;
  const textField = DIFF_REVIEW_FIELDS[stage.id] ?? stage.id;
  const scope = session?.scope ?? '';
  const planned = plannedFiles(scope);
  const textDiff = session?.text ?? '';
  const found = inspectDiff(textDiff, planned);
  const diffLines = textDiff.split('\n');
  const editor = (
    <>
      {stage.id === 'status' && (
        <p className="sm mu">Run in your project folder: git status --short</p>
      )}
      {stage.id === 'diff' && (
        <p className="sm mu">Run: git diff (or git diff --staged after git add)</p>
      )}
      {stage.id !== 'decide' && (
        <textarea
          aria-label={stage.label}
          className={`in own-flow-area${stage.id === 'status' || stage.id === 'diff' ? ' diff-review-monospace' : ''}`}
          placeholder={stage.help}
          value={session?.[textField] ?? ''}
          onChange={(event) => saveOwnField(textField, event.currentTarget.value)}
        />
      )}
      {stage.id === 'diff' && (
        <>
          <ReadingNote />
          <pre className="diff-review-pre diff-review-preview">
            {textDiff
              ? diffLines.map((line, index) => (
                  <span
                    className={
                      line.startsWith('+') && !line.startsWith('+++')
                        ? 'diff-review-added'
                        : line.startsWith('-') && !line.startsWith('---')
                          ? 'diff-review-removed'
                          : line.startsWith('@@') || line.startsWith('diff --git')
                            ? 'diff-review-muted'
                            : ''
                    }
                    key={`${line}-${index}`}
                  >
                    {line}
                    {index < diffLines.length - 1 ? '\n' : ''}
                  </span>
                ))
              : 'Paste a diff to preview it.'}
          </pre>
          <p className="sm mu">
            {found.files.length} files · {found.changed} changed lines
          </p>
        </>
      )}
      {stage.id === 'decide' && (
        <fieldset className="diff-review-decision">
          <legend>Review decision</legend>
          {DIFF_DECISIONS.map((choice) => (
            <label className="diff-review-radio" key={choice.id}>
              <input
                type="radio"
                name="diffReviewVerdict"
                checked={session?.verdict === choice.id}
                onChange={() => saveOwnField('verdict', choice.id)}
              />
              <span>
                <strong>{choice.label}</strong> — {choice.meaning}
              </span>
            </label>
          ))}
          {session?.verdict === 'Approve' && (
            <>
              <label className="c">
                <span className="lbl">Commit message</span>
                <input
                  aria-label="Commit message"
                  className="in diff-review-monospace"
                  maxLength={200}
                  value={session?.message ?? ''}
                  onChange={(event) => saveOwnField('message', event.currentTarget.value)}
                />
              </label>
              <p className="sm mu">{(session?.message ?? '').length} of 72 characters</p>
              <p className="sm mu">
                Then: git add {planned.join(' ')} && git commit -m &quot;{session?.message ?? ''}
                &quot;
              </p>
            </>
          )}
        </fieldset>
      )}
      {stage.id === 'notes' && (
        <p className="sm mu">
          Found a bug? Write the test that would have caught it in the Test Writer (Week 11 Day 3).
        </p>
      )}
      {stage.id === 'decide' && session?.verdict && (
        <p className="sm mu">Log this loop&apos;s commit in the Build Loop Tracker.</p>
      )}
    </>
  );
  const changedStatus = statusFiles(session?.status ?? '');
  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your review</strong>
      </div>
      {flow.stages.map((candidate) => (
        <button
          type="button"
          key={candidate.id}
          className={`own-flow-sheet-section${active === candidate.id ? ' on' : ''}`}
          aria-current={active === candidate.id ? 'true' : undefined}
          onClick={() => setActive(candidate.id)}
        >
          <span className="own-flow-sheet-h">{candidate.label}</span>
          <span className="own-flow-sheet-body">
            {candidate.id === 'scope' && (planned.join(', ') || 'Not written yet')}
            {candidate.id === 'status' && `${changedStatus.length} files changed`}
            {candidate.id === 'diff' &&
              `${found.files.length} files · ${found.changed} changed lines`}
            {candidate.id === 'notes' && (session?.notes?.trim() || 'Not written yet')}
            {candidate.id === 'decide' &&
              (DIFF_DECISIONS.find((choice) => choice.id === session?.verdict)?.label ??
                'Not written yet') +
                (session?.verdict === 'Approve' && session?.message ? ` — ${session.message}` : '')}
          </span>
        </button>
      ))}
      <p className="sm mu diff-review-sheet-note">
        These checks read the text you pasted. They cannot run your code or see your screen: run it,
        and ask the Guide.
      </p>
    </div>
  );

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Review stages"
      checksLabel="Review checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section
      className="diff-reviewer pn"
      aria-label={`${projectName || 'My project'} Diff Reviewer`}
    >
      <div className="ph">
        <h2>Diff Reviewer</h2>
        <div className="diff-review-mode-toggle" role="group" aria-label="Diff Reviewer mode">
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
          <div className="diff-review-own-tags">
            <span className="tag">Output: Review notes</span>
            <span className="tag">{stagesReady(flow)} of 5 stages ready</span>
          </div>
        )}
      </div>
      <div className="pb">{mode === 'practice' ? practice : own}</div>
    </section>
  );
};
