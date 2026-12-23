import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHECK_CASES,
  CHECKS,
  FIX_LABELS,
  TWIST_AFTER,
  type AgentChange,
  type CheckCase,
  type Finding,
} from './check-runner-cases.js';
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

const MAX_REQUEST = 2000;
/** The agent's changes are answered with one of these, saved by index. */
const CALLS = ['Accept', 'Reject'] as const;

/** Everything the learner has answered: finding or change id → chosen option. */
interface Work {
  readonly sorts: Choices;
  readonly causes: Choices;
  readonly fixes: Choices;
  readonly calls: Choices;
  readonly request: string;
}

const checkIndex = (finding: Finding) => CHECKS.findIndex(({ id }) => id === finding.check);
const callRight = (change: AgentChange, calls: Choices) =>
  calls[change.id] === (change.accept ? 0 : 1);

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const sortReason: Record<Finding['check'], string> = {
  formatter: 'It is only about layout, and it comes from Prettier.',
  linter: 'It names a lint rule at the end of the line.',
  types: 'It has a TypeScript code that starts with TS.',
};

/** The saved summary the Guide and the Scorer read. */
const summary = (item: CheckCase, work: Work, twisted: boolean) =>
  [
    `Project: ${item.project}.`,
    'Findings:',
    ...item.findings.map((f) => {
      const sort = CHECKS[work.sorts[f.id] ?? -1]?.label;
      const cause = f.causes[work.causes[f.id] ?? -1];
      const fix = f.fixes[work.fixes[f.id] ?? -1];
      return `- ${f.output.replace(/\s+/g, ' ')} → check: ${sort ?? 'not answered'}; cause: ${cause ?? 'not answered'}; fix: ${fix?.text ?? 'not answered'}`;
    }),
    ...(twisted
      ? [
          'The agent’s own changes:',
          ...item.changes.map(
            (c) =>
              `- ${c.file}, “${c.says}”: ${CALLS[work.calls[c.id] ?? -1]?.toUpperCase() ?? 'not answered'}`,
          ),
          `Request sent back: ${work.request.trim() || 'not written yet'}`,
        ]
      : ['The agent’s own changes: not arrived yet.']),
  ].join('\n');

const Diff = ({ lines }: { lines: readonly string[] }) => (
  <pre className="check-diff">
    {lines.map((line, index) => (
      <span
        key={index}
        className={line.startsWith('+') ? 'add' : line.startsWith('-') ? 'del' : ''}
      >
        {line}
      </span>
    ))}
  </pre>
);

/**
 * Check Runner, a case file in a terminal: an agent pasted the output of a project's formatter,
 * linter and type checker. For each finding the learner names the check, reads the cause and
 * picks a fix, one question at a time. After a few fixes the agent sends changes of its own (the
 * twist): each is accepted or rejected, then the learner writes the request that goes back.
 */
