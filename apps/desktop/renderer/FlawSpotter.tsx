import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ATTACKS,
  FLAW_CASES,
  INSTRUMENTS,
  SPARE_CHECKS,
  attackLabel,
  markedLines,
  type FlawCase,
  type Instrument,
  type MarkedLine,
} from './flaw-spotter-cases.js';
import {
  CASE_FIELDS,
  caseClosed,
  currentCase,
  readCaseLog,
  readChoices,
  type Choices,
} from './lab-engine.js';
import { InlineMarkdown } from './InlineMarkdown.js';
import './agent-gatekeeper.css';
import './check-runner.css';
import './pull-request-desk.css';
import './flaw-spotter.css';

const MAX_REQUEST = 2000;
/** A line is ruled with one of these, saved by index. */
const RULINGS = ['A flaw', 'Safe'] as const;
/** A promise of the agent is answered with one of these, saved by index. */
const CALLS = ['It is safer', 'It is not safer'] as const;

/** Everything the learner has answered: line or promise id → chosen option. */
interface Work {
  /** `line:instrument` → 1 for each check used. */
  readonly checks: Choices;
  readonly rulings: Choices;
  readonly attacks: Choices;
  readonly fixes: Choices;
  readonly promises: Choices;
  readonly request: string;
}

const checkKey = (line: MarkedLine, tool: Instrument) => `${line.id}:${tool}`;
const rulingRight = (line: MarkedLine, work: Work) => work.rulings[line.id] === (line.flaw ? 0 : 1);
const attackRight = (line: MarkedLine, work: Work) =>
  ATTACKS[work.attacks[line.id] ?? -1]?.id === line.flaw?.attack;

/** A line is done once it is ruled and, if it is a flaw, its attack and fix are chosen. */
export const lineDone = (
  line: MarkedLine,
  { rulings, attacks, fixes }: Pick<Work, 'rulings' | 'attacks' | 'fixes'>,
) =>
  rulings[line.id] !== undefined &&
  (!line.flaw || (attacks[line.id] !== undefined && fixes[line.id] !== undefined));

