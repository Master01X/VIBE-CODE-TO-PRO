import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BENCH_CASES,
  SUITE_SIZE,
  assertion,
  caught,
  report,
  suiteOf,
  testFile,
  testLines,
  type BenchCase,
  type Break,
  type Fails,
  type Fix,
  type Probe,
} from './test-bench-cases.js';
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
import './test-bench.css';

const MAX_TEST = 2000;
/** The agent's tests are answered with one of these, saved by index. */
const CALLS = ['Keep', 'Reject'] as const;
const NONE = 'None of my tests';

/** Everything the learner has answered. */
interface Work {
  /** The ids of the chosen tests. */
  readonly suite: Choices;
  /** Test id → the expected result chosen for it. */
  readonly expected: Choices;
  /** `picked` and `ran` once done; `read` and `fix` hold the chosen option. */
  readonly steps: Choices;
  /** Break id → the test that should fail, by its place in the case; past the end means none. */
  readonly breaks: Choices;
  readonly agentTests: Choices;
  readonly ownTest: string;
}

type Suite = ReturnType<typeof suiteOf>;

const caughtBy = (item: BenchCase, suite: Suite, broken: Break) =>
  caught(suite.all, broken.fails).map((probe) => item.probes.indexOf(probe));

/** Whether the learner named a test that fails, or rightly said that none does. */
const predicted = (item: BenchCase, suite: Suite, broken: Break, answer: number | undefined) => {
  const right = caughtBy(item, suite, broken);
  return right.length ? right.includes(answer ?? -1) : answer === item.probes.length;
};

const names = (probes: readonly Probe[]) => probes.map(({ name }) => `“${name}”`).join(', ');

/** The saved summary the Guide and the Scorer read. */
const summary = (item: BenchCase, work: Work, twisted: boolean) => {
  const suite = suiteOf(item, work.suite);
  const { picked, ran, read, fix } = work.steps;
  const found = caught(suite.own, item.bug.fails);
  return [
    `Function: ${item.fn}. Rule: ${item.rule}`,
    `Tests chosen${picked === undefined ? ' so far (not final)' : ''}: ${suite.own.length} of ${SUITE_SIZE}`,
    ...suite.own.map((p) => {
      const answer = p.options[work.expected[p.id] ?? -1];
      return `- ${p.name}: ${p.call} → expects ${answer ?? 'not answered'}${answer && answer !== p.expect ? ' (wrong)' : ''}`;
    }),
    ran === undefined
      ? 'First run: not done yet.'
      : `First run: ${found.length ? `the chosen tests caught the agent’s bug with ${names(found)}` : 'the chosen tests all passed and MISSED the agent’s bug; a teammate added the test that caught it'}.`,
    `What the failure says: ${item.read.options[read ?? -1] ?? 'not answered'}`,
    `Fix: ${item.fixes[fix ?? -1]?.text ?? 'not answered'}`,
    'Breaking the code on purpose:',
    ...item.breaks.map((b) => {
      const answer = work.breaks[b.id];
      if (answer === undefined) return `- ${b.now.trim()}: not answered`;
      const real = caught(suite.all, b.fails);
      return `- ${b.now.trim()}: said “${item.probes[answer]?.name ?? NONE}” (${predicted(item, suite, b, answer) ? 'right' : 'wrong'}); ${real.length ? `caught by ${names(real)}` : 'none of the tests catches it'}`;
    }),
    ...(twisted
      ? [
          'The agent’s tests:',
          ...item.agentTests.map(
            (t) =>
              `- ${t.code[0]} ${CALLS[work.agentTests[t.id] ?? -1]?.toUpperCase() ?? 'not answered'}`,
          ),
          `Own test for “${item.ask}”:`,
          work.ownTest.trim() || 'not written yet',
        ]
      : ['The agent’s tests: not arrived yet.']),
  ].join('\n');
};

/**
 * Test Bench, a case file in a terminal: the learner sees only the rule, picks five tests and
 * what they expect, then runs them on an agent's code. They read the failure, pick a fix, and
 * predict which test notices when the code is broken on purpose. Then the agent's own tests
 * arrive (the twist): each is kept or rejected, and the learner writes one test.
 */
