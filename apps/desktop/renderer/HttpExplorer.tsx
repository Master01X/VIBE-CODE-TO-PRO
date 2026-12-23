import { useMemo, useState } from 'react';
import { HTTP_CASES, missionStatus as done, sentRequests, type HttpCase } from './http-cases.js';
import {
  apiDocs,
  METHODS,
  sendRequest,
  STATUS_TEXT,
  type HeaderRow,
  type LogEntry,
  type Method,
  type SimResponse,
} from './http-sim.js';
import { CASE_FIELDS, caseClosed, currentCase, readCaseLog } from './lab-engine.js';
import { LabSide } from './lab-side-slot.js';
import './http-explorer.css';

const MAX_LOG = 40;
/** Fields the old preset version of this tool saved. */
const LEGACY_FIELDS = ['presetId', 'sent'] as const;
const PREDICTIONS = [200, 201, 204, 400, 401, 404, 405, 409, 410, 415, 429, 500] as const;

const isHeaderRows = (value: unknown): value is HeaderRow[] =>
  Array.isArray(value) &&
  value.every(
    (row) =>
      typeof row === 'object' &&
      row !== null &&
      typeof (row as HeaderRow).name === 'string' &&
      typeof (row as HeaderRow).value === 'string',
  );

const parseJson = <T,>(
  raw: string | undefined,
  valid: (value: unknown) => value is T,
  fallback: T,
): T => {
  if (!raw) return fallback;
  try {
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
};

const isLog = (value: unknown): value is LogEntry[] =>
  Array.isArray(value) &&
  value.every(
    (entry) =>
      typeof entry === 'object' &&
      entry !== null &&
      ((entry as LogEntry).kind === 'wait' ||
        ((entry as LogEntry).kind === 'request' &&
          typeof (entry as { response?: SimResponse }).response?.status === 'number')),
  );

const isIds = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === 'string');

const pathOf = (url: string) => {
  try {
    const parsed = new URL(url.trim());
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url.trim() || '(no URL)';
  }
};

const family = (status: number) =>
  status === 0 ? 'none' : status < 300 ? 'ok' : status < 500 ? 'client' : 'server';

const lastRequestIndex = (log: readonly LogEntry[]) => {
  for (let index = log.length - 1; index >= 0; index -= 1)
    if (log[index]!.kind === 'request') return index;
  return -1;
};

const isError = (status: number) => status === 0 || status >= 400;

/** The saved summary the Guide and the Scorer read. */
const summary = (
  item: HttpCase,
  log: readonly LogEntry[],
  twisted: boolean,
  earned: readonly string[],
) => {
  const status = done(item, log, twisted, earned);
  const requests = sentRequests(log);
  const predicted = requests.filter((r) => r.predicted !== null);
  return [
    `API: ${item.api.title}${twisted ? ' (moved to v2 during the session)' : ''}`,
    `Missions: ${status.filter((s) => s.done).length} of ${status.length} done.`,
    ...status.map((s) => `- [${s.done ? 'x' : ' '}] ${s.mission.title}`),
    `Predictions: ${predicted.filter((r) => r.predicted === r.response.status).length} right of ${predicted.length} made.`,
    `Requests (${requests.length}):`,
    ...log
      .slice(-25)
      .map((entry) =>
        entry.kind === 'wait'
          ? `- waited ${entry.seconds}s`
          : `- ${entry.request.method} ${pathOf(entry.request.url)} → ${entry.response.status || 'no response'}${entry.predicted !== null ? ` (predicted ${entry.predicted})` : ''}${entry.note.trim() ? ` · learner: ${entry.note.trim()}` : ''}`,
      ),
  ].join('\n');
};

/**
 * HTTP Explorer, a mission: a request client against a simulated API with its own docs. The
 * learner builds real requests (method, URL, headers, JSON body), may predict the status first,
 * reads the response, and notes what each error tells them to do. Missions complete from the
 * request log in any order. After two missions the API moves to v2 (the twist): v1 answers 410
 * Gone and a field is renamed, as real APIs do.
 */
