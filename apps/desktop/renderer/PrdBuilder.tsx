import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { isMeasurableCheck, readIdeaSpec } from './idea-spec.js';
import {
  buildPrdMarkdown,
  fromPipeline,
  PRD_MAX_ITEMS,
  PRD_SECTIONS,
  PRD_WORD_BUDGET,
  prdChecks,
  prdWordCount,
  readPrdDoc,
  sectionState,
  serializeSection,
  type PrdCheck,
  type PrdCheckState,
  type PrdDoc,
  type PrdNote,
  type PrdNoteKind,
  type PrdSection,
  type PrdSectionId,
} from './prd-doc.js';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import { PRD_CASES, PRD_FLAWS, PRD_OWN_FIELDS, type PrdCase, type PrdFlaw } from './prd-cases.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './prd-builder.css';

const ITEM_CHARS = 400;
const TEXT_CHARS = 1_500;

const MARK: Record<PrdCheckState, string> = { ok: '✓', warn: '!', todo: '○' };
const STATE_TEXT: Record<PrdCheckState, string> = {
  ok: 'met',
  warn: 'needs work',
  todo: 'to do',
};

const readPracticeObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (Object.fromEntries(
          Object.entries(value).filter(([, item]) => typeof item === 'string'),
        ) as Record<string, string>)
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

