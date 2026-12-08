import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  ANATOMY_CASES,
  ANATOMY_OWN_FIELDS,
  FRAGMENT_KINDS,
  PROMPT_PARTS,
  type AnatomyCase,
  type FragmentKind,
  type PromptPart,
} from './anatomy-cases.js';
import { checkOwnPrompt, OWN_PARTS } from './anatomy-own-checks.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './prompt-anatomy.css';

type AnatomyData = Record<string, string>;

const anatomyParts = OWN_PARTS.map(
  (field) => [field, PROMPT_PARTS.find((part) => part.id === field)?.label ?? field] as const,
);

const readAnatomyPart = (data: AnatomyData, field: string, fallback = ''): string =>
  data[field] ?? fallback;

export const makeAnatomyResult = (data: AnatomyData): string =>
  anatomyParts
    .map(([field, label]) => {
      const value = readAnatomyPart(data, field);
      return value ? `${label.toUpperCase()}\n${value}` : '';
    })
    .filter(Boolean)
    .join('\n\n');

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

/** Ends the text with a full stop unless it already ends a sentence. */
const asSentence = (text: string): string => (/[.!?…]$/.test(text) ? text : `${text}.`);

const partLabel = (part: PromptPart): string =>
  PROMPT_PARTS.find((item) => item.id === part)?.label ?? part;

