import { useMemo, useState } from 'react';
import {
  CHANGED_MIND,
  COURSE_UNITS,
  MIN_RULES,
  PRESSURE_CASES,
  RULES_HINT,
  RULES_TITLE,
  SECTIONS,
  WEEK_PROMPTS,
  WORD_GUIDE,
  type ManifestoDoc,
  type Rule,
  type SectionId,
} from './manifesto-content.js';
import {
  coveredTopics,
  diffRules,
  diffWords,
  docText,
  EMPTY_DOC,
  filledRules,
  lintManifesto,
  notesFor,
  wordCount,
  type MarginNote,
} from './manifesto-lint.js';
import { LabSide } from './lab-side-slot.js';
import { useCourseReached } from './SpecPackToolFrame.js';
import './manifesto-editor.css';

const MAX_VERSIONS = 30;
const MAX_TEXT = 2000;
/** The earlier editor's single text field, and the example it showed before anything was typed. */
const LEGACY_FIELD = 'manifesto';
const LEGACY_EXAMPLE =
  'I direct the AI; it does not direct me. Before I accept a change I read the diff and can explain it. I never paste secrets. I commit a working state before every new request, and when a chat gets foggy I restart with a summary.';

interface Version {
  readonly id: string;
  readonly week: number;
  readonly savedAt: string;
  readonly note: string;
  /** A saved manifesto; null for the free text kept from the earlier editor. */
  readonly doc: ManifestoDoc | null;
  readonly text: string;
}

interface PressureAnswer {
  /** A rule id, 'none' for a gap, or '' before the learner chooses. */
  readonly rule: string;
  readonly action: string;
}

type Session = Readonly<Record<string, string>> | undefined;

