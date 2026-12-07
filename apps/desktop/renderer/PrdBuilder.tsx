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
import './prd-builder.css';

const ITEM_CHARS = 400;
const TEXT_CHARS = 1_500;

const MARK: Record<PrdCheckState, string> = { ok: '✓', warn: '!', todo: '○' };
const STATE_TEXT: Record<PrdCheckState, string> = {
  ok: 'met',
  warn: 'needs work',
  todo: 'to do',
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

  return (
    <section className="pn prd-builder lab-fill" aria-label="One-page PRD Builder">
      <div className="ph">
        <span>One-page PRD Builder</span>
        <WordMeter words={words} />
      </div>
      <div className={`prd-body${slots.side ? '' : ' with-side'}`}>
        <div className="prd-desk" ref={deskRef}>
          <article className="prd-page" aria-label="PRD page">
            <header className="prd-page-head">
              <span className="lbl">One-page PRD</span>
              <h2>{projectName.trim() || 'My project'}</h2>
              {checks.find((item) => item.id === 'complete')?.state !== 'ok' && (
                <p className="sm mu">
                  Write each section in your own words. Short, specific lines; the page holds about{' '}
                  {PRD_WORD_BUDGET} words.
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
    </section>
  );
};
