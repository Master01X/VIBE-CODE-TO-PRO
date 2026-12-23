import { useEffect, useMemo, useState } from 'react';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, TIER_NAMES } from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  CODE_READER_CASES,
  type CodeReaderCase,
  type CodeSnippet,
  type DrillRound,
  type DrillSteps,
} from './code-reader-cases.js';
import { CODE_READER_STEPS } from './code-reader-steps.generated.js';
import './code-reader.css';

const LEGACY_FIELDS = ['explainedLines', 'explanation'] as const;

interface RoundAnswer {
  readonly id: string;
  readonly snippetId: string;
  readonly kind: DrillRound['kind'];
  readonly answer: string;
  readonly right: boolean;
  readonly hint: boolean;
}

interface Progress {
  readonly snippetIndex: number;
  readonly roundIndex: number;
}

const parseAnswers = (raw: string | undefined): RoundAnswer[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (item): item is RoundAnswer =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as RoundAnswer).id === 'string' &&
            typeof (item as RoundAnswer).answer === 'string' &&
            typeof (item as RoundAnswer).right === 'boolean' &&
            typeof (item as RoundAnswer).hint === 'boolean',
        )
      : [];
  } catch {
    return [];
  }
};

const parseProgress = (raw: string | undefined, snippets: readonly CodeSnippet[]): Progress => {
  try {
    const value = JSON.parse(raw ?? '{}') as Partial<Progress>;
    if (
      typeof value.snippetIndex === 'number' &&
      typeof value.roundIndex === 'number' &&
      value.snippetIndex >= 0 &&
      value.snippetIndex < snippets.length &&
      value.roundIndex >= 0 &&
      value.roundIndex < snippets[value.snippetIndex]!.rounds.length
    )
      return { snippetIndex: value.snippetIndex, roundIndex: value.roundIndex };
  } catch {
    // Start at the first round for missing or old data.
  }
  return { snippetIndex: 0, roundIndex: 0 };
};

const missesByKind = (answers: readonly RoundAnswer[]): string[] => {
  const missed = new Set<string>();
  for (const answer of answers) if (!answer.right) missed.add(answer.kind);
  const labels: Record<DrillRound['kind'], string> = {
    purpose: 'purpose first',
    value: 'tracking state values',
    output: 'matching output',
    next: 'following the next line',
    fail: 'finding failing lines',
    remove: 'the remove-this-line test',
    ai: 'checking AI summaries',
  };
  return [...missed].map((kind) => labels[kind as DrillRound['kind']]);
};

const resultSummary = (
  item: CodeReaderCase,
  answers: readonly RoundAnswer[],
  streak: number,
  bestStreak: number,
): string => {
  const total = answers.length;
  const right = answers.filter((answer) => answer.right).length;
  const accuracy = total ? Math.round((right / total) * 100) : 0;
  const misses = missesByKind(answers);
  const purpose = answers.filter((answer) => answer.kind === 'purpose');
  const hints = answers.filter((answer) => answer.hint).length;
  const kinds: readonly DrillRound['kind'][] = [
    'purpose',
    'value',
    'output',
    'next',
    'fail',
    'remove',
    'ai',
  ];
  const rightByKind = kinds
    .map((kind) => {
      const totalForKind = answers.filter((answer) => answer.kind === kind).length;
      const rightForKind = answers.filter((answer) => answer.kind === kind && answer.right).length;
      return `${kind} ${rightForKind}/${totalForKind}`;
    })
    .join(', ');
  return [
    `Set: ${item.title} (${TIER_NAMES[item.tier]}).`,
    `Accuracy: ${accuracy}% (${right}/${total}).`,
    `Best streak: ${bestStreak}; streak when saved: ${streak}.`,
    `Misses by kind: ${misses.length ? misses.join(', ') : 'none'}.`,
    `Right by kind: ${rightByKind}.`,
    `Purpose answers: ${purpose.filter((answer) => answer.right).length}/${purpose.length}.`,
    `Hints used: ${hints}.`,
  ].join('\n');
};

