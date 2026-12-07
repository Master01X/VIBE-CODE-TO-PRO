import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  buildPipelineSheet,
  IDEA_LEGACY_LIST_FIELDS,
  IDEA_MAX_ITEMS,
  IDEA_STAGES,
  ideaChecks,
  isMeasurableCheck,
  readIdeaSpec,
  stageState,
  UNKNOWN_KINDS,
  type CheckState,
  type IdeaCheck,
  type IdeaListField,
  type IdeaSpec,
  type IdeaStageId,
  type UnknownKind,
  type UnknownNote,
} from './idea-spec.js';
import { LabSide, useLabSlots } from './lab-side-slot.js';
import { StartOver } from './practice-console.js';
import {
  IDEA_CASES,
  IDEA_OWN_FIELDS,
  STATEMENT_KINDS,
  type IdeaCase,
  type PitchStatement,
  type StatementKind,
} from './idea-cases.js';
import { CASE_FIELDS, caseClosed, countStepTry, readCaseLog, stepRevealed } from './lab-engine.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import './idea-to-spec.css';

const ITEM_CHARS = 400;
const TEXT_CHARS = 2_000;

const MARK: Record<CheckState, string> = { ok: '✓', warn: '!', todo: '' };

/** Every field the tool saves, so Start over can clear them all. */
const FIELDS = [
  'idea',
  'problem',
  'problemBasis',
  'audience',
  'contact',
  'coreFeature',
  'scopeIn',
  'scopeOut',
  'constraints',
  'successChecks',
  'unknowns',
  'scope',
  'success',
  'result',
] as const;

export interface IdeaPracticeProgress {
  readonly rulings: number;
  readonly rulingsTotal: number;
  readonly rulingsRight: boolean;
  readonly coreRight: boolean;
  readonly twistRulings: number;
  readonly twistTotal: number;
  readonly twistRight: boolean;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly closed: boolean;
  readonly summary: string;
}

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

/** Pure practice state used by both the side pane and the summary saved by this tool. */
export const ideaPracticeProgress = (
  next: Readonly<Record<string, string>>,
  ideaCase: IdeaCase = IDEA_CASES[0]!,
): IdeaPracticeProgress => {
  const rulings = readPracticeObject(next.practiceRulings);
  const twistRulings = readPracticeObject(next.practiceTwistRulings);
  const rulingsRight = ideaCase.statements.every(
    (statement) => rulings[statement.id] === statement.kind,
  );
  const twistRight =
    ideaCase.twistStatements.length > 0 &&
    ideaCase.twistStatements.every((statement) => twistRulings[statement.id] === statement.kind);
  const rulingsCount = ideaCase.statements.filter(
    (statement) => rulings[statement.id] === statement.kind,
  ).length;
  const twistCount = ideaCase.twistStatements.filter(
    (statement) => twistRulings[statement.id] === statement.kind,
  ).length;
  const coreRight =
    next.practiceCoreChecked === 'true' && next.practiceCore === ideaCase.cores[ideaCase.core];
  const attempts = Math.max(0, Number.parseInt(next.practiceAttempts ?? '', 10) || 0);
  const hintsUsed = readPracticeArray(next.practiceHints).length;
  const closed = caseClosed(readCaseLog(next), ideaCase.id);
  const summary = [
    `Practice case: ${ideaCase.title}`,
    `Statement rulings: ${rulingsCount}/${ideaCase.statements.length}${rulingsRight ? ' (right)' : ''}`,
    `Smallest first version: ${coreRight ? 'right' : next.practiceCore ? 'chosen, not right yet' : 'not chosen'}`,
    `Twist rulings: ${twistCount}/${ideaCase.twistStatements.length}`,
    `Attempts: ${attempts}`,
    `Hints used: ${hintsUsed}`,
    closed ? 'Case: closed' : 'Case: open',
  ].join('\n');
  return {
    rulings: rulingsCount,
    rulingsTotal: ideaCase.statements.length,
    rulingsRight,
    coreRight,
    twistRulings: twistCount,
    twistTotal: ideaCase.twistStatements.length,
    twistRight,
    attempts,
    hintsUsed,
    closed,
    summary,
  };
};

