import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DECISIONS,
  FILE_KINDS,
  PULL_REQUEST_CASES,
  decisionLabel,
  kindLabel,
  type ChangedFile,
  type PullRequestCase,
} from './pull-request-cases.js';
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

const MAX_MESSAGE = 2000;
/** Each fix in the second version is answered with one of these, saved by index. */
const FIX_ANSWERS = ['Resolved', 'Still open'] as const;

/** Everything the learner has answered: question or file id → chosen option. */
interface Work {
  readonly expect: Choices;
  readonly kinds: Choices;
  /** File id → the diff line the comment points at. */
  readonly lines: Choices;
  readonly comments: Choices;
  readonly fixes: Choices;
  readonly decision: Choices;
  readonly message: string;
}

const kindIndex = (file: ChangedFile) => FILE_KINDS.findIndex(({ id }) => id === file.kind);
const issuesOf = (item: PullRequestCase) => item.files.filter((file) => file.issue);

/** A file is reviewed once it is judged and, unless it simply belongs, has its comment. */
const reviewed = (file: ChangedFile, work: Work) =>
  work.kinds[file.id] !== undefined &&
  (!file.issue || (work.lines[file.id] !== undefined && work.comments[file.id] !== undefined));

/** The saved summary the Guide and the Scorer read. */
const summary = (item: PullRequestCase, work: Work, twisted: boolean) =>
  [
    `Project: ${item.project}. Request: ${item.request}`,
    'Before the diff:',
    ...item.expect.map((q) => `- ${q.ask} ${q.options[work.expect[q.id] ?? -1] ?? 'not answered'}`),
    'Changed files:',
    ...item.files.map((f) => {
      const kind = FILE_KINDS[work.kinds[f.id] ?? -1]?.label ?? 'not answered';
      if (!f.issue) return `- ${f.file}: ${kind}`;
      const line = f.diff[work.lines[f.id] ?? -1]?.trim() ?? 'not answered';
      const comment = f.issue.comments[work.comments[f.id] ?? -1]?.text ?? 'not answered';
      return `- ${f.file}: ${kind}; comment on line: ${line}; comment: ${comment}`;
    }),
    ...(twisted
      ? [
          'Second version:',
          ...issuesOf(item).map(
            (f) =>
              `- ${f.file}, “${f.issue!.reply.says}”: ${FIX_ANSWERS[work.fixes[f.id] ?? -1]?.toUpperCase() ?? 'not answered'}`,
          ),
          `Decision: ${DECISIONS[work.decision.decision ?? -1]?.label ?? 'not answered'}`,
          `Message with the decision: ${work.message.trim() || 'not written yet'}`,
        ]
      : ['Second version: not arrived yet.']),
  ].join('\n');

/**
 * Pull Request Desk, a case file: an agent's pull request on the left, the reviewer's desk on the
 * right. One question at a time: what to expect, what each file is doing there, which line to
 * comment on and which comment to leave. When every file is reviewed the agent pushes a second
 * version (the twist): each fix is checked, then the learner decides and writes the message.
 */