/** What the code panel's header says the learner should do with the code. */
const codeHeadTag = (round: DrillRound, stepping: boolean, answered: boolean): string => {
  if (stepping) return 'stepping through';
  if (answered && (round.kind === 'fail' || round.kind === 'ai')) return 'answered';
  if (round.kind === 'purpose') return 'read the whole file';
  if (round.kind === 'fail' || round.kind === 'ai') return 'click a line to answer';
  if (round.kind === 'remove') return `question: delete line ${round.line}`;
  return `question: line ${round.line}`;
};

/** Rounds that point at one line: it is marked in the code (never for a line the learner picks). */
const marksQuestionLine = (round: DrillRound): boolean =>
  round.kind === 'value' ||
  round.kind === 'output' ||
  round.kind === 'remove' ||
  round.kind === 'next';

/**
 * The trace drill. Code Reader uses it with its own sets; another drill (the Building Blocks Bug
 * Hunt) passes its own sets, steps and name, and keeps its own saved session.
 */
export const CodeReader = ({
  session,
  onChangeField,
  cases = CODE_READER_CASES,
  steps = CODE_READER_STEPS,
  title = 'Code Reader',
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
  cases?: readonly CodeReaderCase[];
  /** The step-through of each snippet, by `caseId/snippetId`, from a real run. */
  steps?: Readonly<Record<string, DrillSteps>>;
  title?: string;
}) => {
  const item = currentCase(cases, session)!;
  const closed = caseClosed(readCaseLog(session), item.id);
  const answers = useMemo(() => parseAnswers(session?.answers), [session?.answers]);
  const progress = useMemo(
    () => parseProgress(session?.progress, item.snippets),
    [session?.progress, item],
  );
  const streak = Number.parseInt(session?.streak ?? '0', 10) || 0;
  const bestStreak = Number.parseInt(session?.bestStreak ?? '0', 10) || 0;
  const snippet = item.snippets[progress.snippetIndex]!;
  const round = snippet.rounds[progress.roundIndex]!;
  const currentAnswer = answers.find((answer) => answer.id === round.id);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [aiChoice, setAiChoice] = useState<string>('');
  const [proofLine, setProofLine] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);
  /** The step shown while stepping through the code, or null for the question's own panels. */
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  /** Said when a clicked line has not run yet while stepping. */
  const [stepNote, setStepNote] = useState('');

  useEffect(() => {
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  }, [item.id]);

  // A new question starts from its own panels, not from where the last step-through stopped.
  useEffect(() => setStepIndex(null), [item.id, round.id]);
  useEffect(() => setStepNote(''), [stepIndex]);

  const trace = steps[`${item.id}/${snippet.id}`];
  const previousRound = snippet.rounds[progress.roundIndex - 1];
  /** Steps that have run by this point: never past the question being asked. */
  const visibleSteps = !trace
    ? 0
    : closed
      ? trace.steps.length
      : currentAnswer
        ? (trace.reach[round.id] ?? 0)
        : previousRound
          ? (trace.reach[previousRound.id] ?? 0)
          : 0;
  const step = stepIndex !== null ? trace?.steps[stepIndex] : undefined;

  const totalRounds = item.snippets.reduce((total, current) => total + current.rounds.length, 0);
  const answeredCount = answers.length;

  const save = (
    nextAnswers: readonly RoundAnswer[],
    nextStreak: number,
    nextBest: number,
    nextProgress = progress,
  ) => {
    for (const field of LEGACY_FIELDS) if (session?.[field]) onChangeField(field, '');
    onChangeField('answers', JSON.stringify(nextAnswers));
    onChangeField('streak', String(nextStreak));
    onChangeField('bestStreak', String(nextBest));
    onChangeField('progress', JSON.stringify(nextProgress));
    onChangeField('result', resultSummary(item, nextAnswers, nextStreak, nextBest));
  };

  const submit = (answer: string, rightOverride?: boolean) => {
    if (closed || currentAnswer) return;
    const right = rightOverride ?? answer === round.answer;
    const nextStreak = right ? streak + 1 : 0;
    const nextBest = Math.max(bestStreak, nextStreak);
    const entry: RoundAnswer = {
      id: round.id,
      snippetId: snippet.id,
      kind: round.kind,
      answer,
      right,
      hint: hintShown,
    };
    save([...answers, entry], nextStreak, nextBest);
  };

  const next = () => {
    const nextRound = progress.roundIndex + 1;
    if (nextRound < snippet.rounds.length) {
      save(answers, streak, bestStreak, {
        snippetIndex: progress.snippetIndex,
        roundIndex: nextRound,
      });
    } else if (progress.snippetIndex + 1 < item.snippets.length) {
      save(answers, streak, bestStreak, {
        snippetIndex: progress.snippetIndex + 1,
        roundIndex: 0,
      });
    }
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  };

  const startOver = () => {
    save([], 0, 0, { snippetIndex: 0, roundIndex: 0 });
    onChangeField(CASE_FIELDS.twist, '');
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  };

  const state: Readonly<Record<string, string>> = step
    ? Object.fromEntries(step.vars)
    : currentAnswer
      ? round.stateAfter
      : round.stateBefore;
  const output = step ? step.out : currentAnswer ? round.outputAfter : round.outputBefore;

  /** One option per button; once answered, the learner's pick and the right answer are marked. */
  const choices = (label: string) => (
    <div className="cr-options" aria-label={label}>
      {round.options?.map((option) => {
        const picked = currentAnswer?.answer === option;
        const mark = !currentAnswer
          ? ''
          : option === round.answer
            ? ' right'
            : picked
              ? ' wrong'
              : '';
        return (
          <button
            key={option}
            type="button"
            className={`bt sm${mark}`}
            aria-pressed={picked}
            disabled={Boolean(currentAnswer)}
            onClick={() => submit(option)}
          >
            {option}
          </button>
        );
      })}
    </div>
  );

  const prediction = () => {
    if (closed) return null;
    if (
      round.kind === 'value' ||
      round.kind === 'purpose' ||
      round.kind === 'output' ||
      round.kind === 'remove'
    )
      return choices(round.kind === 'remove' ? 'Remove this line options' : 'Prediction options');
    if (round.kind === 'next')
      return round.pick === 'option' ? (
        choices('Prediction options')
      ) : (
        <p className="mu sm">Click the line that runs next.</p>
      );
    if (round.kind === 'fail' && currentAnswer) {
      const [line, ...reason] = currentAnswer.answer.split(':');
      return (
        <p className="sm">
          You picked line {line}: {reason.join(':')}. The line that goes wrong is line{' '}
          {round.answer}: {round.failReason}.
        </p>
      );
    }
    if (round.kind === 'ai' && currentAnswer) {
      const [verdict, line] = currentAnswer.answer.split(':');
      return (
        <p className="sm">
          You said {verdict}, with line {line} as proof. The claim is {round.answer}, and line{' '}
          {round.proofLine} proves it.
        </p>
      );
    }
    if (round.kind === 'fail') {
      return (
        <div className="cr-fail">
          <p className="mu sm">
            {selectedLine === null
              ? 'Click the line in the code that goes wrong, then choose why.'
              : `Your pick: line ${selectedLine}. Click another line to change it, then choose why.`}
          </p>
          {selectedLine !== null && (
            <div className="cr-options" aria-label="Failure reason options">
              {round.failOptions?.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="bt sm"
                  aria-pressed={selectedReason === option}
                  onClick={() => setSelectedReason(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="bt pr"
            disabled={selectedLine === null || !selectedReason}
            onClick={() =>
              submit(
                `${selectedLine}:${selectedReason}`,
                selectedLine === Number(round.answer) && selectedReason === round.failReason,
              )
            }
          >
            Check failure
          </button>
        </div>
      );
    }
    if (round.kind === 'ai') {
      return (
        <div className="cr-ai">
          <div className="cr-options" aria-label="AI claim answer">
            {round.options?.map((option) => (
              <button
                key={option}
                type="button"
                className="bt sm"
                aria-pressed={aiChoice === option}
                onClick={() => setAiChoice(option)}
              >
                {option}
              </button>
            ))}
          </div>
          {aiChoice && (
            <>
              <p className="mu sm">
                {proofLine === null
                  ? 'Click the line in the code that proves your answer.'
                  : `Your proof: line ${proofLine}. Click another line to change it.`}
              </p>
              <button
                type="button"
                className="bt pr"
                disabled={proofLine === null}
                onClick={() =>
                  submit(
                    `${aiChoice}:${proofLine}`,
                    aiChoice === round.answer && proofLine === round.proofLine,
                  )
                }
              >
                Check claim
              </button>
            </>
          )}
        </div>
      );
    }
    return null;
  };

  /**
   * Stepping is by clicking the code: a clicked line jumps to the next time it runs after the step
   * shown, so clicking a loop line again walks through each of its runs.
   */
  const jumpToLine = (lineNumber: number) => {
    if (!trace || stepIndex === null) return;
    const runs = trace.steps
      .slice(0, visibleSteps)
      .flatMap((s, index) => (s.line === lineNumber ? [index] : []));
    const next = runs.find((index) => index > stepIndex) ?? runs[0];
    if (next === undefined) setStepNote(`Line ${lineNumber} has not run yet at this point.`);
    else if (next === stepIndex)
      setStepNote(`Line ${lineNumber} runs only once so far: this is it.`);
    else setStepIndex(next);
  };

  const codeButton = (lineNumber: number) => {
    // Stepping: a line click moves the step; answering by line waits for "Back to the question".
    if (step)
      return (
        <button
          type="button"
          className="cr-line"
          aria-label={`Step to line ${lineNumber}`}
          onClick={() => jumpToLine(lineNumber)}
        >
          <span className="cr-line-number">{lineNumber}</span>
          <code>{snippet.code.split('\n')[lineNumber - 1]}</code>
        </button>
      );
    if ((round.kind === 'fail' || round.kind === 'ai') && !closed && !currentAnswer) {
      const ai = round.kind === 'ai';
      const selected = ai ? proofLine === lineNumber : selectedLine === lineNumber;
      return (
        <button
          type="button"
          className={`cr-line${selected ? ' chosen' : ''}`}
          aria-pressed={selected}
          aria-label={
            ai ? `Select line ${lineNumber} as proof` : `Select line ${lineNumber} as failing`
          }
          onClick={() => (ai ? setProofLine(lineNumber) : setSelectedLine(lineNumber))}
        >
          <span className="cr-line-number">{lineNumber}</span>
          <code>{snippet.code.split('\n')[lineNumber - 1]}</code>
        </button>
      );
    }
    if (round.kind === 'next' && round.pick === 'line' && !closed && !currentAnswer) {
      return (
        <button
          type="button"
          className="cr-line"
          aria-label={`Predict line ${lineNumber} runs next`}
          onClick={() => submit(`Line ${lineNumber}`)}
        >
          <span className="cr-line-number">{lineNumber}</span>
          <code>{snippet.code.split('\n')[lineNumber - 1]}</code>
        </button>
      );
    }
    return (
      <div className="cr-line">
        <span className="cr-line-number">{lineNumber}</span>
        <code>{snippet.code.split('\n')[lineNumber - 1]}</code>
      </div>
    );
  };

  /** Steps through what has run so far, one line at a time, with every variable. */
  const stepBar = () => {
    if (!trace) return null;
    if (visibleSteps === 0)
      return (
        <p className="mu sm">
          Nothing has run yet. Once a question runs the code, you can step through it line by line.
        </p>
      );
    if (stepIndex === null)
      return (
        <>
          <button type="button" className="bt sm" onClick={() => setStepIndex(0)}>
            Step through the code
          </button>
          <span className="mu sm">
            {visibleSteps} {visibleSteps === 1 ? 'step' : 'steps'} have run so far. Click a line in
            the code to see the values when it runs.
          </span>
        </>
      );
    const where =
      step && step.line > 0 ? `about to run line ${step.line}` : 'the code has finished';
    return (
      <>
        <span className="cr-step-where" aria-live="polite">
          Step {stepIndex + 1} of {visibleSteps}: {where}
          <span className="cr-step-note">
            {stepNote || 'Click a line in the code to step to it. Click it again for its next run.'}
          </span>
        </span>
        <button type="button" className="bt sm" onClick={() => setStepIndex(null)}>
          Back to the question
        </button>
      </>
    );
  };

  /** Once a line question is answered: the line the learner picked, and the right one. */
  const answeredLines = (): { picked: number; right: number } | undefined => {
    if (!currentAnswer) return undefined;
    if (round.kind === 'fail')
      return { picked: Number(currentAnswer.answer.split(':')[0]), right: Number(round.answer) };
    if (round.kind === 'ai')
      return { picked: Number(currentAnswer.answer.split(':')[1]), right: round.proofLine! };
    if (round.kind === 'next' && round.pick === 'line')
      return {
        picked: Number(currentAnswer.answer.slice(5)),
        right: Number(round.answer.slice(5)),
      };
    return undefined;
  };

  const lineMark = (lineNumber: number): { className: string; mark?: string } => {
    const lines = step ? undefined : answeredLines();
    if (lines?.right === lineNumber)
      return {
        className: 'right-line',
        mark: lines.picked === lineNumber ? 'your pick: right' : 'right line',
      };
    if (lines?.picked === lineNumber) return { className: 'picked', mark: 'your pick' };
    if (step)
      return step.line === lineNumber
        ? { className: 'step', mark: 'runs next' }
        : { className: '' };
    if (marksQuestionLine(round) && round.line === lineNumber)
      return { className: 'paused', mark: round.kind === 'remove' ? 'delete this' : 'question' };
    return { className: '' };
  };

  const completeSet =
    progress.snippetIndex === item.snippets.length - 1 &&
    progress.roundIndex === snippet.rounds.length - 1 &&
    Boolean(currentAnswer);

  return (
    <section className="pn cr-lab lab-fill" aria-label={title}>
      <div className="ph">
        <span>
          {title} · {snippet.title}
        </span>
        <span className="tag">
          {answeredCount}/{totalRounds} rounds
        </span>
      </div>
      <div className="cr-layout">
        <div className="cr-work">
          <div className="cr-panels">
            <section className="cr-code" aria-label="Code panel">
              <div className="cr-panel-head">
                <span>{snippet.title}</span>
                <span className="tag">
                  {codeHeadTag(round, Boolean(step), Boolean(currentAnswer))}
                </span>
              </div>
              <ol className="cr-lines">
                {snippet.code.split('\n').map((_, index) => {
                  const { className, mark } = lineMark(index + 1);
                  return (
                    <li key={index + 1} className={className} data-mark={mark}>
                      {codeButton(index + 1)}
                    </li>
                  );
                })}
              </ol>
            </section>
            <section className="cr-state" aria-label="State panel">
              <div className="cr-panel-head">
                <span>State</span>
                {step ? (
                  <span className="tag ok">
                    step {stepIndex! + 1} of {visibleSteps}
                  </span>
                ) : (
                  <span
                    className={`tag${currentAnswer ? (currentAnswer.right ? ' ok' : ' er') : ''}`}
                  >
                    {currentAnswer ? (currentAnswer.right ? 'right' : 'wrong') : 'prediction'}
                  </span>
                )}
              </div>
              <dl className="cr-values">
                {Object.entries(state).map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
                {Object.keys(state).length === 0 && (
                  <p className="mu sm">
                    {step ? 'No variables here yet.' : 'No changed state yet.'}
                  </p>
                )}
              </dl>
              <div className="cr-output">
                <span className="lbl">Output</span>
                {output.length ? (
                  output.map((line, index) => <code key={index}>{line}</code>)
                ) : (
                  <span className="mu sm">Nothing printed yet.</span>
                )}
              </div>
            </section>
          </div>
          <div className="cr-steps" aria-label="Step through">
            {stepBar()}
          </div>
          <section className="cr-prediction" aria-label="Prediction">
            {!closed ? (
              <>
                <p className="cr-count mu sm">
                  Question {progress.roundIndex + 1} of {snippet.rounds.length} in {snippet.title}
                </p>
                <p className="cr-prompt">{round.prompt}</p>
                {prediction()}
                {currentAnswer && (
                  <div className="cr-feedback" aria-live="polite">
                    <span className={`tag ${currentAnswer.right ? 'ok' : 'er'}`}>
                      {currentAnswer.right ? 'Right' : 'Not yet'}
                    </span>
                    <p>{round.why}</p>
                    {completeSet ? (
                      <p className="msg ok sm">
                        Set complete: your results are in the side pane. Press “See my results” for
                        your score.
                      </p>
                    ) : (
                      <button type="button" className="bt pr" onClick={next}>
                        Next round
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="cr-debrief" aria-label="Case closed · debrief">
                <h3>Full trace</h3>
                {item.snippets.map((traceSnippet) => (
                  <section key={traceSnippet.id}>
                    <h4>{traceSnippet.title}</h4>
                    {traceSnippet.rounds.map((traceRound) => {
                      const learner = answers.find((answer) => answer.id === traceRound.id);
                      return (
                        <p key={traceRound.id}>
                          <strong>{traceRound.prompt}</strong>{' '}
                          <span className={`tag ${learner?.right ? 'ok' : 'er'}`}>
                            {learner ? (learner.right ? 'Right' : 'Wrong') : 'Not answered'}
                          </span>{' '}
                          Right: {traceRound.answer}. {traceRound.why}
                        </p>
                      );
                    })}
                  </section>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <LabSide>
        <aside className="cr-side" aria-label="Code reviewer guidance">
          <div className="cr-card">
            <div className="cr-card-head">
              <span>Code reviewer</span>
              <span className="tag tu">Streak {streak}</span>
            </div>
            <p className="sm">What is the value right now? What would break without this line?</p>
            <div className="cr-stats">
              <span>Right / total</span>
              <strong>
                {answers.filter((answer) => answer.right).length} / {answeredCount}
              </strong>
              <span>Best streak</span>
              <strong>{bestStreak}</strong>
            </div>
            {item.tier <= 2 && round.hint && !hintShown && !closed && !currentAnswer && (
              <button type="button" className="bt sm" onClick={() => setHintShown(true)}>
                {item.tier === 2 ? 'Show a hint (counts in your score)' : 'Show a hint'}
              </button>
            )}
            {item.tier === 3 && <p className="msg tu sm">Level 3: no hints.</p>}
            {hintShown && round.hint && <p className="msg tu sm">{round.hint}</p>}
          </div>
          {completeSet && (
            <div className="cr-card" aria-label="Set results">
              <div className="cr-card-head">
                <span>Results</span>
              </div>
              <p>
                <strong>
                  {answeredCount
                    ? Math.round(
                        (answers.filter((answer) => answer.right).length / answeredCount) * 100,
                      )
                    : 0}
                  % accuracy
                </strong>
              </p>
              <p className="sm">Best streak: {bestStreak}</p>
              <p className="sm">
                Missed: {missesByKind(answers).join(', ') || 'nothing — clean run'}
              </p>
            </div>
          )}
          <StartOver what="this code-reading set" onConfirm={startOver} />
        </aside>
      </LabSide>
    </section>
  );
};