/** The saved summary the Guide and the Scorer read. */
const summary = (item: FlawCase, work: Work, twisted: boolean) =>
  [
    `Project: ${item.project}. Request to the agent: ${item.request}`,
    'Marked lines:',
    ...markedLines(item).map((line) => {
      const used = INSTRUMENTS.filter(({ id }) => work.checks[checkKey(line, id)]).map(
        ({ label }) => label,
      );
      const ruling = RULINGS[work.rulings[line.id] ?? -1];
      const parts = [
        `checks used: ${used.join(', ') || 'none'}`,
        `ruled: ${ruling ? `${ruling.toUpperCase()} (${rulingRight(line, work) ? 'right' : 'wrong'})` : 'not answered'}`,
      ];
      if (line.flaw && ruling) {
        const attack = ATTACKS[work.attacks[line.id] ?? -1];
        const fix = line.flaw.fixes[work.fixes[line.id] ?? -1];
        parts.push(
          `attack: ${attack?.label ?? 'not answered'}`,
          `fix: ${fix ? `\`${fix.code}\`` : 'not answered'}`,
        );
      }
      return `- \`${line.code.trim()}\` → ${parts.join('; ')}`;
    }),
    ...(twisted
      ? [
          'The agent’s promises:',
          ...item.promises.map(
            (p) => `- “${p.says}”: ${CALLS[work.promises[p.id] ?? -1] ?? 'not answered'}`,
          ),
          `Request sent back: ${work.request.trim() || 'not written yet'}`,
        ]
      : ['The agent’s promises: not arrived yet.']),
  ].join('\n');

type StepId = 'rule' | 'attack' | 'fix';

/**
 * Flaw Spotter, a case file in the style of the Hallucination Spotter: a change an agent made is
 * the evidence. The learner checks the marked lines within a limited budget (where the data comes
 * from, the docs, a harmless test), rules each one a flaw or safe, names the attack and picks the
 * fix. Then the agent promises extra protection (the twist), and the learner writes the request.
 */
export const FlawSpotter = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(FLAW_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const work: Work = useMemo(
    () => ({
      checks: readChoices(session?.checks),
      rulings: readChoices(session?.rulings),
      attacks: readChoices(session?.attacks),
      fixes: readChoices(session?.fixes),
      promises: readChoices(session?.promises),
      request: session?.request ?? '',
    }),
    [
      session?.checks,
      session?.rulings,
      session?.attacks,
      session?.fixes,
      session?.promises,
      session?.request,
    ],
  );
  const lines = useMemo(() => markedLines(item), [item]);
  const [selected, setSelected] = useState<string | null>(null);
  // The question just answered stays up, with its marks, until the learner moves on. It is not
  // saved: coming back later opens on the first unanswered question.
  const [reviewing, setReviewing] = useState<StepId | null>(null);

  const undone = lines.filter((line) => !lineDone(line, work));
  const chosen = lines.find(({ id }) => id === selected);
  const line =
    chosen && (reviewing || !lineDone(chosen, work))
      ? chosen
      : // Once the first line is ruled, the desk always has the next one ready.
        undone.length < lines.length
        ? undone[0]
        : undefined;
  const promise =
    undone.length || line
      ? undefined
      : item.promises.find(({ id }) => work.promises[id] === undefined);
  const left = lines.length + SPARE_CHECKS - Object.keys(work.checks).length;

  const save = (next: Partial<Work>, review?: StepId) => {
    if (closed) return;
    const after = { ...work, ...next };
    for (const [field, value] of Object.entries(next))
      onChangeField(field, typeof value === 'string' ? value : JSON.stringify(value));
    const lands = !twisted && lines.every((l) => lineDone(l, after));
    if (lands) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('result', summary(item, after, twisted || lands));
    if (review) {
      setSelected(line!.id);
      setReviewing(review);
    }
  };
  const open = (id: string | null) => {
    setSelected(id);
    setReviewing(null);
  };

  // A new question shows from its top; once it is answered, its button comes into view.
  const desk = useRef<HTMLDivElement>(null);
  const place = `${item.id}/${closed}/${line?.id}/${promise?.id}/${Object.keys(work.attacks).length}`;
  useEffect(() => {
    if (desk.current) desk.current.scrollTop = 0;
  }, [place]);
  useEffect(() => {
    if (reviewing)
      desk.current?.querySelector('.gate-next')?.scrollIntoView?.({ block: 'nearest' });
  }, [place, reviewing]);
  // A check result pushes the answers down: keep both of them in sight.
  const checksUsed = Object.keys(work.checks).length;
  const checksSeen = useRef(checksUsed);
  useEffect(() => {
    if (checksUsed > checksSeen.current)
      desk.current
        ?.querySelector('.gate-options button:last-child')
        ?.scrollIntoView?.({ block: 'nearest' });
    checksSeen.current = checksUsed;
  }, [checksUsed]);

  return (
    <section className="pn gate checks pull flaws lab-fill" aria-label="Flaw Spotter">
      <div className="ph">
        <span>Flaw Spotter · {item.project}</span>
        <span className="tag">
          {lines.length - undone.length}/{lines.length} lines done
        </span>
        {!closed && (
          <span className={`tag${left === 0 ? ' er' : ''}`} role="status">
            {left} {left === 1 ? 'check' : 'checks'} left
          </span>
        )}
      </div>
      <div className="gate-body">
        <Evidence
          item={item}
          work={work}
          current={closed ? undefined : line?.id}
          promise={closed ? undefined : promise?.id}
          closed={closed}
          twisted={twisted}
          locked={closed || reviewing !== null}
          onOpen={open}
        />
        <div ref={desk} className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your answer">
          {closed ? (
            <Debrief item={item} work={work} twisted={twisted} />
          ) : line ? (
            <LineDesk
              key={line.id}
              line={line}
              number={lines.indexOf(line) + 1}
              total={lines.length}
              work={work}
              left={left}
              reviewing={reviewing}
              last={undone.length === 0}
              onSave={save}
              onNext={() => (lineDone(line, work) ? open(null) : setReviewing(null))}
            />
          ) : undone.length ? (
            <>
              <span className="lbl">Your review</span>
              <p className="gate-ask">
                {lines.length} lines are marked. Which ones let an attacker in?
              </p>
              <p>
                Click a marked line on the left, or start at the top. The other lines are fine and
                only there to read.
              </p>
              <ul className="flaw-tools">
                <li>
                  <strong>Trace the data:</strong> does it come from a person, or from our own code?
                </li>
                <li>
                  <strong>Read the docs:</strong> does this function run the text, or only show or
                  store it?
                </li>
                <li>
                  <strong>Send a harmless test:</strong> what happens with an apostrophe, a bold tag
                  or someone else’s number?
                </li>
              </ul>
              <p className="mu">
                You have {left} checks for {lines.length} lines, so you cannot check everything
                three ways.
              </p>
              <button type="button" className="bt pr gate-next" onClick={() => open(lines[0]!.id)}>
                Start with line 1
              </button>
            </>
          ) : promise ? (
            <>
              <span className="lbl">
                The agent’s promises · {item.promises.indexOf(promise) + 1} of{' '}
                {item.promises.length}
              </span>
              <p className="gate-quote">“{promise.says}”</p>
              <p className="gate-ask">Does this make the app safer?</p>
              <Options
                label="Does this make the app safer?"
                options={CALLS}
                onPick={(index) => save({ promises: { ...work.promises, [promise.id]: index } })}
              />
              <p className="mu">Your answer is final.</p>
            </>
          ) : (
            <>
              <span className="lbl">Your request to the agent</span>
              <label className="gate-ask" htmlFor="flaw-request">
                Ask for the safe version
              </label>
              <p className="mu">
                Name each flaw and its file, say which safe pattern you want, and ask for a test
                with harmless text that proves it.
              </p>
              <textarea
                id="flaw-request"
                className="check-request"
                maxLength={MAX_REQUEST}
                value={work.request}
                onChange={(event) => save({ request: event.target.value })}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

/** The change, file by file: marked lines can be opened, and fixed ones show their new code. */
const Evidence = ({
  item,
  work,
  current,
  promise,
  closed,
  twisted,
  locked,
  onOpen,
}: {
  item: FlawCase;
  work: Work;
  current: string | undefined;
  promise: string | undefined;
  closed: boolean;
  twisted: boolean;
  /** While marks are shown, or after the verdict, no other line can be opened. */
  locked: boolean;
  onOpen: (id: string) => void;
}) => {
  const term = useRef<HTMLDivElement>(null);
  const lines = markedLines(item);
  const answered = Object.keys(work.promises).length;
  useEffect(() => {
    const box = term.current;
    if (!box || closed) return;
    if (twisted && !current) box.scrollTop = box.scrollHeight;
    box.querySelector('.flaw-now')?.scrollIntoView?.({ block: 'nearest' });
  }, [current, promise, answered, twisted, closed]);
  return (
    <div ref={term} className="gate-term" aria-label="The agent’s change">
      <p className="gate-line">
        <span className="gate-who">you</span> {item.request}
      </p>
      <p className="gate-line">
        <span className="gate-who">agent</span> Done, and it works! Here is the code.
      </p>
      {item.files.map(({ file, lines: code }) => (
        <div key={file} className="gate-turn check-finding">
          <p className="gate-line mu">{file}</p>
          <div className="flaw-code">
            {code.map((line, index) => {
              if (typeof line === 'string')
                return (
                  <p key={index} className="flaw-line">
                    <span />
                    <code>{line}</code>
                  </p>
                );
              const done = lineDone(line, work);
              const number = lines.indexOf(line) + 1;
              const mark = done ? (rulingRight(line, work) ? '✓' : '✗') : '';
              const fix = line.flaw?.fixes[line.flaw.best];
              return (
                <div key={line.id} className={line.id === current ? 'flaw-now' : undefined}>
                  <button
                    type="button"
                    className={`flaw-line${line.id === current ? ' on' : ''}${done ? (line.flaw ? ' flaw' : ' safe') : ''}`}
                    aria-label={`Line ${number}: ${line.code.trim()}`}
                    aria-current={line.id === current ? 'step' : undefined}
                    disabled={locked || done}
                    onClick={() => onOpen(line.id)}
                  >
                    <span className="flaw-number">{number}</span>
                    <code>{line.code}</code>
                    {done && (
                      <span className="flaw-mark">
                        {mark} {line.flaw ? 'flaw' : 'safe'}
                      </span>
                    )}
                  </button>
                  {done && fix && (
                    <p className="flaw-line fixed">
                      <span className="flaw-number">+</span>
                      <code>{fix.code}</code>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {twisted && (
        <>
          <p className="gate-line">
            <span className="gate-who">agent</span> All repaired. And I made it extra safe!
          </p>
          {item.promises.map((p) => {
            const call = CALLS[work.promises[p.id] ?? -1];
            const on = p.id === promise;
            return (
              <div
                key={p.id}
                className={`gate-turn check-finding${on ? ' on flaw-now' : ''}`}
                aria-current={on ? 'step' : undefined}
              >
                <p className="gate-line">{p.says}</p>
                {call && (
                  <p className="gate-line check-fix">
                    <span className="gate-who">you</span> {call}
                  </p>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};

/** Answer buttons; once `chosen` is set they lock and, with `right`, show the marks. */
export const Options = ({
  label,
  options,
  chosen,
  right,
  code = false,
  onPick,
}: {
  label: string;
  options: readonly string[];
  chosen?: number | undefined;
  right?: number;
  code?: boolean;
  onPick: (index: number) => void;
}) => (
  <div className="gate-options column" role="group" aria-label={label}>
    {options.map((text, index) => {
      const mark =
        chosen === undefined ? '' : index === right ? ' right' : index === chosen ? ' wrong' : '';
      return (
        <button
          key={text}
          type="button"
          className={`bt sm${mark}`}
          aria-pressed={chosen === index}
          disabled={chosen !== undefined}
          onClick={() => onPick(index)}
        >
          {code ? <code>{text}</code> : text}
        </button>
      );
    })}
  </div>
);

/** One marked line, one question at a time: flaw or safe, which attack, which fix. */
const LineDesk = ({
  line,
  number,
  total,
  work,
  left,
  reviewing,
  last,
  onSave,
  onNext,
}: {
  line: MarkedLine;
  number: number;
  total: number;
  work: Work;
  left: number;
  reviewing: StepId | null;
  /** Every line is done, this one included. */
  last: boolean;
  onSave: (next: Partial<Work>, review?: StepId) => void;
  onNext: () => void;
}) => {
  const { id, flaw } = line;
  const ruling = work.rulings[id];
  const attack = work.attacks[id];
  const fix = work.fixes[id];
  const step: StepId =
    reviewing ?? (ruling === undefined ? 'rule' : attack === undefined ? 'attack' : 'fix');
  const used = INSTRUMENTS.filter((tool) => work.checks[checkKey(line, tool.id)]);
  const forward = (label: string) => (
    <button type="button" className="bt pr gate-next" onClick={onNext}>
      {label}
    </button>
  );
  const nextLine = last ? 'Hear what the agent says' : 'Next line';
  return (
    <>
      <span className="lbl">
        Line {number} of {total}
        {step === 'rule' ? '' : step === 'attack' ? ' · The attack' : ' · The fix'}
      </span>
      <p className="gate-quote cmd">{line.code.trim()}</p>
      {step === 'rule' ? (
        <>
          {ruling === undefined && (
            <div className="flaw-checks" role="group" aria-label="Checks">
              {INSTRUMENTS.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  className="bt sm"
                  disabled={left <= 0 || used.includes(tool)}
                  onClick={() =>
                    onSave({ checks: { ...work.checks, [checkKey(line, tool.id)]: 1 } })
                  }
                >
                  {tool.verb}
                </button>
              ))}
            </div>
          )}
          {used.length > 0 && (
            <ul className="flaw-results" aria-label="Check results">
              {used.map((tool) => (
                <li key={tool.id}>
                  <span className="lbl">{tool.label}</span>
                  <p>
                    <InlineMarkdown text={line.checks[tool.id]} />
                  </p>
                </li>
              ))}
            </ul>
          )}
          {ruling === undefined && left <= 0 && (
            <p className="mu">No checks left. Decide from what you know, as with a deadline.</p>
          )}
          <p className="gate-ask">Is this line a flaw?</p>
          <Options
            label="Is this line a flaw?"
            options={RULINGS}
            chosen={ruling}
            right={flaw ? 0 : 1}
            onPick={(index) => onSave({ rulings: { ...work.rulings, [id]: index } }, 'rule')}
          />
          {ruling !== undefined && (
            <>
              <p role="status">
                <InlineMarkdown text={line.why} />
              </p>
              {forward(flaw ? 'Name the attack' : nextLine)}
            </>
          )}
        </>
      ) : step === 'attack' ? (
        <>
          <p className="gate-ask">Which attack does it allow?</p>
          <Options
            label="Which attack does it allow?"
            options={ATTACKS.map(({ label }) => label)}
            chosen={attack}
            right={ATTACKS.findIndex((a) => a.id === flaw!.attack)}
            onPick={(index) => onSave({ attacks: { ...work.attacks, [id]: index } }, 'attack')}
          />
          {attack !== undefined && forward('Choose the fix')}
        </>
      ) : (
        <>
          <p className="gate-ask">Which version is safe?</p>
          <Options
            label="Which version is safe?"
            options={flaw!.fixes.map(({ code }) => code)}
            chosen={fix}
            right={flaw!.best}
            code
            onPick={(index) => onSave({ fixes: { ...work.fixes, [id]: index } }, 'fix')}
          />
          {fix !== undefined && (
            <>
              <p role="status">
                {flaw!.fixes[fix]!.why}
                {fix !== flaw!.best && ` The safe one: ${flaw!.fixes[flaw!.best]!.why}`}
              </p>
              {forward(nextLine)}
            </>
          )}
        </>
      )}
    </>
  );
};

const Debrief = ({ item, work, twisted }: { item: FlawCase; work: Work; twisted: boolean }) => {
  const lines = markedLines(item);
  const flaws = lines.filter((line) => line.flaw);
  const found = flaws.filter((line) => work.rulings[line.id] === 0).length;
  const alarms = lines.filter((line) => !line.flaw && work.rulings[line.id] === 0).length;
  const named = flaws.filter((line) => attackRight(line, work)).length;
  const fixed = flaws.filter((line) => work.fixes[line.id] === line.flaw!.best).length;
  return (
    <div className="gate-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        You found {found} of {flaws.length} flaws, with {alarms} false{' '}
        {alarms === 1 ? 'alarm' : 'alarms'}. Right attack on {named}, safe version on {fixed}.
      </p>
      <ul>
        {lines.map((line, index) => {
          const ruled = rulingRight(line, work);
          const fix = line.flaw?.fixes[work.fixes[line.id] ?? -1];
          const best = line.flaw?.fixes[line.flaw.best];
          const hit = ruled && (!line.flaw || (attackRight(line, work) && fix === best));
          return (
            <li key={line.id} className={hit ? 'hit' : 'miss'}>
              <strong>
                {hit ? '✓' : '✗'} Line {index + 1}: {line.flaw ? 'a flaw' : 'safe'}
              </strong>{' '}
              {line.flaw && `${attackLabel(line.flaw.attack)}. `}
              <InlineMarkdown text={line.why} />
              {!hit && (
                <span className="mu">
                  {' '}
                  {!ruled && `You said: ${RULINGS[work.rulings[line.id] ?? -1] ?? 'nothing'}. `}
                  {fix && fix !== best && `Your fix: ${fix.why}`}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className="lbl">The agent’s promises</span>
      {twisted ? (
        <>
          <ul>
            {item.promises.map((p) => {
              const hit = work.promises[p.id] === (p.safer ? 0 : 1);
              return (
                <li key={p.id} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {p.safer ? 'Safer' : 'Not safer'}
                  </strong>{' '}
                  “{p.says}” {p.why}
                </li>
              );
            })}
          </ul>
          <span className="lbl">A request that would work</span>
          <p className="check-model">
            <InlineMarkdown text={item.modelRequest} />
          </p>
        </>
      ) : (
        <p className="mu">The agent’s promises never arrived: finish every marked line first.</p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
