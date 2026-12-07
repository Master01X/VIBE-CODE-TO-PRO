import { useState } from 'react';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import {
  MVP_BUCKETS,
  MVP_CASES,
  MVP_OWN_FIELDS,
  type MvpBucket,
  type MvpCase,
} from './mvp-cases.js';
import { readPrdDoc } from './prd-doc.js';
import './mvp-cutter.css';

export interface MvpFeature {
  id: string;
  name: string;
  value: string;
  effort: string;
  keep: boolean;
  reason: string;
}

export const parseMvpFeatures = (raw: string): MvpFeature[] | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.every(
      (item): item is MvpFeature =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.value === 'string' &&
        typeof item.effort === 'string' &&
        typeof item.keep === 'boolean' &&
        typeof item.reason === 'string',
    )
      ? parsed
      : null;
  } catch {
    return null;
  }
};

export const buildMvpArtifact = (features: readonly MvpFeature[]): string => {
  const maximumKept = Math.ceil(features.length / 2);
  const kept = features.filter((feature) => feature.keep);
  const cut = features.filter((feature) => !feature.keep);
  const valid =
    features.length >= 2 &&
    kept.length > 0 &&
    kept.length <= maximumKept &&
    cut.every((feature) => feature.reason.trim());
  return [
    '# Minimum viable scope',
    '',
    `Selection check: ${valid ? 'Ready for review' : 'Needs decisions'}`,
    `${kept.length} of ${features.length} features kept (maximum ${maximumKept}).`,
    '',
    '## Included',
    '',
    ...(kept.length
      ? kept.map(
          (feature) => `- ${feature.name} (value: ${feature.value}; effort: ${feature.effort})`,
        )
      : ['- No features selected.']),
    '',
    '## Deferred',
    '',
    ...(cut.length
      ? cut.map(
          (feature) =>
            `- ${feature.name} (value: ${feature.value}; effort: ${feature.effort}) — ${feature.reason.trim() || 'Reason required.'}`,
        )
      : ['- No features deferred.']),
  ].join('\n');
};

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

