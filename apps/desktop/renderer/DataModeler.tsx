import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { parseDataModel } from './data-model.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import {
  MODEL_CASES,
  MODEL_FLAWS,
  MODEL_OWN_FIELDS,
  NOUN_KINDS,
  type ModelCase,
  type ModelFlaw,
  type NounKind,
} from './model-cases.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './data-modeler.css';

const readPracticeObject = (raw: string | undefined): Record<string, string> => {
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

export interface DataModelPracticeProgress {
  readonly nounsRight: boolean;
  readonly nounsCount: number;
  readonly nounsTotal: number;
  readonly reviewRight: boolean;
  readonly reviewCount: number;
  readonly reviewTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const dataModelPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: ModelCase = MODEL_CASES[0]!,
): DataModelPracticeProgress => {
  const nouns = readPracticeObject(next.practiceNouns);
  const nounsCount = item.nouns.filter((noun) => nouns[noun.id] === noun.kind).length;
  const nounsRight =
    next.practiceNounsChecked === 'true' &&
    item.nouns.every((noun) => nouns[noun.id] === noun.kind);
  const flaws = readPracticeObject(next.practiceFlaws);
  const reviewCount = item.draft.filter((table) => flaws[table.id] === table.flaw).length;
  const reviewRight =
    next.practiceFlawsChecked === 'true' &&
    item.draft.every((table) => flaws[table.id] === table.flaw);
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
    `Nouns sorted: ${nounsCount}/${item.nouns.length}${nounsRight ? ' (right)' : ''}`,
    `Model reviewed: ${reviewCount}/${item.draft.length}${reviewRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    nounsRight,
    nounsCount,
    nounsTotal: item.nouns.length,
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

interface DataModelerProps {
  projectName: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangeOutput?: ((value: string) => void) | undefined;
}

export const DataModeler = ({
  projectName,
  session,
  onChangeField,
  onChangeOutput,
}: DataModelerProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: MODEL_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    MODEL_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    MODEL_CASES[0]!;

  const entities = session?.entities ?? '';
  const model = parseDataModel(entities);
  const saveOwn = (value: string) => {
    onChangeField('entities', value);
    const next = parseDataModel(value);
    onChangeField('result', next.result);
    onChangeOutput?.(next.schemaSql);
  };

  const nouns = readPracticeObject(session?.practiceNouns);
  const flaws = readPracticeObject(session?.practiceFlaws);
  const hints = readPracticeArray(session?.practiceHints);
  const progress = dataModelPracticeProgress(session ?? {}, item);
  const nounsChecked = session?.practiceNounsChecked === 'true';
  const reviewChecked = session?.practiceFlawsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const nounsRevealed = nounsChecked && stepRevealed(session, 'nouns');
  const reviewRevealed = reviewChecked && stepRevealed(session, 'review');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', dataModelPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="data-model-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="data-model-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseNoun = (nounId: string, kind: NounKind) =>
    savePractice({
      practiceNouns: JSON.stringify({ ...nouns, [nounId]: kind }),
      practiceNounsChecked: '',
    });
  const checkNouns = () =>
    savePractice({
      practiceNounsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'nouns'),
    });
  const chooseFlaw = (tableId: string, flaw: ModelFlaw) =>
    savePractice({
      practiceFlaws: JSON.stringify({ ...flaws, [tableId]: flaw }),
      practiceFlawsChecked: '',
    });
  const checkReview = () => {
    const right = item.draft.every((table) => flaws[table.id] === table.flaw);
    savePractice({
      practiceFlawsChecked: 'true',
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
    <aside className="data-model-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.nounsRight ? 'Nouns sorted' : 'Nouns not sorted yet'}</p>
        {progress.nounsRight && (
          <p>{progress.reviewRight ? 'Model reviewed' : 'Model not reviewed yet'}</p>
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
              'practiceNouns',
              'practiceNounsChecked',
              'practiceFlaws',
              'practiceFlawsChecked',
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
    <div className="data-model-practice-layout">
      <div className="data-model-practice-main">
        {progress.closed ? (
          <section className="data-model-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.nouns.map((noun) => {
              const learner = NOUN_KINDS.find((kind) => kind.id === nouns[noun.id]);
              const right = NOUN_KINDS.find((kind) => kind.id === noun.kind);
              return (
                <article className="data-model-debrief-row" key={noun.id}>
                  <p>
                    <strong>{noun.text}</strong>
                  </p>
                  <p>Your choice: {learner?.label ?? 'Not sorted'}</p>
                  <p>
                    Right kind: {right?.label}. {noun.why}
                  </p>
                </article>
              );
            })}
            {item.draft.map((table) => {
              const learner = MODEL_FLAWS.find((flaw) => flaw.id === flaws[table.id]);
              const right = MODEL_FLAWS.find((flaw) => flaw.id === table.flaw);
              return (
                <article className="data-model-debrief-row" key={table.id}>
                  <p>
                    <strong>{parseDataModel(table.line).entities[0]?.name ?? table.id}</strong>
                  </p>
                  <p>Your flaw: {learner?.label ?? 'Not reviewed'}</p>
                  <p>
                    Right flaw: {right?.label}. {table.why}
                  </p>
                </article>
              );
            })}
            <article className="data-model-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="data-model-practice-card" aria-label="Case card">
              <h3>{item.title}</h3>
              <p>
                <strong>{item.client.name}</strong> — {item.client.product}
              </p>
              <ul>
                {item.stories.map((story) => (
                  <li key={story}>{story}</li>
                ))}
              </ul>
            </section>

            <section className="data-model-nouns" aria-label="Sort the nouns">
              <h3>1. Sort the nouns</h3>
              {hint('nouns')}
              {item.nouns.map((noun) => {
                const learnerKind = nouns[noun.id];
                const rowRight = nounsChecked && learnerKind === noun.kind;
                const rowWrong = nounsChecked && learnerKind !== noun.kind;
                const revealRow = rowRight || nounsRevealed;
                return (
                  <article className="data-model-noun-row" key={noun.id} aria-label={noun.text}>
                    <div className="data-model-noun-head">
                      <strong>{noun.text}</strong>
                    </div>
                    <div className="data-model-noun-buttons">
                      {NOUN_KINDS.map((kind) => (
                        <button
                          type="button"
                          className={`bt sm${learnerKind === kind.id ? ' pr' : ''}`}
                          title={kind.meaning}
                          aria-pressed={learnerKind === kind.id}
                          aria-label={kind.label}
                          key={kind.id}
                          onClick={() => chooseNoun(noun.id, kind.id)}
                        >
                          {kind.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="data-model-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="data-model-practice-reason">
                        {NOUN_KINDS.find((kind) => kind.id === noun.kind)?.label}. {noun.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.nounsRight ? (
                <span className="data-model-verdict ok">✓ Nouns sorted</span>
              ) : (
                <>
                  <button type="button" className="bt pr" onClick={checkNouns}>
                    Check
                  </button>
                </>
              )}
            </section>

            {progress.nounsRight && (
              <section className="data-model-review" aria-label="Review the draft model">
                <h3>2. Review the draft model</h3>
                {item.draft.map((table) => {
                  const learnerFlaw = flaws[table.id];
                  const rowRight = reviewChecked && learnerFlaw === table.flaw;
                  const rowWrong = reviewChecked && learnerFlaw !== table.flaw;
                  const revealRow = rowRight || reviewRevealed;
                  const parsed = parseDataModel(table.line);
                  const entity = parsed.entities[0];
                  return (
                    <article
                      className="data-model-table-row"
                      key={table.id}
                      aria-label={entity?.name ?? table.id}
                    >
                      <div className="data-model-table-head">
                        <strong>{entity?.name ?? table.id}</strong>
                        {hint(table.id)}
                      </div>
                      <div
                        className="data-model-table-sketch"
                        aria-label={`${entity?.name ?? table.id} table sketch`}
                      >
                        {entity?.fields.map((field) => (
                          <code
                            className={
                              revealRow && table.field === field.name
                                ? 'data-model-field fault'
                                : 'data-model-field'
                            }
                            key={field.name}
                          >
                            {field.name} · {field.type}
                            {field.primaryKey ? ' · PRIMARY KEY' : ''}
                            {field.notNull ? ' · NOT NULL' : ''}
                            {field.unique ? ' · UNIQUE' : ''}
                            {field.reference
                              ? ` · REFERENCES ${field.reference.table}(${field.reference.field})`
                              : ''}
                          </code>
                        ))}
                      </div>
                      <code className="data-model-raw-line">{table.line}</code>
                      <div className="data-model-flaw-buttons">
                        {MODEL_FLAWS.map((flaw) => (
                          <button
                            type="button"
                            className={`bt sm${learnerFlaw === flaw.id ? ' pr' : ''}`}
                            title={flaw.meaning}
                            aria-pressed={learnerFlaw === flaw.id}
                            aria-label={flaw.label}
                            key={flaw.id}
                            onClick={() => chooseFlaw(table.id, flaw.id)}
                          >
                            {flaw.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="data-model-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="data-model-practice-reason">
                          Right flaw: {MODEL_FLAWS.find((flaw) => flaw.id === table.flaw)?.label}.{' '}
                          {table.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.reviewRight ? (
                  <span className="data-model-verdict ok">✓ Model reviewed</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkReview}>
                    Check review
                  </button>
                )}
              </section>
            )}

            {progress.reviewRight && (
              <section className="data-model-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="data-model-twist-options"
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
                  <p className="data-model-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="data-model-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
                {(progress.twistRight || twistRevealed) && (
                  <p className="data-model-practice-reason">{item.twistWhy}</p>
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
    <div className={`data-model-own-body${slots.side ? '' : ' with-side'}`}>
      <div className="data-model-own-main">
        <div className="p3-data-layout">
          <div className="p3-entity-board" aria-label="Entity relationship model">
            {model.entities.map((entity) => (
              <article className="p3-entity" key={entity.name}>
                <strong>{entity.name}</strong>
                {entity.fields.map((field) => (
                  <code key={field.name}>
                    {field.name} · {field.type}
                    {field.primaryKey ? ' · primary key' : ''}
                    {field.reference
                      ? ` · → ${field.reference.table}.${field.reference.field}`
                      : ''}
                  </code>
                ))}
              </article>
            ))}
            {!model.entities.length && (
              <p className="mu">Your defined entities and relationships appear here.</p>
            )}
          </div>
          <div className="c">
            <span className="lbl">Entity definitions</span>
            <p className="sm mu">
              One table per line:{' '}
              <code>table: field TYPE PRIMARY KEY, ref_id TEXT REFERENCES parent(id)</code>. Allowed
              types: TEXT, INTEGER, REAL, BOOLEAN, DATE, DATETIME.
            </p>
            <label className="c">
              <span className="sm mu">Tables, fields, types, keys, and relationships</span>
              <textarea
                className="in"
                rows={8}
                maxLength={8_000}
                value={entities}
                onChange={(event) => saveOwn(event.currentTarget.value)}
                aria-label="Entity definitions"
                placeholder={
                  'users: id TEXT PRIMARY KEY, email TEXT UNIQUE\norders: id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id)'
                }
              />
            </label>
            {model.errors.length > 0 && (
              <div role="alert" className="c">
                {model.errors.map((error) => (
                  <p className="msg er" key={error}>
                    {error}
                  </p>
                ))}
              </div>
            )}
            <pre className="code p3-sql-preview">
              {model.schemaSql ||
                'Valid SQL appears after each table and relationship passes checks.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section className="pn data-modeler" aria-label={`${projectName || 'My project'} Data Modeler`}>
      <div className="ph">
        <h2 className="h2" id="p3-modeler-heading">
          Data Modeler
        </h2>
        <div className="data-model-mode-toggle" role="group" aria-label="Data Modeler mode">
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
            <span className="tag">Output: Relational schema</span>
            <span className={`tag${model.errors.length ? ' er' : model.schemaSql ? ' ok' : ' ac'}`}>
              {model.schemaSql
                ? `${model.entities.length} valid tables`
                : model.errors.length
                  ? `${model.errors.length} model issues`
                  : 'Define entities'}
            </span>
          </div>
        )}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
