import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import {
  CHOOSER_CATEGORIES,
  CHOOSER_CASES,
  CHOOSER_OWN_FIELDS,
  CHOICE_VERDICTS,
  NOTE_LABELS,
  type ChooserCase,
  type ChooserCategory,
  type ChoiceVerdict,
  type NoteLabel,
} from './chooser-cases.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './stack-chooser.css';

export const stackDecisionCategories = [
  'Frontend',
  'Backend',
  'Database',
  'Auth',
  'Hosting',
  'Payments',
] as const;

export type StackDecisionCategory = (typeof stackDecisionCategories)[number];
export type StackDecision = {
  category: StackDecisionCategory;
  choice: string;
  why: string;
};

export const buildArchitectureOnePager = (
  projectName: string,
  productSummary: string,
  dataFlow: string,
  decisions: readonly StackDecision[],
): string =>
  [
    `# ${projectName.trim() || 'Architecture one-pager'}`,
    '',
    '## Product goal',
    productSummary.trim() || 'Complete the project PRD before finalizing architecture.',
    '',
    '## Stack decisions',
    ...decisions.flatMap(({ category, choice, why }) => [
      `### ${category}`,
      choice.trim() ? choice.trim() : 'Decision needed.',
      why.trim() ? `Why this, not an alternative: ${why.trim()}` : 'Trade-off rationale needed.',
      '',
    ]),
    '## Data and request flow',
    dataFlow.trim() || 'Describe how a user action travels through the UI, services, and storage.',
  ].join('\n');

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