export const TestBench = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(BENCH_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const work: Work = useMemo(
    () => ({
      suite: readChoices(session?.suite),
      expected: readChoices(session?.expected),
      steps: readChoices(session?.steps),
      breaks: readChoices(session?.breaks),
      agentTests: readChoices(session?.agentTests),
      ownTest: session?.ownTest ?? '',
    }),
    [
      session?.suite,
      session?.expected,
      session?.steps,
      session?.breaks,
      session?.agentTests,
      session?.ownTest,
    ],
  );
  // The question just answered stays up, with its marks, until the learner moves on. It is not
  // saved: coming back later opens on the first unanswered question.
  const [reviewing, setReviewing] = useState<string | null>(null);
  const suite = useMemo(() => suiteOf(item, work.suite), [item, work.suite]);

  const save = (next: Partial<Work>, review?: string) => {
    if (closed) return;
    const after = { ...work, ...next };
    for (const [field, value] of Object.entries(next))
      onChangeField(field, typeof value === 'string' ? value : JSON.stringify(value));
    const lands = !twisted && item.breaks.every(({ id }) => after.breaks[id] !== undefined);
    if (lands) onChangeField(CASE_FIELDS.twist, item.id);
    onChangeField('result', summary(item, after, twisted || lands));
    if (review) setReviewing(review);
  };
  const step = (id: string, value: number, review?: string) =>
    save({ steps: { ...work.steps, [id]: value } }, review);

  const { steps } = work;
  const answering = <T extends { readonly id: string }>(
    kind: string,
    list: readonly T[],
    answers: Choices,
  ) =>
    list.find(({ id }) => reviewing === `${kind}:${id}` && answers[id] !== undefined) ??
    list.find(({ id }) => answers[id] === undefined);
  const probe =
    steps.picked === undefined ? undefined : answering('expected', suite.own, work.expected);
  const stage =
    steps.picked === undefined
      ? 'pick'
      : probe
        ? 'expected'
        : steps.ran === undefined
          ? 'run'
          : steps.read === undefined || reviewing === 'read'
            ? 'read'
            : steps.fix === undefined || reviewing === 'fix'
              ? 'fix'
              : answering('breaks', item.breaks, work.breaks)
                ? 'breaks'
                : item.agentTests.some(({ id }) => work.agentTests[id] === undefined)
                  ? 'agent'
                  : 'own';
  const broken = stage === 'breaks' ? answering('breaks', item.breaks, work.breaks) : undefined;
  const agentTest =
    stage === 'agent'
      ? item.agentTests.find(({ id }) => work.agentTests[id] === undefined)
      : undefined;
  const failing = caught(suite.all, item.bug.fails);
  const picked = suite.own.length;
  // The way forward is always in sight: a new question shows from its top, and once it is
  // answered its button comes into view.
  const desk = useRef<HTMLDivElement>(null);
  const place = `${item.id}/${closed}/${stage}/${probe?.id}/${broken?.id}/${agentTest?.id}`;
  useEffect(() => {
    if (desk.current) desk.current.scrollTop = 0;
  }, [place]);
  const forward = reviewing !== null || (stage === 'pick' && picked === SUITE_SIZE);
  useEffect(() => {
    if (forward) desk.current?.querySelector('.gate-next')?.scrollIntoView?.({ block: 'nearest' });
  }, [place, forward]);
  const next = (label: string) => (
    <button type="button" className="bt pr gate-next" onClick={() => setReviewing(null)}>
      {label}
    </button>
  );

  return (
    <section className="pn gate checks bench lab-fill" aria-label="Test Bench">
      <div className="ph">
        <span>Test Bench · {item.project}</span>
        <span className="tag">
          {picked}/{SUITE_SIZE} tests
        </span>
      </div>
      <div className="gate-body">
        <Terminal
          item={item}
          work={work}
          suite={suite}
          stage={closed ? 'closed' : stage}
          probe={closed ? undefined : probe}
          broken={closed ? undefined : broken}
          agentTest={closed ? undefined : agentTest?.id}
          twisted={twisted}
        />
        <div ref={desk} className={`gate-desk${closed ? '' : ' asking'}`} aria-label="Your answer">
          {closed ? (
            <Debrief item={item} work={work} suite={suite} twisted={twisted} />
          ) : stage === 'pick' ? (
            <>
              <span className="lbl">
                Your tests · {picked} of {SUITE_SIZE} picked
              </span>
              <p className="gate-ask">Which five tests protect this rule best?</p>
              <p className="mu">Two tests that check the same thing find the same bug.</p>
              <div
                className="gate-options column"
                role="group"
                aria-label="Pick five tests"
                data-many
              >
                {item.probes.map((p) => {
                  const on = work.suite[p.id] !== undefined;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className="bt sm"
                      aria-pressed={on}
                      disabled={!on && picked >= SUITE_SIZE}
                      onClick={() => {
                        const rest = Object.fromEntries(
                          Object.entries(work.suite).filter(([id]) => id !== p.id),
                        );
                        save({ suite: on ? rest : { ...rest, [p.id]: 0 } });
                      }}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="bt pr gate-next"
                disabled={picked !== SUITE_SIZE}
                onClick={() => step('picked', 0)}
              >
                Use these five tests
              </button>
            </>
          ) : stage === 'expected' && probe ? (
            <>
              <span className="lbl">
                Expected result · Test {suite.own.indexOf(probe) + 1} of {picked}
              </span>
              <p className="gate-ask">It {probe.name}</p>
              <p className="gate-quote cmd">{probe.call}</p>
              <p className="mu">What must this give, going by the rule?</p>
              <Options
                label="Expected result"
                options={probe.options}
                chosen={work.expected[probe.id]}
                right={[probe.options.indexOf(probe.expect)]}
                onPick={(index) =>
                  save(
                    { expected: { ...work.expected, [probe.id]: index } },
                    `expected:${probe.id}`,
                  )
                }
              />
              {work.expected[probe.id] !== undefined && (
                <>
                  <p role="status">{probe.why}</p>
                  {next(probe === suite.own.at(-1) ? 'Finish the test file' : 'Next test')}
                </>
              )}
            </>
          ) : stage === 'run' ? (
            <>
              <span className="lbl">Your test file is ready</span>
              <p className="gate-ask">Run your tests on the agent’s code</p>
              <p>
                The agent says: “The code is done and it works.” Your five tests now check that,
                each with the result the rule asks for.
              </p>
              <button
                type="button"
                className="bt pr gate-next"
                onClick={() => {
                  step('ran', 0);
                  setReviewing(null);
                }}
              >
                Run npm test
              </button>
            </>
          ) : stage === 'read' ? (
            <>
              <span className="lbl">Read the failure</span>
              {suite.extra && (
                <p>
                  Your five tests all passed, but the code has a bug they did not see. A teammate
                  added one test, and it failed.
                </p>
              )}
              <p className="gate-ask">What does this failure tell you?</p>
              <Options
                label="What does this failure tell you?"
                options={item.read.options}
                chosen={steps.read}
                right={[item.read.right]}
                onPick={(index) => step('read', index, 'read')}
              />
              {steps.read !== undefined && (
                <>
                  <p role="status">
                    The rule asks for {failing[0]!.expect}, and the code gave{' '}
                    {item.bug.fails[failing[0]!.id]}.
                  </p>
                  {next('Fix it')}
                </>
              )}
            </>
          ) : stage === 'fix' ? (
            <>
              <span className="lbl">Fix the right side</span>
              <p className="gate-ask">What do you change?</p>
              <Options
                label="What do you change?"
                options={item.fixes.map(({ text }) => text)}
                chosen={steps.fix}
                right={[item.bestFix]}
                onPick={(index) => step('fix', index, 'fix')}
              />
              {steps.fix !== undefined && (
                <>
                  <p role="status">
                    <InlineMarkdown text={item.fixes[steps.fix]!.why} />
                    {steps.fix !== item.bestFix &&
                      ' Your teammate undoes this and corrects the code.'}
                  </p>
                  {next('Break it on purpose')}
                </>
              )}
            </>
          ) : broken ? (
            <>
              <span className="lbl">
                Break it on purpose · {item.breaks.indexOf(broken) + 1} of {item.breaks.length}
              </span>
              <p>
                The code is right now. On the left, you break one line to see if your tests notice.
              </p>
              <p className="gate-ask">Which test turns red?</p>
              <Options
                label="Which test turns red?"
                options={[...suite.all.map(({ name }) => name), NONE]}
                chosen={
                  work.breaks[broken.id] === undefined
                    ? undefined
                    : work.breaks[broken.id] === item.probes.length
                      ? suite.all.length
                      : suite.all.indexOf(item.probes[work.breaks[broken.id]!]!)
                }
                right={
                  caught(suite.all, broken.fails).length
                    ? caught(suite.all, broken.fails).map((p) => suite.all.indexOf(p))
                    : [suite.all.length]
                }
                onPick={(index) => {
                  const chosen = suite.all[index];
                  const place = chosen ? item.probes.indexOf(chosen) : item.probes.length;
                  save({ breaks: { ...work.breaks, [broken.id]: place } }, `breaks:${broken.id}`);
                }}
              />
              {work.breaks[broken.id] !== undefined && (
                <>
                  <p role="status">
                    {broken.what}{' '}
                    {caught(suite.all, broken.fails).length
                      ? 'Your tests notice it.'
                      : `Your tests stay green. Missing: “${caught(item.probes, broken.fails)[0]!.name}”.`}
                  </p>
                  {next(broken === item.breaks.at(-1) ? 'See the agent’s tests' : 'Next break')}
                </>
              )}
            </>
          ) : agentTest ? (
            <>
              <span className="lbl">
                The agent’s tests · {item.agentTests.indexOf(agentTest) + 1} of{' '}
                {item.agentTests.length}
              </span>
              <pre className="gate-quote cmd">{agentTest.code.join('\n')}</pre>
              <p className="gate-ask">Could this test catch a real bug?</p>
              <Options
                label="Keep or reject"
                options={CALLS}
                onPick={(index) =>
                  save({ agentTests: { ...work.agentTests, [agentTest.id]: index } })
                }
              />
              <p className="mu">Keep it only if it fits the rule. Your answer is final.</p>
            </>
          ) : (
            <>
              <span className="lbl">A test of your own</span>
              <label className="gate-ask" htmlFor="bench-test">
                <InlineMarkdown text={item.ask} />
              </label>
              <p className="mu">
                Write it as code, like the tests on the left: a name that says the behaviour, a call
                to {item.fn}, and an expect that can fail.
              </p>
              <textarea
                id="bench-test"
                className="check-request"
                spellCheck={false}
                maxLength={MAX_TEST}
                value={work.ownTest}
                onChange={(event) => save({ ownTest: event.target.value })}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
};

/** Answer buttons; once `chosen` is set they lock and, with `right`, show the marks. */
const Options = ({
  label,
  options,
  chosen,
  right = [],
  onPick,
}: {
  label: string;
  options: readonly string[];
  chosen?: number | undefined;
  /** Every option that is right: a break can turn more than one test red. */
  right?: readonly number[];
  onPick: (index: number) => void;
}) => (
  <div className="gate-options column" role="group" aria-label={label}>
    {options.map((text, index) => {
      const mark =
        chosen === undefined
          ? ''
          : right.includes(index)
            ? ' right'
            : index === chosen
              ? ' wrong'
              : '';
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

const Diff = ({ lines }: { lines: readonly string[] }) => (
  <pre className="check-diff">
    {lines.map((line, index) => (
      <span key={index} className={line.startsWith('+') ? 'add' : 'del'}>
        {line}
      </span>
    ))}
  </pre>
);

const Report = ({ lines }: { lines: readonly string[] }) => {
  const red = lines[0]!.startsWith('✗');
  return (
    <pre className="bench-report">
      {lines.map((line, index) => (
        <span
          key={index}
          className={
            /^\s*✓/.test(line) || (!red && index === lines.length - 1)
              ? 'pass'
              : /^\s*(✗|Tests)/.test(line)
                ? 'fail'
                : undefined
          }
        >
          {line}
        </span>
      ))}
    </pre>
  );
};

/** What the chosen fix does to the project, and what the tests say about it. */
const fixResult = (item: BenchCase, fix: Fix, suite: readonly Probe[]) => {
  const failing = caught(suite, item.bug.fails);
  if (typeof fix.change === 'object')
    return {
      diff: [`- ${item.bug.now}`, `+ ${fix.change.now}`],
      lines: report(item, suite, fix.change.fails),
    };
  const { change } = fix;
  return {
    diff: failing.flatMap((p) =>
      change === 'flip'
        ? [`-   ${assertion(p)}`, `+   ${assertion(p, item.bug.fails[p.id])}`]
        : [`- ${testLines(p)[0]}`, `+ ${testLines(p)[0]!.replace('it(', 'it.skip(')}`],
    ),
    lines: report(item, suite, {}, change === 'skip' ? failing.length : 0),
  };
};

/** The project as a terminal: the rule, the test file, and every run so far. */
const Terminal = ({
  item,
  work,
  suite,
  stage,
  probe,
  broken,
  agentTest,
  twisted,
}: {
  item: BenchCase;
  work: Work;
  suite: Suite;
  stage: string;
  probe: Probe | undefined;
  broken: Break | undefined;
  agentTest: string | undefined;
  twisted: boolean;
}) => {
  const { steps } = work;
  const term = useRef<HTMLDivElement>(null);
  const ran = steps.ran !== undefined;
  const fix = item.fixes[steps.fix ?? -1];
  const tried = item.breaks.filter(({ id }) => work.breaks[id] !== undefined);
  const now =
    stage === 'expected' ? 'file' : stage === 'read' ? 'first' : stage === 'fix' ? 'code' : stage;
  // Bring the newest part into view; one taller than the terminal shows from its top.
  const place = `${item.id}/${stage}/${probe?.id}/${broken?.id}/${agentTest}/${steps.fix}/${tried.length}`;
  useEffect(() => {
    const box = term.current;
    const active = box?.querySelector<HTMLElement>('.check-finding.on');
    if (box && stage === 'own') box.scrollTop = box.scrollHeight;
    if (!box || !active) return;
    active.scrollIntoView?.({ block: 'nearest' });
    if (active.offsetHeight > box.clientHeight)
      box.scrollTop +=
        active.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientTop;
  }, [place, stage]);
  const part = (id: string) => ({
    className: `gate-turn check-finding${now === id ? ' on' : ''}`,
    'aria-current': now === id ? ('step' as const) : undefined,
  });
  const shown = (p: Probe) =>
    ran || (work.expected[p.id] !== undefined && steps.picked !== undefined);
  const file = item.file.split('/').at(-1);

  return (
    <div ref={term} className="gate-term" aria-label="Test runner">
      <div {...part('pick')}>
        <p className="gate-line cmd">$ cat rule.txt</p>
        <p className="gate-line">{item.rule}</p>
        {!ran && (
          <p className="gate-line mu">
            (the agent’s {item.file} stays closed: a test comes from the rule, not from the code)
          </p>
        )}
      </div>
      {suite.own.length > 0 && (
        <div {...part(stage === 'run' ? 'run' : 'file')}>
          <p className="gate-line mu">{testFile(item)}</p>
          <pre className="bench-code">
            {`import { describe, expect, it } from 'vitest';\nimport { ${item.fn} } from './${file}';\n\ndescribe('${item.fn}', () => {\n`}
            {suite.own.map((p) => (
              <TestCode key={p.id} probe={p} known={shown(p)} on={p === probe} />
            ))}
            {'});'}
          </pre>
        </div>
      )}
      {ran && (
        <>
          {suite.extra && (
            <div className="gate-turn check-finding">
              <p className="gate-line cmd">$ npm test</p>
              <Report lines={report(item, suite.own, item.bug.fails)} />
              <p className="gate-line">
                <span className="gate-who">teammate</span> All green, but I found a bug. This test
                was missing:
              </p>
              <pre className="bench-code">{testLines(suite.extra).join('\n')}</pre>
            </div>
          )}
          <div {...part('first')}>
            <p className="gate-line cmd">$ npm test</p>
            <Report lines={report(item, suite.all, item.bug.fails)} />
          </div>
          <div {...part('code')}>
            <p className="gate-line mu">{item.file}, written by the agent</p>
            <pre className="bench-code">
              {item.source.map((line) => (line === item.bug.was ? item.bug.now : line)).join('\n')}
            </pre>
            {fix && <Run {...fixResult(item, fix, suite.all)} />}
          </div>
        </>
      )}
      {fix && stage !== 'fix' && (
        <div className="gate-turn check-finding">
          <p className="gate-line mu">{item.file}, corrected</p>
          <pre className="bench-code">{item.source.join('\n')}</pre>
          <Report lines={report(item, suite.all, {})} />
        </div>
      )}
      {fix &&
        stage !== 'fix' &&
        item.breaks.map((b) =>
          b === broken || work.breaks[b.id] !== undefined ? (
            <div key={b.id} {...part(b === broken ? 'breaks' : '')}>
              <p className="gate-line">
                <span className="gate-who">you</span> Break {item.breaks.indexOf(b) + 1}, on purpose
              </p>
              {work.breaks[b.id] === undefined ? (
                <Diff lines={[`- ${b.was}`, `+ ${b.now}`]} />
              ) : (
                <Run diff={[`- ${b.was}`, `+ ${b.now}`]} lines={report(item, suite.all, b.fails)} />
              )}
            </div>
          ) : null,
        )}
      {twisted && !broken && (
        <>
          <p className="gate-line">
            <span className="gate-who">agent</span> I added tests of my own. More tests, more
            safety!
          </p>
          {item.agentTests.map((t) => {
            const call = CALLS[work.agentTests[t.id] ?? -1];
            return (
              <div key={t.id} {...part(t.id === agentTest ? 'agent' : '')}>
                <pre className="bench-code">{t.code.join('\n')}</pre>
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

const TestCode = ({ probe, known, on }: { probe: Probe; known: boolean; on: boolean }) => {
  const text = `${testLines(probe)
    .map((line) => `  ${line}`)
    .join('\n')}\n\n`;
  if (known) return on ? <strong>{text}</strong> : text;
  const open = `  it('${probe.name}', () => {\n    // expected result: not decided yet\n  });\n\n`;
  return on ? <strong>{open}</strong> : open;
};

const Run = ({ diff, lines }: { diff: readonly string[]; lines: readonly string[] }) => (
  <>
    <Diff lines={diff} />
    <p className="gate-line cmd">$ npm test</p>
    <Report lines={lines} />
  </>
);

const Debrief = ({
  item,
  work,
  suite,
  twisted,
}: {
  item: BenchCase;
  work: Work;
  suite: Suite;
  twisted: boolean;
}) => {
  const checks: { id: string; what: string; fails: Fails }[] = [
    {
      id: 'bug',
      what: `The agent’s bug: ${item.read.options[item.read.right]!}`,
      fails: item.bug.fails,
    },
    ...item.breaks,
  ];
  const strong = checks.filter(({ fails }) => caught(suite.own, fails).length).length;
  const expected = suite.own.filter(
    (p) => p.options[work.expected[p.id] ?? -1] === p.expect,
  ).length;
  const foreseen = item.breaks.filter((b) => predicted(item, suite, b, work.breaks[b.id])).length;
  const readHit = work.steps.read === item.read.right;
  const fix = item.fixes[work.steps.fix ?? -1];
  const best = item.fixes[item.bestFix]!;
  return (
    <div className="gate-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        Your five tests catch {strong} of {checks.length} problems. Expected results right on{' '}
        {expected} of {suite.own.length}, breaks predicted on {foreseen} of {item.breaks.length}.
      </p>
      <ul>
        {checks.map(({ id, what, fails }) => {
          const own = caught(suite.own, fails);
          return (
            <li key={id} className={own.length ? 'hit' : 'miss'}>
              <strong>{own.length ? '✓ Caught' : '✗ Missed'}</strong> {what}{' '}
              <span className="mu">
                {own.length
                  ? `By ${names(own)}.`
                  : `A test that catches it: “${caught(item.probes, fails)[0]!.name}”.`}
              </span>
            </li>
          );
        })}
      </ul>
      <span className="lbl">The failure and the fix</span>
      <ul>
        <li className={readHit ? 'hit' : 'miss'}>
          <strong>{readHit ? '✓' : '✗'} Reading it</strong> {item.read.options[item.read.right]}
        </li>
        <li className={fix === best ? 'hit' : 'miss'}>
          <strong>{fix === best ? '✓' : '✗'} Fixing it</strong>{' '}
          <InlineMarkdown text={`${best.text}. ${best.why}`} />
          {fix && fix !== best && (
            <span className="mu">
              {' '}
              You chose “<InlineMarkdown text={fix.text} />
              ”. <InlineMarkdown text={fix.why} />
            </span>
          )}
        </li>
      </ul>
      <span className="lbl">The agent’s tests</span>
      {twisted ? (
        <>
          <ul>
            {item.agentTests.map((t) => {
              const hit = work.agentTests[t.id] === (t.keep ? 0 : 1);
              return (
                <li key={t.id} className={hit ? 'hit' : 'miss'}>
                  <strong>
                    {hit ? '✓' : '✗'} {t.keep ? 'Keep' : 'Reject'}
                  </strong>{' '}
                  <code>{t.code.find((line) => line.startsWith('it'))}</code>{' '}
                  <InlineMarkdown text={t.why} />
                </li>
              );
            })}
          </ul>
          <span className="lbl">A test that would work</span>
          <pre className="gate-quote cmd">{item.model.join('\n')}</pre>
        </>
      ) : (
        <p className="mu">The agent’s tests never arrived: try every break first.</p>
      )}
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
