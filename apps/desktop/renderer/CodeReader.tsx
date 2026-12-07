import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog, TIER_NAMES } from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { CODE_READER_CASES, type CodeSnippet, type DrillRound } from './code-reader-cases.js';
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
  item: (typeof CODE_READER_CASES)[number],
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

export const CodeReader = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(CODE_READER_CASES, session)!;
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
  const [draft, setDraft] = useState('');
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [aiChoice, setAiChoice] = useState<string>('');
  const [proofLine, setProofLine] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);

  useEffect(() => {
    setDraft('');
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  }, [item.id]);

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
    setDraft('');
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  };

  const startOver = () => {
    save([], 0, 0, { snippetIndex: 0, roundIndex: 0 });
    onChangeField(CASE_FIELDS.twist, '');
    setDraft('');
    setSelectedLine(null);
    setSelectedReason('');
    setAiChoice('');
    setProofLine(null);
    setHintShown(false);
  };

  const submitTyped = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.trim()) submit(draft.trim());
  };

  const state = currentAnswer ? round.stateAfter : round.stateBefore;
  const output = currentAnswer ? round.outputAfter : round.outputBefore;

  const prediction = () => {
    if (closed) return null;
    if (round.kind === 'value') {
      if (round.options) {
        return (
          <div className="cr-options" aria-label="Prediction options">
            {round.options.map((option) => (
              <button
                key={option}
                type="button"
                className="bt sm"
                aria-pressed={draft === option}
                onClick={() => submit(option)}
              >
                {option}
              </button>
            ))}
          </div>
        );
      }
      return (
        <form className="cr-typed" onSubmit={submitTyped}>
          <label className="lbl" htmlFor="cr-typed-answer">
            Your prediction
          </label>
          <input
            id="cr-typed-answer"
            className="in"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button className="bt pr" type="submit" disabled={!draft.trim()}>
            Check
          </button>
        </form>
      );
    }
    if (round.kind === 'purpose' || round.kind === 'output') {
      return (
        <div className="cr-options" aria-label="Prediction options">
          {round.options?.map((option) => (
            <button
              key={option}
              type="button"
              className="bt sm"
              aria-pressed={draft === option}
              onClick={() => submit(option)}
            >
              {option}
            </button>
          ))}
        </div>
      );
    }
    if (round.kind === 'next') {
      if (round.pick === 'option') {
        return (
          <div className="cr-options" aria-label="Prediction options">
            {round.options?.map((option) => (
              <button
                key={option}
                type="button"
                className="bt sm"
                aria-pressed={draft === option}
                onClick={() => submit(option)}
              >
                {option}
              </button>
            ))}
          </div>
        );
      }
      return <p className="mu sm">Click the line that runs next.</p>;
    }
    if (round.kind === 'remove') {
      return (
        <div className="cr-options" aria-label="Remove this line options">
          {round.options?.map((option) => (
            <button
              key={option}
              type="button"
              className="bt sm"
              aria-pressed={draft === option}
              onClick={() => submit(option)}
            >
              {option}
            </button>
          ))}
        </div>
      );
    }
    if (round.kind === 'fail') {
      return (
        <div className="cr-fail">
          <p className="mu sm">Click the failing line, then choose why.</p>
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
                Click the code line that proves your answer.
                {proofLine ? ` Line ${proofLine} selected.` : ''}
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

  const codeButton = (lineNumber: number) => {
    if ((round.kind === 'fail' || round.kind === 'ai') && !closed) {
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
    if (round.kind === 'next' && round.pick === 'line' && !closed) {
      return (
        <button
          type="button"
          className={`cr-line${draft === `Line ${lineNumber}` ? ' chosen' : ''}`}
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

  const completeSet =
    progress.snippetIndex === item.snippets.length - 1 &&
    progress.roundIndex === snippet.rounds.length - 1 &&
    Boolean(currentAnswer);

  return (
    <section className="pn cr-lab lab-fill" aria-label="Code Reader">
      <div className="ph">
        <span>Code Reader · {snippet.title}</span>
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
                <span className="tag">paused at line {round.line}</span>
              </div>
              <ol className="cr-lines">
                {snippet.code.split('\n').map((_, index) => (
                  <li key={index + 1} className={round.line === index + 1 ? 'paused' : ''}>
                    {codeButton(index + 1)}
                  </li>
                ))}
              </ol>
            </section>
            <section className="cr-state" aria-label="State panel">
              <div className="cr-panel-head">
                <span>State</span>
                <span
                  className={`tag${currentAnswer ? (currentAnswer.right ? ' ok' : ' er') : ''}`}
                >
                  {currentAnswer ? (currentAnswer.right ? 'right' : 'wrong') : 'prediction'}
                </span>
              </div>
              <dl className="cr-values">
                {Object.entries(state).map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
                {Object.keys(state).length === 0 && <p className="mu sm">No changed state yet.</p>}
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
          <section className="cr-prediction" aria-label="Prediction">
            {!closed ? (
              <>
                <p className="cr-prompt">{round.prompt}</p>
                {prediction()}
                {currentAnswer && (
                  <div className="cr-feedback" aria-live="polite">
                    <span className={`tag ${currentAnswer.right ? 'ok' : 'er'}`}>
                      {currentAnswer.right ? 'Right' : 'Not yet'}
                    </span>
                    <p>{round.why}</p>
                    {completeSet ? (
                      <p className="msg ok sm">Set complete. Results are ready in the side pane.</p>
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
            {item.tier <= 2 && round.hint && !hintShown && !closed && (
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