export interface MvpPracticeProgress {
  readonly assumptionRight: boolean;
  readonly assumptionCount: number;
  readonly assumptionTotal: number;
  readonly sortingRight: boolean;
  readonly sortingCount: number;
  readonly sortingTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const mvpPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: MvpCase = MVP_CASES[0]!,
): MvpPracticeProgress => {
  const assumptionIndex = Number.parseInt(next.practiceAssumption ?? '', 10);
  const assumptionRight =
    next.practiceAssumptionChecked === 'true' &&
    Number.isInteger(assumptionIndex) &&
    assumptionIndex === item.assumptionAnswer;
  const buckets = readPracticeObject(next.practiceBuckets);
  const sortingCount = item.features.filter(
    (feature) => buckets[feature.id] === feature.bucket,
  ).length;
  const sortingRight =
    next.practiceBucketsChecked === 'true' &&
    item.features.every((feature) => buckets[feature.id] === feature.bucket);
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
    `Key assumption: ${assumptionRight ? 'right' : 'not right yet'}`,
    `Wishlist sorting: ${sortingCount}/${item.features.length}${sortingRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    assumptionRight,
    assumptionCount: assumptionRight ? 1 : 0,
    assumptionTotal: 1,
    sortingRight,
    sortingCount,
    sortingTotal: item.features.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

interface MvpCutterProps {
  projectName: string;
  session: Record<string, string> | undefined;
  pipelineSession: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangeMvpList?: (value: string) => void;
}

export const MvpCutter = ({
  projectName,
  session,
  pipelineSession,
  onChangeField,
  onChangeMvpList,
}: MvpCutterProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: MVP_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    MVP_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ?? MVP_CASES[0]!;

  const prd = readPrdDoc(pipelineSession);
  const ownSeed = [...prd.mustHave, ...prd.niceToHave]
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name, index): MvpFeature => ({
      id: `feature-${index + 1}`,
      name,
      value: index === 0 ? 'High' : 'Medium',
      effort: 'Medium',
      keep: false,
      reason: '',
    }));
  const ownFeatures = parseMvpFeatures(session?.features ?? '') ?? ownSeed;
  const [featureDraft, setFeatureDraft] = useState('');

  const saveOwn = (features: MvpFeature[]) => {
    const result = buildMvpArtifact(features);
    onChangeField('features', JSON.stringify(features));
    onChangeField('result', result);
    onChangeMvpList?.(result);
  };
  const updateOwn = (id: string, patch: Partial<MvpFeature>) =>
    saveOwn(ownFeatures.map((feature) => (feature.id === id ? { ...feature, ...patch } : feature)));
  const addOwn = () => {
    const name = featureDraft.trim();
    if (!name) return;
    saveOwn([
      ...ownFeatures,
      {
        id: `feature-${Date.now()}`,
        name,
        value: 'Medium',
        effort: 'Medium',
        keep: false,
        reason: '',
      },
    ]);
    setFeatureDraft('');
  };

  const buckets = readPracticeObject(session?.practiceBuckets);
  const hints = readPracticeArray(session?.practiceHints);
  const progress = mvpPracticeProgress(session ?? {}, item);
  const assumptionChecked = session?.practiceAssumptionChecked === 'true';
  const sortingChecked = session?.practiceBucketsChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  // Each step reveals its own answers after three checks of that step, never before a check.
  const assumptionRevealed = assumptionChecked && stepRevealed(session, 'assumption');
  const sortingRevealed = sortingChecked && stepRevealed(session, 'sorting');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');
  const essentialCount = item.features.filter(
    (feature) => buckets[feature.id] === 'essential',
  ).length;
  const essentialMaximum = Math.floor(item.features.length / 2);

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', mvpPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="mvp-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="mvp-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };
  const chooseAssumption = (index: number) =>
    savePractice({ practiceAssumption: String(index), practiceAssumptionChecked: '' });
  const checkAssumption = () =>
    savePractice({
      practiceAssumptionChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'assumption'),
    });
  const chooseBucket = (featureId: string, bucket: MvpBucket) => {
    if (
      bucket === 'essential' &&
      buckets[featureId] !== 'essential' &&
      essentialCount >= essentialMaximum
    )
      return;
    savePractice({
      practiceBuckets: JSON.stringify({ ...buckets, [featureId]: bucket }),
      practiceBucketsChecked: '',
    });
  };
  const checkSorting = () => {
    const right = item.features.every((feature) => buckets[feature.id] === feature.bucket);
    savePractice({
      practiceBucketsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'sorting'),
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
    <aside className="mvp-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.assumptionRight ? 'Key assumption right' : 'Key assumption not right yet'}</p>
        {progress.assumptionRight && (
          <p>{progress.sortingRight ? 'Wishlist sorted' : 'Wishlist not sorted yet'}</p>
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
              'practiceAssumption',
              'practiceAssumptionChecked',
              'practiceBuckets',
              'practiceBucketsChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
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
    <div className="mvp-practice-layout">
      <div className="mvp-practice-main">
        {progress.closed ? (
          <section className="mvp-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            <article className="mvp-debrief-row">
              <p>
                <strong>Right assumption:</strong> {item.assumptions[item.assumptionAnswer]}
              </p>
              <p>{item.assumptionWhy}</p>
            </article>
            {item.features.map((feature) => {
              const learnerBucket = buckets[feature.id];
              const learnerLabel =
                MVP_BUCKETS.find((bucket) => bucket.id === learnerBucket)?.label ?? 'Not sorted';
              const rightLabel =
                MVP_BUCKETS.find((bucket) => bucket.id === feature.bucket)?.label ?? 'Unknown';
              return (
                <article className="mvp-debrief-row" key={feature.id}>
                  <p>
                    <strong>{feature.text}</strong>
                  </p>
                  <p>Your group: {learnerLabel}</p>
                  <p>
                    Right group: {rightLabel}. {feature.why}
                  </p>
                </article>
              );
            })}
            <article className="mvp-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="mvp-practice-card" aria-label="Case card">
              <h3>{item.title}</h3>
              <p>
                <strong>{item.client.name}</strong> — {item.client.product}
              </p>
              <p>
                <strong>Core user:</strong> {item.coreUser}
              </p>
              <p>
                <strong>Core problem:</strong> {item.coreProblem}
              </p>
            </section>

            <section className="mvp-assumption" aria-label="Find the key assumption">
              <h3>1. Find the key assumption</h3>
              <div className="mvp-assumption-options" role="radiogroup" aria-label="Key assumption">
                {item.assumptions.map((assumption, index) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={session?.practiceAssumption === String(index)}
                    className={`bt${session?.practiceAssumption === String(index) ? ' pr' : ''}`}
                    key={assumption}
                    onClick={() => chooseAssumption(index)}
                  >
                    {assumption}
                  </button>
                ))}
              </div>
              {hint('assumption')}
              {progress.assumptionRight ? (
                <span className="mvp-verdict ok">✓ Key assumption found</span>
              ) : (
                <>
                  {assumptionChecked && (
                    <p className="mvp-verdict wrong">
                      <strong>Look again…</strong>
                    </p>
                  )}
                  <button type="button" className="bt pr" onClick={checkAssumption}>
                    Check
                  </button>
                </>
              )}
              {(progress.assumptionRight || assumptionRevealed) && (
                <p className="mvp-practice-reason">
                  <strong>Right assumption:</strong> {item.assumptions[item.assumptionAnswer]}.{' '}
                  {item.assumptionWhy}
                </p>
              )}
            </section>

            {progress.assumptionRight && (
              <section className="mvp-sorting" aria-label="Sort the wishlist">
                <h3>2. Sort the wishlist</h3>
                <p
                  className={`mvp-essential-counter${essentialCount > essentialMaximum ? ' over' : ''}`}
                >
                  Essential: {essentialCount} of max {essentialMaximum}
                </p>
                {essentialCount > essentialMaximum && (
                  <p className="mvp-verdict wrong">
                    Keep no more than half of the features essential.
                  </p>
                )}
                {item.features.map((feature) => {
                  const learnerBucket = buckets[feature.id];
                  const rowRight = sortingChecked && learnerBucket === feature.bucket;
                  const rowWrong = sortingChecked && learnerBucket !== feature.bucket;
                  const revealRow = rowRight || sortingRevealed;
                  return (
                    <article className="mvp-feature-row" key={feature.id} aria-label={feature.text}>
                      <div className="mvp-feature-head">
                        <strong>{feature.text}</strong>
                        {hint(feature.id)}
                      </div>
                      <div className="mvp-bucket-buttons">
                        {MVP_BUCKETS.map((bucket) => (
                          <button
                            type="button"
                            className={`bt sm${learnerBucket === bucket.id ? ' pr' : ''}`}
                            title={bucket.meaning}
                            aria-pressed={learnerBucket === bucket.id}
                            aria-label={`${bucket.label} for ${feature.text}`}
                            key={bucket.id}
                            onClick={() => chooseBucket(feature.id, bucket.id)}
                          >
                            {bucket.label}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="mvp-verdict wrong">Look again</p>}
                      {revealRow && (
                        <p className="mvp-practice-reason">
                          {MVP_BUCKETS.find((bucket) => bucket.id === feature.bucket)?.label}.{' '}
                          {feature.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.sortingRight ? (
                  <span className="mvp-verdict ok">✓ Wishlist sorted</span>
                ) : (
                  <button type="button" className="bt pr" onClick={checkSorting}>
                    Check sorting
                  </button>
                )}
              </section>
            )}

            {progress.sortingRight && (
              <section className="mvp-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div className="mvp-twist-options" role="radiogroup" aria-label="Twist ruling">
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
                  <p className="mvp-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="mvp-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
                {(progress.twistRight || twistRevealed) && (
                  <p className="mvp-practice-reason">{item.twistWhy}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  const selectedCount = ownFeatures.filter((feature) => feature.keep).length;
  const own = (
    <div className={`mvp-own-body${slots.side ? '' : ' with-side'}`}>
      <div className="mvp-own-main">
        <p className="msg tu">
          Features start from the PRD. Rank value and effort, keep no more than half, and explain
          why each deferred feature can wait.
        </p>
        <div className="mvp-counter-row">
          <span
            className={`tag${selectedCount <= Math.ceil(ownFeatures.length / 2) ? ' ok' : ' er'}`}
          >
            Keep {selectedCount} of {ownFeatures.length} · maximum{' '}
            {Math.ceil(ownFeatures.length / 2)}
          </span>
          <span className="tag">
            {ownFeatures.filter((feature) => !feature.keep && feature.reason.trim()).length} cuts
            justified
          </span>
        </div>
        {ownFeatures.length === 0 ? (
          <p className="msg">
            Add must-have and nice-to-have behavior to the PRD before prioritizing features.
          </p>
        ) : (
          <div className="mvp-own-features">
            {ownFeatures.map((feature) => (
              <article className="mvp-own-feature" key={feature.id}>
                <div className="mvp-own-feature-head">
                  <strong>{feature.name}</strong>
                  <label>
                    <span className="sm mu">Value</span>
                    <select
                      className="in"
                      aria-label={`Value of ${feature.name}`}
                      value={feature.value}
                      onChange={(event) =>
                        updateOwn(feature.id, { value: event.currentTarget.value })
                      }
                    >
                      {['High', 'Medium', 'Low'].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="sm mu">Effort</span>
                    <select
                      className="in"
                      aria-label={`Effort for ${feature.name}`}
                      value={feature.effort}
                      onChange={(event) =>
                        updateOwn(feature.id, { effort: event.currentTarget.value })
                      }
                    >
                      {['Low', 'Medium', 'High'].map((effort) => (
                        <option key={effort}>{effort}</option>
                      ))}
                    </select>
                  </label>
                  <label className="mvp-own-check">
                    <input
                      type="checkbox"
                      checked={feature.keep}
                      aria-label={`Keep ${feature.name} in the MVP`}
                      onChange={(event) =>
                        updateOwn(feature.id, { keep: event.currentTarget.checked })
                      }
                    />
                    Keep
                  </label>
                  <button
                    className="bt sm"
                    type="button"
                    aria-label={`Remove ${feature.name}`}
                    onClick={() => saveOwn(ownFeatures.filter((item) => item.id !== feature.id))}
                  >
                    Remove
                  </button>
                </div>
                {!feature.keep && (
                  <label className="mvp-own-reason">
                    <span className="sm mu">Why can this wait?</span>
                    <input
                      className="in"
                      value={feature.reason}
                      aria-label={`Reason for deferring ${feature.name}`}
                      onChange={(event) =>
                        updateOwn(feature.id, { reason: event.currentTarget.value })
                      }
                      placeholder="Explain what is lost and why the core product still works…"
                    />
                  </label>
                )}
              </article>
            ))}
          </div>
        )}
        <form
          className="mvp-add-feature"
          onSubmit={(event) => {
            event.preventDefault();
            addOwn();
          }}
        >
          <input
            className="in"
            aria-label="New MVP feature"
            value={featureDraft}
            onChange={(event) => setFeatureDraft(event.currentTarget.value)}
            placeholder="Add a feature from the PRD…"
          />
          <button className="bt" type="submit" disabled={!featureDraft.trim()}>
            Add feature
          </button>
        </form>
        <pre className="code mvp-artifact-preview">{buildMvpArtifact(ownFeatures)}</pre>
      </div>
      <LabSide>
        <aside className="mvp-own-side" aria-label="MVP checks">
          <div className="term-card">
            <div className="term-card-head">
              <span className="lbl">MVP checks</span>
            </div>
            <p>Keep no more than half of the features.</p>
            <p>Give every deferred feature a specific reason.</p>
          </div>
        </aside>
      </LabSide>
    </div>
  );

  return (
    <section className="pn mvp-cutter" aria-label={`${projectName || 'My project'} MVP Cutter`}>
      <div className="ph">
        <h2 className="h2">MVP Cutter</h2>
        <div className="mvp-mode-toggle" role="group" aria-label="MVP Cutter mode">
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
        {mode === 'own' && <span className="tag">Output: Prioritized MVP</span>}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