export const HttpExplorer = ({
  session,
  onChangeField,
}: {
  session: Readonly<Record<string, string>> | undefined;
  onChangeField: (field: string, value: string) => void;
}) => {
  const item = currentCase(HTTP_CASES, session)!;
  const twisted = session?.[CASE_FIELDS.twist] === item.id;
  const closed = caseClosed(readCaseLog(session), item.id);
  const log = useMemo(() => parseJson(session?.log, isLog, [] as LogEntry[]), [session?.log]);
  const headers = useMemo(
    () => parseJson(session?.headers, isHeaderRows, [] as HeaderRow[]),
    [session?.headers],
  );
  const method = (METHODS as readonly string[]).includes(session?.method ?? '')
    ? (session!.method as Method)
    : 'GET';
  const url = session?.url ?? `https://${item.api.host}/v1/`;
  const body = session?.body ?? '';
  const [predicted, setPredicted] = useState('');
  const [tab, setTab] = useState<'headers' | 'body'>('headers');
  const [viewed, setViewed] = useState<number | null>(null);
  const docs = apiDocs(item.api, twisted);
  const earned = useMemo(
    () => parseJson(session?.missionsDone, isIds, [] as string[]),
    [session?.missionsDone],
  );
  const missions = done(item, log, twisted, earned);
  const requests = sentRequests(log);
  const guessed = requests.filter((r) => r.predicted !== null);

  const indexShown =
    viewed !== null && log[viewed]?.kind === 'request' ? viewed : lastRequestIndex(log);
  const shown = indexShown >= 0 ? log[indexShown] : undefined;
  const response = shown?.kind === 'request' ? shown : null;

  const saveLog = (next: LogEntry[]) => {
    const trimmed = next.slice(-MAX_LOG);
    onChangeField('log', JSON.stringify(trimmed));
    const nextEarned = done(item, next, twisted, earned).flatMap((status) =>
      status.done ? [status.mission.id] : [],
    );
    onChangeField('missionsDone', JSON.stringify(nextEarned));
    onChangeField('result', summary(item, trimmed, twisted, nextEarned));
    for (const field of LEGACY_FIELDS) if (session?.[field]) onChangeField(field, '');
    // The API moves to v2 once the learner has two missions done.
    if (!twisted && nextEarned.length >= 2) onChangeField(CASE_FIELDS.twist, item.id);
  };

  const send = () => {
    if (closed) return;
    const request = {
      method,
      url,
      headers: headers.filter((row) => row.name.trim()),
      body: method === 'GET' || method === 'DELETE' ? '' : body,
    };
    const result = sendRequest(item.api, log, request, twisted);
    saveLog([
      ...log,
      {
        kind: 'request',
        request,
        response: result,
        twisted,
        predicted: predicted ? Number(predicted) : null,
        note: '',
      },
    ]);
    setPredicted('');
    setViewed(null);
  };

  const setHeaders = (rows: HeaderRow[]) => onChangeField('headers', JSON.stringify(rows));
  const addHeader = (name: string, value: string) => {
    const others = headers.filter((row) => row.name.trim().toLowerCase() !== name.toLowerCase());
    setHeaders([...others, { name, value }]);
    setTab('headers');
  };

  const load = (index: number) => {
    const entry = log[index];
    if (entry?.kind !== 'request') return;
    setViewed(index);
    onChangeField('method', entry.request.method);
    onChangeField('url', entry.request.url);
    onChangeField('headers', JSON.stringify(entry.request.headers));
    onChangeField('body', entry.request.body);
  };

  const note = (index: number, text: string) => {
    const entry = log[index];
    if (entry?.kind !== 'request' || closed) return;
    saveLog(log.map((old, at) => (at === index ? { ...entry, note: text } : old)));
  };

  const auth = item.api.auth;
  const quickHeaders: HeaderRow[] = [
    ...(auth.kind === 'bearer' ? [{ name: 'Authorization', value: 'Bearer ' }] : []),
    ...(auth.kind === 'header' ? [{ name: auth.header, value: '' }] : []),
    { name: 'Content-Type', value: 'application/json' },
    ...(item.api.idempotent ? [{ name: 'Idempotency-Key', value: '' }] : []),
  ];

  const missionCard = (
    <div className="term-card hx-missions">
      <div className="term-card-head">
        <span className="lbl">Missions</span>
        <span className={`tag${missions.every((m) => m.done) ? ' ok' : ''}`}>
          {missions.filter((m) => m.done).length} / {missions.length}
        </span>
      </div>
      <ul>
        {missions.map(({ mission, done: complete }) => (
          <li key={mission.id} className={complete ? 'done' : ''}>
            <span className="hx-mark" aria-hidden="true">
              {complete ? '✓' : '○'}
            </span>
            <span>
              {mission.title}
              {complete && <span className="sr-only"> (done)</span>}
              <details>
                <summary>Hint</summary>
                <code>{mission.hint}</code>
              </details>
            </span>
          </li>
        ))}
      </ul>
      {guessed.length > 0 && (
        <p className="sm mu">
          Predictions: {guessed.filter((r) => r.predicted === r.response.status).length} right of{' '}
          {guessed.length}
        </p>
      )}
    </div>
  );

  return (
    <section className="pn hx lab-fill" aria-label="HTTP Explorer">
      <div className="ph">
        <span>HTTP Explorer · {item.api.title}</span>
        <span className="tag">{requests.length} sent</span>
      </div>
      <div className="hx-body">
        <div className="hx-main">
          <form
            className="hx-bar"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <select
              className="in hx-method"
              aria-label="Method"
              value={method}
              onChange={(event) => onChangeField('method', event.currentTarget.value)}
            >
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <input
              className="in hx-url"
              aria-label="URL"
              spellCheck={false}
              value={url}
              maxLength={300}
              onChange={(event) => onChangeField('url', event.currentTarget.value)}
            />
            <select
              className="in hx-predict"
              aria-label="Predict the status"
              value={predicted}
              onChange={(event) => setPredicted(event.currentTarget.value)}
            >
              <option value="">Predict…</option>
              {PREDICTIONS.map((code) => (
                <option key={code} value={code}>
                  {code} {STATUS_TEXT[code]}
                </option>
              ))}
            </select>
            <button className="bt pr" type="submit" disabled={closed}>
              Send
            </button>
          </form>

          <div className="hx-tabs" role="tablist" aria-label="Request parts">
            {(['headers', 'body'] as const).map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                className={`hx-tab${tab === name ? ' on' : ''}`}
                onClick={() => setTab(name)}
              >
                {name === 'headers'
                  ? `Headers (${headers.filter((h) => h.name.trim()).length})`
                  : 'Body'}
              </button>
            ))}
          </div>
          {tab === 'headers' ? (
            <div className="hx-headers" role="tabpanel" aria-label="Headers">
              {headers.map((row, index) => (
                <div className="hx-header" key={index}>
                  <input
                    className="in"
                    aria-label={`Header ${index + 1} name`}
                    placeholder="Name"
                    value={row.name}
                    maxLength={60}
                    spellCheck={false}
                    onChange={(event) =>
                      setHeaders(
                        headers.map((h, at) =>
                          at === index ? { ...h, name: event.currentTarget.value } : h,
                        ),
                      )
                    }
                  />
                  <input
                    className="in"
                    aria-label={`Header ${index + 1} value`}
                    placeholder="Value"
                    value={row.value}
                    maxLength={200}
                    spellCheck={false}
                    onChange={(event) =>
                      setHeaders(
                        headers.map((h, at) =>
                          at === index ? { ...h, value: event.currentTarget.value } : h,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="bt sm"
                    aria-label={`Remove header ${index + 1}`}
                    onClick={() => setHeaders(headers.filter((_, at) => at !== index))}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="hx-quick">
                <button
                  type="button"
                  className="bt sm"
                  onClick={() => setHeaders([...headers, { name: '', value: '' }])}
                >
                  + Header
                </button>
                {quickHeaders
                  .filter(
                    (q) => !headers.some((h) => h.name.toLowerCase() === q.name.toLowerCase()),
                  )
                  .map((q) => (
                    <button
                      key={q.name}
                      type="button"
                      className="bt sm"
                      onClick={() => addHeader(q.name, q.value)}
                    >
                      + {q.name}
                    </button>
                  ))}
              </div>
            </div>
          ) : (
            <div className="hx-request-body" role="tabpanel" aria-label="Body">
              <textarea
                className="in"
                aria-label="Request body"
                rows={5}
                spellCheck={false}
                maxLength={4000}
                placeholder={
                  method === 'GET' || method === 'DELETE'
                    ? `${method} requests send no body.`
                    : '{ "field": "value" }'
                }
                disabled={method === 'GET' || method === 'DELETE'}
                value={body}
                onChange={(event) => onChangeField('body', event.currentTarget.value)}
              />
            </div>
          )}

          <div className="hx-response" aria-label="Response">
            {response ? (
              <ResponseView
                entry={response}
                index={indexShown}
                closed={closed}
                onNote={note}
                onWait={(seconds) => saveLog([...log, { kind: 'wait', seconds }])}
              />
            ) : (
              <p className="sm mu hx-empty">
                Read the docs, build a request and press Send. Predict the status first if you can:
                it is the fastest way to learn what each one means.
              </p>
            )}
          </div>
        </div>

        <aside className="hx-side">
          <section className="hx-docs" aria-label="API docs">
            <span className="lbl">Docs · {item.api.title}</span>
            {docs.changelog && (
              <p className="hx-changelog" role="status">
                <span className="tag ac">Changelog</span> {docs.changelog}
              </p>
            )}
            <p className="sm">
              <strong>Base URL</strong> <code>{docs.base}</code>
            </p>
            <p className="sm">
              <strong>Authentication</strong> {docs.auth}
            </p>
            <ul className="hx-endpoints">
              {docs.endpoints.map((endpoint) => (
                <li key={endpoint.line}>
                  <code>{endpoint.line}</code> <span className="mu">{endpoint.doc}</span>
                </li>
              ))}
            </ul>
            {docs.fields.map((group) => (
              <div key={group.resource} className="sm">
                <strong>{group.resource} fields</strong>
                <ul className="hx-fields">
                  {group.fields.map((field) => (
                    <li key={field}>
                      <code>{field}</code>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          {log.length > 0 && (
            <section className="hx-history" aria-label="History">
              <span className="lbl">History</span>
              <ol>
                {log.map((entry, index) =>
                  entry.kind === 'wait' ? (
                    <li key={index} className="hx-wait">
                      waited {entry.seconds}s
                    </li>
                  ) : (
                    <li key={index}>
                      <button
                        type="button"
                        className={`hx-hist${index === indexShown ? ' on' : ''}`}
                        onClick={() => load(index)}
                      >
                        <span className={`hx-code ${family(entry.response.status)}`}>
                          {entry.response.status || '—'}
                        </span>
                        <span className="hx-hist-method">{entry.request.method}</span>
                        <span className="hx-hist-path">{pathOf(entry.request.url)}</span>
                      </button>
                    </li>
                  ),
                )}
              </ol>
            </section>
          )}
        </aside>
      </div>
      <LabSide>{missionCard}</LabSide>
    </section>
  );
};

const ResponseView = ({
  entry,
  index,
  closed,
  onNote,
  onWait,
}: {
  entry: Extract<LogEntry, { kind: 'request' }>;
  index: number;
  closed: boolean;
  onNote: (index: number, text: string) => void;
  onWait: (seconds: number) => void;
}) => {
  const { response } = entry;
  const retry = Number(response.headers['Retry-After'] ?? 0);
  return (
    <>
      <div className="hx-status">
        <span className={`hx-code big ${family(response.status)}`}>
          {response.status || 'No response'} {response.statusText}
        </span>
        {response.status !== 0 && <span className="mu sm">{response.ms} ms</span>}
        {entry.predicted !== null && (
          <span className={`tag${entry.predicted === response.status ? ' ok' : ' er'}`}>
            You predicted {entry.predicted}
          </span>
        )}
        {retry > 0 && (
          <button type="button" className="bt sm" disabled={closed} onClick={() => onWait(retry)}>
            Wait {retry} s
          </button>
        )}
      </div>
      {Object.keys(response.headers).length > 0 && (
        <dl className="hx-res-headers" aria-label="Response headers">
          {Object.entries(response.headers).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <pre className="hx-res-body" aria-label="Response body">
        {response.body === null
          ? '(no body)'
          : typeof response.body === 'string'
            ? response.body
            : JSON.stringify(response.body, null, 2)}
      </pre>
      {isError(response.status) && (
        <input
          className="in"
          aria-label="What does this response tell you to do?"
          placeholder="What does this response tell you to do?"
          maxLength={300}
          disabled={closed}
          value={entry.note}
          onChange={(event) => onNote(index, event.currentTarget.value)}
        />
      )}
    </>
  );
};