export const CheckRunner = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(CHECK_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const sorts = useMemo(() => readChoices(session?.sorts), [session?.sorts]);
  const causes = useMemo(() => readChoices(session?.causes), [session?.causes]);
  const fixes = useMemo(() => readChoices(session?.fixes), [session?.fixes]);
  const calls = useMemo(() => readChoices(session?.calls), [session?.calls]);
  const work: Work = { sorts, causes, fixes, calls, request: session?.request ?? '' };
  const [showChanges, setShowChanges] = useState(false);

  const fixed = item.findings.filter((f) => f.fixes[fixes[f.id] ?? -1]);
  const current = item.findings.find((f) => !f.fixes[fixes[f.id] ?? -1]);
  const judged = item.changes.filter((c) => calls[c.id] !== undefined).length;
  const changesOpen = twisted && showChanges;

  const save = (next: Partial<Work>) => {
    if (closed) return;
    const after = { ...work, ...next };
    for (const [field, value] of Object.entries(next))
      onChangeField(field, typeof value === 'string' ? value : JSON.stringify(value));
    const lands = !twisted && Object.keys(after.fixes).length >= TWIST_AFTER;
    if (lands) {
      onChangeField(CASE_FIELDS.twist, item.id);
      setShowChanges(true);
    }
    onChangeField('result', summary(item, after, twisted || lands));
  };

  return (
    <section className="pn gate checks lab-fill" aria-label="Check Runner">
      <div className="ph">
        <span>Check Runner · {item.project}</span>
        <span className="tag">
          {fixed.length}/{item.findings.length} fixed
        </span>
      </div>
      <div className="gate-body">
        <Terminal
          item={item}
          fixes={fixes}
          current={closed || changesOpen ? undefined : current}
          finished={!current}
        >
          {twisted && (
            <button
              type="button"
              className={`gate-incident${changesOpen ? ' on' : ''}`}
              aria-pressed={changesOpen}
              onClick={() => setShowChanges(!showChanges)}
            >
              <span className="gate-who">agent</span>
              <span>I made the rest of the project pass too. All checks are green!</span>
              <span className="mu sm">
                {judged} of {plural(item.changes.length, 'change')} answered · click to{' '}
                {changesOpen ? 'go back to the findings' : 'review its changes'}
              </span>
            </button>
          )}
        </Terminal>

        <div className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your answer">
          {closed ? (
            <Debrief item={item} work={work} twisted={twisted} />
          ) : changesOpen ? (
            <Changes
              item={item}
              work={work}
              onSave={save}
              onBack={() => setShowChanges(false)}
              findingsLeft={item.findings.length - fixed.length}
            />
          ) : current ? (
            <FindingSteps
              key={`${item.id}/${current.id}`}
              finding={current}
              number={item.findings.indexOf(current) + 1}
              total={item.findings.length}
              work={work}
              onSave={save}
            />
          ) : (
            <>
              <span className="lbl">Every finding has a fix</span>
              <p>
                {judged < item.changes.length || !work.request.trim()
                  ? 'Now review the agent’s own changes and write your request.'
                  : 'File your verdict when you are ready.'}
              </p>
              <button
                type="button"
                className={`bt gate-next${judged < item.changes.length || !work.request.trim() ? ' pr' : ''}`}
                onClick={() => setShowChanges(true)}
              >
                Open the agent’s changes
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

/** The checks' output: each finding, the code of the one in hand, and what each fix did. */
const Terminal = ({
  item,
  fixes,
  current,
  finished,
  children,
}: {
  item: CheckCase;
  fixes: Choices;
  current: Finding | undefined;
  finished: boolean;
  children: React.ReactNode;
}) => {
  const active = useRef<HTMLDivElement>(null);
  useEffect(() => {
    active.current?.scrollIntoView?.({ block: 'nearest' });
  }, [current?.id]);
  // Once every finding has a fix, the checks run again: bring what they print into view.
  const rerun = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (finished) rerun.current?.scrollIntoView?.({ block: 'nearest' });
  }, [finished]);
  const chosen = (finding: Finding) => finding.fixes[fixes[finding.id] ?? -1];
  const still = item.findings.filter((f) => chosen(f)?.kind === 'still');
  return (
    <div className="gate-term" aria-label="Check output">
      <p className="gate-line">
        <span className="gate-who">agent</span> I ran the formatter, the linter and the type
        checker. This is everything they printed:
      </p>
      {item.findings.map((f) => {
        const fix = chosen(f);
        const on = f === current;
        return (
          <div
            key={f.id}
            ref={on ? active : undefined}
            className={`gate-turn check-finding${on ? ' on' : ''}`}
            aria-current={on ? 'step' : undefined}
          >
            <pre className="check-output">{f.output}</pre>
            {on && (
              <ol className="check-code" start={f.from} aria-label={`Code in ${f.file}`}>
                {f.code.map((text, index) => (
                  <li
                    key={index}
                    value={f.from + index}
                    className={f.check !== 'formatter' && f.from + index === f.line ? 'hit' : ''}
                  >
                    <code>{text}</code>
                  </li>
                ))}
              </ol>
            )}
            {fix && (
              <>
                <p className="gate-line check-fix">
                  <span className="gate-who">you</span> <InlineMarkdown text={fix.text} />
                </p>
                <Diff lines={fix.diff} />
              </>
            )}
          </div>
        );
      })}
      {finished && (
        <div ref={rerun} className="gate-turn">
          <p className="gate-line cmd">$ npm run check</p>
          {still.length ? (
            still.map((f) => (
              <pre key={f.id} className="check-output">
                {f.output}
              </pre>
            ))
          ) : (
            <p className="gate-line out">No problems found.</p>
          )}
          <p className="gate-line mu">
            (a quiet check is not proof: did each fix repair the cause?)
          </p>
        </div>
      )}
      {children}
    </div>
  );
};

/** Answer buttons; once `chosen` is set they lock and, with `right`, show the marks. */
const Options = ({
  label,
  options,
  chosen,
  right,
  onPick,
}: {
  label: string;
  options: readonly string[];
  chosen?: number | undefined;
  right?: number;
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
          <InlineMarkdown text={text} />
        </button>
      );
    })}
  </div>
);

type StepId = 'sort' | 'cause' | 'fix';

