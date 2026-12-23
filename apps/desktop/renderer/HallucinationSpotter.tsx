import { useMemo, useState } from 'react';
import {
  defaultCheck,
  INSTRUMENTS,
  SPOT_CASES,
  type AnswerLine,
  type Instrument,
  type SpotCase,
} from './hallucination-cases.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog } from './lab-engine.js';
import './hallucination-spotter.css';

interface Check {
  readonly line: string;
  readonly tool: Instrument;
}

type Verdict = 'real' | 'fake';

interface Ruling {
  readonly verdict: Verdict;
  readonly note: string;
}

const TOOLS: readonly Instrument[] = ['registry', 'docs', 'run'];

/** Extra checks beyond one per claim: room for a second look, not for checking everything. */
const SPARE_CHECKS = 2;

/** Fields the old seeded-issue version of this tool saved. */
const LEGACY_FIELDS = ['flagged'] as const;

const readChecks = (raw: string | undefined): Check[] => {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (item): item is Check =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as Check).line === 'string' &&
            TOOLS.includes((item as Check).tool),
        )
      : [];
  } catch {
    return [];
  }
};

const readRulings = (raw: string | undefined): Record<string, Ruling> => {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter(
        ([, ruling]) =>
          typeof ruling === 'object' &&
          ruling !== null &&
          ((ruling as Ruling).verdict === 'real' || (ruling as Ruling).verdict === 'fake') &&
          typeof (ruling as Ruling).note === 'string',
      ),
    ) as Record<string, Ruling>;
  } catch {
    return {};
  }
};

interface Entry {
  readonly id: string;
  readonly number: number;
  readonly line: AnswerLine;
  readonly late: boolean;
}

const entriesOf = (item: SpotCase, twisted: boolean): Entry[] => [
  ...item.answer.map((line, index) => ({ id: `a${index}`, number: index + 1, line, late: false })),
  ...(twisted
    ? [{ id: 'c', number: item.answer.length + 1, line: item.correction.line, late: true }]
    : []),
];

/** The saved summary the Guide and the Scorer read. */
const summary = (
  item: SpotCase,
  entries: readonly Entry[],
  checks: readonly Check[],
  rulings: Readonly<Record<string, Ruling>>,
) => {
  const touched = entries.filter(
    ({ id }) => rulings[id] || checks.some((check) => check.line === id),
  );
  return [
    `Request: "${item.request}" (${item.language})`,
    'Lines the learner checked or ruled:',
    ...(touched.length
      ? touched.map(({ id, number, line, late }) => {
          const used = checks.filter((check) => check.line === id).map((check) => check.tool);
          const ruling = rulings[id];
          return `- ${late ? 'correction' : `line ${number}`} "${line.text.trim()}": checks [${used.join(', ') || 'none'}] → ${ruling ? `ruled ${ruling.verdict.toUpperCase()}${ruling.note.trim() ? ` (evidence: ${ruling.note.trim()})` : ''}` : 'not ruled'}`;
        })
      : ['- nothing yet']),
    `Lines not looked at: ${entries.length - touched.length} of ${entries.length}.`,
  ].join('\n');
};

/**
 * Hallucination Spotter, a case file: the AI's answer is the evidence. The learner picks a line
 * they doubt, checks it with the instrument that fits (package registry, official docs, a small
 * test run) within a limited budget, then rules it real or fake with the evidence. Wrong
 * instruments tell them nothing, and running an unverified package is stopped as unsafe. Once
 * they rule two lines the AI sends a "correction" (the twist), which may be invented too.
 * After the verdict the case closes and a debrief shows the truth, and the check that fit best.
 */
