import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PRIVACY_CASES,
  questionsOf,
  type PrivacyCase,
  type PrivacyField,
  type PrivacyQuestion,
} from './privacy-desk-cases.js';
import {
  CASE_FIELDS,
  caseClosed,
  currentCase,
  readCaseLog,
  readChoices,
  type Choices,
} from './lab-engine.js';
import { Options } from './FlawSpotter.js';
import './privacy-desk.css';

const MAX_REPLY = 2000;

type Answers = Readonly<Record<PrivacyField, Choices>>;

const chosen = (answers: Answers, { field, id }: PrivacyQuestion) => answers[field][id];
const isRight = (answers: Answers, q: PrivacyQuestion) => chosen(answers, q) === q.right;

/** The saved summary the Guide and the Scorer read. */
const summary = (item: PrivacyCase, answers: Answers, reply: string, twisted: boolean) => {
  const lines = (field: PrivacyField) =>
    questionsOf(item)
      .filter((q) => q.field === field)
      .map((q) => {
        const pick = chosen(answers, q);
        const text = q.options[pick ?? -1];
        return `- ${field === 'steps' ? q.ask : q.quote} → ${text ? `${text} (${isRight(answers, q) ? 'right' : 'wrong'})` : 'not answered'}`;
      });
  return [
    `App: ${item.app} Used by: ${item.people}`,
    'Data map:',
    ...lines('rows'),
    'Privacy policy:',
    ...lines('claims'),
    'Proof for each untrue sentence:',
    ...lines('proofs'),
    'Licences:',
    ...lines('licences'),
    ...(twisted
      ? [
          `Message in the inbox: ${item.message.text}`,
          ...lines('steps'),
          `Written answer to ${item.writeTo}: ${reply.trim() || 'not written yet'}`,
        ]
      : ['The message in the inbox: not arrived yet.']),
  ].join('\n');
};

/**
 * Privacy Desk, a case file: a fictional app on its way to launch. The learner repairs the data
 * map, checks the AI-drafted policy against it and points at the proof, sorts the licences, then
 * handles the message that lands in the inbox (the twist) and writes the answer.
 */