const parse = (raw: string | undefined): unknown => {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const str = (value: unknown) => (typeof value === 'string' ? value : '');
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toDoc = (value: unknown): ManifestoDoc | null => {
  if (!isObject(value)) return null;
  const rules = Array.isArray(value.rules)
    ? value.rules.filter(isObject).map((r) => ({
        id: str(r.id) || 'r0',
        text: str(r.text),
        check: str(r.check),
      }))
    : [];
  return {
    role: str(value.role),
    delegate: str(value.delegate),
    keep: str(value.keep),
    rules,
    wrong: str(value.wrong),
    promise: str(value.promise),
  };
};

const blankRules = (): Rule[] =>
  Array.from({ length: MIN_RULES }, (_, index) => ({ id: `r${index + 1}`, text: '', check: '' }));

const readDoc = (session: Session): ManifestoDoc =>
  toDoc(parse(session?.doc)) ?? { ...EMPTY_DOC, rules: blankRules() };

const readVersions = (session: Session): Version[] => {
  const saved = parse(session?.versions);
  const versions = Array.isArray(saved)
    ? saved.filter(isObject).map((v) => ({
        id: str(v.id),
        week: typeof v.week === 'number' ? v.week : 1,
        savedAt: str(v.savedAt),
        note: str(v.note),
        doc: toDoc(v.doc),
        text: str(v.text),
      }))
    : [];
  const legacy = session?.[LEGACY_FIELD]?.trim() ?? '';
  // What was written in the earlier editor is kept as the first version, never lost.
  if (legacy && legacy !== LEGACY_EXAMPLE && !versions.some((v) => v.id === 'v0'))
    versions.unshift({
      id: 'v0',
      week: 1,
      savedAt: '',
      note: 'Your first draft, from the earlier editor.',
      doc: null,
      text: legacy,
    });
  return versions;
};

const readRecord = <T,>(raw: string | undefined, valid: (value: unknown) => value is T) => {
  const value = parse(raw);
  const out: Record<string, T> = {};
  if (isObject(value))
    for (const [key, item] of Object.entries(value)) if (valid(item)) out[key] = item;
  return out;
};

const isAnswer = (value: unknown): value is PressureAnswer =>
  isObject(value) && typeof value.rule === 'string' && typeof value.action === 'string';
const isText = (value: unknown): value is string => typeof value === 'string';

/** The manifesto as plain text: for comparing with the earlier editor's draft. */
const readable = (doc: ManifestoDoc) =>
  [
    ...SECTIONS.slice(0, 3).map((s) => doc[s.id].trim()),
    ...filledRules(doc).map((r, i) => `${i + 1}. ${r.text.trim()}`),
    ...SECTIONS.slice(3).map((s) => doc[s.id].trim()),
  ]
    .filter(Boolean)
    .join('\n');

const sameDoc = (a: ManifestoDoc | null, b: ManifestoDoc) =>
  a !== null && JSON.stringify(a) === JSON.stringify(b);

const ruleLabel = (doc: ManifestoDoc, id: string) => {
  const index = filledRules(doc).findIndex((r) => r.id === id);
  return index < 0 ? null : `Rule ${index + 1}`;
};

/** The saved summary the Guide and the Scorer read. */
const summary = (
  doc: ManifestoDoc,
  notes: readonly MarginNote[],
  prompts: readonly { id: string; text: string; week: number }[],
  reflections: Record<string, string>,
  cases: typeof PRESSURE_CASES,
  pressure: Record<string, PressureAnswer>,
  versions: readonly Version[],
) => {
  const rules = filledRules(doc);
  const answered = cases.filter((c) => pressure[c.id]?.rule);
  const kinds = [...new Set(notes.map((n) => n.kind))];
  return [
    'HOW I’LL WORK WITH AI',
    ...SECTIONS.slice(0, 3).map((s) => `${s.title}: ${doc[s.id].trim() || '(empty)'}`),
    `${RULES_TITLE}:`,
    ...rules.map(
      (r, i) =>
        `${i + 1}. ${r.text.trim()}${r.check.trim() ? ` (how I’ll know: ${r.check.trim()})` : ' (no check)'}`,
    ),
    ...SECTIONS.slice(3).map((s) => `${s.title}: ${doc[s.id].trim() || '(empty)'}`),
    `Words: ${wordCount(docText(doc))} (guide ${WORD_GUIDE}).`,
    `Reviewer notes still open: ${notes.length}${kinds.length ? ` (${kinds.join(', ')})` : ''}.`,
    `Essentials covered: ${coveredTopics(doc).join(', ') || 'none'}.`,
    `Reflections (${prompts.filter((p) => reflections[p.id]?.trim()).length} of ${prompts.length} open prompts answered):`,
    ...prompts
      .filter((p) => reflections[p.id]?.trim())
      .map((p) => `- [Week ${p.week}] ${p.text} → ${reflections[p.id]!.trim()}`),
    `Pressure test (${answered.length} of ${cases.length} situations answered; ${answered.filter((c) => pressure[c.id]!.rule === 'none').length} gaps found):`,
    ...answered.map((c) => {
      const answer = pressure[c.id]!;
      const rule = rules.find((r) => r.id === answer.rule);
      const by =
        answer.rule === 'none'
          ? 'GAP: no rule covers it'
          : rule
            ? `covered by rule ${rules.indexOf(rule) + 1} “${rule.text.trim()}”`
            : 'covered by a rule since removed';
      return `- ${c.situation} → ${by}${answer.action.trim() ? ` · I’d do: ${answer.action.trim()}` : ''}`;
    }),
    `Versions saved: ${versions.length}.`,
    ...versions.map((v, index) => {
      const before = index > 0 ? versions[index - 1]!.doc : null;
      const changes = v.doc && before ? diffRules(before.rules, v.doc.rules) : [];
      const count = (kind: string) => changes.filter((c) => c.kind === kind).length;
      return `- Week ${v.week}${v.savedAt ? ` (${v.savedAt})` : ''}: ${v.note.trim() || 'no note'}${before && v.doc ? ` · rules +${count('added')} ~${count('changed')} -${count('removed')}` : ''}`;
    }),
  ].join('\n');
};

const Notes = ({ notes, label }: { notes: readonly MarginNote[]; label: string }) => (
  <aside className="mf-margin" aria-label={label}>
    {notes.map((note, index) => (
      <p key={index} className={`mf-note ${note.kind}`}>
        {note.text}
      </p>
    ))}
  </aside>
);

const rows = (text: string, min = 2) =>
  Math.min(8, Math.max(min, text.split('\n').length, Math.ceil(text.length / 64)));

/**
 * Manifesto Editor, a studio: the learner's own “How I’ll work with AI”, in the six parts the
 * lesson sets out. A reviewer's margin notes flag vague, copied and generic lines and missing
 * essentials as they type. A pressure test puts real moments to the rules: does one cover it,
 * or is there a gap? Prompts and situations open week by week, and saved versions show how the
 * manifesto changes over the course.
 */
export const ManifestoEditor = ({
  session,
  onChangeField,
}: {
  session: Session;
  onChangeField: (field: string, value: string) => void;
}) => {
  const reached = useCourseReached();
  const units = COURSE_UNITS.filter((u) => u.unit === 1 || reached({ week: u.week, day: 1 }));
  const open = new Set(units.map((u) => u.unit));
  const week = Math.max(...units.map((u) => u.week));
  const weekOf = (unit: number) => COURSE_UNITS.find((u) => u.unit === unit)?.week ?? 1;
  const prompts = WEEK_PROMPTS.filter((p) => open.has(p.unit)).map((p) => ({
    ...p,
    week: weekOf(p.unit),
  }));
  const cases = PRESSURE_CASES.filter((c) => open.has(c.unit));
  const lockedUnits = COURSE_UNITS.length - units.length;

  const doc = useMemo(() => readDoc(session), [session]);
  const versions = useMemo(() => readVersions(session), [session]);
  const reflections = useMemo(
    () => readRecord(session?.reflections, isText),
    [session?.reflections],
  );
  const pressure = useMemo(() => readRecord(session?.pressure, isAnswer), [session?.pressure]);
  const notes = useMemo(() => lintManifesto(doc), [doc]);

  const [tab, setTab] = useState<'write' | 'pressure' | 'versions'>('write');
  const [focusRule, setFocusRule] = useState<string | null>(null);
  const [versionNote, setVersionNote] = useState('');
  const [compareId, setCompareId] = useState<string | null>(null);

  const save = (next: {
    doc?: ManifestoDoc;
    versions?: Version[];
    reflections?: Record<string, string>;
    pressure?: Record<string, PressureAnswer>;
  }) => {
    const d = next.doc ?? doc;
    const v = next.versions ?? versions;
    const r = next.reflections ?? reflections;
    const p = next.pressure ?? pressure;
    if (next.doc) onChangeField('doc', JSON.stringify(d));
    if (next.reflections) onChangeField('reflections', JSON.stringify(r));
    if (next.pressure) onChangeField('pressure', JSON.stringify(p));
    // The earlier editor's draft moves into the versions on the first save.
    if (next.versions || session?.[LEGACY_FIELD]) {
      onChangeField('versions', JSON.stringify(v));
      if (session?.[LEGACY_FIELD]) onChangeField(LEGACY_FIELD, '');
    }
    onChangeField('result', summary(d, lintManifesto(d), prompts, r, cases, p, v));
  };

  const setSection = (id: SectionId, value: string) =>
    save({ doc: { ...doc, [id]: value.slice(0, MAX_TEXT) } });
  const setRule = (id: string, change: Partial<Rule>) =>
    save({ doc: { ...doc, rules: doc.rules.map((r) => (r.id === id ? { ...r, ...change } : r)) } });
  const addRule = () => {
    const next = Math.max(0, ...doc.rules.map((r) => Number(r.id.slice(1)) || 0)) + 1;
    const id = `r${next}`;
    save({ doc: { ...doc, rules: [...doc.rules, { id, text: '', check: '' }] } });
    setFocusRule(id);
    return id;
  };
  const removeRule = (id: string) =>
    save({ doc: { ...doc, rules: doc.rules.filter((r) => r.id !== id) } });

  const words = wordCount(docText(doc));
  const lastDoc = [...versions].reverse().find((v) => v.doc)?.doc ?? null;
  const unchanged = sameDoc(lastDoc, doc) || !docText(doc).trim();
  const saveVersion = () => {
    const version: Version = {
      id: `v${Date.now()}`,
      week,
      savedAt: new Date().toISOString().slice(0, 10),
      note: versionNote.trim(),
      doc,
      text: '',
    };
    save({ versions: [...versions, version].slice(-MAX_VERSIONS) });
    setVersionNote('');
  };
  const compared = versions.find((v) => v.id === compareId) ?? null;
  const held = cases.filter((c) => pressure[c.id]?.rule && pressure[c.id]!.rule !== 'none').length;
  const gaps = cases.filter((c) => pressure[c.id]?.rule === 'none').length;

  // This week's prompts stay open; earlier weeks fold away below them.
  const latestUnit = Math.max(...units.map((u) => u.unit));
  const current = prompts.filter((p) => p.unit === latestUnit);
  const earlier = prompts.filter((p) => p.unit !== latestUnit).reverse();
  const promptField = (prompt: (typeof prompts)[number], first: boolean) => (
    <label key={prompt.id} className="mf-prompt">
      <span className="sm mu">Week {prompt.week}</span>
      <span className="mf-prompt-text">
        {prompt.text}
        {first && versions.length > 0 ? ` ${CHANGED_MIND}` : ''}
      </span>
      <textarea
        className="in"
        rows={rows(reflections[prompt.id] ?? '')}
        maxLength={1200}
        value={reflections[prompt.id] ?? ''}
        onChange={(event) =>
          save({ reflections: { ...reflections, [prompt.id]: event.target.value } })
        }
      />
    </label>
  );

  const section = (id: SectionId) => {
    const info = SECTIONS.find((s) => s.id === id)!;
    const value = doc[id];
    return (
      <div className="mf-row" key={id}>
        <label className="mf-field">
          <span className="mf-title">{info.title}</span>
          <span className="sm mu">{info.hint}</span>
          <textarea
            className="in"
            rows={rows(value, id === 'promise' ? 1 : 2)}
            maxLength={MAX_TEXT}
            value={value}
            onChange={(event) => setSection(id, event.target.value)}
          />
        </label>
        <Notes notes={notesFor(notes, id)} label={`Notes on ${info.title}`} />
      </div>
    );
  };

  return (
    <section className="pn mf" aria-label="Manifesto Editor">
      <div className="ph">
        <span>Manifesto Editor · How I’ll work with AI</span>
        <span className={`tag${words > WORD_GUIDE * 1.3 ? ' ac' : ''}`}>
          {words} / {WORD_GUIDE} words
        </span>
        <span className={`tag${notes.length ? ' ac' : ' ok'}`}>
          {notes.length
            ? `${notes.length} reviewer note${notes.length === 1 ? '' : 's'}`
            : 'No notes'}
        </span>
      </div>
      <div className="mf-tabs" role="tablist" aria-label="Manifesto Editor views">
        {(
          [
            ['write', 'Write'],
            ['pressure', `Pressure test (${held + gaps}/${cases.length})`],
            ['versions', `Versions (${versions.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`mf-tab${tab === id ? ' on' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="pb mf-body">
        {tab === 'write' && (
          <>
            {section('role')}
            {section('delegate')}
            {section('keep')}
            <div className="mf-row">
              <div className="mf-field">
                <span className="mf-title">{RULES_TITLE}</span>
                <span className="sm mu">{RULES_HINT}</span>
              </div>
              <Notes notes={notesFor(notes, 'rules')} label="Notes on My rules" />
            </div>
            {doc.rules.map((rule, index) => (
              <div className="mf-row mf-rule-row" key={rule.id}>
                <div className="mf-rule">
                  <span className="mf-num">{index + 1}</span>
                  <input
                    className="in"
                    aria-label={`Rule ${index + 1}`}
                    placeholder="When …, I …"
                    maxLength={400}
                    value={rule.text}
                    ref={(element) => {
                      if (element && focusRule === rule.id) {
                        element.focus();
                        setFocusRule(null);
                      }
                    }}
                    onChange={(event) => setRule(rule.id, { text: event.target.value })}
                  />
                  <button
                    type="button"
                    className="bt sm mf-remove"
                    aria-label={`Remove rule ${index + 1}`}
                    onClick={() => removeRule(rule.id)}
                  >
                    ×
                  </button>
                  <input
                    className="in mf-check"
                    aria-label={`How I’ll know I kept rule ${index + 1}`}
                    placeholder="How I’ll know I kept it"
                    maxLength={300}
                    value={rule.check}
                    onChange={(event) => setRule(rule.id, { check: event.target.value })}
                  />
                </div>
                <Notes
                  notes={notesFor(notes, `rule:${rule.id}`)}
                  label={`Notes on rule ${index + 1}`}
                />
              </div>
            ))}
            <div>
              <button type="button" className="bt sm" onClick={addRule}>
                + Add a rule
              </button>
            </div>
            {section('wrong')}
            {section('promise')}
            {notesFor(notes, 'doc').length > 0 && (
              <div className="mf-whole">
                <p className="lbl">On the whole manifesto</p>
                <Notes notes={notesFor(notes, 'doc')} label="Notes on the whole manifesto" />
              </div>
            )}
          </>
        )}

        {tab === 'pressure' && (
          <div className="mf-pressure">
            <p className="mu sm">
              A rule earns its place when a hard moment comes. For each one, pick the rule that
              tells you what to do, or admit there is none and write one.
              <b>
                {' '}
                {held} held · {gaps} gap{gaps === 1 ? '' : 's'}
              </b>
            </p>
            {cases.map((item) => {
              const answer = pressure[item.id] ?? { rule: '', action: '' };
              const setAnswer = (change: Partial<PressureAnswer>) =>
                save({ pressure: { ...pressure, [item.id]: { ...answer, ...change } } });
              const label =
                answer.rule && answer.rule !== 'none' ? ruleLabel(doc, answer.rule) : null;
              return (
                <article key={item.id} className={`mf-case${answer.rule === 'none' ? ' gap' : ''}`}>
                  <p className="mf-situation">{item.situation}</p>
                  <select
                    className="in"
                    aria-label="Which of your rules covers this?"
                    value={answer.rule && (answer.rule === 'none' || label) ? answer.rule : ''}
                    onChange={(event) => setAnswer({ rule: event.target.value })}
                  >
                    <option value="">Which of your rules covers this?</option>
                    {filledRules(doc).map((rule, index) => (
                      <option key={rule.id} value={rule.id}>
                        Rule {index + 1}: {rule.text.trim().slice(0, 70)}
                      </option>
                    ))}
                    <option value="none">None of my rules covers this</option>
                  </select>
                  <textarea
                    className="in"
                    rows={2}
                    aria-label="What exactly would you do?"
                    placeholder="What exactly would you do, step by step?"
                    maxLength={600}
                    value={answer.action}
                    onChange={(event) => setAnswer({ action: event.target.value })}
                  />
                  {answer.rule === 'none' && (
                    <div className="mf-gap">
                      <span className="tag ac">Gap found</span>
                      <button
                        type="button"
                        className="bt sm"
                        onClick={() => {
                          addRule();
                          setTab('write');
                        }}
                      >
                        Add a rule for this
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
            {lockedUnits > 0 && (
              <p className="sm mu">More situations open as you move through the course.</p>
            )}
          </div>
        )}

        {tab === 'versions' && (
          <div className="mf-versions">
            <div className="mf-save">
              <input
                className="in"
                aria-label="What changed, and why?"
                placeholder="What changed, and why?"
                maxLength={300}
                value={versionNote}
                onChange={(event) => setVersionNote(event.target.value)}
              />
              <button type="button" className="bt pr" disabled={unchanged} onClick={saveVersion}>
                Save as the Week {week} version
              </button>
            </div>
            {unchanged && (
              <p className="sm mu">
                {docText(doc).trim()
                  ? 'Nothing has changed since your last saved version.'
                  : 'Write your manifesto first, then save it as a version.'}
              </p>
            )}
            <ol className="mf-version-list">
              {[...versions].reverse().map((version) => (
                <li key={version.id}>
                  <button
                    type="button"
                    className={`mf-version${compareId === version.id ? ' on' : ''}`}
                    aria-pressed={compareId === version.id}
                    onClick={() => setCompareId(compareId === version.id ? null : version.id)}
                  >
                    <b>Week {version.week}</b>
                    {version.savedAt && <span className="mu sm"> · {version.savedAt}</span>}
                    <span className="sm"> {version.note || 'No note'}</span>
                  </button>
                </li>
              ))}
            </ol>
            {compared && <Compare version={compared} doc={doc} />}
          </div>
        )}
      </div>

      <LabSide>
        <section className="pn mf-prompts" aria-label="This week’s prompts">
          <div className="ph">
            <span>Prompts</span>
            <span className="tag">Week {week}</span>
          </div>
          <div className="pb">
            {current.map((prompt, index) => promptField(prompt, index === 0))}
            {earlier.length > 0 && (
              <details className="mf-earlier">
                <summary className="sm">Earlier weeks ({earlier.length})</summary>
                {earlier.map((prompt) => promptField(prompt, false))}
              </details>
            )}
            {lockedUnits > 0 && (
              <p className="sm mu">
                {lockedUnits} more prompt{lockedUnits === 1 ? '' : 's'} open as you move through the
                course. Come back each week.
              </p>
            )}
          </div>
        </section>
      </LabSide>
    </section>
  );
};

const Diff = ({ before, after }: { before: string; after: string }) => (
  <p className="mf-diff">
    {diffWords(before, after).map((part, index) =>
      part.kind === 'same' ? (
        <span key={index}>{part.text}</span>
      ) : part.kind === 'added' ? (
        <ins key={index}>{part.text}</ins>
      ) : (
        <del key={index}>{part.text}</del>
      ),
    )}
  </p>
);

/** Then and now: what the learner changed since a saved version. */
const Compare = ({ version, doc }: { version: Version; doc: ManifestoDoc }) => {
  if (!version.doc)
    return (
      <div className="mf-compare" aria-label="Then and now">
        <p className="lbl">Your earlier draft → now</p>
        <Diff before={version.text} after={readable(doc)} />
      </div>
    );
  const then = version.doc;
  const changes = diffRules(then.rules, doc.rules);
  return (
    <div className="mf-compare" aria-label="Then and now">
      <p className="lbl">Week {version.week} → now</p>
      {SECTIONS.filter((s) => then[s.id].trim() || doc[s.id].trim()).map((s) => (
        <div key={s.id}>
          <span className="mf-title">{s.title}</span>
          {then[s.id].trim() === doc[s.id].trim() ? (
            <p className="mf-diff mu">Unchanged.</p>
          ) : (
            <Diff before={then[s.id]} after={doc[s.id]} />
          )}
        </div>
      ))}
      <span className="mf-title">{RULES_TITLE}</span>
      <ul className="mf-rule-changes">
        {changes.map((change, index) => (
          <li key={index} className={change.kind}>
            <span className="tag">{change.kind}</span>
            {change.kind === 'changed' ? (
              <Diff before={change.before!.text} after={change.after!.text} />
            ) : (
              <span>{(change.after ?? change.before)!.text}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