export const HallucinationSpotter = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(SPOT_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const checks = useMemo(() => readChecks(session?.checks), [session?.checks]);
  const rulings = useMemo(() => readRulings(session?.rulings), [session?.rulings]);
  const closed = caseClosed(readCaseLog(session), item.id);
  const entries = entriesOf(item, twisted);
  const [selected, setSelected] = useState<string | null>(null);
  const current = entries.find(({ id }) => id === selected) ?? null;

  const budget = item.answer.filter((line) => line.claim).length + SPARE_CHECKS + (twisted ? 1 : 0);
  const left = Math.max(0, budget - checks.length);

  const save = (next: { checks?: Check[]; rulings?: Record<string, Ruling> }) => {
    const nextChecks = next.checks ?? checks;
    const nextRulings = next.rulings ?? rulings;
    if (next.checks) onChangeField('checks', JSON.stringify(nextChecks));
    if (next.rulings) onChangeField('rulings', JSON.stringify(nextRulings));
    onChangeField('result', summary(item, entries, nextChecks, nextRulings));
    for (const field of LEGACY_FIELDS) if (session?.[field]) onChangeField(field, '');
    // The AI answers the learner's doubts once they have ruled on two lines.
    if (!twisted && Object.keys(nextRulings).length >= 2) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const check = (id: string, tool: Instrument) => {
    if (closed || left === 0 || checks.some((c) => c.line === id && c.tool === tool)) return;
    save({ checks: [...checks, { line: id, tool }] });
  };

  const rule = (id: string, verdict: Verdict) => {
    if (closed) return;
    const old = rulings[id];
    const next = { ...rulings };
    if (old?.verdict === verdict) delete next[id];
    else next[id] = { verdict, note: old?.note ?? '' };
    save({ rulings: next });
  };

  const note = (id: string, text: string) => {
    const old = rulings[id];
    if (!old || closed) return;
    save({ rulings: { ...rulings, [id]: { ...old, note: text } } });
  };

  const outcome = (entry: Entry) => {
    const ruling = rulings[entry.id]?.verdict;
    const real = entry.line.claim ? entry.line.claim.real : true;
    if (!ruling) return entry.line.claim && !real ? 'missed' : '';
    return (ruling === 'real') === real ? 'right' : 'wrong';
  };

  const lineButton = (entry: Entry) => {
    const ruling = rulings[entry.id];
    const used = checks.filter((c) => c.line === entry.id).length;
    const result = closed ? outcome(entry) : '';
    return (
      <li key={entry.id}>
        <button
          type="button"
          className={`spot-line${selected === entry.id ? ' on' : ''}${result ? ` ${result}` : ''}`}
          aria-pressed={selected === entry.id}
          onClick={() => setSelected(selected === entry.id ? null : entry.id)}
        >
          {!item.prose && (
            <span className="spot-num" aria-hidden="true">
              {entry.late ? '↻' : entry.number}
            </span>
          )}
          <span className="spot-text">{entry.line.text}</span>
          <span className="spot-marks">
            {used > 0 && <span className="spot-checked">{used}×</span>}
            {ruling && (
              <span className={`spot-ruling ${ruling.verdict}`}>
                {ruling.verdict === 'real' ? 'Real' : 'Fake'}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  const late = entries.filter((entry) => entry.late);

  return (
    <section className="pn spot lab-fill" aria-label="Hallucination Spotter">
      <div className="ph">
        <span>Hallucination Spotter</span>
        <span className="tag">{Object.keys(rulings).length} ruled</span>
        <span className={`tag${left === 0 ? ' er' : ''}`} role="status">
          {left} {left === 1 ? 'check' : 'checks'} left
        </span>
      </div>
      <div className="spot-body">
        <div className="spot-evidence" aria-label="Evidence">
          <span className="lbl">Evidence · pick a line you doubt</span>
          <div className="spot-msg you">
            <span className="spot-who">You</span>
            <p>{item.request}</p>
          </div>
          <div className={`spot-msg ai${item.prose ? ' prose' : ''}`}>
            <span className="spot-who">AI · {item.language}</span>
            <ol className="spot-lines">{entries.filter((entry) => !entry.late).map(lineButton)}</ol>
          </div>
          {late.length > 0 && (
            <div className={`spot-msg ai late${item.prose ? ' prose' : ''}`}>
              <span className="spot-who">AI · correction</span>
              <p className="spot-lead">{item.correction.lead}</p>
              <ol className="spot-lines">{late.map(lineButton)}</ol>
            </div>
          )}
        </div>

        <div className="spot-desk" aria-label="Verification desk">
          {closed ? (
            <Debrief item={item} entries={entries} checks={checks} rulings={rulings} />
          ) : current ? (
            <>
              <span className="lbl">Verification desk</span>
              <p className="spot-quote">{current.line.text}</p>
              <div className="spot-tools" role="group" aria-label="Checks">
                {TOOLS.map((tool) => {
                  const done = checks.some((c) => c.line === current.id && c.tool === tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      className={`bt sm${done ? ' used' : ''}`}
                      disabled={done || left === 0}
                      onClick={() => check(current.id, tool)}
                    >
                      {INSTRUMENTS[tool].verb}
                    </button>
                  );
                })}
              </div>
              <ol className="spot-results" aria-label="Check results">
                {checks
                  .filter((c) => c.line === current.id)
                  .map((c) => (
                    <li key={c.tool}>
                      <span className="spot-tool">{INSTRUMENTS[c.tool].label}</span>
                      <code>
                        {current.line.claim?.checks[c.tool] ?? defaultCheck(c.tool, current.line)}
                      </code>
                    </li>
                  ))}
              </ol>
              {left === 0 && (
                <p className="sm mu">
                  No checks left. Rule on what you have found, as you would with a deadline.
                </p>
              )}
              <span className="lbl">Your ruling</span>
              <div className="spot-rule" role="group" aria-label="Ruling">
                {(['real', 'fake'] as const).map((verdict) => (
                  <button
                    key={verdict}
                    type="button"
                    className={`bt sm spot-${verdict}`}
                    aria-pressed={rulings[current.id]?.verdict === verdict}
                    onClick={() => rule(current.id, verdict)}
                  >
                    {verdict === 'real' ? 'It’s real' : 'It’s fake'}
                  </button>
                ))}
              </div>
              {rulings[current.id] && (
                <input
                  className="in"
                  maxLength={300}
                  value={rulings[current.id]!.note}
                  aria-label="What did you find?"
                  placeholder="What did you find? (the evidence for your ruling)"
                  onChange={(event) => note(current.id, event.currentTarget.value)}
                />
              )}
            </>
          ) : (
            <div className="spot-empty">
              <span className="lbl">Verification desk</span>
              <p>
                Pick a line of the answer that you doubt. Check it with the right instrument, then
                rule it real or fake.
              </p>
              <ul className="sm mu">
                <li>
                  <strong>Registry</strong> for packages: does it exist, and is it the one you
                  meant?
                </li>
                <li>
                  <strong>Docs</strong> for methods, options, endpoints, facts and links.
                </li>
                <li>
                  <strong>Run</strong> a small test for code, never for a package you have not
                  verified.
                </li>
              </ul>
              <p className="sm mu">
                You have {budget} checks for this case: not enough to check everything three ways.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const Debrief = ({
  item,
  entries,
  checks,
  rulings,
}: {
  item: SpotCase;
  entries: readonly Entry[];
  checks: readonly Check[];
  rulings: Readonly<Record<string, Ruling>>;
}) => {
  const claims = entries.filter((entry) => entry.line.claim);
  const right = claims.filter(
    ({ id, line }) => rulings[id] && (rulings[id]!.verdict === 'real') === line.claim!.real,
  ).length;
  const falseAlarms = entries.filter(
    ({ id, line }) => !line.claim && rulings[id]?.verdict === 'fake',
  ).length;
  const unsafe = checks.filter(
    (c) =>
      c.tool === 'run' && entries.find(({ id }) => id === c.line)?.line.claim?.kind === 'package',
  ).length;
  return (
    <div className="spot-debrief" role="status">
      <span className="lbl">Case closed · debrief</span>
      <p>
        You ruled {right} of {claims.length} claims right
        {falseAlarms ? `, and called ${falseAlarms} ordinary line(s) fake` : ''}.
        {unsafe ? ' You tried to run an unverified package: check the registry first.' : ''}
      </p>
      <ul>
        {claims.map(({ id, number, late, line }) => {
          const claim = line.claim!;
          const ruling = rulings[id]?.verdict;
          const ok = ruling !== undefined && (ruling === 'real') === claim.real;
          const usedBest = checks.some((c) => c.line === id && c.tool === claim.best);
          return (
            <li key={id} className={ok ? 'hit' : 'miss'}>
              <strong>
                {ok ? '✓' : '✗'} {late ? 'Correction' : item.prose ? '' : `Line ${number}: `}
                {claim.subject} is {claim.real ? 'real' : 'fake'}
              </strong>
              {ruling ? ` (you said ${ruling})` : ' (not ruled)'}. {claim.why}{' '}
              <span className="mu">
                Best check: {INSTRUMENTS[claim.best].label.toLowerCase()}
                {usedBest ? ', and you used it.' : '.'}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="sm mu">
        Start a new case from the bar above. Every case is different, and a pass opens the next
        level.
      </p>
    </div>
  );
};