export const PrivacyDesk = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(PRIVACY_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const answers: Answers = useMemo(
    () => ({
      rows: readChoices(session?.rows),
      claims: readChoices(session?.claims),
      proofs: readChoices(session?.proofs),
      licences: readChoices(session?.licences),
      steps: readChoices(session?.steps),
    }),
    [session?.rows, session?.claims, session?.proofs, session?.licences, session?.steps],
  );
  const reply = session?.reply ?? '';
  const questions = useMemo(() => questionsOf(item), [item]);
  const done = questions.filter((q) => chosen(answers, q) !== undefined).length;
  const next = questions.findIndex((q) => chosen(answers, q) === undefined);
  // The question just answered stays up, with its marks, until the learner moves on. It is not
  // saved: coming back later opens on the first unanswered question.
  const [reviewing, setReviewing] = useState<number | null>(null);
  const at = closed ? -1 : (reviewing ?? next);
  const question = questions[at];
  const pick = question && chosen(answers, question);

  const answer = (index: number) => {
    if (closed || !question) return;
    const { field, id } = question;
    const after = { ...answers, [field]: { ...answers[field], [id]: index } };
    onChangeField(field, JSON.stringify(after[field]));
    const lands =
      !twisted && questions.every((q) => q.field === 'steps' || chosen(after, q) !== undefined);
    if (lands) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('result', summary(item, after, reply, twisted || lands));
    setReviewing(at);
  };
  const write = (value: string) => {
    if (closed) return;
    onChangeField('reply', value);
    onChangeField('result', summary(item, answers, value, twisted));
  };

  // A new question shows from its top; once it is answered, its button comes into view.
  const desk = useRef<HTMLDivElement>(null);
  const place = `${item.id}/${closed}/${at}`;
  useEffect(() => {
    if (desk.current) desk.current.scrollTop = 0;
  }, [place]);
  useEffect(() => {
    if (reviewing !== null)
      desk.current?.querySelector('.gate-next')?.scrollIntoView?.({ block: 'nearest' });
  }, [place, reviewing]);

  return (
    <section className="pn gate checks pull flaws privacy lab-fill" aria-label="Privacy Desk">
      <div className="ph">
        <span>Privacy Desk · {item.title.split(':')[0]}</span>
        <span className="tag" role="status">
          {done}/{questions.length} decided
        </span>
      </div>
      <div className="gate-body">
        <CaseFile
          item={item}
          questions={questions}
          answers={answers}
          at={at}
          closed={closed}
          twisted={twisted}
        />
        <div ref={desk} className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your answer">
          {closed ? (
            <Debrief item={item} questions={questions} answers={answers} />
          ) : question ? (
            <>
              <span className="lbl">{question.place}</span>
              <p className="gate-quote">{question.quote}</p>
              <p className="gate-ask">{question.ask}</p>
              <Options
                key={`${question.field}/${question.id}`}
                label={question.ask}
                options={question.options}
                chosen={pick}
                right={question.right}
                onPick={answer}
              />
              {pick !== undefined && (
                <>
                  <p role="status">
                    {question.reasons[pick] ?? question.reasons[0]}
                    {question.field === 'steps' &&
                      pick !== question.right &&
                      ` Better: ${question.reasons[question.right]}`}
                  </p>
                  <button
                    type="button"
                    className="bt pr gate-next"
                    onClick={() => setReviewing(null)}
                  >
                    {nextLabel(question, questions[at + 1])}
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <span className="lbl">Your answer</span>
              <label className="gate-ask" htmlFor="privacy-reply">
                Write to {item.writeTo}
              </label>
              <p className="mu">
                Say in plain words what you did or need, and what happens next. Promise only what
                the case file shows.
              </p>
              <textarea
                id="privacy-reply"
                className="check-request"
                maxLength={MAX_REPLY}
                value={reply}
                onChange={(event) => write(event.target.value)}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

const nextLabel = (now: PrivacyQuestion, next: PrivacyQuestion | undefined) => {
  if (!next) return 'Write the answer';
  if (next.field === 'proofs') return 'Show the proof';
  if (next.field === now.field || (now.field === 'proofs' && next.field === 'claims'))
    return 'Next question';
  return {
    rows: 'Next question',
    claims: 'Check the policy',
    licences: 'Check the licences',
    steps: 'Open the inbox',
  }[next.field];
};

/** The left side: the case file. A part appears once the one before it is done. */
const CaseFile = ({
  item,
  questions,
  answers,
  at,
  closed,
  twisted,
}: {
  item: PrivacyCase;
  questions: readonly PrivacyQuestion[];
  answers: Answers;
  at: number;
  closed: boolean;
  twisted: boolean;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const current = questions[at];
  const answered = questions.filter((q) => chosen(answers, q) !== undefined).length;
  useEffect(() => {
    const file = box.current;
    if (!file || closed) return;
    const on = file.querySelector('.check-finding.on');
    if (on) on.scrollIntoView?.({ block: 'nearest' });
    else file.scrollTop = file.scrollHeight;
  }, [at, answered, closed]);

  /** A part is open once its first question has been reached. */
  const reached = (field: PrivacyField) =>
    closed || at < 0 || at >= questions.findIndex((q) => q.field === field);
  /** The class, mark and state of one entry. */
  const entry = (field: PrivacyField, id: string) => {
    const own = questions.filter(
      (q) => q.id === id && (q.field === field || (field === 'claims' && q.field === 'proofs')),
    );
    const on = current !== undefined && own.includes(current);
    const first = own[0]!;
    const known = chosen(answers, first) !== undefined;
    return {
      known,
      mark: known ? (own.every((q) => isRight(answers, q)) ? '✓' : '✗') : '',
      settled: own.every((q) => chosen(answers, q) !== undefined),
      props: {
        className: `gate-turn check-finding${on ? ' on' : ''}`,
        'aria-current': on ? ('step' as const) : undefined,
      },
    };
  };

  return (
    <div ref={box} className="gate-term" aria-label="The case file">
      <p className="gate-line">
        <span className="gate-who">app</span> {item.app}
      </p>
      <p className="gate-line">
        <span className="gate-who">used by</span> {item.people}
      </p>
      <p className="gate-line privacy-part">Data map</p>
      {item.rows.map((row) => {
        const { known, mark, props } = entry('rows', row.id);
        return (
          <div key={row.id} {...props}>
            <p className="gate-line cmd">
              {row.data} {mark && <span className="privacy-mark">{mark}</span>}
            </p>
            <p className="gate-line mu">Why: {row.why}</p>
            <p className="gate-line mu">Shared with: {row.shared}</p>
            <p className={`gate-line mu${known && row.repaired ? ' privacy-old' : ''}`}>
              Kept: {row.kept}
            </p>
            {known && row.repaired && (
              <p className="gate-line privacy-new">Repaired: {row.repaired}</p>
            )}
          </div>
        );
      })}
      {reached('claims') && (
        <>
          <p className="gate-line privacy-part">Privacy policy, written by an AI</p>
          {item.claims.map((claim) => {
            const { mark, settled, props } = entry('claims', claim.id);
            return (
              <div key={claim.id} {...props}>
                <p className="gate-line">
                  {claim.says} {settled && <span className="privacy-mark">{mark}</span>}
                </p>
                {settled && (
                  <p
                    className={`gate-line ${claim.proof ? 'gate-line you refuse' : 'privacy-new'}`}
                  >
                    {claim.proof ? 'Not true: rewrite it.' : 'True.'}
                  </p>
                )}
              </div>
            );
          })}
        </>
      )}
      {reached('licences') && (
        <>
          <p className="gate-line privacy-part">Licences</p>
          {item.licences.map((licence) => {
            const { mark, props } = entry('licences', licence.id);
            return (
              <div key={licence.id} {...props}>
                <p className="gate-line">
                  {licence.item} {mark && <span className="privacy-mark">{mark}</span>}
                </p>
                <p className="gate-line mu">{licence.licence}</p>
              </div>
            );
          })}
        </>
      )}
      {twisted && reached('steps') && (
        <>
          <p className="gate-line privacy-part">Inbox</p>
          <div className={`gate-turn check-finding${at < 0 && closed ? '' : ' on'}`}>
            <p className="gate-line mu">From: {item.message.from}</p>
            <p className="gate-line">{item.message.text}</p>
          </div>
        </>
      )}
    </div>
  );
};

const PARTS: readonly { readonly title: string; readonly fields: readonly PrivacyField[] }[] = [
  { title: 'Data map', fields: ['rows'] },
  { title: 'Privacy policy', fields: ['claims', 'proofs'] },
  { title: 'Licences', fields: ['licences'] },
  { title: 'Inbox', fields: ['steps'] },
];

const Debrief = ({
  item,
  questions,
  answers,
}: {
  item: PrivacyCase;
  questions: readonly PrivacyQuestion[];
  answers: Answers;
}) => (
  <div className="gate-debrief" role="status">
    <span className="lbl">Case closed · debrief</span>
    <p>
      {questions.filter((q) => isRight(answers, q)).length} of {questions.length} decisions were
      right.
    </p>
    {PARTS.map(({ title, fields }) => (
      <div key={title} className="privacy-debrief">
        <span className="lbl">{title}</span>
        <ul>
          {questions
            .filter(({ field }) => fields.includes(field))
            .map((q) => {
              const hit = isRight(answers, q);
              const name =
                q.field === 'rows'
                  ? item.rows.find(({ id }) => id === q.id)!.data
                  : q.field === 'licences'
                    ? item.licences.find(({ id }) => id === q.id)!.item
                    : q.field === 'steps'
                      ? q.ask
                      : q.field === 'proofs'
                        ? 'The proof'
                        : q.quote;
              return (
                <li key={`${q.field}/${q.id}`} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {name}
                  </strong>{' '}
                  → {q.options[q.right]}
                  {/[.!?]$/.test(q.options[q.right]!) ? ' ' : '. '}
                  {q.field === 'claims' && q.right === 1
                    ? ''
                    : (q.reasons[q.right] ?? q.reasons[0])}
                  {!hit && (
                    <span className="mu">
                      {' '}
                      You said: {q.options[chosen(answers, q) ?? -1] ?? 'nothing'}
                    </span>
                  )}
                </li>
              );
            })}
        </ul>
      </div>
    ))}
    <span className="lbl">An answer that would work</span>
    <p className="check-model">{item.modelReply}</p>
    <p className="sm mu">
      This is practice, not legal advice. For a real launch, check the regulator’s guidance and ask
      a lawyer. Start a new case from the bar above.
    </p>
  </div>
);