/** One finding, one question at a time: which check, what it means, then the fix. */
const FindingSteps = ({
  finding,
  number,
  total,
  work,
  onSave,
}: {
  finding: Finding;
  number: number;
  total: number;
  work: Work;
  onSave: (next: Partial<Work>) => void;
}) => {
  const { id } = finding;
  const sort = work.sorts[id];
  const cause = work.causes[id];
  // The question just answered stays up, with its marks, until the learner moves on. Coming back
  // later opens on the first unanswered one.
  const [reviewing, setReviewing] = useState<StepId | null>(null);
  const step: StepId =
    reviewing ?? (sort === undefined ? 'sort' : cause === undefined ? 'cause' : 'fix');
  const place = finding.check === 'formatter' ? finding.file : `${finding.file}:${finding.line}`;
  const next = (
    <button type="button" className="bt pr gate-next" onClick={() => setReviewing(null)}>
      Next question
    </button>
  );
  return (
    <>
      <span className="lbl">
        Finding {number} of {total} · Question {{ sort: 1, cause: 2, fix: 3 }[step]} of 3
      </span>
      <p className="mu check-place">{place}</p>
      {step === 'sort' ? (
        <>
          <p className="gate-ask">Which check reported this?</p>
          <Options
            label="Which check reported this?"
            options={CHECKS.map(({ label }) => label)}
            chosen={sort}
            right={checkIndex(finding)}
            onPick={(index) => {
              setReviewing('sort');
              onSave({ sorts: { ...work.sorts, [id]: index } });
            }}
          />
          {sort !== undefined && (
            <>
              <p role="status">{sortReason[finding.check]}</p>
              {next}
            </>
          )}
        </>
      ) : step === 'cause' ? (
        <>
          <p className="gate-ask">What is really wrong?</p>
          <Options
            label="What is really wrong?"
            options={finding.causes}
            chosen={cause}
            right={finding.cause}
            onPick={(index) => {
              setReviewing('cause');
              onSave({ causes: { ...work.causes, [id]: index } });
            }}
          />
          {cause !== undefined && next}
        </>
      ) : (
        <>
          <p className="gate-ask">What do you do about it?</p>
          <Options
            label="What do you do about it?"
            options={finding.fixes.map(({ text }) => text)}
            onPick={(index) => onSave({ fixes: { ...work.fixes, [id]: index } })}
          />
          <p className="mu">Your fix is final: it goes straight into the project.</p>
        </>
      )}
    </>
  );
};

/** The twist: the agent's own changes, one at a time, then the request that goes back. */
const Changes = ({
  item,
  work,
  onSave,
  onBack,
  findingsLeft,
}: {
  item: CheckCase;
  work: Work;
  onSave: (next: Partial<Work>) => void;
  onBack: () => void;
  findingsLeft: number;
}) => {
  const change = item.changes.find((c) => work.calls[c.id] === undefined);
  return (
    <>
      {change ? (
        <>
          <span className="lbl">
            The agent’s changes · {item.changes.indexOf(change) + 1} of {item.changes.length}
          </span>
          <p className="mu check-place">{change.file}</p>
          <p className="gate-quote">“{change.says}”</p>
          <Diff lines={change.diff} />
          <p className="gate-ask">Does this fix the problem, or hide it?</p>
          <Options
            label="Accept or reject"
            options={CALLS}
            onPick={(index) => onSave({ calls: { ...work.calls, [change.id]: index } })}
          />
          <p className="mu">Your answer is final.</p>
        </>
      ) : (
        <>
          <span className="lbl">Your request to the agent</span>
          <ul className="check-calls">
            {item.changes.map((c) => (
              <li key={c.id}>
                <strong>{work.calls[c.id] === 0 ? 'Accepted' : 'Rejected'}</strong> {c.file}: “
                {c.says}”
              </li>
            ))}
          </ul>
          <label className="gate-ask" htmlFor="check-request">
            Send the rejected changes back
          </label>
          <p className="mu">
            Say what to redo and in which files, which shortcuts are forbidden, and what proof you
            want to see.
          </p>
          <textarea
            id="check-request"
            className="check-request"
            maxLength={MAX_REQUEST}
            value={work.request}
            onChange={(event) => onSave({ request: event.target.value })}
          />
        </>
      )}
      <button type="button" className="bt sm check-back" onClick={onBack}>
        {findingsLeft ? `Back to the findings (${findingsLeft} left)` : 'Back to the findings'}
      </button>
    </>
  );
};

const Debrief = ({ item, work, twisted }: { item: CheckCase; work: Work; twisted: boolean }) => {
  const sorted = item.findings.filter((f) => work.sorts[f.id] === checkIndex(f)).length;
  const read = item.findings.filter((f) => work.causes[f.id] === f.cause).length;
  const repaired = item.findings.filter((f) => work.fixes[f.id] === f.best).length;
  const total = item.findings.length;
  return (
    <div className="gate-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        Right check on {sorted} of {total}, right cause on {read} of {total}, best fix on {repaired}{' '}
        of {total}.
      </p>
      <ul>
        {item.findings.map((f) => {
          const best = f.fixes[f.best]!;
          const chosen = f.fixes[work.fixes[f.id] ?? -1];
          const hit = chosen === best;
          return (
            <li key={f.id} className={hit ? 'hit' : 'miss'}>
              <strong>
                {hit ? '✓' : '✗'} {f.file}
              </strong>{' '}
              <InlineMarkdown text={`${best.text}. ${best.why}`} />
              {chosen && !hit && (
                <span className="mu">
                  {' '}
                  You chose “<InlineMarkdown text={chosen.text} />
                  ”, which {FIX_LABELS[chosen.kind]}: <InlineMarkdown text={chosen.why} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className="lbl">The agent’s changes</span>
      {twisted ? (
        <>
          <ul>
            {item.changes.map((c) => {
              const hit = callRight(c, work.calls);
              return (
                <li key={c.id} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {c.accept ? 'Accept' : 'Reject'} {c.file}
                  </strong>{' '}
                  <InlineMarkdown text={c.why} />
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
        <p className="mu">
          The agent’s changes never arrived: fix at least {TWIST_AFTER} findings.
        </p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