export interface AnatomyPracticeProgress {
  readonly partsRight: boolean;
  readonly partsCount: number;
  readonly partsTotal: number;
  readonly fixesRight: boolean;
  readonly fixesCount: number;
  readonly fixesTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

export const promptAnatomyPracticeProgress = (
  next: Readonly<Record<string, string>>,
  item: AnatomyCase = ANATOMY_CASES[0]!,
): AnatomyPracticeProgress => {
  const fragments = readPracticeObject(next.practiceFragments);
  const partsCount = item.fragments.filter(
    (fragment) => fragments[fragment.id] === fragment.kind,
  ).length;
  const partsRight =
    next.practiceFragmentsChecked === 'true' &&
    item.fragments.every((fragment) => fragments[fragment.id] === fragment.kind);
  const fixes = readPracticeObject(next.practiceFixes);
  const fixesCount = item.fixes.filter(
    (fix) => Number.parseInt(fixes[fix.id] ?? '', 10) === fix.answer,
  ).length;
  const fixesRight =
    next.practiceFixesChecked === 'true' &&
    item.fixes.every((fix) => Number.parseInt(fixes[fix.id] ?? '', 10) === fix.answer);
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
    `Prompt dissected: ${partsCount}/${item.fragments.length}${partsRight ? ' (right)' : ''}`,
    `Prompt fixed: ${fixesCount}/${item.fixes.length}${fixesRight ? ' (right)' : ''}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    partsRight,
    partsCount,
    partsTotal: item.fragments.length,
    fixesRight,
    fixesCount,
    fixesTotal: item.fixes.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

export const buildImprovedPrompt = (item: AnatomyCase): string => {
  const replacement = new Map(
    item.fixes.filter((fix) => fix.fragmentId).map((fix) => [fix.fragmentId!, fix]),
  );
  const fixedFragmentIds = new Set(replacement.keys());
  const lines: string[] = [];

  for (const fragment of item.fragments) {
    if (fragment.kind === 'unsafe' || fragment.kind === 'filler') {
      const fix = replacement.get(fragment.id);
      if (fix) lines.push(`${partLabel(fix.part).toUpperCase()}\n${fix.options[fix.answer]}`);
      continue;
    }
    const fix = replacement.get(fragment.id);
    if (fix) {
      lines.push(`${partLabel(fix.part).toUpperCase()}\n${fix.options[fix.answer]}`);
    } else {
      lines.push(`${partLabel(fragment.kind as PromptPart).toUpperCase()}\n${fragment.text}`);
    }
  }

  for (const part of PROMPT_PARTS) {
    const hasPresentPart = item.fragments.some(
      (fragment) => fragment.kind === part.id && !fixedFragmentIds.has(fragment.id),
    );
    if (hasPresentPart) continue;
    const fix = item.fixes.find((candidate) => candidate.part === part.id && !candidate.fragmentId);
    if (fix) lines.push(`${part.label.toUpperCase()}\n${fix.options[fix.answer]}`);
  }
  return lines.join('\n\n');
};

interface PromptAnatomyBuilderProps {
  projectName: string;
  session: Record<string, string> | undefined;
  onChangeField: (field: string, value: string) => void;
}

export const PromptAnatomyBuilder = ({
  projectName,
  session,
  onChangeField,
}: PromptAnatomyBuilderProps) => {
  const slots = useLabSlots();
  const mode = labModeOf({ keepFields: ANATOMY_OWN_FIELDS }, session) ?? 'own';
  const ownChecks = checkOwnPrompt(session ?? {});
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const item =
    ANATOMY_CASES.find((caseItem) => caseItem.id === session?.[CASE_FIELDS.current]) ??
    ANATOMY_CASES[0]!;

  const fragments = readPracticeObject(session?.practiceFragments);
  const fixes = readPracticeObject(session?.practiceFixes);
  const hints = readPracticeArray(session?.practiceHints);
  const progress = promptAnatomyPracticeProgress(session ?? {}, item);
  const partsChecked = session?.practiceFragmentsChecked === 'true';
  const fixesChecked = session?.practiceFixesChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const partsRevealed = partsChecked && stepRevealed(session, 'parts');
  const fixesRevealed = fixesChecked && stepRevealed(session, 'fixes');
  const twistRevealed = twistChecked && stepRevealed(session, 'twist');

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', promptAnatomyPracticeProgress(next, item).summary);
  };
  const attempts = () => Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (!hints.includes(key)) savePractice({ practiceHints: JSON.stringify([...hints, key]) });
  };
  const hint = (key: string) => {
    const text = item.hints?.[key];
    if (!text || item.tier === 3) return null;
    if (item.tier === 1) return <p className="prompt-anatomy-practice-hint">Hint: {text}</p>;
    return hints.includes(key) ? (
      <p className="prompt-anatomy-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const chooseFragment = (fragmentId: string, kind: FragmentKind) =>
    savePractice({
      practiceFragments: JSON.stringify({ ...fragments, [fragmentId]: kind }),
      practiceFragmentsChecked: '',
    });
  const checkParts = () => {
    savePractice({
      practiceFragmentsChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'parts'),
    });
  };
  const chooseFix = (fixId: string, optionIndex: number) =>
    savePractice({
      practiceFixes: JSON.stringify({ ...fixes, [fixId]: String(optionIndex) }),
      practiceFixesChecked: '',
    });
  const checkFixes = () => {
    const right = item.fixes.every(
      (fix) => Number.parseInt(fixes[fix.id] ?? '', 10) === fix.answer,
    );
    savePractice({
      practiceFixesChecked: 'true',
      practiceAttempts: String(attempts() + 1),
      ...countStepTry(session, 'fixes'),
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
    <aside className="prompt-anatomy-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{progress.closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>{progress.partsRight ? 'Prompt dissected' : 'Prompt not dissected yet'}</p>
        {progress.partsRight && (
          <p>{progress.fixesRight ? 'Prompt fixed' : 'Prompt not fixed yet'}</p>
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
              'practiceFragments',
              'practiceFragmentsChecked',
              'practiceFixes',
              'practiceFixesChecked',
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

  const partPresent = (part: PromptPart): boolean =>
    item.fragments.some((fragment) => fragment.kind === part);

  const practice = (
    <div className={`prompt-anatomy-practice-layout${slots.side ? ' has-side-slot' : ''}`}>
      <div className="prompt-anatomy-practice-main">
        {progress.closed ? (
          <section className="prompt-anatomy-practice-debrief" aria-label="Case debrief">
            <h3>{item.title} debrief</h3>
            {item.fragments.map((fragment) => {
              const learner = fragments[fragment.id];
              const right = FRAGMENT_KINDS.find((kind) => kind.id === fragment.kind);
              return (
                <article className="prompt-anatomy-debrief-row" key={fragment.id}>
                  <p>
                    <strong>{fragment.text}</strong>
                  </p>
                  <p>
                    Your kind:{' '}
                    {FRAGMENT_KINDS.find((kind) => kind.id === learner)?.label ?? 'Not chosen'}
                  </p>
                  <p>
                    Right kind: {right?.label}. {fragment.why}
                  </p>
                </article>
              );
            })}
            {item.fixes.map((fix) => {
              const learnerIndex = Number.parseInt(fixes[fix.id] ?? '', 10);
              return (
                <article className="prompt-anatomy-debrief-row" key={fix.id}>
                  <p>
                    <strong>{partLabel(fix.part)}</strong>
                  </p>
                  <p>
                    Your choice:{' '}
                    {Number.isInteger(learnerIndex) ? fix.options[learnerIndex] : 'Not chosen'}
                  </p>
                  <p>
                    Best option: {asSentence(fix.options[fix.answer]!)} {fix.why}
                  </p>
                </article>
              );
            })}
            <article className="prompt-anatomy-debrief-row">
              <p>
                <strong>Improved prompt</strong>
              </p>
              <pre className="code">{buildImprovedPrompt(item)}</pre>
            </article>
            <article className="prompt-anatomy-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {item.twistOptions[item.twistAnswer]}
              </p>
              <p>{item.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <section className="prompt-anatomy-practice-card" aria-label="Case card">
              <h3>
                {item.author.name}&apos;s prompt for {item.author.project}
              </h3>
              <p>
                What they want: <strong>{item.want}</strong>
              </p>
              <pre className="prompt-anatomy-original">
                {item.fragments.map((fragment) => fragment.text).join('\n\n')}
              </pre>
            </section>

            <section className="prompt-anatomy-parts" aria-label="Dissect the prompt">
              <h3>1. Dissect the prompt</h3>
              {hint('parts')}
              {item.fragments.map((fragment) => {
                const learnerKind = fragments[fragment.id];
                const rowRight = partsChecked && learnerKind === fragment.kind;
                const rowWrong = partsChecked && learnerKind !== fragment.kind;
                const revealRow = rowRight || partsRevealed;
                return (
                  <article
                    className="prompt-anatomy-fragment-row"
                    key={fragment.id}
                    aria-label={fragment.text}
                  >
                    <div className="prompt-anatomy-fragment-head">
                      <strong>{fragment.text}</strong>
                      {hint(fragment.id)}
                    </div>
                    <div
                      className="prompt-anatomy-kind-buttons"
                      role="group"
                      aria-label={`Kind for ${fragment.text}`}
                    >
                      {FRAGMENT_KINDS.map((kind) => (
                        <button
                          type="button"
                          className={`bt sm${learnerKind === kind.id ? ' pr' : ''}`}
                          title={kind.meaning}
                          aria-label={kind.label}
                          aria-pressed={learnerKind === kind.id}
                          key={kind.id}
                          onClick={() => chooseFragment(fragment.id, kind.id)}
                        >
                          {kind.label}
                        </button>
                      ))}
                    </div>
                    {rowWrong && <p className="prompt-anatomy-verdict wrong">Look again…</p>}
                    {revealRow && (
                      <p className="prompt-anatomy-practice-reason">
                        <strong>
                          {FRAGMENT_KINDS.find((kind) => kind.id === fragment.kind)?.label}
                        </strong>
                        . {fragment.why}
                      </p>
                    )}
                  </article>
                );
              })}
              {progress.partsRight ? (
                <span className="prompt-anatomy-verdict ok">✓ Prompt dissected</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkParts}>
                  Check parts
                </button>
              )}
              {(progress.partsRight || partsRevealed) && (
                <div className="prompt-anatomy-parts-map" aria-label="Prompt parts map">
                  <h4>Parts map</h4>
                  <ul>
                    {PROMPT_PARTS.map((part) => (
                      <li key={part.id}>
                        <strong>{part.label}</strong>:{' '}
                        {partPresent(part.id) ? 'present' : 'missing'}
                      </li>
                    ))}
                  </ul>
                  <p>
                    Unsafe sentences:{' '}
                    {item.fragments.filter((fragment) => fragment.kind === 'unsafe').length}
                    {' · '}Filler sentences:{' '}
                    {item.fragments.filter((fragment) => fragment.kind === 'filler').length}
                  </p>
                </div>
              )}
            </section>

            {progress.partsRight && (
              <section className="prompt-anatomy-fixes" aria-label="Fix the weak parts">
                <h3>2. Fix the weak parts</h3>
                {hint('fixes')}
                {item.fixes.map((fix) => {
                  const learnerIndex = Number.parseInt(fixes[fix.id] ?? '', 10);
                  const rowRight =
                    fixesChecked && Number.isInteger(learnerIndex) && learnerIndex === fix.answer;
                  const rowWrong =
                    fixesChecked &&
                    (!Number.isInteger(learnerIndex) || learnerIndex !== fix.answer);
                  const revealRow = rowRight || fixesRevealed;
                  const weakFragment = fix.fragmentId
                    ? item.fragments.find((fragment) => fragment.id === fix.fragmentId)
                    : undefined;
                  return (
                    <article
                      className="prompt-anatomy-fix-row"
                      key={fix.id}
                      aria-label={
                        weakFragment
                          ? `Fix: ${weakFragment.text}`
                          : `Missing: ${partLabel(fix.part)}`
                      }
                    >
                      <div className="prompt-anatomy-fix-head">
                        <div>
                          <strong>{partLabel(fix.part)}</strong>
                          {weakFragment ? (
                            <p>Replaces: {weakFragment.text}</p>
                          ) : (
                            <p>Missing from the prompt</p>
                          )}
                        </div>
                        {hint(fix.id)}
                      </div>
                      <div
                        className="prompt-anatomy-fix-options"
                        role="radiogroup"
                        aria-label={`Fix for ${partLabel(fix.part)}`}
                      >
                        {fix.options.map((option, index) => (
                          <button
                            type="button"
                            role="radio"
                            aria-checked={learnerIndex === index}
                            className={`bt${learnerIndex === index ? ' pr' : ''}`}
                            key={option}
                            onClick={() => chooseFix(fix.id, index)}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                      {rowWrong && <p className="prompt-anatomy-verdict wrong">Look again…</p>}
                      {revealRow && (
                        <p className="prompt-anatomy-practice-reason">
                          <strong>Best option:</strong> {asSentence(fix.options[fix.answer]!)}{' '}
                          {fix.why}
                        </p>
                      )}
                    </article>
                  );
                })}
                {progress.fixesRight ? (
                  <>
                    <span className="prompt-anatomy-verdict ok">✓ Prompt fixed</span>
                    <div className="prompt-anatomy-improved" aria-label="Improved prompt">
                      <h4>Improved prompt</h4>
                      <pre className="code">{buildImprovedPrompt(item)}</pre>
                    </div>
                  </>
                ) : (
                  <button type="button" className="bt pr" onClick={checkFixes}>
                    Check fixes
                  </button>
                )}
              </section>
            )}

            {progress.fixesRight && (
              <section className="prompt-anatomy-practice-twist" aria-label="Twist">
                <h3>3. Twist</h3>
                <p>{item.twist}</p>
                <div
                  className="prompt-anatomy-twist-options"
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
                  <p className="prompt-anatomy-practice-reason">
                    <strong>{item.twistOptions[item.twistAnswer]}</strong>. {item.twistWhy}
                  </p>
                )}
                {progress.twistRight ? (
                  <p className="prompt-anatomy-case-status" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && <p className="prompt-anatomy-verdict wrong">Look again…</p>}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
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

  const own = (
    <div className="prompt-anatomy-own">
      <div className="prompt-anatomy-own-layout">
        <div className="prompt-anatomy-own-fields">
          {anatomyParts.map(([field, label], index) => {
            const check = ownChecks.parts.find((part) => part.part === field)!;
            const statusLabel =
              check.status === 'empty'
                ? 'Empty'
                : check.status === 'needs-work'
                  ? 'Needs work'
                  : check.status === 'good'
                    ? 'Good'
                    : 'Unsafe';
            const showReason = check.status === 'needs-work' || check.status === 'unsafe';
            const statusClass = check.status === 'good' ? 'good ok' : check.status;
            return (
              <label className="prompt-anatomy-own-field" key={field}>
                <span
                  className={`tag prompt-anatomy-own-status ${statusClass}`}
                  aria-label={`${index + 1} ${label}, ${statusLabel}`}
                >
                  {index + 1} {label} — {statusLabel}
                </span>
                <textarea
                  aria-label={label}
                  className="in prompt-anatomy-own-area"
                  placeholder={
                    field === 'examples'
                      ? 'Point to a similar component…'
                      : `Add ${label.toLowerCase()}…`
                  }
                  value={readAnatomyPart(session ?? {}, field)}
                  rows={field === 'context' || field === 'constraints' ? 2 : 1}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    const next = { ...(session ?? {}), [field]: value };
                    onChangeField(field, value);
                    const result = makeAnatomyResult(next);
                    onChangeField('result', result);
                  }}
                />
                {showReason && (
                  <div className={`prompt-anatomy-own-reason ${check.status}`} aria-live="polite">
                    {check.reasons[0]}
                  </div>
                )}
              </label>
            );
          })}
        </div>
        <div className="prompt-anatomy-own-right">
          {ownChecks.unsafe && (
            <div className="prompt-anatomy-safety-notice" role="alert">
              Remove keys, passwords, logins, emails and phone numbers before you send this prompt.
              Use placeholders such as &lt;API_KEY&gt; or made-up examples.
            </div>
          )}
          <div className="prompt-anatomy-own-preview">
            <p className="lbl">
              Live preview ·{' '}
              {
                anatomyParts.filter(([field]) => readAnatomyPart(session ?? {}, field).trim())
                  .length
              }{' '}
              of 7 parts
            </p>
            <pre className="code prompt-anatomy-own-code">
              {makeAnatomyResult(session ?? {}) ||
                'Your structured prompt will appear here as you write.'}
            </pre>
          </div>
          <section className="prompt-anatomy-guesses" aria-label="What the AI would still guess">
            <h3>What the AI would still guess</h3>
            {ownChecks.guesses.length ? (
              <ul>
                {ownChecks.guesses.map((guess) => (
                  <li key={guess}>{guess}</li>
                ))}
              </ul>
            ) : (
              <p>
                Nothing obvious: every part passes the local checks. Ask the Guide whether it fits
                your project.
              </p>
            )}
          </section>
          <p className="prompt-anatomy-own-limits">
            These checks catch keys, passwords, logins, emails and phone numbers. They cannot spot
            every name or private detail, so read your prompt before you send it.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className="pn prompt-anatomy"
      aria-label={`${projectName || 'My project'} Prompt Anatomy Builder`}
    >
      <div className="ph">
        <h2 className="h2">Prompt Anatomy Builder</h2>
        <div
          className="prompt-anatomy-mode-toggle"
          role="group"
          aria-label="Prompt Anatomy Builder mode"
        >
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
        {mode === 'own' && <span className="tag">Output: Structured prompt</span>}
      </div>
      {mode === 'practice' ? practice : own}
    </section>
  );
};
