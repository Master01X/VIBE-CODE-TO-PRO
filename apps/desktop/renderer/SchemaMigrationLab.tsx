import { Fragment, useState, type ReactNode } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { StartOver } from './practice-console.js';
import {
  SCHEMA_CASES,
  SCHEMA_OWN_FIELDS,
  IMPACT_VERDICTS,
  SEED_VERDICTS,
  MIGRATION_DECISIONS,
  type SchemaCase,
  type ImpactVerdict,
  type SeedVerdict,
  type MigrationDecision,
} from './schema-cases.js';
import {
  SCHEMA_FIELDS,
  SCHEMA_STAGES,
  REVIEW_ITEMS,
  migrationRisks,
  parseSeed,
  reviewTicks,
  sqlStatements,
  schemaFlow,
  schemaResult,
  seedProblem,
  toggleReview,
  type ReviewItem,
} from './schema-own-checks.js';
import { parseDataModel } from './data-model.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf } from './spec-pack-labs.js';
import { stagesReady } from './own-flows.js';
import './schema-migration-lab.css';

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

export interface SchemaPracticeProgress {
  readonly impactRight: boolean;
  readonly impactCount: number;
  readonly impactTotal: number;
  readonly seedRight: boolean;
  readonly seedCount: number;
  readonly seedTotal: number;
  readonly queryRight: boolean;
  readonly decisionRight: boolean;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const schemaPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: SchemaCase = SCHEMA_CASES[0]!,
): SchemaPracticeProgress => {
  const impact = readObject(next.practiceImpact);
  const seed = readObject(next.practiceSeed);
  const impactCount = item.impact.filter((row) => impact[row.id] === row.verdict).length;
  const seedCount = item.seed.filter((row) => seed[row.id] === row.verdict).length;
  const impactRight =
    next.practiceImpactChecked === 'true' &&
    item.impact.every((row) => impact[row.id] === row.verdict);
  const seedRight =
    impactRight &&
    next.practiceSeedChecked === 'true' &&
    item.seed.every((row) => seed[row.id] === row.verdict);
  const queryIndex = Number.parseInt(next.practiceQuery ?? '', 10);
  const queryRight =
    seedRight &&
    next.practiceQueryChecked === 'true' &&
    Number.isInteger(queryIndex) &&
    queryIndex === item.queryAnswer;
  const decisionRight =
    queryRight &&
    next.practiceDecisionChecked === 'true' &&
    next.practiceDecision === item.decision;
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    decisionRight &&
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
  const closed = caseClosed(readCaseLog(next as Record<string, string>), item.id);
  const summary = [
    `Practice case: ${item.title}`,
    `Lines: ${impactCount}/${item.impact.length}${impactRight ? ' (right)' : ''}`,
    `Seed: ${seedCount}/${item.seed.length}${seedRight ? ' (right)' : ''}`,
    `Query: ${queryRight ? 'right' : 'not right yet'}`,
    `Decision: ${decisionRight ? 'right' : 'not right yet'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    impactRight,
    impactCount,
    impactTotal: item.impact.length,
    seedRight,
    seedCount,
    seedTotal: item.seed.length,
    queryRight,
    decisionRight,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface SchemaMigrationLabProps {
  readonly projectName: string;
  readonly session: Record<string, string> | undefined;
  readonly onChangeField: (field: string, value: string) => void;
}

export const SchemaMigrationLab = ({
  projectName,
  session,
  onChangeField,
}: SchemaMigrationLabProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: SCHEMA_OWN_FIELDS }, session) ?? 'own';
  const [active, setActive] = useState<string>(() =>
    !session?.need && !session?.tables && Boolean(session?.sql || session?.checks)
      ? 'migration'
      : SCHEMA_STAGES[0]!.id,
  );
  const item =
    SCHEMA_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    SCHEMA_CASES[0]!;
  const impactChoices = readObject(session?.practiceImpact);
  const seedChoices = readObject(session?.practiceSeed);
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
  const progress = schemaPracticeProgress(session ?? {}, item);
  const impactChecked = session?.practiceImpactChecked === 'true';
  const seedChecked = session?.practiceSeedChecked === 'true';
  const queryChecked = session?.practiceQueryChecked === 'true';
  const decisionChecked = session?.practiceDecisionChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const impactRevealed = impactChecked && stepRevealed(session ?? {}, 'impact');
  const seedRevealed = seedChecked && stepRevealed(session ?? {}, 'seed');
  const queryRevealed = queryChecked && stepRevealed(session ?? {}, 'query');
  const decisionRevealed = decisionChecked && stepRevealed(session ?? {}, 'decision');
  const twistRevealed = twistChecked && stepRevealed(session ?? {}, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    Object.entries(fields).forEach(([field, value]) => onChangeField(field, value));
    onChangeField('practiceResult', schemaPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="schema-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="schema-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const clearTwist = (fields: Record<string, string>) =>
    savePractice({ ...fields, [CASE_FIELDS.twist]: '' });
  const chooseImpact = (id: string, verdict: ImpactVerdict) =>
    clearTwist({
      practiceImpact: JSON.stringify({ ...impactChoices, [id]: verdict }),
      practiceImpactChecked: '',
    });
  const checkImpact = () =>
    savePractice({
      practiceImpactChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'impact'),
    });
  const chooseSeed = (id: string, verdict: SeedVerdict) =>
    clearTwist({
      practiceSeed: JSON.stringify({ ...seedChoices, [id]: verdict }),
      practiceSeedChecked: '',
    });
  const checkSeed = () =>
    savePractice({
      practiceSeedChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'seed'),
    });
  const chooseQuery = (index: number) =>
    clearTwist({ practiceQuery: String(index), practiceQueryChecked: '' });
  const checkQuery = () =>
    savePractice({
      practiceQueryChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'query'),
    });
  const chooseDecision = (decision: MigrationDecision) =>
    clearTwist({ practiceDecision: decision, practiceDecisionChecked: '' });
  const checkDecision = () => {
    const fields: Record<string, string> = {
      practiceDecisionChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session ?? {}, 'decision'),
    };
    if (
      schemaPracticeProgress(
        {
          ...(session ?? {}),
          practiceDecisionChecked: 'true',
          practiceDecision: session?.practiceDecision ?? '',
        },
        item,
      ).decisionRight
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
      ...countStepTry(session ?? {}, 'twist'),
    });

  const practiceSide = (
    <aside className="schema-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.impactRight ? 'Lines judged' : 'Lines not judged yet'}</p>
        {progress.impactRight && (
          <p>{progress.seedRight ? 'Seed judged' : 'Seed not judged yet'}</p>
        )}
        {progress.seedRight && (
          <p>{progress.queryRight ? 'Query answered' : 'Query not answered yet'}</p>
        )}
        {progress.queryRight && (
          <p>{progress.decisionRight ? 'Decision made' : 'Decision not made yet'}</p>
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
              'practiceImpact',
              'practiceImpactChecked',
              'practiceSeed',
              'practiceSeedChecked',
              'practiceQuery',
              'practiceQueryChecked',
              'practiceDecision',
              'practiceDecisionChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceStepTries',
              'practiceResult',
              CASE_FIELDS.twist,
            ])
              onChangeField(field, '');
          }}
        />
      </div>
    </aside>
  );

  const practice = (
    <div className={`schema-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="schema-practice-main">
        {progress.closed ? (
          <section className="schema-practice-debrief" aria-label="Case debrief">
            <h3>Case debrief</h3>
            {item.impact.map((row) => (
              <article className="schema-debrief-row" key={row.id}>
                <p>
                  <strong>{row.text}</strong>
                </p>
                <p>
                  Your verdict:{' '}
                  {IMPACT_VERDICTS.find((choice) => choice.id === impactChoices[row.id])?.label ??
                    'Not chosen'}
                </p>
                <p>
                  Right verdict:{' '}
                  {IMPACT_VERDICTS.find((choice) => choice.id === row.verdict)?.label}. {row.why}
                </p>
              </article>
            ))}
            {item.seed.map((row) => (
              <article className="schema-debrief-row" key={row.id}>
                <p>
                  <strong>
                    {row.table}: {row.values}
                  </strong>
                </p>
                <p>
                  Your verdict:{' '}
                  {SEED_VERDICTS.find((choice) => choice.id === seedChoices[row.id])?.label ??
                    'Not chosen'}
                </p>
                <p>
                  Right verdict: {SEED_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                  {row.why}
                </p>
              </article>
            ))}
            <article className="schema-debrief-row">
              <p>
                <strong>{item.queryQuestion}</strong>
              </p>
              <p>{item.queryWhy}</p>
            </article>
            <article className="schema-debrief-row">
              <p>
                <strong>Decision:</strong>{' '}
                {MIGRATION_DECISIONS.find((choice) => choice.id === item.decision)?.label}
              </p>
              <p>{item.decisionWhy}</p>
            </article>
            <article className="schema-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="schema-practice-card" aria-label="Case card">
              <p>
                <strong>Project: {item.project}</strong>
              </p>
              <p>
                <strong>Need: {item.need}</strong>
              </p>
              <div>
                <strong>Current tables</strong>
                <pre className="schema-pre">{item.tables.join('\n')}</pre>
              </div>
              <div>
                <strong>The AI's migration</strong>
                <strong>Up</strong>
                <pre className="schema-pre">{item.migration.up.join('\n')}</pre>
                <strong>Down</strong>
                <pre className="schema-pre">{item.migration.down.join('\n')}</pre>
              </div>
            </section>
            {mode === 'practice' && (
              <>
                <section className="schema-step" aria-label="Read the migration">
                  <h3>1. Read the migration.</h3>
                  {hint('impact')}
                  {item.impact.map((row, index) => {
                    const chosen = impactChoices[row.id];
                    const right = chosen === row.verdict;
                    return (
                      <article className="schema-row" aria-label={`Line ${index + 1}`} key={row.id}>
                        <pre className="schema-pre">{row.text}</pre>
                        {hint(row.id)}
                        <div
                          className="schema-verdict-buttons"
                          role="group"
                          aria-label={`Impact verdict for line ${index + 1}`}
                        >
                          {IMPACT_VERDICTS.map((choice) => (
                            <button
                              type="button"
                              className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                              title={choice.meaning}
                              aria-pressed={chosen === choice.id}
                              key={choice.id}
                              onClick={() => chooseImpact(row.id, choice.id)}
                            >
                              {choice.label}
                            </button>
                          ))}
                        </div>
                        {impactChecked && chosen && (
                          <p className={`schema-verdict ${right ? 'ok' : 'wrong'}`}>
                            {right ? 'Right' : 'Look again…'}
                          </p>
                        )}
                        {(progress.impactRight || impactRevealed) && (
                          <p className="schema-practice-reason">
                            {IMPACT_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                            {row.why}
                          </p>
                        )}
                      </article>
                    );
                  })}
                  {progress.impactRight ? (
                    <span className="schema-verdict ok">✓ Lines judged</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkImpact}>
                      Check lines
                    </button>
                  )}
                </section>
                {progress.impactRight && (
                  <section className="schema-step" aria-label="Judge the seed rows">
                    <h3>2. Judge the seed rows</h3>
                    {hint('seed')}
                    {item.seed.map((row, index) => {
                      const chosen = seedChoices[row.id];
                      const right = chosen === row.verdict;
                      return (
                        <article
                          className="schema-row"
                          aria-label={`Seed row ${index + 1}`}
                          key={row.id}
                        >
                          <p className="schema-mono">
                            {row.table}: {row.values}
                          </p>
                          {hint(row.id)}
                          <div
                            className="schema-verdict-buttons"
                            role="group"
                            aria-label={`Seed verdict for seed row ${index + 1}`}
                          >
                            {SEED_VERDICTS.map((choice) => (
                              <button
                                type="button"
                                className={`bt sm${chosen === choice.id ? ' pr' : ''}`}
                                title={choice.meaning}
                                aria-pressed={chosen === choice.id}
                                key={choice.id}
                                onClick={() => chooseSeed(row.id, choice.id)}
                              >
                                {choice.label}
                              </button>
                            ))}
                          </div>
                          {seedChecked && chosen && (
                            <p className={`schema-verdict ${right ? 'ok' : 'wrong'}`}>
                              {right ? 'Right' : 'Look again…'}
                            </p>
                          )}
                          {(progress.seedRight || seedRevealed) && (
                            <p className="schema-practice-reason">
                              {SEED_VERDICTS.find((choice) => choice.id === row.verdict)?.label}.{' '}
                              {row.why}
                            </p>
                          )}
                        </article>
                      );
                    })}
                    {progress.seedRight ? (
                      <span className="schema-verdict ok">✓ Seed judged</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkSeed}>
                        Check seed
                      </button>
                    )}
                  </section>
                )}
                {progress.seedRight && (
                  <section className="schema-step" aria-label="Predict the query">
                    <h3>3. Predict the query</h3>
                    {hint('query')}
                    <p>{item.queryQuestion}</p>
                    <fieldset className="schema-radio-options">
                      {item.queryOptions.map((option, index) => (
                        <label className="schema-radio" key={option}>
                          <input
                            type="radio"
                            checked={session?.practiceQuery === String(index)}
                            onChange={() => chooseQuery(index)}
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </fieldset>
                    {progress.queryRight ? (
                      <span className="schema-verdict ok">✓ Query answered</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkQuery}>
                        Check answer
                      </button>
                    )}
                    {(progress.queryRight || queryRevealed) && (
                      <p className="schema-practice-reason">{item.queryWhy}</p>
                    )}
                    {progress.queryRight &&
                      item.seed.map(
                        (row, index) =>
                          item.queryRows.includes(row.id) && (
                            <article
                              className="schema-row schema-query-highlight"
                              aria-label={`Seed row ${index + 1}`}
                              key={row.id}
                            >
                              <p className="schema-mono">
                                {row.table}: {row.values}
                              </p>
                            </article>
                          ),
                      )}
                  </section>
                )}
                {progress.queryRight && (
                  <section className="schema-step" aria-label="Decide">
                    <h3>4. Decide</h3>
                    {hint('decision')}
                    <fieldset className="schema-radio-options">
                      {MIGRATION_DECISIONS.map((choice) => (
                        <label className="schema-radio" key={choice.id}>
                          <input
                            type="radio"
                            checked={session?.practiceDecision === choice.id}
                            onChange={() => chooseDecision(choice.id)}
                          />
                          <span title={choice.meaning}>{choice.label}</span>
                        </label>
                      ))}
                    </fieldset>
                    {progress.decisionRight ? (
                      <span className="schema-verdict ok">✓ Decision made</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkDecision}>
                        Check decision
                      </button>
                    )}
                    {(progress.decisionRight || decisionRevealed) && (
                      <p className="schema-practice-reason">{item.decisionWhy}</p>
                    )}
                  </section>
                )}
                {progress.decisionRight && session?.labTwist === item.id && (
                  <section className="schema-step" aria-label="Twist">
                    <h3>5. Twist</h3>
                    {hint('twist')}
                    <p>{item.twist}</p>
                    <fieldset className="schema-radio-options">
                      {item.twistOptions.map((option, index) => (
                        <label className="schema-radio" key={option}>
                          <input
                            type="radio"
                            checked={session?.practiceTwist === String(index)}
                            onChange={() => chooseTwist(index)}
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </fieldset>
                    {progress.twistRight ? (
                      <div role="status" className="schema-case-status">
                        Case complete — File my verdict
                      </div>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check ruling
                      </button>
                    )}
                    {progress.twistRight && (
                      <p className="schema-practice-reason">{item.twistWhy}</p>
                    )}
                    {!progress.twistRight && twistChecked && (
                      <p className="schema-verdict wrong">Look again…</p>
                    )}
                    {!progress.twistRight && twistRevealed && (
                      <p className="schema-practice-reason">{item.twistWhy}</p>
                    )}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const flow = schemaFlow(session ?? {});
  const model = parseDataModel(session?.tables ?? '');
  const seedRows = parseSeed(session?.seed ?? '');
  const ticks = reviewTicks(session ?? {});
  const risks = migrationRisks(session?.sql ?? '', model);

  const save = (field: string, value: string) => {
    const next = { ...(session ?? {}), [field]: value };
    onChangeField(field, value);
    onChangeField('result', schemaResult(next));
  };

  const sheet = (
    <div className="schema-own-sheet">
      <h3>Migration plan</h3>
      {SCHEMA_STAGES.map((stage) => {
        const field = SCHEMA_FIELDS[stage.id];
        const value = field ? session?.[field]?.trim() : '';
        const text =
          stage.id === 'review'
            ? `${ticks.length} of 6 ticked`
            : value
              ? value.split('\n')[0]!
              : 'Not written yet';
        return (
          <button
            type="button"
            className={`own-flow-sheet-section${active === stage.id ? ' on' : ''}`}
            aria-current={active === stage.id ? 'true' : undefined}
            key={stage.id}
            onClick={() => setActive(stage.id)}
          >
            <strong>{stage.label}</strong>
            <span className={value || stage.id === 'review' ? '' : 'own-flow-sheet-empty'}>
              {text}
            </span>
          </button>
        );
      })}
    </div>
  );

  let ownEditor: ReactNode;
  if (active === 'tables') {
    ownEditor = (
      <>
        <textarea
          className="in own-flow-area schema-mono"
          aria-label="Tables"
          placeholder={SCHEMA_STAGES[1]!.help}
          value={session?.tables ?? ''}
          onChange={(event) => save('tables', event.target.value)}
        />
        <strong>Generated SQL</strong>
        {model.schemaSql && <pre className="schema-pre">{model.schemaSql}</pre>}
      </>
    );
  } else if (active === 'query') {
    ownEditor = (
      <>
        <label>
          Question
          <textarea
            className="in own-flow-area"
            aria-label="Question"
            value={session?.queryQuestion ?? ''}
            onChange={(event) => save('queryQuestion', event.target.value)}
          />
        </label>
        <label>
          Tables and fields
          <textarea
            className="in own-flow-area schema-mono"
            aria-label="Tables and fields"
            value={session?.queryFields ?? ''}
            onChange={(event) => save('queryFields', event.target.value)}
          />
        </label>
        <label>
          Expected result
          <textarea
            className="in own-flow-area"
            aria-label="Expected result"
            value={session?.queryExpected ?? ''}
            onChange={(event) => save('queryExpected', event.target.value)}
          />
        </label>
      </>
    );
  } else if (active === 'migration') {
    ownEditor = (
      <>
        <label>
          Up migration (SQL)
          <textarea
            className="in own-flow-area schema-mono"
            aria-label="Up migration (SQL)"
            placeholder="ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'Uncategorized';"
            value={session?.sql ?? ''}
            onChange={(event) => save('sql', event.target.value)}
          />
        </label>
        <label>
          Down migration (SQL)
          <textarea
            className="in own-flow-area schema-mono"
            aria-label="Down migration (SQL)"
            value={session?.downSql ?? ''}
            onChange={(event) => save('downSql', event.target.value)}
          />
        </label>
        <label>
          Why the product needs it
          <textarea
            className="in own-flow-area"
            aria-label="Why the product needs it"
            value={session?.migrationWhy ?? ''}
            onChange={(event) => save('migrationWhy', event.target.value)}
          />
        </label>
        <label>
          Existing data and recovery
          <textarea
            className="in own-flow-area"
            aria-label="Existing data and recovery"
            value={session?.impact ?? ''}
            onChange={(event) => save('impact', event.target.value)}
          />
        </label>
        <div className="schema-risk-panel">
          <strong>Risk review</strong>
          {risks.map((risk, index) => (
            <p key={`${risk.line}-${index}`}>
              <span className="schema-mono">{risk.line}</span>
              <span className="tag">
                {risk.kind === 'loses-data'
                  ? 'Loses data'
                  : risk.kind === 'breaks-rows'
                    ? 'Breaks rows'
                    : 'Unknown table or column'}
              </span>
            </p>
          ))}
          {sqlStatements(session?.sql ?? '').length > 0 && risks.length === 0 && (
            <p>No risky statements found by the local check.</p>
          )}
          <p className="sm mu">A local read of your SQL: nothing runs against a database.</p>
        </div>
      </>
    );
  } else if (active === 'seed') {
    const grouped = seedRows.reduce<Record<string, typeof seedRows>>((groups, row) => {
      (groups[row.table] ??= []).push(row);
      return groups;
    }, {});
    ownEditor = (
      <>
        <label>
          Seed rows
          <textarea
            className="in own-flow-area schema-mono"
            aria-label="Seed rows"
            placeholder="tools: tool_id=101, owner_member_id=1, tool_name=Cordless drill"
            value={session?.seed ?? ''}
            onChange={(event) => save('seed', event.target.value)}
          />
        </label>
        <strong>Seed preview</strong>
        {Object.entries(grouped).map(([table, rows]) => {
          const keys = [...new Set(rows.flatMap((row) => Object.keys(row.values)))];
          return (
            <div className="schema-seed-table" key={table}>
              <strong>{table}</strong>
              <table>
                <thead>
                  <tr>
                    {keys.map((key) => (
                      <th key={key}>{key}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const problem =
                      row.error ?? seedProblem(model, seedRows, seedRows.indexOf(row));
                    return (
                      <Fragment key={row.line}>
                        <tr>
                          {keys.map((key) => (
                            <td className="schema-mono" key={key}>
                              {row.values[key] ?? ''}
                            </td>
                          ))}
                        </tr>
                        {problem && (
                          <tr>
                            <td className="schema-seed-error" colSpan={keys.length}>
                              {problem}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </>
    );
  } else if (active === 'review') {
    ownEditor = (
      <div className="schema-review-items">
        {REVIEW_ITEMS.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              aria-label={item.label}
              checked={ticks.includes(item.id)}
              onChange={(event) =>
                save(
                  'checks',
                  toggleReview(session ?? {}, item.id as ReviewItem, event.target.checked),
                )
              }
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    );
  } else if (active === 'need' || active === 'tables' || active === 'privacy') {
    const stage = SCHEMA_STAGES.find((item) => item.id === active)!;
    const field = SCHEMA_FIELDS[active]!;
    ownEditor = (
      <textarea
        className={`in own-flow-area${active === 'tables' ? ' schema-mono' : ''}`}
        aria-label={stage.label}
        placeholder={stage.help}
        value={session?.[field] ?? ''}
        onChange={(event) => save(field, event.target.value)}
      />
    );
  } else {
    ownEditor = (
      <p className="sm mu">
        No editor: read the migration plan once more, including the sheet and the local review
        checks.
      </p>
    );
  }

  const labModeToggle = (
    <div className="schema-mode-toggle" role="group" aria-label="Schema Lab mode">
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
  );

  return (
    <section
      className="schema-lab pn"
      aria-label={`${projectName || 'My project'} Schema and Migration Lab`}
      id="phase-six-schema"
    >
      <header className="ph">
        <h2>Schema and Migration Lab</h2>
        {labModeToggle}
      </header>
      {mode === 'own' && (
        <div className="schema-own-tags">
          <span className="tag">Output: Migration plan</span>
          <span className="tag">{stagesReady(flow)} of 8 stages ready</span>
        </div>
      )}
      {mode === 'practice' ? (
        practice
      ) : (
        <div className="schema-own">
          <OwnStageFlow
            flow={flow}
            active={active}
            onSelect={setActive}
            railLabel="Schema stages"
            checksLabel="Schema checks"
            editor={ownEditor}
            sheet={
              <>
                {sheet}
                <p className="schema-sheet-note">
                  These checks read your text. They cannot see your project: open it, and ask the
                  Guide.
                </p>
              </>
            }
          />
        </div>
      )}
    </section>
  );
};
