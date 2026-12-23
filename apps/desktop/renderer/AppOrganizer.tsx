import { useEffect, useMemo, useRef, useState } from 'react';
import {
  HOMES,
  ORGANIZER_CASES,
  SETTINGS_GROUPS,
  questionsOf,
  type OrganizerCase,
  type OrganizerField,
  type OrganizerQuestion,
} from './app-organizer-cases.js';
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

type Answers = Readonly<Record<OrganizerField, Choices>>;

const chosen = (answers: Answers, { field, id }: OrganizerQuestion) => answers[field][id];
const isRight = (answers: Answers, q: OrganizerQuestion) => chosen(answers, q) === q.right;

const PARTS: readonly {
  readonly title: string;
  readonly field: OrganizerField;
}[] = [
  { title: 'Main navigation', field: 'nav' },
  { title: 'Features', field: 'homes' },
  { title: 'Settings', field: 'groups' },
  { title: 'Labels and order', field: 'labels' },
  { title: 'Late request', field: 'steps' },
];

/** What a question is about: the feature, or the question itself. */
const subject = ({ field, quote, ask }: OrganizerQuestion) =>
  field === 'homes' || field === 'groups' ? quote : ask;

/** The saved summary the Guide and the Scorer read. */
const summary = (item: OrganizerCase, answers: Answers, reply: string, twisted: boolean) => {
  const questions = questionsOf(item);
  return [
    `App: ${item.app} ${item.people}`,
    ...PARTS.filter(({ field }) => field !== 'steps' || twisted).flatMap(({ title, field }) => [
      `${title}:`,
      ...(field === 'steps' ? [`Message from ${item.message.from}: ${item.message.text}`] : []),
      ...questions
        .filter((q) => q.field === field)
        .map((q) => {
          const text = q.options[chosen(answers, q) ?? -1];
          return `- ${subject(q)} → ${text ? `${text} (${isRight(answers, q) ? 'right' : 'wrong'})` : 'not answered'}`;
        }),
    ]),
    twisted
      ? `Written answer to ${item.writeTo}: ${reply.trim() || 'not written yet'}`
      : 'The late request: not arrived yet.',
  ].join('\n');
};

/**
 * App Organizer, a case file: a fictional app whose features all sit on one screen. The learner
 * chooses the main navigation, gives each feature one home, sorts the settings into groups and
 * repairs labels and order. Then a late request lands (the twist): they place it and explain why.
 */
export const AppOrganizer = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(ORGANIZER_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const answers: Answers = useMemo(
    () => ({
      nav: readChoices(session?.nav),
      homes: readChoices(session?.homes),
      groups: readChoices(session?.groups),
      labels: readChoices(session?.labels),
      steps: readChoices(session?.steps),
    }),
    [session?.nav, session?.homes, session?.groups, session?.labels, session?.steps],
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
    <section
      className="pn gate checks pull flaws privacy lab-fill"
      id="phase-six-organizer"
      aria-label="App Organizer"
    >
      <div className="ph">
        <span>App Organizer · {item.title.split(':')[0]}</span>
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
                    {question.reasons.length > 1 &&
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
              <label className="gate-ask" htmlFor="organizer-reply">
                Write to {item.writeTo}
              </label>
              <p className="mu">
                Say where the feature goes and why: how often it is used, what it acts on, and what
                happens by mistake.
              </p>
              <textarea
                id="organizer-reply"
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

const nextLabel = (now: OrganizerQuestion, next: OrganizerQuestion | undefined) => {
  if (!next) return 'Write the answer';
  if (next.field === now.field) return 'Next question';
  return {
    nav: 'Next question',
    homes: 'Sort the features',
    groups: 'Sort the settings',
    labels: 'Check labels and order',
    steps: 'Read the late request',
  }[next.field];
};

/** The left side: the case file, which turns into the app map as the learner sorts. */
const CaseFile = ({
  item,
  questions,
  answers,
  at,
  closed,
  twisted,
}: {
  item: OrganizerCase;
  questions: readonly OrganizerQuestion[];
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

  /** One line of the map: its text, and the right answer with a mark once it is decided. */
  const entry = (q: OrganizerQuestion, text: string, use?: string, result?: string) => {
    const known = chosen(answers, q) !== undefined;
    return (
      <div
        key={q.id}
        className={`gate-turn check-finding${q === current ? ' on' : ''}`}
        aria-current={q === current ? 'step' : undefined}
      >
        <p className={`gate-line${use ? ' cmd' : ''}`}>
          {text} {known && <span className="privacy-mark">{isRight(answers, q) ? '✓' : '✗'}</span>}
        </p>
        {use && <p className="gate-line mu">{use}</p>}
        {known && <p className="gate-line privacy-new">→ {result ?? q.options[q.right]}</p>}
      </div>
    );
  };
  /** A part is open once its first question has been reached. */
  const part = (field: OrganizerField) => {
    const list = questions.filter((q) => q.field === field);
    return closed || at < 0 || at >= questions.indexOf(list[0]!) ? list : [];
  };
  const settings = part('groups');
  const labels = part('labels');

  return (
    <div ref={box} className="gate-term" aria-label="The case file">
      <p className="gate-line">
        <span className="gate-who">app</span> {item.app}
      </p>
      <p className="gate-line">
        <span className="gate-who">used by</span> {item.people}
      </p>
      <p className="gate-line privacy-part">Main navigation</p>
      {part('nav').map((q) => entry(q, q.ask))}
      <p className="gate-line privacy-part">Features, all on one screen today</p>
      {questions
        .filter((q) => q.field === 'homes')
        .map((q) => {
          const { name, use, home } = item.features.find(({ id }) => id === q.id)!;
          return entry(q, name, use, HOMES[home]);
        })}
      {settings.length > 0 && (
        <>
          <p className="gate-line privacy-part">Settings</p>
          {settings.map((q) => entry(q, q.quote, undefined, SETTINGS_GROUPS[q.right]))}
        </>
      )}
      {labels.length > 0 && (
        <>
          <p className="gate-line privacy-part">Labels and order</p>
          {labels.map((q) => entry(q, q.ask))}
        </>
      )}
      {twisted && part('steps').length > 0 && (
        <>
          <p className="gate-line privacy-part">Late request</p>
          <div className={`gate-turn check-finding${closed ? '' : ' on'}`}>
            <p className="gate-line mu">From: {item.message.from}</p>
            <p className="gate-line">{item.message.text}</p>
          </div>
        </>
      )}
    </div>
  );
};

const Debrief = ({
  item,
  questions,
  answers,
}: {
  item: OrganizerCase;
  questions: readonly OrganizerQuestion[];
  answers: Answers;
}) => (
  <div className="gate-debrief" role="status">
    <span className="lbl">Case closed · debrief</span>
    <p>
      {questions.filter((q) => isRight(answers, q)).length} of {questions.length} decisions were
      right.
    </p>
    {PARTS.map(({ title, field }) => (
      <div key={title} className="privacy-debrief">
        <span className="lbl">{title}</span>
        <ul>
          {questions
            .filter((q) => q.field === field)
            .map((q) => {
              const hit = isRight(answers, q);
              const name = item.features.find(({ id }) => id === q.id)?.name ?? q.ask;
              return (
                <li key={q.id} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {name}
                  </strong>{' '}
                  → {q.options[q.right]}
                  {/[.!?]$/.test(q.options[q.right]!) ? ' ' : '. '}
                  {q.reasons[q.right] ?? q.reasons[0]}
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
      Other maps can work too, when their reasons hold. Start a new case from the bar above.
    </p>
  </div>
);
