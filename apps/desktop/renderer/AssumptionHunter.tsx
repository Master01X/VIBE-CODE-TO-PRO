import { useMemo, useState } from 'react';
import { ASSUMPTION_CASES, type HuntCase, type HuntPart } from './assumption-cases.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog } from './lab-engine.js';
import './assumption-hunter.css';

interface Flag {
  readonly id: string;
  readonly text: string;
  readonly question: string;
}

interface Extra {
  readonly text: string;
  readonly question: string;
}

const parse = <T,>(raw: string | undefined, valid: (value: unknown) => boolean): T[] => {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) && value.every(valid) ? (value as T[]) : [];
  } catch {
    return [];
  }
};

const isPair = (item: unknown) =>
  typeof item === 'object' &&
  item !== null &&
  typeof (item as Extra).text === 'string' &&
  typeof (item as Extra).question === 'string';

/** Fields the old checklist version of this tool saved. */
const LEGACY_FIELDS = ['selected', 'custom', 'draft'] as const;

const textOf = (part: HuntPart) => (typeof part === 'string' ? part : part.text);
const planted = (part: HuntPart) => (typeof part === 'string' ? null : part);
/** Parts worth judging: any with words in them (punctuation and spaces are not clickable). */
const judgeable = (part: HuntPart) => /[a-z]{3}/i.test(textOf(part));

const partsOf = (item: HuntCase, twisted: boolean) => [
  ...item.reply.map((part, index) => ({ id: `r${index}`, part, late: false })),
  ...(twisted ? item.followUp.map((part, index) => ({ id: `f${index}`, part, late: true })) : []),
];

/** The saved summary the Guide and the Scorer read. */
const summary = (
  item: HuntCase,
  flags: readonly Flag[],
  extras: readonly Extra[],
  rewrite: string,
) =>
  [
    `Request: "${item.request}"`,
    'Flagged in the AI reply:',
    ...(flags.length
      ? flags.map(
          (flag) => `- "${flag.text.trim()}" → question: ${flag.question.trim() || '(none yet)'}`,
        )
      : ['- nothing yet']),
    'Assumed without saying (not in the text):',
    ...(extras.length
      ? extras.map((extra) => `- ${extra.text} → question: ${extra.question}`)
      : ['- none']),
    `Rewritten request: ${rewrite.trim() || '(not written)'}`,
  ].join('\n');

/**
 * Assumption Hunter, a case file: the AI's reply is the evidence. The learner clicks every part
 * that is a silent choice (every part is clickable, so the tool never tells which ones are),
 * writes the question they should have asked, adds what the AI assumed without saying, and
 * rewrites the request; the rewrite shows how many guesses the AI would still have to make.
 * Once they flag a second part the AI sends a follow-up (the twist). After the verdict the case
 * closes and a debrief shows what was found, what was missed and why each one matters.
 */