const ideaCaseChecked = (
  ideaCase: IdeaCase,
  rulings: Readonly<Record<string, string>>,
  twist: boolean,
) => {
  const statements = twist ? ideaCase.twistStatements : ideaCase.statements;
  return statements.every((statement) => rulings[statement.id] === statement.kind);
};

/**
 * A list the learner builds one item at a time: edit an item in place, remove it, or type a new
 * one and press Enter. `mark` adds a small verdict per item (such as “measurable”).
 */
const ItemList = ({
  label,
  hint,
  items,
  placeholder,
  onChange,
  mark,
}: {
  label: string;
  hint: string;
  items: readonly string[];
  placeholder: string;
  onChange: (items: string[]) => void;
  mark?: (item: string) => { ok: boolean; text: string };
}) => {
  const [draft, setDraft] = useState('');
  const full = items.length >= IDEA_MAX_ITEMS;
  const add = () => {
    const text = draft.trim();
    if (!text || full) return;
    onChange([...items, text]);
    setDraft('');
  };
  return (
    <div className="idea-list">
      <div className="idea-list-head">
        <span className="lbl">{label}</span>
        <span className="sm mu">{hint}</span>
      </div>
      {items.length > 0 && (
        <ol className="idea-items">
          {items.map((item, index) => {
            const verdict = mark?.(item);
            return (
              <li className="idea-item" key={index}>
                <input
                  className="in"
                  value={item}
                  maxLength={ITEM_CHARS}
                  aria-label={`${label} ${index + 1}`}
                  onChange={(event) =>
                    onChange(
                      items.map((old, at) => (at === index ? event.currentTarget.value : old)),
                    )
                  }
                  onBlur={(event) => {
                    if (!event.currentTarget.value.trim())
                      onChange(items.filter((_, at) => at !== index));
                  }}
                />
                {verdict && (
                  <span className={`idea-item-mark ${verdict.ok ? 'ok' : 'warn'}`}>
                    {verdict.text}
                  </span>
                )}
                <button
                  type="button"
                  className="idea-remove"
                  aria-label={`Remove ${label} ${index + 1}`}
                  onClick={() => onChange(items.filter((_, at) => at !== index))}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <div className="idea-add">
        <input
          className="in"
          value={draft}
          maxLength={ITEM_CHARS}
          disabled={full}
          aria-label={`Add to ${label}`}
          placeholder={full ? `Up to ${IDEA_MAX_ITEMS} items` : placeholder}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="bt sm" disabled={full || !draft.trim()} onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
};

/** The open questions ledger: each note is labelled evidence, assumption or open question. */
const UnknownsEditor = ({
  notes,
  onChange,
}: {
  notes: readonly UnknownNote[];
  onChange: (notes: UnknownNote[]) => void;
}) => {
  const [kind, setKind] = useState<UnknownKind>('assumption');
  const [draft, setDraft] = useState('');
  const full = notes.length >= IDEA_MAX_ITEMS * 2;
  const add = () => {
    const text = draft.trim();
    if (!text || full) return;
    onChange([...notes, { kind, text }]);
    setDraft('');
  };
  return (
    <div className="idea-list">
      <div className="idea-list-head">
        <span className="lbl">Your notes</span>
        <span className="sm mu">Keep what you know apart from what you guess.</span>
      </div>
      {notes.length > 0 && (
        <ol className="idea-items">
          {notes.map((note, index) => (
            <li className="idea-item" key={index}>
              <select
                className={`in idea-kind ${note.kind}`}
                value={note.kind}
                aria-label={`Note ${index + 1} kind`}
                onChange={(event) =>
                  onChange(
                    notes.map((old, at) =>
                      at === index
                        ? { ...old, kind: event.currentTarget.value as UnknownKind }
                        : old,
                    ),
                  )
                }
              >
                {UNKNOWN_KINDS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                className="in"
                value={note.text}
                maxLength={ITEM_CHARS}
                aria-label={`Note ${index + 1}`}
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
                className="idea-remove"
                aria-label={`Remove note ${index + 1}`}
                onClick={() => onChange(notes.filter((_, at) => at !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="idea-segment" role="radiogroup" aria-label="New note kind">
        {UNKNOWN_KINDS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={kind === id}
            className={`idea-seg${kind === id ? ' on' : ''}`}
            onClick={() => setKind(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="idea-add">
        <input
          className="in"
          value={draft}
          maxLength={ITEM_CHARS}
          disabled={full}
          aria-label="Add a note"
          placeholder={
            kind === 'evidence'
              ? 'Something you saw or were told'
              : kind === 'assumption'
                ? 'Something you believe but have not checked'
                : 'Something you still need to find out'
          }
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="bt sm" disabled={full || !draft.trim()} onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
};

/** The margin notes for the stage: unmet checks, phrased as nudges. */
const GuideNotes = ({ checks }: { checks: readonly IdeaCheck[] }) => {
  const open = checks.filter((item) => item.state !== 'ok');
  if (!open.length)
    return (
      <p className="idea-note ok" role="status">
        This stage reads clearly. Ask the Guide to push on it anyway.
      </p>
    );
  return (
    <ul className="idea-notes" aria-label="Notes on this stage">
      {open.map((item) => (
        <li key={item.id} className={`idea-note ${item.state}`}>
          {item.hint}
        </li>
      ))}
    </ul>
  );
};

const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) => (
  <label className="idea-field">
    <span className="lbl">{label}</span>
    {hint && <span className="sm mu">{hint}</span>}
    {children}
  </label>
);

/** The live Pipeline sheet, as a document; a section opens its stage when clicked. */
const Sheet = ({
  projectName,
  spec,
  active,
  onOpen,
}: {
  projectName: string;
  spec: IdeaSpec;
  active: IdeaStageId;
  onOpen: (stage: IdeaStageId) => void;
}) => {
  const empty = <span className="idea-sheet-empty">Not written yet</span>;
  const list = (items: readonly string[]) =>
    items.length ? (
      <ul>
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    ) : (
      empty
    );
  const section = (stage: IdeaStageId, title: string, body: ReactNode) => (
    <button
      type="button"
      className={`idea-sheet-section${active === stage ? ' on' : ''}`}
      onClick={() => onOpen(stage)}
    >
      <span className="idea-sheet-h">{title}</span>
      <span className="idea-sheet-body">{body}</span>
    </button>
  );
  const notes = (kind: UnknownKind) =>
    spec.unknowns.filter((note) => note.kind === kind && note.text.trim()).map((n) => n.text);
  return (
    <article className="idea-sheet" aria-label="Pipeline sheet">
      <header className="idea-sheet-title">
        <span className="lbl">Pipeline sheet</span>
        <strong>{projectName.trim() || 'My project'}</strong>
        <span className="sm mu">{spec.idea.trim() || 'Your rough idea goes at the top.'}</span>
      </header>
      {section(
        'problem',
        'Problem',
        <>
          {spec.problem.trim() || empty}
          {spec.problemBasis && (
            <span className={`tag ${spec.problemBasis === 'evidence' ? 'ok' : 'ac'}`}>
              {spec.problemBasis === 'evidence' ? 'Evidence' : 'Assumption'}
            </span>
          )}
        </>,
      )}
      {section(
        'audience',
        'Audience',
        <>
          {spec.audience.trim() || empty}
          {spec.contact.trim() && <span className="sm mu">Ask: {spec.contact.trim()}</span>}
        </>,
      )}
      {section('core', 'Core feature', spec.coreFeature.trim() || empty)}
      {section(
        'scope',
        'Scope',
        <span className="idea-sheet-cols">
          <span>
            <em>In</em>
            {list(spec.scopeIn)}
          </span>
          <span>
            <em>Out</em>
            {list(spec.scopeOut)}
          </span>
          <span>
            <em>Constraints</em>
            {list(spec.constraints)}
          </span>
        </span>,
      )}
      {section('success', 'Success criteria', list(spec.successChecks))}
      {section(
        'unknowns',
        'Evidence, assumptions, questions',
        <span className="idea-sheet-cols">
          <span>
            <em>Evidence</em>
            {list(notes('evidence'))}
          </span>
          <span>
            <em>Assumptions</em>
            {list(notes('assumption'))}
          </span>
          <span>
            <em>Open questions</em>
            {list(notes('question'))}
          </span>
        </span>,
      )}
    </article>
  );
};

/** The pipeline's checks, grouped by stage; a stage name opens that stage. */
const ChecksCard = ({
  checks,
  onOpen,
}: {
  checks: readonly IdeaCheck[];
  onOpen: (stage: IdeaStageId) => void;
}) => {
  const met = checks.filter((item) => item.state === 'ok').length;
  return (
    <div className="term-card idea-checks">
      <div className="term-card-head">
        <span className="lbl">Pipeline checks</span>
        <span className={`tag${met === checks.length ? ' ok' : ''}`}>
          {met} of {checks.length}
        </span>
      </div>
      <p className="sm mu idea-checks-intro">
        Checks spot what is missing or vague. They never write it for you.
      </p>
      {IDEA_STAGES.map((stage) => (
        <div className="idea-check-group" key={stage.id}>
          <button type="button" className="idea-check-stage" onClick={() => onOpen(stage.id)}>
            {stage.label}
          </button>
          <ul>
            {checks
              .filter((item) => item.stage === stage.id)
              .map((item) => (
                <li key={item.id} className={`idea-check ${item.state}`}>
                  <span className="idea-check-mark" aria-hidden="true">
                    {MARK[item.state] || '○'}
                  </span>
                  <span>
                    {item.label}
                    <span className="sr-only">
                      {item.state === 'ok'
                        ? ' (met)'
                        : item.state === 'warn'
                          ? ' (needs work)'
                          : ' (to do)'}
                    </span>
                  </span>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

/**
 * Idea to Spec Pipeline: the learner moves a rough idea through six stages (problem, audience,
 * core feature, scope, success, unknowns), writing every answer themselves. Local checks mark
 * what is vague or missing like a guide's margin notes, and the Pipeline sheet builds live.
 */
export const IdeaToSpec = ({
  projectName,
  session,
  onChangeField,
  onChangeSheet,
}: {
  projectName: string;
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
  onChangeSheet: (sheet: string) => void;
}) => {
  const spec = useMemo(() => readIdeaSpec(session), [session]);
  const checks = useMemo(() => ideaChecks(spec), [spec]);
  const [active, setActive] = useState<IdeaStageId>('problem');
  const stageIndex = IDEA_STAGES.findIndex(({ id }) => id === active);
  const stage = IDEA_STAGES[stageIndex] ?? IDEA_STAGES[0]!;
  const ready = IDEA_STAGES.filter(({ id }) => stageState(checks, id) === 'ok').length;
  const slots = useLabSlots();
  // The mode is saved, so Back, New case and the lab frame all see the one the learner chose.
  const mode = labModeOf({ keepFields: IDEA_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeField(LAB_MODE_FIELD, next);
  const currentCase =
    IDEA_CASES.find((item) => item.id === session?.[CASE_FIELDS.current]) ?? IDEA_CASES[0]!;
  const practiceRulings = readPracticeObject(session?.practiceRulings);
  const practiceTwistRulings = readPracticeObject(session?.practiceTwistRulings);
  const practiceHintKeys = readPracticeArray(session?.practiceHints);
  const progress = ideaPracticeProgress(session ?? {}, currentCase);
  const rulingsChecked = session?.practiceRulingsChecked === 'true';
  const coreChecked = session?.practiceCoreChecked === 'true';
  const twistChecked = session?.practiceTwistChecked === 'true';
  const closed = caseClosed(readCaseLog(session), currentCase.id);

  const save = (next: IdeaSpec, fields: Record<string, string>) => {
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    const sheet = buildPipelineSheet(projectName, next);
    onChangeField('result', sheet);
    onChangeSheet(sheet);
  };
  const setText = (
    field: 'idea' | 'problem' | 'problemBasis' | 'audience' | 'contact' | 'coreFeature',
    value: string,
  ) => save({ ...spec, [field]: value }, { [field]: value });
  const setList = (field: IdeaListField, items: string[]) => {
    const legacy = IDEA_LEGACY_LIST_FIELDS[field];
    save(
      { ...spec, [field]: items },
      {
        [field]: JSON.stringify(items),
        ...(legacy && session?.[legacy] ? { [legacy]: '' } : {}),
      },
    );
  };
  const setUnknowns = (notes: UnknownNote[]) =>
    save({ ...spec, unknowns: notes }, { unknowns: JSON.stringify(notes) });

  const savePractice = (fields: Record<string, string>) => {
    const next = { ...(session ?? {}), ...fields };
    for (const [field, value] of Object.entries(fields)) onChangeField(field, value);
    onChangeField('practiceResult', ideaPracticeProgress(next, currentCase).summary);
  };
  const practiceAttempts = () =>
    Math.max(0, Number.parseInt(session?.practiceAttempts ?? '', 10) || 0);

  const ruleStatement = (statement: PitchStatement, kind: StatementKind, twist = false) => {
    const field = twist ? 'practiceTwistRulings' : 'practiceRulings';
    const checkedField = twist ? 'practiceTwistChecked' : 'practiceRulingsChecked';
    const rulings = readPracticeObject(session?.[field]);
    savePractice({
      [field]: JSON.stringify({ ...rulings, [statement.id]: kind }),
      [checkedField]: '',
    });
  };
  const checkRulings = () => {
    const checked = ideaCaseChecked(currentCase, practiceRulings, false);
    const nextAttempts = practiceAttempts() + 1;
    savePractice({
      practiceRulingsChecked: 'true',
      practiceAttempts: String(nextAttempts),
      ...countStepTry(session, 'rulings'),
      ...(checked && progress.coreRight ? { [CASE_FIELDS.twist]: currentCase.id } : {}),
    });
  };
  const chooseCore = (choice: string) => {
    savePractice({ practiceCore: choice, practiceCoreChecked: '' });
  };
  const checkCore = () => {
    const choice = session?.practiceCore ?? '';
    const right = choice === currentCase.cores[currentCase.core];
    savePractice({
      practiceCoreChecked: 'true',
      practiceAttempts: String(practiceAttempts() + 1),
      ...countStepTry(session, 'core'),
      ...(right && progress.rulingsRight ? { [CASE_FIELDS.twist]: currentCase.id } : {}),
    });
  };
  const checkTwist = () => {
    savePractice({
      practiceTwistChecked: 'true',
      practiceAttempts: String(practiceAttempts() + 1),
      ...countStepTry(session, 'twist'),
    });
  };
  const revealHint = (key: string) => {
    if (practiceHintKeys.includes(key)) return;
    savePractice({ practiceHints: JSON.stringify([...practiceHintKeys, key]) });
  };

  const editor = (() => {
    switch (active) {
      case 'problem':
        return (
          <>
            <Field
              label="The problem"
              hint="Describe what is hard for a person today, not the app you want to build."
            >
              <textarea
                className="in"
                rows={4}
                maxLength={TEXT_CHARS}
                aria-label="The problem"
                value={spec.problem}
                onChange={(event) => setText('problem', event.currentTarget.value)}
              />
            </Field>
            <div className="idea-field">
              <span className="lbl">How do you know?</span>
              <div className="idea-segment" role="radiogroup" aria-label="How do you know?">
                {(
                  [
                    ['evidence', 'Evidence: I have seen it happen'],
                    ['assumption', 'Assumption: I believe it happens'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={spec.problemBasis === id}
                    className={`idea-seg${spec.problemBasis === id ? ' on' : ''}`}
                    onClick={() => setText('problemBasis', spec.problemBasis === id ? '' : id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        );
      case 'audience':
        return (
          <>
            <Field
              label="Who has this problem"
              hint="A group specific enough that you can picture one of them and their situation."
            >
              <textarea
                className="in"
                rows={3}
                maxLength={TEXT_CHARS}
                aria-label="Who has this problem"
                value={spec.audience}
                onChange={(event) => setText('audience', event.currentTarget.value)}
              />
            </Field>
            <Field
              label="One person you could talk to"
              hint="A real person or role you can reach. Use a first name or a role, no private details."
            >
              <input
                className="in"
                maxLength={ITEM_CHARS}
                aria-label="One person you could talk to"
                value={spec.contact}
                onChange={(event) => setText('contact', event.currentTarget.value)}
              />
            </Field>
          </>
        );
      case 'core':
        return (
          <Field
            label="The core feature"
            hint="One action the first version must do. If it has an “and”, you may have two."
          >
            <textarea
              className="in"
              rows={3}
              maxLength={TEXT_CHARS}
              aria-label="The core feature"
              value={spec.coreFeature}
              onChange={(event) => setText('coreFeature', event.currentTarget.value)}
            />
          </Field>
        );
      case 'scope':
        return (
          <div className="idea-scope">
            <ItemList
              label="In"
              hint="What this first version includes."
              items={spec.scopeIn}
              placeholder="Add an item and press Enter"
              onChange={(items) => setList('scopeIn', items)}
            />
            <ItemList
              label="Out"
              hint="Tempting extras you will not build yet."
              items={spec.scopeOut}
              placeholder="Add an exclusion and press Enter"
              onChange={(items) => setList('scopeOut', items)}
            />
            <ItemList
              label="Constraints"
              hint="Limits: time, skills, platform, budget, data."
              items={spec.constraints}
              placeholder="Add a constraint and press Enter"
              onChange={(items) => setList('constraints', items)}
            />
          </div>
        );
      case 'success':
        return (
          <ItemList
            label="Success checks"
            hint="Each one something you could watch happen: who, what, and a number or a time."
            items={spec.successChecks}
            placeholder="Add a check and press Enter"
            onChange={(items) => setList('successChecks', items)}
            mark={(item) =>
              isMeasurableCheck(item)
                ? { ok: true, text: 'Measurable' }
                : { ok: false, text: 'Not measurable yet' }
            }
          />
        );
      case 'unknowns':
        return <UnknownsEditor notes={spec.unknowns} onChange={setUnknowns} />;
    }
  })();

  const checksCard = <ChecksCard checks={checks} onOpen={setActive} />;
  const startOver = (
    <StartOver
      what="every stage of the pipeline"
      onConfirm={() => {
        for (const field of FIELDS) if (session?.[field]) onChangeField(field, '');
        onChangeSheet('');
        setActive('problem');
      }}
    />
  );
  const statementRow = (statement: PitchStatement, twist = false) => {
    const rulings = twist ? practiceTwistRulings : practiceRulings;
    const checked = twist ? twistChecked : rulingsChecked;
    const chosen = rulings[statement.id];
    const rightKind = STATEMENT_KINDS.find((kind) => kind.id === statement.kind)!;
    const hint = currentCase.hints?.[statement.id];
    const hintUsed = practiceHintKeys.includes(statement.id);
    return (
      <article className="idea-practice-statement" key={statement.id}>
        <p>{statement.text}</p>
        <div className="idea-kind-buttons" aria-label={`Kinds for ${statement.id}`}>
          {STATEMENT_KINDS.map((kind) => (
            <button
              key={kind.id}
              type="button"
              className={`bt sm${chosen === kind.id ? ' pr' : ''}`}
              title={kind.meaning}
              aria-label={`${kind.label}: ${kind.meaning}`}
              aria-pressed={chosen === kind.id}
              onClick={() => ruleStatement(statement, kind.id, twist)}
            >
              {kind.label}
            </button>
          ))}
        </div>
        {checked && (
          <div className={`idea-practice-verdict ${chosen === statement.kind ? 'ok' : 'wrong'}`}>
            <strong>{chosen === statement.kind ? 'Right' : 'Wrong'}</strong>
            {chosen === statement.kind || stepRevealed(session, 'rulings') ? (
              <span>
                Right kind: {rightKind.label}. {statement.why}
              </span>
            ) : (
              <span>Look again: read what each kind means, then check.</span>
            )}
          </div>
        )}
        {hint && currentCase.tier === 1 && <p className="idea-practice-hint">Hint: {hint}</p>}
        {hint &&
          currentCase.tier === 2 &&
          (hintUsed ? (
            <p className="idea-practice-hint">Hint: {hint}</p>
          ) : (
            <button type="button" className="bt sm" onClick={() => revealHint(statement.id)}>
              Hint
            </button>
          ))}
      </article>
    );
  };
  const coreHint = currentCase.hints?.core;
  const coreHintUsed = practiceHintKeys.includes('core');
  const practiceSide = (
    <aside className="idea-practice-side" aria-label="Practice progress">
      <div className="term-card">
        <div className="term-card-head">
          <span className="lbl">Practice progress</span>
          <span className="tag">{closed ? 'Closed' : 'Open'}</span>
        </div>
        <p>
          {progress.rulings}/{progress.rulingsTotal} statements right
        </p>
        <p>{progress.coreRight ? 'Core right' : 'Core not right yet'}</p>
        {session?.labTwist === currentCase.id && (
          <p>
            {progress.twistRulings}/{progress.twistTotal} twist rulings right
          </p>
        )}
        <p>{progress.attempts} attempts</p>
        <p>{progress.hintsUsed} hints used</p>
        <button
          type="button"
          className="bt sm"
          onClick={() => {
            for (const field of [
              'practiceRulings',
              'practiceRulingsChecked',
              'practiceCore',
              'practiceCoreChecked',
              'practiceTwistRulings',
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

  return (
    <section className="pn idea-pipeline lab-fill" aria-label="Idea to Spec Pipeline">
      <div className="ph">
        <span>Idea to Spec Pipeline</span>
        <div className="idea-mode-toggle" role="group" aria-label="Idea to Spec mode">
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
          <span className={`tag${ready === IDEA_STAGES.length ? ' ok' : ''}`}>
            {ready} of {IDEA_STAGES.length} stages ready
          </span>
        )}
      </div>
      {mode === 'practice' ? (
        <div className="idea-practice-layout">
          <div className="idea-practice-main">
            {closed ? (
              <section className="idea-practice-debrief" aria-label="Case debrief">
                <h3>{currentCase.title} debrief</h3>
                {currentCase.statements.map((statement) => (
                  <article className="idea-practice-debrief-row" key={statement.id}>
                    <p>{statement.text}</p>
                    <p>
                      Your ruling:{' '}
                      {STATEMENT_KINDS.find((kind) => kind.id === practiceRulings[statement.id])
                        ?.label ?? 'Not ruled'}
                    </p>
                    <p>
                      Right kind:{' '}
                      {STATEMENT_KINDS.find((kind) => kind.id === statement.kind)?.label}.{' '}
                      {statement.why}
                    </p>
                  </article>
                ))}
                {currentCase.twistStatements.map((statement) => (
                  <article className="idea-practice-debrief-row" key={statement.id}>
                    <p>Twist: {statement.text}</p>
                    <p>
                      Your ruling:{' '}
                      {STATEMENT_KINDS.find(
                        (kind) => kind.id === practiceTwistRulings[statement.id],
                      )?.label ?? 'Not ruled'}
                    </p>
                    <p>
                      Right kind:{' '}
                      {STATEMENT_KINDS.find((kind) => kind.id === statement.kind)?.label}.{' '}
                      {statement.why}
                    </p>
                  </article>
                ))}
                <p>
                  <strong>Core choice:</strong> {session?.practiceCore || 'Not chosen'}
                </p>
                <p>
                  <strong>Why:</strong> {currentCase.coreWhy}
                </p>
              </section>
            ) : (
              <>
                <article className="idea-practice-pitch">
                  <span className="lbl">Pitch</span>
                  <h3>{currentCase.client.name}</h3>
                  <p>{currentCase.client.idea}</p>
                  <span className="tag tu">Level {currentCase.tier}</span>
                </article>
                <section aria-label="Pitch statements" className="idea-practice-statements">
                  {currentCase.statements.map((statement) => statementRow(statement))}
                </section>
                <div className="idea-practice-actions">
                  {rulingsChecked && progress.rulingsRight ? (
                    <span className="tag ok">✓ All rulings right</span>
                  ) : (
                    <button type="button" className="bt pr" onClick={checkRulings}>
                      Check rulings
                    </button>
                  )}
                </div>
                {progress.rulingsRight && (
                  <section
                    className="idea-practice-core"
                    aria-label="Choose the smallest first version"
                  >
                    <h3>Choose the smallest first version</h3>
                    <div className="idea-practice-choices">
                      {currentCase.cores.map((choice) => (
                        <button
                          type="button"
                          key={choice}
                          className={`bt${session?.practiceCore === choice ? ' pr' : ''}`}
                          aria-pressed={session?.practiceCore === choice}
                          onClick={() => chooseCore(choice)}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                    {coreHint && currentCase.tier === 1 && (
                      <p className="idea-practice-hint">Hint: {coreHint}</p>
                    )}
                    {coreHint &&
                      currentCase.tier === 2 &&
                      (coreHintUsed ? (
                        <p className="idea-practice-hint">Hint: {coreHint}</p>
                      ) : (
                        <button type="button" className="bt sm" onClick={() => revealHint('core')}>
                          Hint
                        </button>
                      ))}
                    {coreChecked && progress.coreRight ? (
                      <span className="tag ok">✓ Smallest first version chosen</span>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkCore}>
                        Check core choice
                      </button>
                    )}
                    {coreChecked &&
                      (progress.coreRight ? (
                        <p className="idea-practice-verdict ok">
                          <strong>Right</strong> {currentCase.coreWhy}
                        </p>
                      ) : (
                        <p className="idea-practice-verdict wrong">
                          <strong>Wrong</strong> Try the smallest action that helps one person this
                          week.
                        </p>
                      ))}
                  </section>
                )}
                {session?.labTwist === currentCase.id && (
                  <section className="idea-practice-twist" aria-label="Twist statements">
                    <h3>Twist</h3>
                    <p>{currentCase.twist}</p>
                    {currentCase.twistStatements.map((statement) => statementRow(statement, true))}
                    {twistChecked && progress.twistRight ? (
                      <p className="idea-practice-verdict ok" role="status">
                        <strong>✓ Case complete.</strong> Every ruling is right. Press “File my
                        verdict” below for your score.
                      </p>
                    ) : (
                      <button type="button" className="bt pr" onClick={checkTwist}>
                        Check twist rulings
                      </button>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
          <LabSide>{practiceSide}</LabSide>
        </div>
      ) : (
        <>
          <div className="idea-top">
            <label className="idea-rough">
              <span className="lbl">Rough idea</span>
              <input
                className="in"
                maxLength={ITEM_CHARS}
                aria-label="Rough idea"
                value={spec.idea}
                placeholder="Your idea in one sentence, as rough as it is"
                onChange={(event) => setText('idea', event.currentTarget.value)}
              />
            </label>
            <ol className="idea-rail" aria-label="Pipeline stages">
              {IDEA_STAGES.map((item, index) => {
                const state = stageState(checks, item.id);
                return (
                  <li
                    key={item.id}
                    className={`idea-stage ${state}${item.id === active ? ' on' : ''}`}
                  >
                    <button
                      type="button"
                      aria-current={item.id === active ? 'step' : undefined}
                      onClick={() => setActive(item.id)}
                    >
                      <span className="idea-stage-mark" aria-hidden="true">
                        {MARK[state] || index + 1}
                      </span>
                      <span className="idea-stage-label">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className={`idea-body${slots.side ? '' : ' with-side'}`}>
            <div className="idea-editor">
              <div className="idea-stage-head">
                <span className="tag">
                  Stage {stageIndex + 1} of {IDEA_STAGES.length}
                </span>
                <h3>{stage.question}</h3>
              </div>
              {editor}
              <GuideNotes checks={checks.filter((item) => item.stage === active)} />
              <div className="idea-nav">
                <button
                  type="button"
                  className="bt"
                  disabled={stageIndex === 0}
                  onClick={() => setActive(IDEA_STAGES[stageIndex - 1]!.id)}
                >
                  Back
                </button>
                {stageIndex < IDEA_STAGES.length - 1 && (
                  <button
                    type="button"
                    className="bt pr"
                    onClick={() => setActive(IDEA_STAGES[stageIndex + 1]!.id)}
                  >
                    Next: {IDEA_STAGES[stageIndex + 1]!.label}
                  </button>
                )}
              </div>
            </div>
            <Sheet projectName={projectName} spec={spec} active={active} onOpen={setActive} />
            <LabSide>
              <aside className="term-side idea-side" aria-label="Pipeline checks">
                {checksCard}
                {startOver}
              </aside>
            </LabSide>
          </div>
        </>
      )}
    </section>
  );
};