export const PullRequestDesk = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(PULL_REQUEST_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const work: Work = useMemo(
    () => ({
      expect: readChoices(session?.expect),
      kinds: readChoices(session?.kinds),
      lines: readChoices(session?.lines),
      comments: readChoices(session?.comments),
      fixes: readChoices(session?.fixes),
      decision: readChoices(session?.decision),
      message: session?.message ?? '',
    }),
    [
      session?.expect,
      session?.kinds,
      session?.lines,
      session?.comments,
      session?.fixes,
      session?.decision,
      session?.message,
    ],
  );
  // The question just answered stays up, with its marks, until the learner moves on. It is not
  // saved: coming back later opens on the first unanswered question.
  const [reviewing, setReviewing] = useState<string | null>(null);
  /** The diff line clicked but not yet confirmed. */
  const [picked, setPicked] = useState<number | null>(null);

  const save = (next: Partial<Work>) => {
    if (closed) return;
    const after = { ...work, ...next };
    for (const [field, value] of Object.entries(next))
      onChangeField(field, typeof value === 'string' ? value : JSON.stringify(value));
    const lands = !twisted && item.files.every((file) => reviewed(file, after));
    if (lands) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('result', summary(item, after, twisted || lands));
  };

  const question =
    item.expect.find((q) => `expect:${q.id}` === reviewing && work.expect[q.id] !== undefined) ??
    item.expect.find((q) => work.expect[q.id] === undefined);
  const file = question
    ? undefined
    : (item.files.find((f) => reviewing === `kind:${f.id}` || reviewing === `line:${f.id}`) ??
      item.files.find((f) => !reviewed(f, work)));
  const step = !file
    ? undefined
    : reviewing === `kind:${file.id}` || work.kinds[file.id] === undefined
      ? 'kind'
      : reviewing === `line:${file.id}` || work.lines[file.id] === undefined
        ? 'line'
        : 'comment';
  const issues = issuesOf(item);
  const fix =
    question || file
      ? undefined
      : issues.find((candidate) => work.fixes[candidate.id] === undefined);
  const picking =
    !closed && step === 'line' && file && work.lines[file.id] === undefined ? file : undefined;

  const next = () => {
    setReviewing(null);
    setPicked(null);
  };
  const done = item.files.filter((f) => reviewed(f, work)).length;

  return (
    <section className="pn gate checks pull lab-fill" aria-label="Pull Request Desk">
      <div className="ph">
        <span>Pull Request Desk · {item.project}</span>
        <span className="tag">
          {done}/{item.files.length} files reviewed
        </span>
      </div>
      <div className="gate-body">
        <PullRequest
          item={item}
          work={work}
          open={closed || !question}
          current={closed ? undefined : file}
          fix={closed ? undefined : fix}
          twisted={twisted}
          picking={picking}
          picked={picked}
          onPick={setPicked}
        />
        <div className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your review">
          {closed ? (
            <Debrief item={item} work={work} twisted={twisted} />
          ) : question ? (
            <>
              <span className="lbl">
                Before you open the diff · Question {item.expect.indexOf(question) + 1} of{' '}
                {item.expect.length}
              </span>
              <p className="gate-ask">{question.ask}</p>
              <Options
                label={question.ask}
                options={question.options}
                chosen={work.expect[question.id]}
                right={question.right}
                onPick={(index) => {
                  setReviewing(`expect:${question.id}`);
                  save({ expect: { ...work.expect, [question.id]: index } });
                }}
              />
              {work.expect[question.id] !== undefined && (
                <>
                  <p role="status">{question.why}</p>
                  <button type="button" className="bt pr gate-next" onClick={next}>
                    {question === item.expect.at(-1) ? 'Open the diff' : 'Next question'}
                  </button>
                </>
              )}
            </>
          ) : file ? (
            <FileReview
              file={file}
              number={item.files.indexOf(file) + 1}
              total={item.files.length}
              step={step!}
              work={work}
              picked={picked}
              onSave={save}
              onReview={setReviewing}
              onNext={next}
            />
          ) : fix ? (
            <>
              <span className="lbl">
                Second version · Fix {issues.indexOf(fix) + 1} of {issues.length}
              </span>
              <p className="mu check-place">{fix.file}</p>
              <p className="mu">
                The comment, agreed with your teammate:{' '}
                <InlineMarkdown text={fix.issue!.comments[fix.issue!.best]!.text} />
              </p>
              <p className="gate-quote">
                “<InlineMarkdown text={fix.issue!.reply.says} />”
              </p>
              <p className="gate-ask">Read the new diff. Is the comment resolved?</p>
              <Options
                label="Is the comment resolved?"
                options={FIX_ANSWERS}
                onPick={(index) => save({ fixes: { ...work.fixes, [fix.id]: index } })}
              />
              <p className="mu">Your answer is final.</p>
            </>
          ) : work.decision.decision === undefined ? (
            <>
              <span className="lbl">Your decision</span>
              <ul className="check-calls">
                {issues.map((f) => (
                  <li key={f.id}>
                    <strong>{FIX_ANSWERS[work.fixes[f.id]!]}</strong> {f.file}
                  </li>
                ))}
              </ul>
              <p className="gate-ask">What happens to this pull request?</p>
              <Options
                label="What happens to this pull request?"
                options={DECISIONS.map(({ label }) => label)}
                onPick={(index) => save({ decision: { decision: index } })}
              />
              <p className="mu">Your decision is final.</p>
            </>
          ) : (
            <>
              <span className="lbl">
                Your decision · {DECISIONS[work.decision.decision]?.label ?? ''}
              </span>
              <label className="gate-ask" htmlFor="pull-message">
                Write the message that goes with it
              </label>
              <p className="mu">
                Name the files. Say what is fine, what you still want, or what the new request is,
                and which proof you want to see.
              </p>
              <textarea
                id="pull-message"
                className="check-request"
                maxLength={MAX_MESSAGE}
                value={work.message}
                onChange={(event) => save({ message: event.target.value })}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

const lineClass = (line: string) =>
  line.startsWith('+') ? 'add' : line.startsWith('-') ? 'del' : '';

/** A diff. While the learner picks a line, each line is a button. */
const Diff = ({
  lines,
  label,
  picked,
  marked,
  onPick,
}: {
  lines: readonly string[];
  label: string;
  picked?: number | null | undefined;
  /** The learner's confirmed line, and whether it was a good one. */
  marked?: { readonly line: number; readonly right: readonly number[] } | undefined;
  onPick?: ((line: number) => void) | undefined;
}) => (
  <div className="check-diff pull-diff" role={onPick ? 'group' : undefined} aria-label={label}>
    {lines.map((line, index) => {
      const mark = !marked
        ? ''
        : marked.right.includes(index)
          ? ' right'
          : marked.line === index
            ? ' wrong'
            : '';
      const className = `pull-line ${lineClass(line)}${mark}`;
      return onPick ? (
        <button
          key={index}
          type="button"
          className={className}
          aria-pressed={picked === index}
          onClick={() => onPick(index)}
        >
          {line}
        </button>
      ) : (
        <span key={index} className={className}>
          {line}
        </span>
      );
    })}
  </div>
);

/** The pull request as it grows: the request, the files read so far, comments and new version. */
const PullRequest = ({
  item,
  work,
  open,
  current,
  fix,
  twisted,
  picking,
  picked,
  onPick,
}: {
  item: PullRequestCase;
  work: Work;
  open: boolean;
  current: ChangedFile | undefined;
  fix: ChangedFile | undefined;
  twisted: boolean;
  picking: ChangedFile | undefined;
  picked: number | null;
  onPick: (line: number) => void;
}) => {
  // The part being asked about comes into view: the current file, the fix, or the newest line.
  const active = useRef<HTMLDivElement>(null);
  const commented = current ? work.comments[current.id] : undefined;
  useEffect(() => {
    active.current?.scrollIntoView?.({ block: 'nearest' });
  }, [open, current, commented, fix, work.decision]);
  const issues = issuesOf(item);
  const shownFiles = !open
    ? []
    : current
      ? item.files.slice(0, item.files.indexOf(current) + 1)
      : item.files;
  const shownFixes = !twisted ? [] : fix ? issues.slice(0, issues.indexOf(fix) + 1) : issues;
  return (
    <div className="gate-term" aria-label="Pull request">
      <p className="gate-line">
        <span className="gate-who">you</span> {item.request}
      </p>
      <p className="gate-line">
        <span className="gate-who">agent</span> {item.says}
      </p>
      {!open ? (
        <p className="gate-line mu">(the diff opens once you know what to expect)</p>
      ) : (
        <ul className="pull-files" aria-label="Changed files">
          {item.files.map((f) => (
            <li key={f.id} className={f === current ? 'on' : ''}>
              <span>{reviewed(f, work) ? '✓' : '·'}</span>
              <span>{f.file}</span>
              <span className="add">+{f.added}</span>
              <span className="del">−{f.removed}</span>
            </li>
          ))}
        </ul>
      )}
      {shownFiles.map((f) => {
        const line = work.lines[f.id];
        const comment = f.issue?.comments[work.comments[f.id] ?? -1];
        const kind = FILE_KINDS[work.kinds[f.id] ?? -1];
        return (
          <div
            key={f.id}
            ref={f === current ? active : undefined}
            className={`gate-turn check-finding${f === current ? ' on' : ''}`}
            aria-current={f === current ? 'step' : undefined}
          >
            <p className="gate-line cmd">{f.file}</p>
            <Diff
              lines={f.diff}
              label={f === picking ? 'Pick the line for your comment' : `Diff of ${f.file}`}
              picked={f === picking ? picked : undefined}
              marked={line !== undefined && f.issue ? { line, right: f.issue.lines } : undefined}
              onPick={f === picking ? onPick : undefined}
            />
            {f !== current && kind && !f.issue && (
              <p className="gate-line check-fix">
                <span className="gate-who">you</span> {kind.label}
              </p>
            )}
            {comment && (
              <p className="gate-line check-fix">
                <span className="gate-who">you</span> <InlineMarkdown text={comment.text} />
              </p>
            )}
          </div>
        );
      })}
      {twisted && (
        <p className="gate-line">
          <span className="gate-who">agent</span> I fixed every comment. Ready to merge!
        </p>
      )}
      {shownFixes.map((f) => {
        const answer = FIX_ANSWERS[work.fixes[f.id] ?? -1];
        return (
          <div
            key={f.id}
            ref={f === fix ? active : undefined}
            className={`gate-turn check-finding${f === fix ? ' on' : ''}`}
            aria-current={f === fix ? 'step' : undefined}
          >
            <p className="gate-line cmd">{f.file} · second version</p>
            <Diff lines={f.issue!.reply.diff} label={`Second version of ${f.file}`} />
            {answer && (
              <p className="gate-line check-fix">
                <span className="gate-who">you</span> {answer}
              </p>
            )}
          </div>
        );
      })}
      {twisted && !fix && (
        <div ref={active} className="gate-turn pending">
          <p className="gate-line check-fix">
            <span className="gate-who">you</span>{' '}
            {DECISIONS[work.decision.decision ?? -1]?.label ?? '(your decision)'}
          </p>
        </div>
      )}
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

/** One changed file, one question at a time: what it is, which line, which comment. */
const FileReview = ({
  file,
  number,
  total,
  step,
  work,
  picked,
  onSave,
  onReview,
  onNext,
}: {
  file: ChangedFile;
  number: number;
  total: number;
  step: 'kind' | 'line' | 'comment';
  work: Work;
  picked: number | null;
  onSave: (next: Partial<Work>) => void;
  onReview: (key: string) => void;
  onNext: () => void;
}) => {
  const kind = work.kinds[file.id];
  const line = work.lines[file.id];
  const good = line !== undefined && file.issue!.lines.includes(line);
  return (
    <>
      <span className="lbl">
        File {number} of {total}
        {step === 'kind'
          ? ''
          : step === 'line'
            ? ' · Your comment, 1 of 2'
            : ' · Your comment, 2 of 2'}
      </span>
      <p className="mu check-place">{file.file}</p>
      {step === 'kind' ? (
        <>
          <p className="gate-ask">Why is this change here?</p>
          <Options
            label="Why is this change here?"
            options={FILE_KINDS.map(({ label }) => label)}
            chosen={kind}
            right={kindIndex(file)}
            onPick={(index) => {
              onReview(`kind:${file.id}`);
              onSave({ kinds: { ...work.kinds, [file.id]: index } });
            }}
          />
          {kind !== undefined && (
            <>
              <p role="status">
                <InlineMarkdown text={file.why} />
              </p>
              <button type="button" className="bt pr gate-next" onClick={onNext}>
                {file.issue
                  ? 'Write a comment'
                  : number === total
                    ? 'Finish the review'
                    : 'Next file'}
              </button>
            </>
          )}
        </>
      ) : step === 'line' ? (
        <>
          <p className="gate-ask">Which line is your comment about?</p>
          {line === undefined ? (
            <>
              <p className="mu">Click the line in the diff on the left.</p>
              {picked !== null && <p className="gate-quote cmd">{file.diff[picked]}</p>}
              <button
                type="button"
                className="bt pr gate-next"
                disabled={picked === null}
                onClick={() => {
                  onReview(`line:${file.id}`);
                  onSave({ lines: { ...work.lines, [file.id]: picked! } });
                }}
              >
                Comment on this line
              </button>
            </>
          ) : (
            <>
              <p role="status">
                {good
                  ? 'Right: this is the line that matters.'
                  : 'Not this one. The line that matters is marked green in the diff.'}
              </p>
              <button type="button" className="bt pr gate-next" onClick={onNext}>
                Choose the comment
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <p className="gate-ask">Which comment do you leave?</p>
          <Options
            label="Which comment do you leave?"
            options={file.issue!.comments.map(({ text }) => text)}
            onPick={(index) => onSave({ comments: { ...work.comments, [file.id]: index } })}
          />
          <p className="mu">Your comment is final: it goes straight to the agent.</p>
        </>
      )}
    </>
  );
};

const Debrief = ({
  item,
  work,
  twisted,
}: {
  item: PullRequestCase;
  work: Work;
  twisted: boolean;
}) => {
  const issues = issuesOf(item);
  const expected = item.expect.filter((q) => work.expect[q.id] === q.right).length;
  const judged = item.files.filter((f) => work.kinds[f.id] === kindIndex(f)).length;
  const commented = issues.filter((f) => work.comments[f.id] === f.issue!.best).length;
  const decided = DECISIONS[work.decision.decision ?? -1];
  const decisionHit = decided?.id === item.decision;
  return (
    <div className="gate-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        Expectations right on {expected} of {item.expect.length}, files judged right on {judged} of{' '}
        {item.files.length}, best comment on {commented} of {issues.length}.
      </p>
      <ul>
        {item.files.map((f) => {
          const best = f.issue?.comments[f.issue.best];
          const chosen = f.issue?.comments[work.comments[f.id] ?? -1];
          const kindHit = work.kinds[f.id] === kindIndex(f);
          const lineHit = !f.issue || f.issue.lines.includes(work.lines[f.id] ?? -1);
          const hit = kindHit && lineHit && chosen === best;
          return (
            <li key={f.id} className={hit ? 'hit' : 'miss'}>
              <strong>
                {hit ? '✓' : '✗'} {f.file}
              </strong>{' '}
              {kindLabel(f.kind)}. <InlineMarkdown text={f.why} />
              {!lineHit && (
                <span className="mu">
                  {' '}
                  The line to comment on: <code>{f.diff[f.issue!.lines[0]!]!.trim()}</code>
                </span>
              )}
              {chosen && chosen !== best && (
                <span className="mu">
                  {' '}
                  Your comment: <InlineMarkdown text={chosen.why} /> Better: “
                  <InlineMarkdown text={best!.text} />”
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <span className="lbl">The second version</span>
      {twisted ? (
        <>
          <ul>
            {issues.map((f) => {
              const { fixed, why } = f.issue!.reply;
              const hit = work.fixes[f.id] === (fixed ? 0 : 1);
              return (
                <li key={f.id} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {FIX_ANSWERS[fixed ? 0 : 1]}: {f.file}
                  </strong>{' '}
                  <InlineMarkdown text={why} />
                </li>
              );
            })}
            <li className={decisionHit ? 'hit' : 'miss'}>
              <strong>
                {decisionHit ? '✓' : '✗'} {decisionLabel(item.decision)}
              </strong>{' '}
              {item.decisionWhy}
              {decided && !decisionHit && <span className="mu"> You chose: {decided.label}.</span>}
            </li>
          </ul>
          <span className="lbl">A message that would work</span>
          <p className="check-model">
            <InlineMarkdown text={item.modelMessage} />
          </p>
        </>
      ) : (
        <p className="mu">The second version never arrived: review every file first.</p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