export const AssumptionHunter = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(ASSUMPTION_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const flags = useMemo(
    () =>
      parse<Flag>(
        session?.flags,
        (value) => isPair(value) && typeof (value as Flag).id === 'string',
      ),
    [session?.flags],
  );
  const extras = useMemo(() => parse<Extra>(session?.extras, isPair), [session?.extras]);
  const rewrite = session?.rewrite ?? '';
  const closed = caseClosed(readCaseLog(session), item.id);
  const [extraDraft, setExtraDraft] = useState('');
  const parts = partsOf(item, twisted);
  const plants = parts.filter(({ part }) => planted(part));

  const save = (next: { flags?: Flag[]; extras?: Extra[]; rewrite?: string }) => {
    const nextFlags = next.flags ?? flags;
    const nextExtras = next.extras ?? extras;
    const nextRewrite = next.rewrite ?? rewrite;
    if (next.flags) onChangeField('flags', JSON.stringify(nextFlags));
    if (next.extras) onChangeField('extras', JSON.stringify(nextExtras));
    if (next.rewrite !== undefined) onChangeField('rewrite', nextRewrite);
    onChangeField('result', summary(item, nextFlags, nextExtras, nextRewrite));
    // The checklist version's fields are not this tool's work: drop them so they are not scored.
    for (const field of LEGACY_FIELDS) if (session?.[field]) onChangeField(field, '');
    // The twist lands once the learner is under way.
    if (!twisted && nextFlags.length >= 2) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const toggle = (id: string, text: string) => {
    if (closed) return;
    save({
      flags: flags.some((flag) => flag.id === id)
        ? flags.filter((flag) => flag.id !== id)
        : [...flags, { id, text: text.trim(), question: '' }],
    });
  };

  // How many of the reply's silent choices the rewritten request settles up front.
  const settled = plants.filter(({ part }) => {
    const words = planted(part)!.words;
    const lower = rewrite.toLowerCase();
    return words.some((word) => lower.includes(word));
  }).length;
  const guesses = plants.length - settled;

  const flagged = new Set(flags.map((flag) => flag.id));

  const evidence = (late: boolean) =>
    parts
      .filter((entry) => entry.late === late)
      .map(({ id, part }) => {
        const text = textOf(part);
        if (!judgeable(part)) return <span key={id}>{text}</span>;
        const isFlag = flagged.has(id);
        const reveal = closed
          ? planted(part)
            ? isFlag
              ? ' hit'
              : ' miss'
            : isFlag
              ? ' wrong'
              : ''
          : '';
        // An inline span, not a <button>: a button cannot wrap mid-phrase, and the reply has to
        // read like the prose it is. It keeps a button's role, focus, keys and pressed state.
        const press = () => toggle(id, text);
        return (
          <span
            key={id}
            role="button"
            tabIndex={closed ? -1 : 0}
            className={`hunt-part${isFlag ? ' flagged' : ''}${reveal}${item.code ? ' line' : ''}`}
            aria-pressed={isFlag}
            aria-disabled={closed || undefined}
            onClick={press}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              press();
            }}
          >
            {text}
          </span>
        );
      });

  return (
    <section className="pn hunt lab-fill" aria-label="Assumption Hunter">
      <div className="ph">
        <span>Assumption Hunter</span>
        <span className="tag">{flags.length + extras.length} findings</span>
      </div>
      <div className="hunt-body">
        <div className="hunt-evidence" aria-label="Evidence">
          <span className="lbl">
            Evidence · click a phrase to flag a choice the AI made on its own
          </span>
          <div className="hunt-msg you">
            <span className="hunt-who">You</span>
            <p>{item.request}</p>
          </div>
          <div className={`hunt-msg ai${item.code ? ' code' : ''}`}>
            <span className="hunt-who">AI</span>
            <div className="hunt-text">{evidence(false)}</div>
          </div>
          {twisted && (
            <div className={`hunt-msg ai late${item.code ? ' code' : ''}`}>
              <span className="hunt-who">AI · follow-up</span>
              <div className="hunt-text">{evidence(true)}</div>
            </div>
          )}
        </div>

        <div className="hunt-file" aria-label="Your findings">
          {closed ? (
            <div className="hunt-debrief" role="status">
              <span className="lbl">Case closed · debrief</span>
              <p>
                You found {plants.filter(({ id }) => flagged.has(id)).length} of {plants.length}{' '}
                silent choices
                {flags.some(({ id }) => !plants.some((p) => p.id === id))
                  ? `, and flagged ${flags.filter(({ id }) => !plants.some((p) => p.id === id)).length} part(s) that were not choices`
                  : ''}
                .
              </p>
              <ul>
                {plants.map(({ id, part }) => {
                  const p = planted(part)!;
                  return (
                    <li key={id} className={flagged.has(id) ? 'hit' : 'miss'}>
                      <strong>
                        {flagged.has(id) ? '✓' : '✗'} {p.topic}
                      </strong>{' '}
                      “{p.text.trim()}”: {p.why}
                    </li>
                  );
                })}
              </ul>
              <p className="sm mu">
                Start a new case from the bar above. Every case is different, and a pass opens the
                next level.
              </p>
            </div>
          ) : (
            <>
              <span className="lbl">Findings · for each, the question you should have asked</span>
              {flags.length === 0 && (
                <p className="sm mu">Nothing flagged yet. Click parts of the AI’s reply.</p>
              )}
              <ol className="hunt-findings">
                {flags.map((flag, index) => (
                  <li key={flag.id}>
                    <span className="hunt-quote">“{flag.text}”</span>
                    <input
                      className="in"
                      value={flag.question}
                      maxLength={300}
                      aria-label={`Question for finding ${index + 1}`}
                      placeholder="What should you have asked first?"
                      onChange={(event) =>
                        save({
                          flags: flags.map((old) =>
                            old.id === flag.id
                              ? { ...old, question: event.currentTarget.value }
                              : old,
                          ),
                        })
                      }
                    />
                  </li>
                ))}
              </ol>
              <form
                className="hunt-extra"
                onSubmit={(event) => {
                  event.preventDefault();
                  const text = extraDraft.trim();
                  if (!text) return;
                  save({ extras: [...extras, { text, question: '' }] });
                  setExtraDraft('');
                }}
              >
                <span className="lbl">Assumed without saying</span>
                <span className="sm mu">Things the reply relies on but never states.</span>
                {extras.map((extra, index) => (
                  <div className="hunt-extra-row" key={index}>
                    <span className="hunt-quote">{extra.text}</span>
                    <input
                      className="in"
                      value={extra.question}
                      maxLength={300}
                      aria-label={`Question for unstated assumption ${index + 1}`}
                      placeholder="What should you have asked?"
                      onChange={(event) =>
                        save({
                          extras: extras.map((old, at) =>
                            at === index ? { ...old, question: event.currentTarget.value } : old,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      className="bt sm"
                      aria-label={`Remove unstated assumption ${index + 1}`}
                      onClick={() => save({ extras: extras.filter((_, at) => at !== index) })}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="hunt-extra-add">
                  <input
                    className="in"
                    value={extraDraft}
                    maxLength={200}
                    aria-label="Add an unstated assumption"
                    placeholder="For example: it assumed one person uses the app"
                    onChange={(event) => setExtraDraft(event.currentTarget.value)}
                  />
                  <button className="bt sm" type="submit" disabled={!extraDraft.trim()}>
                    Add
                  </button>
                </div>
              </form>
              <label className="hunt-rewrite">
                <span className="lbl">Rewrite the request</span>
                <span className="sm mu">
                  Settle the choices up front so the AI has nothing to guess.
                </span>
                <textarea
                  className="in"
                  rows={3}
                  maxLength={1_200}
                  value={rewrite}
                  aria-label="Rewritten request"
                  onChange={(event) => save({ rewrite: event.currentTarget.value })}
                />
              </label>
              <p
                className={`hunt-meter${guesses === 0 && rewrite.trim() ? ' ok' : ''}`}
                role="status"
              >
                {rewrite.trim()
                  ? guesses === 0
                    ? 'If you sent this, the AI would have nothing left to guess.'
                    : `If you sent this, the AI would still guess about ${guesses} thing${guesses === 1 ? '' : 's'} it chose here.`
                  : 'Write a better request to see how many guesses it removes.'}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