export interface StackChooserPracticeProgress {
  readonly notesRight: boolean;
  readonly notesCount: number;
  readonly notesTotal: number;
  readonly reviewRight: boolean;
  readonly reviewCount: number;
  readonly reviewTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const stackChooserPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: ChooserCase = CHOOSER_CASES[0]!,
): StackChooserPracticeProgress => {
  const notes = readPracticeObject(next.practiceNotes);
  const notesCount = item.notes.filter((note) => notes[note.id] === note.label).length;
  const notesRight =
    next.practiceNotesChecked === 'true' &&
    item.notes.every((note) => notes[note.id] === note.label);
  const verdicts = readPracticeObject(next.practiceVerdicts);
  const reviewCount = item.draft.filter((line) => verdicts[line.category] === line.verdict).length;
  const reviewRight =
    next.practiceVerdictsChecked === 'true' &&
    item.draft.every((line) => verdicts[line.category] === line.verdict);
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
    `Notes sorted: ${notesCount}/${item.notes.length}${notesRight ? ' (right)' : ''}`,
    `Stack reviewed: ${reviewCount}/${item.draft.length}${reviewRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    notesRight,
    notesCount,
    notesTotal: item.notes.length,
    reviewRight,
    reviewCount,
    reviewTotal: item.draft.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

export const chooserPracticeProgress = stackChooserPracticeProgress;
export const stackPracticeProgress = stackChooserPracticeProgress;

interface StackChooserProps {
  projectName: string;
  productSummary?: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangeOutput?: ((value: string) => void) | undefined;
}

export const StackChooser = ({
  projectName,
  productSummary = '',
  session,
  onChangeField,
  onChangeOutput,
}: StackChooserProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: CHOOSER_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    CHOOSER_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    CHOOSER_CASES[0]!;

  const dataFlow = session?.dataFlow ?? '';
  const decisions = stackDecisionCategories.map((category) => ({
    category,
    choice: session?.[`choice-${category.toLowerCase()}`] ?? '',
    why: session?.[`why-${category.toLowerCase()}`] ?? '',
  }));
  const architecture = buildArchitectureOnePager(projectName, productSummary, dataFlow, decisions);
  const saveOwnArchitecture = (
    nextDecisions: readonly StackDecision[] = decisions,
    nextDataFlow = dataFlow,
  ) => {
    const result = buildArchitectureOnePager(
      projectName,
      productSummary,
      nextDataFlow,
      nextDecisions,
    );
    onChangeField('result', result);
    onChangeOutput?.(result);
  };
  const updateStackChoice = (category: StackDecisionCategory, value: string) => {
    onChangeField(`choice-${category.toLowerCase()}`, value);
    saveOwnArchitecture(
      decisions.map((decision) =>
        decision.category === category ? { ...decision, choice: value } : decision,
      ),
    );
  };
  const updateStackReason = (category: StackDecisionCategory, value: string) => {
    onChangeField(`why-${category.toLowerCase()}`, value);
    saveOwnArchitecture(
      decisions.map((decision) =>
        decision.category === category ? { ...decision, why: value } : decision,
      ),
    );
  };
  const updateDataFlow = (value: string) => {
    onChangeField('dataFlow', value);
    saveOwnArchitecture(decisions, value);
  };

  const notes = readPracticeObject(session?.practiceNotes);
  const verdicts = readPracticeObject(session?.practiceVerdicts);
  const hints = readPracticeArray(session?.practiceHints);
  const progress = stackChooserPracticeProgress(session ?? {}, item);
  const notesChecked = session?.practiceNotesChecked === 'true';
  const reviewChecked = session?.practiceVerdictsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const notesRevealed = notesChecked && stepRevealed(session, 'notes');
  const reviewRevealed = reviewChecked && stepRevealed(session, 'review');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', stackChooserPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="stack-chooser-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="stack-chooser-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const chooseNote = (noteId: string, label: NoteLabel) =>
    savePractice({
      practiceNotes: JSON.stringify({ ...notes, [noteId]: label }),
      practiceNotesChecked: '',
    });
  const checkNotes = () =>
    savePractice({
      practiceNotesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'notes'),
    });
  const chooseVerdict = (category: ChooserCategory, verdict: ChoiceVerdict) =>
    savePractice({
      practiceVerdicts: JSON.stringify({ ...verdicts, [category]: verdict }),
      practiceVerdictsChecked: '',
    });
  const checkReview = () => {
    const right = item.draft.every((line) => verdicts[line.category] === line.verdict);
    savePractice({
      practiceVerdictsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'review'),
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
    <aside className="stack-chooser-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.notesRight ? 'Notes sorted' : 'Notes not sorted yet'}</p>
        {progress.notesRight && (
          <p>{progress.reviewRight ? 'Stack reviewed' : 'Stack not reviewed yet'}</p>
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
              'practiceNotes',
              'practiceNotesChecked',
              'practiceVerdicts',
              'practiceVerdictsChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceResult',
              'practiceStepTries',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className="stack-chooser-practice-layout">
      <div className="stack-chooser-practice-main">
        {progress.closed ? (
          <section className="stack-chooser-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.notes.map((note) => {
              const learner = NOTE_LABELS.find((label) => label.id === notes[note.id]);
              const right = NOTE_LABELS.find((label) => label.id === note.label);
              return (
                <article className="stack-chooser-debrief-row" key={note.id}>
                  <p>
                    <strong>{note.text}</strong>
                  </p>
                  <p>Your label: {learner?.label ?? 'Not sorted'}</p>
                  <p>
                    Right label: {right?.label}. {note.why}
                  </p>
                </article>
              );
            })}
            {item.draft.map((line) => {
              const learner = CHOICE_VERDICTS.find(
                (verdict) => verdict.id === verdicts[line.category],
              );
              const right = CHOICE_VERDICTS.find((verdict) => verdict.id === line.verdict);
              const category = CHOOSER_CATEGORIES.find(
                (candidate) => candidate.id === line.category,
              );
              return (
                <article className="stack-chooser-debrief-row" key={line.category}>
                  <p>
                    <strong>
                      {category?.label}: {line.choice}
                    </strong>
                  </p>
                  <p>Your verdict: {learner?.label ?? 'Not reviewed'}</p>
                  <p>
                    Right verdict: {right?.label}. {line.why}
                  </p>
                </article>
              );
            })}
            <article className="stack-chooser-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="stack-chooser-practice-card" aria-label="Case card">
              <h3>{item.title}</h3>
              <p>
                <strong>{item.client.name}</strong> — {item.client.product}
              </p>
            </section>

            <section className="stack-chooser-notes" aria-label="Sort the notes">
              <h3>1. Sort the notes</h3>
              {hint('notes')}
              {item.notes.map((note) => {
                const learnerLabel = notes[note.id];
                const rowRight = notesChecked && learnerLabel === note.label;
                const rowWrong = notesChecked && learnerLabel !== note.label;
                const revealRow = rowRight || notesRevealed;
                return (
                  <article className="stack-chooser-note-row" key={note.id} aria-label={note.text}>
                    <div className="stack-chooser-note-head">
                      <strong>{note.text}</strong>
                      {hint(note.id)}
                    </div>
                    <div
                      className="stack-chooser-note-buttons"
                      role="group"
                      aria-label={`Label for ${note.text}`}
                    >
                      {NOTE_LABELS.map((label) => (
                        <button
                          type="button"
                          className={`bt sm${learnerLabel === label.id ? ' pr' : ''}`}
                          title={label.meaning}
                          aria-label={label.label}
                          aria-pressed={learnerLabel === label.id}
                          key={label.id}
                          onClick={() => chooseNote(note.id, label.id)}
                        >
                          {label.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="stack-chooser-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="stack-chooser-practice-reason">
                        <strong>
                          {NOTE_LABELS.find((label) => label.id === note.label)?.label}
                        </strong>
                        . {note.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.notesRight ? (
                <span className="stack-chooser-verdict ok">✓ Notes sorted</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkNotes}>
                  Check
                </button>
              )}
            </section>

            {progress.notesRight && (
              <section className="stack-chooser-review" aria-label="Review the drafted stack">
                <h3>2. Review the drafted stack</h3>
                <ul className="stack-chooser-note-reference" aria-label="Client notes">
                  {item.notes.map((note) => {
                    const label = NOTE_LABELS.find((candidate) => candidate.id === note.label);
                    return (
                      <li key={note.id}>
                        <strong>{note.text}</strong>
                        {progress.notesRight ? ` — ${label?.label}` : ''}
                      </li>
                    );
                  })}
                </ul>
                {CHOOSER_CATEGORIES.map((category) => {
                  const line = item.draft.find((candidate) => candidate.category === category.id);
                  if (!line) return null;
                  const learnerVerdict = verdicts[category.id];
                  const rowRight = reviewChecked && learnerVerdict === line.verdict;
                  const rowWrong = reviewChecked && learnerVerdict !== line.verdict;
                  const revealRow = rowRight || reviewRevealed;
                  return (
                    <article
                      className="stack-chooser-draft-row"
                      key={category.id}
                      aria-label={category.label}
                    >
                      <div className="stack-chooser-draft-head">
                        <div>
                          <strong>{category.label}</strong>
                          <p>
                            Choice: <strong>{line.choice}</strong>
                          </p>
                          <p>Reason given: {line.reason}</p>
                        </div>
                        {hint(category.id)}
                      </div>
                      <div
                        className="stack-chooser-verdict-buttons"
                        role="group"
                        aria-label={`Verdict for ${category.label}`}
                      >
                        {CHOICE_VERDICTS.map((verdict) => (
                          <button
                            type="button"
                            className={`bt sm${learnerVerdict === verdict.id ? ' pr' : ''}`}
                            title={verdict.meaning}
                            aria-label={verdict.label}
                            aria-pressed={learnerVerdict === verdict.id}
                            key={verdict.id}
                            onClick={() => chooseVerdict(category.id, verdict.id)}
                          >
                            {verdict.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="stack-chooser-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="stack-chooser-practice-reason">
                          <strong>
                            {CHOICE_VERDICTS.find((verdict) => verdict.id === line.verdict)?.label}
                          </strong>
                          . {line.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.reviewRight ? (
                  <span className="stack-chooser-verdict ok">✓ Stack reviewed</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkReview}>
                    Check review
                  </button>
                )}
              </section>
            )}

            {progress.reviewRight && (
              <section className="stack-chooser-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="stack-chooser-twist-options"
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
                  <p className="stack-chooser-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="stack-chooser-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
                {(progress.twistRight || twistRevealed) && (
                  <p className="stack-chooser-practice-reason">{item.twistWhy}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const own = (
    <div className={`stack-chooser-own${slots.side ? '' : ' with-side'}`}>
      <div className="stack-chooser-own-main">
        <div className="g2 p3-stack-comparison">
          <section className="pn">
            <header className="ph">
              <h2 className="h2">Project requirements</h2>
            </header>
            <div className="pb c">
              <p className="sm mu">
                These decisions should fit the PRD rather than a preset recipe.
              </p>
              <pre className="code p3-sql-preview">
                {productSummary || 'Write the product summary in the PRD Builder first.'}
              </pre>
            </div>
          </section>
          <section className="pn">
            <header className="ph">
              <h2 className="h2">Decision readiness</h2>
              <span className="tag">
                {
                  decisions.filter((decision) => decision.choice.trim() && decision.why.trim())
                    .length
                }{' '}
                of {decisions.length} justified
              </span>
            </header>
            <div className="pb c">
              <p className="msg tu">
                Each layer needs a concrete choice and a reason that reflects the project's needs,
                complexity, and alternatives.
              </p>
              <span className="sm mu">
                A decision is ready when both its technology and trade-off rationale are recorded.
              </span>
            </div>
          </section>
        </div>
        <section className="pn" aria-labelledby="p3-stack-chooser-heading">
          <header className="ph">
            <h2 className="h2" id="p3-stack-chooser-heading">
              Stack decisions and architecture
            </h2>
            <div className="r wr">
              <span className="tag">Output: Architecture one-pager</span>
              <span className="tag">
                {
                  decisions.filter((decision) => decision.choice.trim() && decision.why.trim())
                    .length
                }{' '}
                of 6 decisions justified
              </span>
            </div>
          </header>
          <div className="pb">
            <div className="p3-table-scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Choice</th>
                    <th>Why this, why not the alternative</th>
                  </tr>
                </thead>
                <tbody>
                  {stackDecisionCategories.map((category) => (
                    <tr key={category}>
                      <td>{category}</td>
                      <td>
                        <input
                          className="in p3-choice-input"
                          aria-label={`${category} choice`}
                          value={session?.[`choice-${category.toLowerCase()}`] ?? ''}
                          placeholder="Choose a technology or service"
                          maxLength={300}
                          onChange={(event) =>
                            updateStackChoice(category, event.currentTarget.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="in p3-choice-input"
                          aria-label={`Why ${category}`}
                          value={session?.[`why-${category.toLowerCase()}`] ?? ''}
                          placeholder="Explain the trade-off"
                          maxLength={1_000}
                          onChange={(event) =>
                            updateStackReason(category, event.currentTarget.value)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="sm mu">
              Do not choose a service just because it is familiar. Check current documentation,
              cost, maintenance, security, and how the decision supports this PRD.
            </p>
            <label className="c">
              <span className="lbl">End-to-end data flow</span>
              <span className="sm mu">
                Describe the path from a primary user action through the interface, application
                logic, external services, and stored data.
              </span>
              <textarea
                className="in"
                rows={4}
                maxLength={4_000}
                value={dataFlow}
                onChange={(event) => updateDataFlow(event.currentTarget.value)}
                aria-label="End-to-end data flow"
                placeholder="User action → UI → application/API → data store; note external services and response."
              />
            </label>
            <pre className="code p3-sql-preview">{architecture}</pre>
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <section
      className="pn stack-chooser"
      aria-label={`${projectName || 'My project'} Stack Chooser`}
    >
      <div className="ph">
        <h2 className="h2">Stack Chooser</h2>
        <div className="stack-chooser-mode-toggle" role="group" aria-label="Stack Chooser mode">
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
        {mode === 'own' && (
          <div className="r wr">
            <span className="tag">Output: Architecture one-pager</span>
            <span className="tag">
              {decisions.filter((decision) => decision.choice.trim() && decision.why.trim()).length}{' '}
              of 6 decisions justified
            </span>
          </div>
        )}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