export interface PrdPracticeProgress {
  readonly reviewRight: boolean;
  readonly reviewCount: number;
  readonly reviewTotal: number;
  readonly triageRight: boolean;
  readonly triageCount: number;
  readonly triageTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

/** Pure practice state used by both the practice side pane and the saved summary. */
export const prdPracticeProgress = (
  next: Readonly<Record<string, string>>,
  prdCase: PrdCase = PRD_CASES[0]!,
): PrdPracticeProgress => {
  const flags = readPracticeObject(next.practiceFlags);
  const keep = readPracticeArray(next.practiceKeep);
  const kept = new Set(keep);
  const reviewCount = prdCase.draft.filter((line) => flags[line.id] === line.flaw).length;
  const reviewRight = prdCase.draft.every((line) => flags[line.id] === line.flaw);
  const needed = new Set(prdCase.triage.filter((item) => item.need).map((item) => item.id));
  const triageCount = prdCase.triage.filter(
    (item) => needed.has(item.id) && kept.has(item.id),
  ).length;
  const triageRight =
    kept.size === needed.size &&
    prdCase.triage.every((item) => needed.has(item.id) === kept.has(item.id));
  const twistIndex = Number.parseInt(next.practiceTwist ?? '', 10);
  const twistRight =
    next.practiceTwistChecked === 'true' &&
    Number.isInteger(twistIndex) &&
    twistIndex === prdCase.twistAnswer;
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readPracticeArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), prdCase.id);
  const summary = [
    `Practice case: ${prdCase.title}`,
    `Draft review: ${reviewCount}/${prdCase.draft.length}${reviewRight ? ' (right)' : ''}`,
    `Triage: ${triageRight ? 'right' : kept.size ? 'chosen, not right yet' : 'not chosen'}`,
    `Twist: ${twistRight ? 'right' : next.practiceTwist ? 'chosen, not right yet' : 'not ruled'}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    reviewRight,
    reviewCount,
    reviewTotal: prdCase.draft.length,
    triageRight,
    triageCount,
    triageTotal: needed.size,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

const addOnEnter = (add: () => void) => (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    add();
  }
};

/** A bulleted (or numbered) list written like a document: each item edits in place. */
const DocList = ({
  title,
  items,
  numbered,
  onChange,
  mark,
}: {
  title: string;
  items: readonly string[];
  numbered: boolean;
  onChange: (items: string[]) => void;
  mark?: ((item: string) => string | null) | undefined;
}) => {
  const [draft, setDraft] = useState('');
  const full = items.length >= PRD_MAX_ITEMS;
  const add = () => {
    const text = draft.trim();
    if (!text || full) return;
    onChange([...items, text]);
    setDraft('');
  };
  const Tag = numbered ? 'ol' : 'ul';
  return (
    <Tag className={`prd-list${numbered ? ' numbered' : ''}`}>
      {items.map((item, index) => {
        const flag = mark?.(item) ?? null;
        return (
          <li key={index} className="prd-li">
            <input
              className="prd-line"
              value={item}
              maxLength={ITEM_CHARS}
              aria-label={`${title} ${index + 1}`}
              onChange={(event) =>
                onChange(items.map((old, at) => (at === index ? event.currentTarget.value : old)))
              }
              onBlur={(event) => {
                if (!event.currentTarget.value.trim())
                  onChange(items.filter((_, at) => at !== index));
              }}
            />
            {flag && <span className="prd-flag">{flag}</span>}
            <button
              type="button"
              className="prd-remove"
              aria-label={`Remove ${title} ${index + 1}`}
              onClick={() => onChange(items.filter((_, at) => at !== index))}
            >
              ×
            </button>
          </li>
        );
      })}
      <li className="prd-li prd-new">
        <input
          className="prd-line"
          value={draft}
          maxLength={ITEM_CHARS}
          disabled={full}
          aria-label={`Add to ${title}`}
          placeholder={full ? `Up to ${PRD_MAX_ITEMS} items` : 'Type and press Enter'}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={addOnEnter(add)}
        />
      </li>
    </Tag>
  );
};

/** A list whose items each carry a label (constraint or assumption, risk or open question). */
const DocNotes = ({
  title,
  notes,
  kinds,
  onChange,
}: {
  title: string;
  notes: readonly PrdNote[];
  kinds: readonly { id: PrdNoteKind; label: string }[];
  onChange: (notes: PrdNote[]) => void;
}) => {
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<PrdNoteKind>(kinds[0]!.id);
  const full = notes.length >= PRD_MAX_ITEMS;
  const add = () => {
    const text = draft.trim();
    if (!text || full) return;
    onChange([...notes, { kind, text }]);
    setDraft('');
  };
  const kindSelect = (value: PrdNoteKind, label: string, change: (next: PrdNoteKind) => void) => (
    <select
      className={`prd-kind ${value}`}
      value={value}
      aria-label={label}
      onChange={(event) => change(event.currentTarget.value as PrdNoteKind)}
    >
      {kinds.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  );
  return (
    <ul className="prd-list">
      {notes.map((note, index) => (
        <li key={index} className="prd-li">
          {kindSelect(note.kind, `${title} ${index + 1} label`, (next) =>
            onChange(notes.map((old, at) => (at === index ? { ...old, kind: next } : old))),
          )}
          <input
            className="prd-line"
            value={note.text}
            maxLength={ITEM_CHARS}
            aria-label={`${title} ${index + 1}`}
            onChange={(event) =>
              onChange(
                notes.map((old, at) =>
                  at === index ? { ...old, text: event.currentTarget.value } : old,
                ),
              )
            }
            onBlur={(event) => {
              if (!event.currentTarget.value.trim())
                onChange(notes.filter((_, at) => at !== index));
            }}
          />
          <button
            type="button"
            className="prd-remove"
            aria-label={`Remove ${title} ${index + 1}`}
            onClick={() => onChange(notes.filter((_, at) => at !== index))}
          >
            ×
          </button>
        </li>
      ))}
      <li className="prd-li prd-new">
        {kindSelect(kind, `New ${title} label`, setKind)}
        <input
          className="prd-line"
          value={draft}
          maxLength={ITEM_CHARS}
          disabled={full}
          aria-label={`Add to ${title}`}
          placeholder={full ? `Up to ${PRD_MAX_ITEMS} items` : 'Type and press Enter'}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={addOnEnter(add)}
        />
      </li>
    </ul>
  );
};

/** The page's length against the one-page budget. */
const WordMeter = ({ words }: { words: number }) => {
  const over = words > PRD_WORD_BUDGET;
  const share = Math.min(words / PRD_WORD_BUDGET, 1);
  return (
    <div className={`prd-meter${over ? ' over' : ''}`}>
      <div
        className="prd-meter-bar"
        role="meter"
        aria-label="Page length"
        aria-valuemin={0}
        aria-valuemax={PRD_WORD_BUDGET}
        aria-valuenow={Math.min(words, PRD_WORD_BUDGET)}
        aria-valuetext={`${words} of ${PRD_WORD_BUDGET} words`}
      >
        <span style={{ width: `${share * 100}%` }} />
      </div>
      <span className="sm">
        {words} / {PRD_WORD_BUDGET} words
        {over ? ` · ${words - PRD_WORD_BUDGET} over one page` : ' · fits on one page'}
      </span>
    </div>
  );
};

const CheckList = ({ checks }: { checks: readonly PrdCheck[] }) => (
  <ul className="prd-checks">
    {checks.map((item) => (
      <li key={item.id} className={`prd-check is-${item.state}`}>
        <span className="prd-check-mark" aria-hidden="true">
          {MARK[item.state]}
        </span>
        <span>
          {item.label}
          <span className="sr-only"> ({STATE_TEXT[item.state]})</span>
        </span>
      </li>
    ))}
  </ul>
);

/**
 * One-page PRD Builder: the learner writes the nine sections of the Day 2 template on a single
 * page with a word budget. They may bring in their own Pipeline sheet answers section by section;
 * nothing else is written for them. Checks review the draft like a product lead (missing
 * sections, vague users, too many must-haves, contradictions with the exclusions or the
 * Pipeline sheet, unlabelled assumptions, unmeasurable success) and the PRD saves live.
 */
export const PrdBuilder = ({
  projectName,
  session,
  pipelineSession,
  onChangeField,
  onChangePrd,
}: {
  projectName: string;
  session: Readonly<Record<string, string>> | undefined;
  pipelineSession: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangePrd: (prd: string) => void;
}) => {
  const doc = useMemo(() => readPrdDoc(session), [session]);
  const pipeline = useMemo(() => readIdeaSpec(pipelineSession), [pipelineSession]);
  const checks = useMemo(() => prdChecks(doc, pipeline), [doc, pipeline]);
  const words = prdWordCount(doc);
  const met = checks.filter((item) => item.state === 'ok').length;
  const slots = useLabSlots();
  const sectionRefs = useRef(new Map<PrdSectionId, HTMLElement>());
  const deskRef = useRef<HTMLDivElement>(null);
  const mode = labModeOf({ keepFields: PRD_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const prdCase =
    PRD_CASES.find((item) => item.id === session?.[CASE_FIELDS.current]) ?? PRD_CASES[0]!;
  const practiceFlags = readPracticeObject(session?.practiceFlags);
  const practiceKeep = readPracticeArray(session?.practiceKeep);
  const practiceHints = readPracticeArray(session?.practiceHints);
  const progress = prdPracticeProgress(session ?? {}, prdCase);
  const reviewChecked = session?.practiceReviewChecked === 'true';
  const triageChecked = session?.practiceTriageChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const closed = progress.closed;

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', prdPracticeProgress(next, prdCase).summary);
  };
  const practiceAttempts = () =>
    Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);
  const revealHint = (key: string) => {
    if (practiceHints.includes(key)) return;
    savePractice({ practiceHints: JSON.stringify([...practiceHints, key]) });
  };
  const flagLine = (lineId: string, flaw: PrdFlaw) => {
    savePractice({
      practiceFlags: JSON.stringify({ ...practiceFlags, [lineId]: flaw }),
      practiceReviewChecked: '',
    });
  };
  const checkReview = () => {
    savePractice({
      practiceReviewChecked: 'true',
      practiceAttempts: String(practiceAttempts() + 1),
      ...countStepTry(session, 'review'),
    });
  };
  const toggleTriage = (itemId: string) => {
    const kept = practiceKeep.includes(itemId);
    if (!kept && practiceKeep.length >= 5) return;
    savePractice({
      practiceKeep: JSON.stringify(
        kept ? practiceKeep.filter((id) => id !== itemId) : [...practiceKeep, itemId],
      ),
      practiceTriageChecked: '',
    });
  };
  const checkTriage = () => {
    const needed = new Set(prdCase.triage.filter((item) => item.need).map((item) => item.id));
    const kept = new Set(practiceKeep);
    const right =
      kept.size === needed.size &&
      prdCase.triage.every((item) => needed.has(item.id) === kept.has(item.id));
    savePractice({
      practiceTriageChecked: 'true',
      practiceAttempts: String(practiceAttempts() + 1),
      ...countStepTry(session, 'triage'),
      ...(right ? { [CASE_FIELDS.twist]: prdCase.id } : {}),
    });
  };
  const chooseTwist = (index: number) =>
    savePractice({ practiceTwist: String(index), practiceTwistChecked: '' });
  const checkTwist = () =>
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(practiceAttempts() + 1),
      ...countStepTry(session, 'twist'),
    });

  const save = (next: PrdDoc, ids: readonly PrdSectionId[]) => {
    for (const id of ids) onChangeField(id, serializeSection(next, id));
    const prd = buildPrdMarkdown(projectName, next);
    onChangeField('result', prd);
    onChangePrd(prd);
  };
  const set = <K extends PrdSectionId>(id: K, value: PrdDoc[K]) =>
    save({ ...doc, [id]: value }, [id]);

  const editor = (section: PrdSection) => {
    switch (section.type) {
      case 'text':
        return (
          <textarea
            className="prd-text"
            rows={2}
            maxLength={TEXT_CHARS}
            value={doc[section.id]}
            aria-label={section.title}
            placeholder="Write in your own words"
            onChange={(event) => set(section.id, event.currentTarget.value)}
          />
        );
      case 'list':
        return (
          <DocList
            title={section.title}
            items={doc[section.id]}
            numbered={section.numbered === true}
            onChange={(items) => set(section.id, items)}
            mark={
              section.id === 'success'
                ? (item) => (isMeasurableCheck(item) ? null : 'Not measurable yet')
                : undefined
            }
          />
        );
      case 'notes':
        return (
          <DocNotes
            title={section.title}
            notes={doc[section.id]}
            kinds={section.kinds}
            onChange={(notes) => set(section.id, notes)}
          />
        );
    }
  };

  const outline = (
    <div className="term-card prd-outline">
      <div className="term-card-head">
        <span className="lbl">Outline</span>
        <span className="mu sm">click to jump</span>
      </div>
      <ol>
        {PRD_SECTIONS.map((section) => {
          const state = sectionState(doc, checks, section.id);
          return (
            <li key={section.id} className={`prd-outline-item is-${state}`}>
              <button
                type="button"
                onClick={() => {
                  // Scroll only the page's desk, never the lab card around it.
                  const target = sectionRefs.current.get(section.id);
                  deskRef.current?.scrollTo?.({
                    top: (target?.offsetTop ?? 0) - 12,
                    behavior: 'smooth',
                  });
                }}
              >
                <span className="prd-check-mark" aria-hidden="true">
                  {MARK[state]}
                </span>
                {section.title}
                <span className="sr-only"> ({STATE_TEXT[state]})</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );

  const review = (
    <div className="term-card prd-review">
      <div className="term-card-head">
        <span className="lbl">PRD checks</span>
        <span className={`tag${met === checks.length ? ' ok' : ''}`}>
          {met} of {checks.length}
        </span>
      </div>
      <CheckList checks={checks} />
    </div>
  );

  const hint = (key: string) => {
    const text = prdCase.hints?.[key];
    if (!text) return null;
    if (prdCase.tier === 3) return null;
    if (prdCase.tier === 1) return <p className="prd-practice-hint">Hint: {text}</p>;
    return practiceHints.includes(key) ? (
      <p className="prd-practice-hint">Hint: {text}</p>
    ) : (
      <button type="button" className="bt sm" onClick={() => revealHint(key)}>
        Hint
      </button>
    );
  };

  const practiceSide = (
    <aside className="prd-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>
          {progress.reviewCount}/{progress.reviewTotal} draft lines right
        </p>
        <p>{progress.reviewRight ? 'Review right' : 'Review not right yet'}</p>
        {progress.reviewRight && (
          <p>{progress.triageRight ? 'Must-haves right' : 'Must-haves not right yet'}</p>
        )}
        {session?.labTwist === prdCase.id && (
          <p>{progress.twistRight ? 'Twist right' : 'Twist not ruled yet'}</p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <button
          type="button"
          className="bt sm"
          onClick={() => {
            for (const field of [
              'practiceFlags',
              'practiceReviewChecked',
              'practiceKeep',
              'practiceTriageChecked',
              'practiceTwist',
              'practiceTwistChecked',
              'practiceHints',
              'practiceAttempts',
              'practiceResult',
            ])
              onChangeField(field, '');
            onChangeField(CASE_FIELDS.twist, '');
            onChangeField('practiceResult', '');
          }}
        >
          Start over
        </button>
      </div>
    </aside>
  );

  const practice = (
    <div className="prd-practice-layout">
      <div className="prd-practice-main">
        {closed ? (
          <section className="prd-practice-debrief" aria-label="Case debrief">
            <h3>{prdCase.title} debrief</h3>
            {prdCase.draft.map((line) => {
              const right = PRD_FLAWS.find((flaw) => flaw.id === line.flaw)!;
              const chosen = PRD_FLAWS.find((flaw) => flaw.id === practiceFlags[line.id]);
              return (
                <article className="prd-practice-debrief-row" key={line.id}>
                  <p>
                    <strong>{line.section}:</strong> {line.text}
                  </p>
                  <p>Your review: {chosen?.label ?? 'Not flagged'}</p>
                  <p>
                    Right flaw: {right.label}. {line.why}
                  </p>
                </article>
              );
            })}
            {prdCase.triage.map((item) => (
              <article className="prd-practice-debrief-row" key={item.id}>
                <p>{item.text}</p>
                <p>
                  {item.need ? 'Needed' : 'Not needed'}: {item.why}
                </p>
              </article>
            ))}
            <article className="prd-practice-debrief-row">
              <p>
                <strong>Twist ruling:</strong> {prdCase.twistOptions[prdCase.twistAnswer]}
              </p>
              <p>{prdCase.twistWhy}</p>
            </article>
          </section>
        ) : (
          <>
            <article className="prd-practice-card" aria-label="Practice case">
              <span className="lbl">Client</span>
              <h3>{prdCase.client.name}</h3>
              <p>{prdCase.client.goal}</p>
              <span className="tag tu">Level {prdCase.tier}</span>
            </article>

            <section className="prd-practice-review" aria-label="Review the draft">
              <h3>Review the draft</h3>
              {(
                [
                  'Problem',
                  'Target user',
                  'Goal',
                  'Must-have',
                  'Nice-to-have',
                  'Out of scope',
                  'Constraint',
                  'Success',
                ] as const
              ).map((section) => {
                const lines = prdCase.draft.filter((line) => line.section === section);
                if (!lines.length) return null;
                return (
                  <section className="prd-practice-section" key={section} aria-label={section}>
                    <h4>{section}</h4>
                    {lines.map((line) => {
                      const chosen = practiceFlags[line.id];
                      const right = chosen === line.flaw;
                      return (
                        <article className="prd-practice-line" key={line.id}>
                          <p>{line.text}</p>
                          <div className="prd-flaw-buttons" aria-label={`Review ${line.id}`}>
                            {PRD_FLAWS.map((flaw) => (
                              <button
                                key={flaw.id}
                                type="button"
                                className={`bt sm${chosen === flaw.id ? ' pr' : ''}`}
                                title={flaw.meaning}
                                aria-pressed={chosen === flaw.id}
                                onClick={() => flagLine(line.id, flaw.id)}
                              >
                                {flaw.label}
                              </button>
                            ))}
                          </div>
                          {reviewChecked && (
                            <div className={`prd-practice-verdict ${right ? 'ok' : 'wrong'}`}>
                              <strong>{right ? 'Right' : 'Wrong'}</strong>
                              {right || stepRevealed(session, 'review') ? (
                                <span>
                                  Right flaw:{' '}
                                  {PRD_FLAWS.find((flaw) => flaw.id === line.flaw)!.label}.{' '}
                                  {line.why}
                                </span>
                              ) : (
                                <span>Look again: read what each flaw means, then check.</span>
                              )}
                            </div>
                          )}
                          {hint(line.id)}
                        </article>
                      );
                    })}
                  </section>
                );
              })}
              {reviewChecked && progress.reviewRight ? (
                <span className="tag ok">✓ Review right</span>
              ) : (
                <button type="button" className="bt pr" onClick={checkReview}>
                  Check review
                </button>
              )}
            </section>

            {progress.reviewRight && (
              <section className="prd-practice-triage" aria-label="Triage the must-haves">
                <h3>Triage the must-haves</h3>
                <p className="sm">{practiceKeep.length} of 5 kept</p>
                {practiceKeep.length >= 5 && (
                  <p className="prd-practice-limit" role="status">
                    You have reached the limit of five must-haves.
                  </p>
                )}
                <div className="prd-triage-items">
                  {prdCase.triage.map((item) => {
                    const kept = practiceKeep.includes(item.id);
                    return (
                      <label className="prd-triage-item" key={item.id}>
                        <input
                          type="checkbox"
                          checked={kept}
                          disabled={!kept && practiceKeep.length >= 5}
                          onChange={() => toggleTriage(item.id)}
                        />
                        <span>{item.text}</span>
                        {triageChecked &&
                          (progress.triageRight || stepRevealed(session, 'triage')) && (
                            <span className="prd-triage-reason">
                              {item.need ? 'Needed' : 'Not needed'}: {item.why}
                            </span>
                          )}
                      </label>
                    );
                  })}
                </div>
                {hint('triage')}
                {triageChecked && progress.triageRight ? (
                  <span className="tag ok">✓ Must-haves right</span>
                ) : (
                  <>
                    {triageChecked && (
                      <p className="prd-practice-verdict wrong">
                        <strong>Not yet</strong> {progress.triageCount} of {progress.triageTotal}{' '}
                        needed must-haves kept. Keep exactly what the goal needs, nothing else.
                      </p>
                    )}
                    <button type="button" className="bt pr" onClick={checkTriage}>
                      Check triage
                    </button>
                  </>
                )}
              </section>
            )}

            {session?.labTwist === prdCase.id && (
              <section className="prd-practice-twist" aria-label="Twist">
                <h3>Twist</h3>
                <p>{prdCase.twist}</p>
                <div className="prd-twist-options" role="radiogroup" aria-label="Twist ruling">
                  {prdCase.twistOptions.map((option, index) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={session.practiceTwist === String(index)}
                      className={`bt${session.practiceTwist === String(index) ? ' pr' : ''}`}
                      key={option}
                      onClick={() => chooseTwist(index)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {progress.twistRight ? (
                  <p className="prd-practice-verdict ok" role="status">
                    ✓ Case complete — <strong>File my verdict</strong>
                  </p>
                ) : (
                  <>
                    {twistChecked && (
                      <p className="prd-practice-verdict wrong">
                        <strong>Wrong</strong>
                      </p>
                    )}
                    <button type="button" className="bt pr" onClick={checkTwist}>
                      Check ruling
                    </button>
                  </>
                )}
                {progress.twistRight && <p>{prdCase.twistWhy}</p>}
              </section>
            )}
          </>
        )}
      </div>
      <LabSide>{practiceSide}</LabSide>
    </div>
  );

  return (
    <section className="pn prd-builder lab-fill" aria-label="One-page PRD Builder">
      <div className="ph">
        <span>One-page PRD Builder</span>
        <div className="prd-mode-toggle" role="group" aria-label="PRD Builder mode">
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
        {mode === 'own' && <WordMeter words={words} />}
      </div>
      {mode === 'practice' ? (
        practice
      ) : (
        <div className={`prd-body${slots.side ? '' : ' with-side'}`}>
          <div className="prd-desk" ref={deskRef}>
            <article className="prd-page" aria-label="PRD page">
              <header className="prd-page-head">
                <span className="lbl">One-page PRD</span>
                <h2>{projectName.trim() || 'My project'}</h2>
                {checks.find((item) => item.id === 'complete')?.state !== 'ok' && (
                  <p className="sm mu">
                    Write each section in your own words. Short, specific lines; the page holds
                    about {PRD_WORD_BUDGET} words.
                  </p>
                )}
              </header>
              {PRD_SECTIONS.map((section) => {
                const state = sectionState(doc, checks, section.id);
                const imported = state === 'todo' ? fromPipeline(pipeline, section.id) : null;
                const notes = checks.filter(
                  (item) => item.section === section.id && item.state === 'warn',
                );
                return (
                  <section
                    key={section.id}
                    className={`prd-sec is-${state}`}
                    aria-label={section.title}
                    ref={(element) => {
                      if (element) sectionRefs.current.set(section.id, element);
                      else sectionRefs.current.delete(section.id);
                    }}
                  >
                    <div className="prd-sec-head">
                      <h3>{section.title}</h3>
                      {imported && (
                        <button
                          type="button"
                          className="bt sm"
                          onClick={() =>
                            save({ ...doc, ...imported }, Object.keys(imported) as PrdSectionId[])
                          }
                        >
                          Bring in from Pipeline sheet
                        </button>
                      )}
                    </div>
                    <p className="prd-prompt">{section.prompt}</p>
                    {editor(section)}
                    {notes.map((item) => (
                      <p key={item.id} className="prd-note">
                        {item.hint}
                      </p>
                    ))}
                  </section>
                );
              })}
            </article>
          </div>
          <LabSide>
            <aside className="term-side prd-side" aria-label="PRD outline and checks">
              {outline}
              {review}
              <StartOver
                what="the whole PRD"
                onConfirm={() => {
                  for (const field of [...PRD_SECTIONS.map(({ id }) => id), 'result'])
                    if (session?.[field]) onChangeField(field, '');
                  onChangePrd('');
                }}
              />
            </aside>
          </LabSide>
        </div>
      )}
    </section>
  );
};
