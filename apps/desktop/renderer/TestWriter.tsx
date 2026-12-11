import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  TEST_WRITER_CASES,
  TEST_WRITER_OWN_FIELDS,
  TEST_VERDICTS,
  RUN_VERDICTS,
  TEST_DECISIONS,
  type TestWriterCase,
  type TestVerdict,
  type RunVerdict,
  type TestDecision,
} from './test-writer-cases.js';
import {
  TEST_KINDS,
  TEST_WRITER_STAGES,
  KIND_OF_STAGE,
  writtenTests,
  addTest,
  removeTest,
  tickTest,
  testIssue,
  testWriterFlow,
  testWriterResult,
  testWriterPrompt,
} from './test-writer-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './test-writer.css';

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

export interface TestWriterPracticeProgress {
  readonly testsRight: boolean;
  readonly testsCount: number;
  readonly testsTotal: number;
  readonly gapRight: boolean;
  readonly runRight: boolean;
  readonly runCount: number;
  readonly runTotal: number;
  readonly decisionRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const testWriterPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: TestWriterCase = TEST_WRITER_CASES[0]!,
): TestWriterPracticeProgress => {
  const tests = readObject(next.practiceTests);
  const testsCount = item.tests.filter((row) => tests[row.id] === row.verdict).length;
  const testsRight =
    next.practiceTestsChecked === 'true' &&
    item.tests.every((row) => tests[row.id] === row.verdict);
  const gapIndex = Number.parseInt(next.practiceGap ?? '', 10);
  const gapRight =
    testsRight &&
    next.practiceGapChecked === 'true' &&
    Number.isInteger(gapIndex) &&
    gapIndex === item.gapAnswer;
  const run = readObject(next.practiceRun);
  const runCount =
    item.run.filter((row) => run[row.id] === row.verdict).length +
    (next.practiceDecision === item.decision ? 1 : 0);
  const decisionRight = next.practiceDecision === item.decision;
  const runRight =
    gapRight &&
    next.practiceRunChecked === 'true' &&
    item.run.every((row) => run[row.id] === row.verdict) &&
    decisionRight;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    runRight &&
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
    // Bad hint data counts as no hints used.
  }
  const closed = caseClosed(readCaseLog(next), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Checks: ${testsCount}/${item.tests.length}${testsRight ? ' (right)' : ''}`,
    `Gap: ${gapRight ? 'right' : 'not right yet'}`,
    `Run: ${runCount}/${item.run.length + 1}${runRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    testsRight,
    testsCount,
    testsTotal: item.tests.length,
    gapRight,
    runRight,
    runCount,
    runTotal: item.run.length + 1,
    decisionRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface TestWriterProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const TestWriter = ({ projectName, session, onChangeField }: TestWriterProps) => {
  const slots = useLabSlots();
  const lab = { keepFields: TEST_WRITER_OWN_FIELDS };
  const mode = labModeOf(lab, session) ?? 'own';
  const [active, setActive] = useState<string>(TEST_WRITER_STAGES[0]!.id);
  const [copyStatus, setCopyStatus] = useState('');
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    TEST_WRITER_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    TEST_WRITER_CASES[0]!;
  const testChoices = readObject(session?.practiceTests);
  const runChoices = readObject(session?.practiceRun);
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
  const progress = testWriterPracticeProgress(session ?? {}, item);
  const testsChecked = session?.practiceTestsChecked === 'true';
  const gapChecked = session?.practiceGapChecked === 'true';
  const runChecked = session?.practiceRunChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const testsRevealed = testsChecked && stepRevealed(session, 'tests');
  const gapRevealed = gapChecked && stepRevealed(session, 'gap');
  const runRevealed = runChecked && stepRevealed(session, 'run');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', testWriterPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="test-writer-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="test-writer-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const chooseTest = (id: string, verdict: TestVerdict) =>
    clearTwist({
      practiceTests: JSON.stringify({ ...testChoices, [id]: verdict }),
      practiceTestsChecked: '',
    });
  const checkTests = () =>
    savePractice({
      practiceTestsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'tests'),
    });
  const chooseGap = (index: number) =>
    clearTwist({ practiceGap: String(index), practiceGapChecked: '' });
  const checkGap = () =>
    savePractice({
      practiceGapChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'gap'),
    });
  const chooseRun = (id: string, verdict: RunVerdict) =>
    clearTwist({
      practiceRun: JSON.stringify({ ...runChoices, [id]: verdict }),
      practiceRunChecked: '',
    });
  const chooseDecision = (decision: TestDecision) =>
    clearTwist({ practiceDecision: decision, practiceRunChecked: '' });
  const checkRun = () => {
    const fields: Record<string, string> = {
      practiceRunChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'run'),
    };
    if (
      testWriterPracticeProgress(
        {
          ...(session ?? {}),
          practiceRunChecked: 'true',
          practiceDecision: session?.practiceDecision ?? '',
        },
        item,
      ).runRight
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
    <aside className="test-writer-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.testsRight ? 'Checks judged' : 'Checks not judged yet'}</p>
        {progress.testsRight && <p>{progress.gapRight ? 'Gap found' : 'Gap not found yet'}</p>}
        {progress.gapRight && <p>{progress.runRight ? 'Run read' : 'Run not read yet'}</p>}
        {session?.labTwist === item.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <StartOver
          what="this practice"
          onConfirm={() => {
            for (const field of [
              'practiceTests',
              'practiceTestsChecked',
              'practiceGap',
              'practiceGapChecked',
              'practiceRun',
              'practiceRunChecked',
              'practiceDecision',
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
    <div className={`test-writer-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="test-writer-practice-main">
        {progress.closed ? (
          <section className="test-writer-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.tests.map((row) => {
              const learner = TEST_VERDICTS.find((choice) => choice.id === testChoices[row.id]);
              const right = TEST_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="test-writer-debrief-row" key={row.id}>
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
            <article className="test-writer-debrief-row">
              <p>
                <strong>Gap: {item.gaps[item.gapAnswer]}</strong>
              </p>
              <p>{item.gapWhy}</p>
            </article>
            {item.run.map((row) => {
              const learner = RUN_VERDICTS.find((choice) => choice.id === runChoices[row.id]);
              const right = RUN_VERDICTS.find((choice) => choice.id === row.verdict);
              return (
                <article className="test-writer-debrief-row" key={row.id}>
                  <p>
                    <code>{row.line}</code>
                  </p>
                  {row.detail?.map((line, index) => (
                    <pre key={`${line}-${index}`}>{line}</pre>
                  ))}
                  <p>Your verdict: {learner?.label ?? 'Not chosen'}</p>
                  <p>
                    Right verdict: {right?.label}. {row.why}
                  </p>
                </article>
              );
            })}
            <article className="test-writer-debrief-row">
              <p>
                <strong>Your decision:</strong>{' '}
                {TEST_DECISIONS.find((choice) => choice.id === session?.practiceDecision)?.label ??
                  'Not chosen'}
              </p>
              <p>{item.decisionWhy}</p>
            </article>
            <article className="test-writer-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="test-writer-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Feature: {item.feature}</strong>
              </p>
              <div>
                <strong>The spec</strong>
                <ul>
                  {item.spec.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="test-writer-tests" aria-label="Judge the checks">
              <h3>1. Judge the checks</h3>
              {hint('tests')}
              {item.tests.map((row) => {
                const learner = testChoices[row.id];
                const rowRight = testsChecked && learner === row.verdict;
                const rowWrong = testsChecked && learner !== row.verdict;
                const revealRow = rowRight || testsRevealed;
                return (
                  <article className="test-writer-row" key={row.id} aria-label={row.text}>
                    <p>{row.text}</p>
                    {hint(row.id)}
                    <div
                      className="test-writer-verdict-buttons"
                      role="group"
                      aria-label={`Verdict for ${row.text}`}
                    >
                      {TEST_VERDICTS.map((choice) => (
                        <button
                          type="button"
                          className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                          title={choice.meaning}
                          aria-pressed={learner === choice.id}
                          key={choice.id}
                          onClick={() => chooseTest(row.id, choice.id)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="test-writer-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="test-writer-practice-reason">
                        <strong>
                          {TEST_VERDICTS.find((choice) => choice.id === row.verdict)?.label}
                        </strong>
                        . {row.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.testsRight ? (
                <span className="test-writer-verdict ok">✓ Checks judged</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkTests}>
                  Check tests
                </button>
              )}
            </section>

            {progress.testsRight && (
              <section className="test-writer-gap" aria-label="Find the missing check">
                <h3>2. Find the missing check</h3>
                {hint('gap')}
                <div role="radiogroup" aria-label="Missing check">
                  {item.gaps.map((gap, index) => (
                    <label className="test-writer-radio" key={gap}>
                      <input
                        type="radio"
                        name="practiceGap"
                        checked={session?.practiceGap === String(index)}
                        onChange={() => chooseGap(index)}
                      />
                      <span>{gap}</span>
                    </label>
                  ))}
                </div>
                {gapChecked && (gapRevealed || progress.gapRight) && (
                  <p className="test-writer-practice-reason">
                    <strong>{item.gaps[item.gapAnswer]}</strong>. {item.gapWhy}
                  </p>
                )}
                {gapChecked && !progress.gapRight && (
                  <p className="test-writer-verdict wrong">Look again…</p>
                )}
                {progress.gapRight ? (
                  <span className="test-writer-verdict ok">✓ Gap found</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkGap}>
                    Check gap
                  </button>
                )}
              </section>
            )}

            {progress.gapRight && (
              <section className="test-writer-run" aria-label="Read the test run">
                <h3>3. Read the test run</h3>
                <p className="test-writer-command">$ npm test</p>
                <p className="sm mu">
                  ✓ passed, ✗ failed: a failed line says what the test expected and what it got.
                </p>
                {hint('run')}
                {item.run.map((row) => {
                  const learner = runChoices[row.id];
                  const rowRight = runChecked && learner === row.verdict;
                  const rowWrong = runChecked && learner !== row.verdict;
                  const revealRow = rowRight || runRevealed;
                  return (
                    <article className="test-writer-row" key={row.id} aria-label={row.line}>
                      <code
                        className={
                          row.line.startsWith('✓') ? 'test-writer-pass' : 'test-writer-fail'
                        }
                      >
                        {row.line}
                      </code>
                      {row.detail?.map((line, index) => (
                        <pre className="test-writer-pre" key={`${line}-${index}`}>
                          {line}
                        </pre>
                      ))}
                      {hint(row.id)}
                      <div
                        className="test-writer-verdict-buttons"
                        role="group"
                        aria-label={`Verdict for ${row.line}`}
                      >
                        {RUN_VERDICTS.map((choice) => (
                          <button
                            type="button"
                            className={`bt sm${learner === choice.id ? ' pr' : ''}`}
                            title={choice.meaning}
                            aria-pressed={learner === choice.id}
                            key={choice.id}
                            onClick={() => chooseRun(row.id, choice.id)}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="test-writer-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="test-writer-practice-reason">
                          <strong>
                            {RUN_VERDICTS.find((choice) => choice.id === row.verdict)?.label}
                          </strong>
                          . {row.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                <fieldset className="test-writer-decision">
                  <legend>What happens now?</legend>
                  {hint('decision')}
                  {TEST_DECISIONS.map((choice) => (
                    <label className="test-writer-radio" key={choice.id}>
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
                {runChecked &&
                  !progress.runRight &&
                  session?.practiceDecision !== item.decision && (
                    <p className="test-writer-verdict wrong">Look again at your decision</p>
                  )}
                {(progress.runRight || runRevealed) && (
                  <p className="test-writer-practice-reason">
                    <strong>
                      {TEST_DECISIONS.find((choice) => choice.id === item.decision)?.label}
                    </strong>
                    . {item.decisionWhy}
                  </p>
                )}
                {progress.runRight ? (
                  <span className="test-writer-verdict ok">✓ Run read</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkRun}>
                    Check run
                  </button>
                )}
              </section>
            )}

            {progress.runRight && (
              <section className="test-writer-twist" aria-label="Twist">
                <h3>4. Twist</h3>
                {hint('twist')}
                <div role="radiogroup" aria-label="Twist ruling">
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
                  <p className="test-writer-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="test-writer-case-status" role="status">
                    Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                    {twistChecked && <p className="test-writer-verdict wrong">Look again…</p>}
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

  const flow = testWriterFlow(session ?? {});
  const tests = writtenTests(session ?? {});
  const saveOwnField = (field: string, value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', testWriterResult(next));
  };
  const stage = flow.stages.find((candidate) => candidate.id === active) ?? flow.stages[0]!;
  const kind = KIND_OF_STAGE[stage.id];

  const addDraft = () => {
    const draft = session?.draft?.trim() ?? '';
    if (!draft || !kind) return;
    const next = { ...(session ?? {}), tests: addTest(session ?? {}, kind, draft), draft: '' };
    onChangeField('tests', next.tests);
    onChangeField('draft', '');
    onChangeField('result', testWriterResult(next));
  };

  const prompt = testWriterPrompt(session ?? {});
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Copy failed: select the text instead');
    }
  };

  const editor = (
    <>
      {stage.id === 'feature' && (
        <textarea
          aria-label="Feature"
          className="in own-flow-area"
          placeholder={stage.help}
          value={session?.feature ?? ''}
          onChange={(event) => saveOwnField('feature', event.currentTarget.value)}
        />
      )}
      {kind && (
        <>
          <ul
            className="test-writer-own-list"
            aria-label={`${TEST_KINDS.find((item) => item.id === kind)?.label} checks`}
          >
            {tests.map((test, fullIndex) =>
              test.kind === kind ? (
                <li className="test-writer-own-test" key={`${fullIndex}-${test.text}`}>
                  <span>{test.text}</span>
                  {testIssue(test.text) && <span className="tag">Needs work</span>}
                  <button
                    type="button"
                    className="bt sm"
                    aria-label={`Remove check: ${test.text}`}
                    onClick={() => {
                      const next = {
                        ...(session ?? {}),
                        tests: removeTest(session ?? {}, fullIndex),
                      };
                      onChangeField('tests', next.tests);
                      onChangeField('result', testWriterResult(next));
                    }}
                  >
                    Remove
                  </button>
                </li>
              ) : null,
            )}
          </ul>
          <div className="test-writer-add-row">
            <input
              aria-label={`New ${stage.label} check`}
              className="in"
              placeholder={stage.help}
              value={session?.draft ?? ''}
              onChange={(event) => saveOwnField('draft', event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addDraft();
                }
              }}
            />
            <button type="button" className="bt pr" onClick={addDraft}>
              Add check
            </button>
          </div>
        </>
      )}
      {stage.id === 'run' && (
        <>
          <p className="sm mu">
            Build it, try each check, and tick it only when you saw it pass. Never edit a check to
            make it pass.
          </p>
          {TEST_KINDS.map((kindItem) => (
            <div className="test-writer-run-kind" key={kindItem.id}>
              <strong>{kindItem.label}</strong>
              {tests.map((test, fullIndex) =>
                test.kind === kindItem.id ? (
                  <label className="test-writer-own-run-row" key={`${fullIndex}-${test.text}`}>
                    <input
                      type="checkbox"
                      aria-label={`Passes: ${test.text}`}
                      checked={test.done}
                      onChange={(event) => {
                        const next = {
                          ...(session ?? {}),
                          tests: tickTest(session ?? {}, fullIndex, event.currentTarget.checked),
                        };
                        onChangeField('tests', next.tests);
                        onChangeField('result', testWriterResult(next));
                      }}
                    />
                    <span>{test.text}</span>
                  </label>
                ) : null,
              )}
            </div>
          ))}
          <p className="sm mu">
            {tests.filter((test) => test.done).length} of {tests.length} passing
          </p>
        </>
      )}
      {stage.id === 'regression' && (
        <p className="sm mu">
          After a bug, add the check that would have caught it. Note the plan in Handoff Notes.
        </p>
      )}
    </>
  );

  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your test plan</strong>
      </div>
      {flow.stages.map((candidate) => {
        let body = 'Not written yet';
        if (candidate.id === 'feature')
          body = session?.feature?.trim().split('\n')[0] || 'Not written yet';
        if (candidate.id !== 'feature' && candidate.id !== 'run') {
          const candidateKind = KIND_OF_STAGE[candidate.id];
          const count = candidateKind
            ? tests.filter((test) => test.kind === candidateKind).length
            : 0;
          body = `${count} checks`;
        }
        if (candidate.id === 'run')
          body = `${tests.filter((test) => test.done).length} of ${tests.length} passing`;
        return (
          <button
            type="button"
            key={candidate.id}
            className={`own-flow-sheet-section${active === candidate.id ? ' on' : ''}`}
            aria-current={active === candidate.id ? 'true' : undefined}
            onClick={() => setActive(candidate.id)}
          >
            <span className="own-flow-sheet-h">{candidate.label}</span>
            <span className="own-flow-sheet-body">{body}</span>
          </button>
        );
      })}
      {prompt && (
        <div className="test-writer-prompt-box">
          <strong>Hand these to the AI</strong>
          <pre className="test-writer-pre">{prompt}</pre>
          <button type="button" className="bt sm" onClick={copyPrompt}>
            Copy
          </button>
          {copyStatus && <span role="status">{copyStatus}</span>}
        </div>
      )}
      <p className="sm mu test-writer-sheet-note">
        These checks read your text. They cannot run your code: try each check, and ask the Guide
        which case you missed.
      </p>
    </div>
  );

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Test stages"
      checksLabel="Test checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section className="test-writer pn" aria-label={`${projectName || 'My project'} Test Writer`}>
      <div className="ph">
        <h2>Test Writer</h2>
        <div className="test-writer-mode-toggle" role="group" aria-label="Test Writer mode">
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
          <div className="test-writer-own-tags">
            <span className="tag">Output: Test plan</span>
            <span className="tag">{stagesReady(flow)} of 6 stages ready</span>
          </div>
        )}
      </div>
      <div className="pb">{mode === 'practice' ? practice : own}</div>
    </section>
  );
};
