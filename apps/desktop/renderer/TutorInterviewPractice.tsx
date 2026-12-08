import { LabCaseBar } from './LabCaseBar.js';
import { StartOver } from './practice-console.js';
import {
  CASE_FIELDS,
  caseClosed,
  countStepTry,
  readCaseLog,
  serializeCaseLog,
  stepRevealed,
} from './lab-engine.js';
import {
  QUESTION_VERDICTS,
  TUTOR_INTERVIEW_CASES,
  type TutorInterviewCase,
  type QuestionVerdict,
  type SummaryLabel,
  SUMMARY_LABELS,
} from './interview-cases.js';
import {
  buildTutorCorrectedSummary,
  tutorInterviewPracticeProgress,
  interviewPracticeLocalScore,
} from './interview-practice.js';
import { recordCaseScore } from './lab-engine.js';
import './interview-practice.css';

export interface InterviewPracticeProps {
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

const readObject = (raw: string | undefined): Record<string, unknown> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const readArray = (raw: string | undefined): string[] => {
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

export const TutorInterviewPractice = ({ session, onChangeField }: InterviewPracticeProps) => {
  const item =
    TUTOR_INTERVIEW_CASES.find((caseItem) => caseItem.id === session?.labCase) ??
    TUTOR_INTERVIEW_CASES[0]!;
  const questions = readObject(session?.practiceQuestions) as Record<string, QuestionVerdict>;
  const summary = readObject(session?.practiceSummary) as Record<string, SummaryLabel>;
  const hints = readArray(session?.practiceHints);
  const progress = tutorInterviewPracticeProgress(session ?? {}, item);
  const questionsChecked = session?.practiceQuestionsChecked === 'true';
  const summaryChecked = session?.practiceSummaryChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const questionsRevealed = questionsChecked && stepRevealed(session, 'questions');
  const summaryRevealed = summaryChecked && stepRevealed(session, 'summary');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');
  const log = readCaseLog(session);

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', tutorInterviewPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="interview-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="interview-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseQuestion = (turnId: string, verdict: QuestionVerdict) =>
    savePractice({
      practiceQuestions: JSON.stringify({ ...questions, [turnId]: verdict }),
      practiceQuestionsChecked: '',
    });
  const checkQuestions = () => {
    const right = item.turns.filter((turn) => questions[turn.id] === turn.verdict).length;
    const existing = readObject(session?.practiceFirstChecks);
    const first = {
      ...existing,
      ...(existing.questions === undefined ? { questions: right } : {}),
    };
    savePractice({
      practiceQuestionsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'questions'),
    });
  };
  const chooseSummary = (lineId: string, label: SummaryLabel) =>
    savePractice({
      practiceSummary: JSON.stringify({ ...summary, [lineId]: label }),
      practiceSummaryChecked: '',
    });
  const checkSummary = () => {
    const right = item.summary.filter((line) => summary[line.id] === line.label).length;
    const existing = readObject(session?.practiceFirstChecks);
    const first = { ...existing, ...(existing.summary === undefined ? { summary: right } : {}) };
    savePractice({
      practiceSummaryChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'summary'),
      ...(right === item.summary.length ? { [CASE_FIELDS.twist]: item.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () => {
    const rightNow = session?.practiceTwist === String(item.twistAnswer);
    const existing = readObject(session?.practiceFirstChecks);
    const twistFirst = rightNow ? 1 : 0;
    const first: Record<string, unknown> = {
      ...existing,
      ...(existing.twist === undefined ? { twist: twistFirst } : {}),
    };
    const nextSession = {
      ...(session ?? {}),
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'twist'),
    };
    const closes = rightNow || stepRevealed(nextSession, 'twist');
    const fields: Record<string, string> = {
      practiceTwistChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      practiceFirstChecks: JSON.stringify(first),
      ...countStepTry(session, 'twist'),
    };
    if (closes && !caseClosed(log, item.id)) {
      const twistRightAtFirst = typeof first.twist === 'number' && first.twist === 1;
      const allRows = item.turns.length + item.summary.length;
      const score = interviewPracticeLocalScore(
        {
          questions: typeof first.questions === 'number' ? first.questions : 0,
          summary: typeof first.summary === 'number' ? first.summary : 0,
          ...(twistRightAtFirst ? { twist: 1 } : {}),
        },
        allRows,
        twistRightAtFirst,
      );
      fields[CASE_FIELDS.log] = serializeCaseLog(
        recordCaseScore(log, item, score, new Date().toISOString()),
      );
    }
    savePractice(fields);
  };

  const clearPractice = () => {
    for (const field of Object.keys(session ?? {})) {
      if (field.startsWith('practice')) onChangeField(field, '');
    }
    onChangeField(CASE_FIELDS.twist, '');
  };
  const startCase = (next: TutorInterviewCase) => {
    clearPractice();
    onChangeField(CASE_FIELDS.current, next.id);
  };

  const hasWork =
    Object.entries(session ?? {}).some(
      ([field, value]) => field.startsWith('practice') && value.trim(),
    ) || session?.labTwist === item.id;

  return (
    <div className="interview-practice">
      <LabCaseBar
        cases={TUTOR_INTERVIEW_CASES}
        current={item}
        log={log}
        twisted={session?.labTwist === item.id}
        hasWork={hasWork}
        onStart={startCase}
      />
      <div className="interview-practice-layout">
        <div className="interview-practice-main">
          {progress.closed ? (
            <section className="interview-practice-debrief" aria-label="Case debrief">
              <p className="interview-practice-case-status" role="status">
                Case complete: {progress.score}/100 on first checks. The debrief is below.
              </p>
              <h3>{item.title} debrief</h3>
              {item.turns.map((turn) => {
                const learner = QUESTION_VERDICTS.find(
                  (verdict) => verdict.id === questions[turn.id],
                );
                const right = QUESTION_VERDICTS.find((verdict) => verdict.id === turn.verdict);
                return (
                  <article className="interview-practice-debrief-row" key={turn.id}>
                    <p>
                      <strong>{turn.question}</strong>
                    </p>
                    <p>
                      Your verdict: {learner?.label ?? 'Not judged'}; Right: {right?.label}.{' '}
                      {turn.why}
                    </p>
                  </article>
                );
              })}
              {item.summary.map((line) => {
                const learner = SUMMARY_LABELS.find((label) => label.id === summary[line.id]);
                const right = SUMMARY_LABELS.find((label) => label.id === line.label);
                return (
                  <article className="interview-practice-debrief-row" key={line.id}>
                    <p>
                      <strong>{line.text}</strong>
                    </p>
                    <p>
                      Your label: {learner?.label ?? 'Not labelled'}; Right: {right?.label}.{' '}
                      {line.why}
                    </p>
                  </article>
                );
              })}
              <article className="interview-practice-debrief-row">
                <p>
                  <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
                </p>
                <p>{item.twistWhy}</p>
              </article>
              <section className="interview-practice-corrected">
                <h3>The corrected summary</h3>
                <pre>{buildTutorCorrectedSummary(item.summary)}</pre>
              </section>
            </section>
          ) : (
            <>
              <section className="interview-practice-card" aria-label="Case card">
                <h3>
                  {item.person.name}: {item.person.idea}
                </h3>
                <p>
                  <strong>{item.goal}</strong>
                </p>
              </section>

              <section className="interview-practice-step" aria-label="Judge the questions">
                <h3>1. Judge the questions</h3>
                {hint('questions')}
                {item.turns.map((turn) => {
                  const rowRight = questionsChecked && questions[turn.id] === turn.verdict;
                  const rowWrong = questionsChecked && questions[turn.id] !== turn.verdict;
                  const revealRow = rowRight || questionsRevealed;
                  return (
                    <article className="interview-practice-turn" key={turn.id} aria-label={turn.id}>
                      <p>
                        <strong>AI:</strong> {turn.question}
                      </p>
                      <p>
                        <strong>Person:</strong> {turn.answer}
                      </p>
                      <div
                        className="interview-practice-buttons"
                        role="group"
                        aria-label={`Verdict for ${turn.id}`}
                      >
                        {QUESTION_VERDICTS.map((verdict) => (
                          <button
                            type="button"
                            className={`bt sm${questions[turn.id] === verdict.id ? ' pr' : ''}`}
                            title={verdict.meaning}
                            aria-label={verdict.label}
                            aria-pressed={questions[turn.id] === verdict.id}
                            key={verdict.id}
                            onClick={() => chooseQuestion(turn.id, verdict.id)}
                          >
                            {verdict.label}
                          </button>
                        ))}
                      </div>
                      {hint(turn.id)}
                      {rowWrong && <p className="interview-practice-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="interview-practice-reason">
                          <strong>
                            {
                              QUESTION_VERDICTS.find((verdict) => verdict.id === turn.verdict)
                                ?.label
                            }
                          </strong>
                          . {turn.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.questionsRight ? (
                  <span className="interview-practice-verdict ok">✓ Questions judged</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkQuestions}>
                    Check questions
                  </button>
                )}
              </section>

              {progress.questionsRight && (
                <section className="interview-practice-step" aria-label="Correct the summary">
                  <h3>2. Correct the summary</h3>
                  <p className="interview-practice-transcript">
                    {item.turns.map((turn) => `${turn.question} ${turn.answer}`).join(' · ')}
                  </p>
                  <h4>The AI&apos;s draft summary</h4>
                  {hint('summary')}
                  {item.summary.map((line) => {
                    const rowRight = summaryChecked && summary[line.id] === line.label;
                    const rowWrong = summaryChecked && summary[line.id] !== line.label;
                    const revealRow = rowRight || summaryRevealed;
                    return (
                      <article
                        className="interview-practice-summary-row"
                        key={line.id}
                        aria-label={line.id}
                      >
                        <p>
                          <strong>{line.text}</strong>
                        </p>
                        <div
                          className="interview-practice-buttons"
                          role="group"
                          aria-label={`Label for ${line.id}`}
                        >
                          {SUMMARY_LABELS.map((label) => (
                            <button
                              type="button"
                              className={`bt sm${summary[line.id] === label.id ? ' pr' : ''}`}
                              title={label.meaning}
                              aria-label={label.label}
                              aria-pressed={summary[line.id] === label.id}
                              key={label.id}
                              onClick={() => chooseSummary(line.id, label.id)}
                            >
                              {label.label}
                            </button>
                          ))}
                        </div>
                        {hint(line.id)}
                        {rowWrong && (
                          <p className="interview-practice-verdict wrong">Look again…</p>
                        )}
                        {revealRow && (
                          <p className="interview-practice-reason">
                            <strong>
                              {SUMMARY_LABELS.find((label) => label.id === line.label)?.label}
                            </strong>
                            . {line.why}
                          </p>
                        )}
                      </article>
                    );
                  })}
                  {progress.summaryRight ? (
                    <span className="interview-practice-verdict ok">✓ Summary corrected</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkSummary}>
                      Check summary
                    </button>
                  )}
                </section>
              )}

              {progress.summaryRight && (
                <section className="interview-practice-step" aria-label="Twist">
                  <h3>3. Twist</h3>
                  <p>{item.twist}</p>
                  <div
                    className="interview-practice-twist-options"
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
                  {progress.twistRight ? (
                    <p className="interview-practice-case-status" role="status">
                      ✓ Twist right
                    </p>
                  ) : (
                    <>
                      {twistChecked && (
                        <p className="interview-practice-verdict wrong">Look again…</p>
                      )}
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check ruling
                      </button>
                    </>
                  )}
                  {(progress.twistRight || twistRevealed) && (
                    <p className="interview-practice-reason">{item.twistWhy}</p>
                  )}
                  {progress.closed && (
                    <p className="interview-practice-case-status" role="status">
                      Case complete: {progress.score}/100 on first checks. The debrief is below.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </div>
        <aside className="interview-practice-side" aria-label="Practice progress">
          <div className="term-card">
            <div className="term-card-head">
              <span className="lbl">Practice progress</span>
              <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
            </div>
            <p>{progress.questionsRight ? 'Questions judged' : 'Questions not judged yet'}</p>
            {progress.questionsRight && (
              <p>{progress.summaryRight ? 'Summary corrected' : 'Summary not corrected yet'}</p>
            )}
            {session?.labTwist === item.id && (
              <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
            )}
            <p>{progress.attempts} attempts</p>
            <p>{progress.hintsUsed} hints used</p>
            <StartOver what="this practice" onConfirm={clearPractice} />
          </div>
        </aside>
      </div>
    </div>
  );
};
