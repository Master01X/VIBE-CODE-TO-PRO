import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { GitPlayground } from './GitPlayground.js';

const GIT_ID: SpecPackToolId = 'git-playground';
const DEBUG_ID: SpecPackToolId = 'debug-lab';
const DATA_ID: SpecPackToolId = 'data-api-lab';

type Session = Record<string, string>;
const sessionFor = (content: SpecPackToolScreenProps['content'], toolId: SpecPackToolId): Session =>
  content.toolSessions[toolId] ?? {};
const stringField = (session: Session, field: string, fallback = ''): string =>
  session[field] ?? fallback;
const numberField = (session: Session, field: string, fallback: number): number =>
  Number.isFinite(Number(session[field])) ? Number(session[field]) : fallback;
const boolField = (session: Session, field: string, fallback = false): boolean =>
  session[field] === undefined ? fallback : session[field] === 'true';
const stringList = (session: Session, field: string): string[] => {
  try {
    const value: unknown = JSON.parse(session[field] ?? '[]');
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};
const encode = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? 'null');

const initialJson = '[{"id":1,"name":"Read","streak":6},{"id":2,"name":"Run","streak":2}]';
const debugSteps = ['Reproduce', 'Isolate', 'Hypothesize', 'Test', 'Fix', 'Confirm'];
const initialChecks = ['Reproduce', 'Isolate'];

const safeRows = (raw: string): Record<string, unknown>[] => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (row): row is Record<string, unknown> =>
            typeof row === 'object' && row !== null && !Array.isArray(row),
        )
      : [];
  } catch {
    return [];
  }
};

const printable = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : value === null
      ? 'null'
      : JSON.stringify(value);

export function PhaseTwoDeveloperTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const debug = sessionFor(content, DEBUG_ID);
  const data = sessionFor(content, DATA_ID);
  const debugChecks = debug.checks === undefined ? initialChecks : stringList(debug, 'checks');
  const hypothesis = stringField(
    debug,
    'hypothesis',
    'The date comparison uses strings, so "2026-11-9" sorts after "2026-11-10".',
  );
  const fixApplied = boolField(debug, 'fixApplied');
  const jsonText = stringField(data, 'jsonText', initialJson);
  const rows = safeRows(jsonText);
  const apiLimit = numberField(data, 'apiLimit', 2);
  const apiCalled = boolField(data, 'apiCalled');
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];

  const toggleDebugStep = (step: string) => {
    const next = debugChecks.includes(step)
      ? debugChecks.filter((item) => item !== step)
      : [...debugChecks, step];
    onChangeToolField(DEBUG_ID, 'checks', JSON.stringify(next));
    onChangeToolField(
      DEBUG_ID,
      'result',
      `Debug exercise: ${next.length} of ${debugSteps.length} steps marked complete${fixApplied ? '; fix hypothesis recorded' : ''}.`,
    );
  };
  const saveDebugField = (field: string, value: unknown) => {
    onChangeToolField(DEBUG_ID, field, encode(value));
    onChangeToolField(
      DEBUG_ID,
      'result',
      `Debug exercise: ${debugChecks.length} of ${debugSteps.length} steps marked complete${field === 'fixApplied' && value ? '; fix hypothesis recorded' : ''}.`,
    );
  };
  const saveJson = (value: string) => {
    onChangeToolField(DATA_ID, 'jsonText', value);
    const nextRows = safeRows(value);
    onChangeToolField(
      DATA_ID,
      'result',
      `Local JSON preview: ${nextRows.length} row${nextRows.length === 1 ? '' : 's'} parsed. ${nextRows.length ? `Columns: ${[...new Set(nextRows.flatMap((row) => Object.keys(row)))].join(', ') || 'none'}.` : 'Correct the JSON to see a table.'}`,
    );
  };
  const callMock = () => {
    onChangeToolField(DATA_ID, 'apiCalled', 'true');
    onChangeToolField(
      DATA_ID,
      'result',
      `Local API mock returned ${Math.min(apiLimit, rows.length)} of ${rows.length} parsed rows. No network request was made.`,
    );
  };

  return (
    <div className="phase-tools phase-tools-two">
      <header className="phase-tools-heading">
        <h1 className="h1">Make a safe change, find the cause, inspect the shape</h1>
        <p className="mu">
          Git and API actions are local simulations. No Git command or network request is made.
        </p>
      </header>

      <SpecPackTool toolId="git-playground">
        <GitPlayground
          session={content.toolSessions[GIT_ID]}
          onChangeField={(field, value) => onChangeToolField(GIT_ID, field, value)}
        />
      </SpecPackTool>

      <div className="phase-tools-grid phase-developer-grid">
        <SpecPackTool toolId="debug-lab">
          <section className="pn">
            <div className="ph">
              <span>Debug Lab</span>
              <span className="tag">Output: bug report</span>
            </div>
            <div className="pb">
              <p className="r">
                <span className="tag er">Seeded bug</span>
                <strong>Streak never resets after a missed day</strong>
              </p>
              <div className="phase-debug-steps">
                {debugSteps.map((step, index) => {
                  const checked = debugChecks.includes(step);
                  const active =
                    !checked && (index === 0 || debugChecks.includes(debugSteps[index - 1]!));
                  return (
                    <label className={`r phase-debug-step${active ? ' active' : ''}`} key={step}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDebugStep(step)}
                      />
                      <strong>
                        {index + 1} {step}
                      </strong>
                      {step === 'Reproduce' && (
                        <span className="sm mu">Check in, skip a day, reopen</span>
                      )}
                      {step === 'Isolate' && (
                        <span className="sm mu">resetStreak() is never called</span>
                      )}
                    </label>
                  );
                })}
              </div>
              <label className="lbl" htmlFor="phase-debug-hypothesis">
                Hypothesis / input
              </label>
              <textarea
                id="phase-debug-hypothesis"
                className="in phase-debug-input"
                value={hypothesis}
                onChange={(event) => saveDebugField('hypothesis', event.target.value)}
              />
              <div className="code phase-diff">
                <span className="del">- if (last &lt; today) streak = 0</span>
                <span className="add">+ if (daysBetween(last, today) &gt; 1) streak = 0</span>
              </div>
              <label className="r phase-check-row">
                <input
                  type="checkbox"
                  checked={fixApplied}
                  onChange={(event) => saveDebugField('fixApplied', event.target.checked)}
                />
                <span>I tested the fix with a missed-day example</span>
              </label>
              <div className="r wr">
                {['Console', 'Network', 'Stack trace'].map((tool) => (
                  <button
                    className={`bt sm${stringField(debug, 'evidence') === tool ? ' pr' : ''}`}
                    type="button"
                    key={tool}
                    aria-pressed={stringField(debug, 'evidence') === tool}
                    onClick={() => saveDebugField('evidence', tool)}
                  >
                    {tool}
                  </button>
                ))}
              </div>
              <p className="sm mu">
                Code is illustrative; no debugger, console, or network panel is opened.
              </p>
            </div>
            <div className="ft">
              <span>Reproduce → isolate → hypothesize → test → fix → confirm.</span>
              <span className="tag">
                {debugChecks.length} / {debugSteps.length}
              </span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="data-api-lab">
          <section className="pn">
            <div className="ph">
              <span>Data and API Lab</span>
              <span className="tag">Output: notebook</span>
            </div>
            <div className="pb">
              <label className="lbl" htmlFor="phase-data-json">
                JSON to table · edit the local sample
              </label>
              <textarea
                id="phase-data-json"
                className="in mono phase-json-input"
                spellCheck={false}
                value={jsonText}
                onChange={(event) => saveJson(event.target.value)}
              />
              {rows.length > 0 ? (
                <div className="phase-table-wrap">
                  <table className="tbl">
                    <thead>
                      <tr>
                        {columns.map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, index) => (
                        <tr key={`${String(row.id ?? index)}-${index}`}>
                          {columns.map((column) => (
                            <td key={column}>{printable(row[column])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="msg er">JSON must be an array of objects to render a table.</p>
              )}
              <div className="r phase-tools-add">
                <span className="tag ok">GET · mock</span>
                <label className="sm mu" htmlFor="phase-api-limit">
                  Rows
                </label>
                <input
                  id="phase-api-limit"
                  className="in phase-api-limit"
                  type="number"
                  min={0}
                  max={100}
                  value={apiLimit}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    const safeLimit = Number.isFinite(next) ? Math.min(100, Math.max(0, next)) : 0;
                    onChangeToolField(DATA_ID, 'apiLimit', String(safeLimit));
                    onChangeToolField(
                      DATA_ID,
                      'result',
                      `Mock request prepared with a ${safeLimit}-row limit; no network request was made.`,
                    );
                  }}
                />
                <button className="bt pr" type="button" onClick={callMock}>
                  Call mock
                </button>
              </div>
              <div className="r wr">
                <span className="tag">API key = fictional secret</span>
                <span className="tag">Rate limit: example</span>
                <span className="tag ac">
                  {apiCalled
                    ? `Mock · ${Math.min(apiLimit, rows.length)} rows`
                    : 'Mock response ready'}
                </span>
              </div>
              <p className="msg tu">
                What would a check-ins table need so each row points back to one habit?
              </p>
              <p className="sm mu">
                This API fixture is local-only; the key label is illustrative and not a real
                credential.
              </p>
            </div>
            <div className="ft">
              <span>Malformed JSON stays in the editor until corrected.</span>
              <span className="tag ok">{rows.length} rows parsed</span>
            </div>
          </section>
        </SpecPackTool>
      </div>
    </div>
  );
}
