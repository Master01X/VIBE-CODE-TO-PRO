import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-six-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'component-playground': 'component-playground',
  'api-builder': 'api-builder',
  'schema-lab': 'schema-migration-lab',
  'auth-simulator': 'auth-flow-simulator',
  'payment-sandbox': 'payment-sandbox',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

const read = (data: ToolData, field: string, fallback = ''): string => data[field] ?? fallback;

const parseList = <T,>(serialized: string, fallback: T[]): T[] => {
  try {
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
};

const authChecks = [
  ['provider', 'Provider handles passwords'],
  ['session', 'Session expires'],
  ['resetExpiry', 'Reset link expires'],
  ['isolation', 'User A cannot read User B’s data'],
] as const;

const migrationItems = [
  ['up', 'Up migration written'],
  ['down', 'Down migration written'],
  ['seed', 'Seed data updated'],
  ['backup', 'Backup taken first'],
] as const;

const schemaResult = (data: ToolData) => {
  const checks = parseList<string>(read(data, 'checks', '[]'), []);
  return [
    'Local migration plan · not executed',
    read(data, 'sql') || 'No migration draft yet.',
    ...migrationItems.map(([id, label]) => `${checks.includes(id) ? '[x]' : '[ ]'} ${label}`),
  ].join('\n');
};

const authResult = (data: ToolData) => {
  const checks = parseList<string>(read(data, 'checks', '[]'), []);
  const flow = read(data, 'flow', 'Choose a flow');
  return [
    `Local auth flow simulation · ${flow}`,
    ...authChecks.map(([id, label]) => `${checks.includes(id) ? '[x]' : '[ ]'} ${label}`),
    'No credentials, sessions, or reset links are created.',
  ].join('\n');
};

export function PhaseSixTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const [activeTab, setActiveTab] = useState('phase-six-components');
  const sessions = content.toolSessions;
  const data = (alias: ToolAlias): ToolData => sessions[TOOL_IDS[alias]] ?? {};
  const update = (
    alias: ToolAlias,
    field: string,
    value: string,
    result: (next: ToolData) => string,
  ) => {
    const next = { ...data(alias), [field]: value };
    const toolId = TOOL_IDS[alias];
    onChangeToolField(toolId, field, value);
    onChangeToolField(toolId, 'result', result(next));
  };
  const components = data('component-playground');
  const api = data('api-builder');
  const schema = data('schema-lab');
  const auth = data('auth-simulator');
  const payment = data('payment-sandbox');
  const migrationChecks = parseList<string>(read(schema, 'checks', '[]'), []);
  const authSelected = parseList<string>(read(auth, 'checks', '[]'), []);

  const componentResult = (next: ToolData) =>
    `Component practice preview · ${read(next, 'name', 'HabitCard') || 'Untitled component'}\nState: ${read(next, 'state', 'Loaded')}\nViewport: ${read(next, 'viewport', '390')} px\nPreview is a static local mock; no component code is executed.`;

  const simulateApi = () => {
    const method = read(api, 'method', 'POST');
    const route = read(api, 'route', '/habits');
    const body = read(api, 'body', '{}');
    let status = '200';
    let message = 'Local simulated response. No request was sent.';
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      status = '400';
      message = 'Body is not valid JSON.';
    }
    if (status !== '400' && method === 'POST' && route === '/habits') {
      const name =
        typeof parsed === 'object' && parsed !== null && 'name' in parsed
          ? (parsed as { name?: unknown }).name
          : undefined;
      if (typeof name !== 'string' || !name.trim()) {
        status = '400';
        message = 'name is required. Local validation only.';
      } else {
        status = '201';
        message = 'Habit would be created in this practice scenario. No data was stored.';
      }
    } else if (status !== '400' && method === 'POST' && route === '/checkins') {
      const hasHabit = typeof parsed === 'object' && parsed !== null && 'habit_id' in parsed;
      const hasOwner = typeof parsed === 'object' && parsed !== null && 'owner' in parsed;
      if (!hasHabit || !hasOwner) {
        status = '400';
        message = 'habit_id and owner are required. Local validation only.';
      } else {
        status = '201';
        message = 'Check-in accepted by the local simulation; no record was created.';
      }
    } else if (status !== '400' && route !== '/habits' && route !== '/checkins') {
      status = '404';
      message = 'This practice simulator recognizes /habits and /checkins only.';
    }
    const result = `${method} ${route}\nStatus ${status}\n${message}\n\nResponse body input:\n${body}`;
    onChangeToolField(TOOL_IDS['api-builder'], 'status', status);
    onChangeToolField(TOOL_IDS['api-builder'], 'message', message);
    onChangeToolField(TOOL_IDS['api-builder'], 'result', result);
  };

  const apiStatus = read(api, 'status');
  const apiMessage = read(api, 'message');
  const apiInputResult = (next: ToolData) =>
    `${read(next, 'method', 'POST')} ${read(next, 'route', '/habits')}\nLocal simulation has not been run for these inputs.`;
  const updateApiInput = (field: string, value: string) => {
    const next = { ...api, [field]: value };
    const toolId = TOOL_IDS['api-builder'];
    onChangeToolField(toolId, field, value);
    onChangeToolField(toolId, 'status', '');
    onChangeToolField(toolId, 'message', '');
    onChangeToolField(toolId, 'result', apiInputResult(next));
  };

  const paymentResult = (next: ToolData) =>
    [
      'Payment Sandbox · local test mode',
      `Event: ${read(next, 'event', 'checkout.session.completed')}`,
      `Signature check: ${read(next, 'signature') === 'true' ? 'enabled' : 'skipped'}`,
      'No payment processor, card data, webhook, or network request is used.',
    ].join('\n');

  return (
    <section className="phase-six-tools">
      <header className="phase-six-tools__heading">
        <h1>Components, APIs, schema, auth, and payments</h1>
      </header>
      <nav className="phase-six-tools__tabs" aria-label="Full-stack tools">
        {(
          [
            ['phase-six-components', 'Components'],
            ['phase-six-api', 'API'],
            ['phase-six-schema', 'Schema'],
            ['phase-six-auth', 'Auth'],
            ['phase-six-payments', 'Payments'],
          ] as const
        ).map(([id, label]) => (
          <a
            className={`phase-six-tools__tab${activeTab === id ? ' is-selected' : ''}`}
            href={`#${id}`}
            key={id}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="g2 phase-six-tools__top">
        <SpecPackTool toolId="component-playground">
          <section className="pn" id="phase-six-components">
            <div className="ph">
              <span>Component Playground</span>
              <span className="tag">Output: Components</span>
            </div>
            <div className="pb">
              <div className="r wr phase-six-tools__selectors">
                <div className="r" role="group" aria-label="Preview state">
                  {['Loaded', 'Loading', 'Error', 'Empty'].map((state) => (
                    <button
                      className={`bt sm${read(components, 'state', 'Loaded') === state ? ' pr' : ''}`}
                      type="button"
                      aria-pressed={read(components, 'state', 'Loaded') === state}
                      key={state}
                      onClick={() =>
                        update('component-playground', 'state', state, componentResult)
                      }
                    >
                      {state}
                    </button>
                  ))}
                </div>
                <span className="sp" />
                <div className="r" role="group" aria-label="Preview width">
                  {['390', '1280'].map((width) => (
                    <button
                      className={`bt sm${read(components, 'viewport', '390') === width ? ' pr' : ''}`}
                      type="button"
                      aria-pressed={read(components, 'viewport', '390') === width}
                      key={width}
                      onClick={() =>
                        update('component-playground', 'viewport', width, componentResult)
                      }
                    >
                      {width} px
                    </button>
                  ))}
                </div>
              </div>
              <label className="c">
                <span className="lbl">Component name</span>
                <input
                  className="in"
                  aria-label="Component name"
                  placeholder="HabitCard"
                  value={read(components, 'name')}
                  onChange={(event) =>
                    update(
                      'component-playground',
                      'name',
                      event.currentTarget.value,
                      componentResult,
                    )
                  }
                />
              </label>
              <div className="phase-six-tools__preview">
                <article
                  className="card phase-six-tools__mock-card"
                  aria-label={`Static ${read(components, 'state', 'Loaded')} component mock`}
                >
                  {read(components, 'state', 'Loaded') === 'Loaded' && (
                    <>
                      <strong>Read 20 pages</strong>
                      <span className="sm mu">Streak 6</span>
                      <button className="bt pr" type="button" disabled>
                        Check in · preview
                      </button>
                    </>
                  )}
                  {read(components, 'state') === 'Loading' && (
                    <>
                      <span className="phase-six-tools__skeleton" />
                      <span className="phase-six-tools__skeleton phase-six-tools__skeleton--short" />
                      <span className="sm mu">Loading state</span>
                    </>
                  )}
                  {read(components, 'state') === 'Error' && (
                    <p className="msg">
                      <span className="tag er">Error state</span> Could not load sample data.
                    </p>
                  )}
                  {read(components, 'state') === 'Empty' && (
                    <p className="msg">No sample items yet.</p>
                  )}
                </article>
                <pre className="code phase-six-tools__snippet">
                  &lt;HabitCard name={'{'}habit.name{'}'} streak={'{'}habit.streak{'}'} /&gt;
                </pre>
              </div>
              <p className="msg tu">
                Practice scenario · Sample habit-card states are static local mocks. Controls do not
                compile or run code.
              </p>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="api-builder">
          <section className="pn" id="phase-six-api">
            <div className="ph">
              <span>API Builder and Tester</span>
              <span className="tag">Output: API spec</span>
            </div>
            <div className="pb">
              <p className="msg tu">
                Practice scenario · No endpoint or network request is used; responses are
                deterministic local simulations.
              </p>
              <div className="phase-six-tools__endpoint-list">
                <div className="phase-six-tools__endpoint">
                  <span className="tag ok">GET</span>
                  <code className="mono">/habits</code>
                  <span>auth</span>
                </div>
                <div className="phase-six-tools__endpoint">
                  <span className="tag ac">POST</span>
                  <code className="mono">/habits</code>
                  <span>name</span>
                </div>
                <div className="phase-six-tools__endpoint">
                  <span className="tag ac">POST</span>
                  <code className="mono">/checkins</code>
                  <span>habit_id, owner</span>
                </div>
              </div>
              <div className="r phase-six-tools__request">
                <label>
                  <span className="phase-six-tools__sr-only">Request method</span>
                  <select
                    className="in"
                    aria-label="Request method"
                    value={read(api, 'method', 'POST')}
                    onChange={(event) => updateApiInput('method', event.currentTarget.value)}
                  >
                    {['GET', 'POST', 'PATCH', 'DELETE'].map((method) => (
                      <option key={method}>{method}</option>
                    ))}
                  </select>
                </label>
                <input
                  className="in"
                  aria-label="Request route"
                  placeholder="/habits"
                  value={read(api, 'route', '/habits')}
                  onChange={(event) => updateApiInput('route', event.currentTarget.value)}
                />
                <button className="bt pr" type="button" onClick={simulateApi}>
                  Test locally
                </button>
              </div>
              <label className="c">
                <span className="lbl">JSON body</span>
                <textarea
                  className="in phase-six-tools__body"
                  aria-label="JSON request body"
                  placeholder={'{ "name": "" }'}
                  value={read(api, 'body', '{}')}
                  rows={3}
                  onChange={(event) => updateApiInput('body', event.currentTarget.value)}
                />
              </label>
              <div className="r phase-six-tools__response" aria-live="polite">
                <span
                  className={`tag${apiStatus === '400' || apiStatus === '404' ? ' er' : apiStatus ? ' ok' : ''}`}
                >
                  {apiStatus || 'Not run'}
                </span>
                <span>
                  {apiMessage || 'Test the request to see a deterministic local response.'}
                </span>
              </div>
            </div>
          </section>
        </SpecPackTool>
      </div>

      <div className="g3 phase-six-tools__lower">
        <SpecPackTool toolId="schema-migration-lab">
          <section className="pn" id="phase-six-schema">
            <div className="ph">
              <span>Schema and Migration Lab</span>
              <span className="tag">Migration plan</span>
            </div>
            <div className="pb">
              <p className="msg">
                <span className="tag ac">Practice</span> Review the migration draft; nothing is
                executed.
              </p>
              <label className="c">
                <span className="lbl">SQL draft</span>
                <textarea
                  className="in phase-six-tools__sql"
                  aria-label="SQL migration draft"
                  placeholder="ALTER TABLE habits ADD COLUMN reminder_at time;"
                  value={read(schema, 'sql')}
                  rows={4}
                  onChange={(event) =>
                    update('schema-lab', 'sql', event.currentTarget.value, (next) =>
                      schemaResult(next),
                    )
                  }
                />
              </label>
              {migrationItems.map(([id, label]) => (
                <label className="r phase-six-tools__check" key={id}>
                  <input
                    type="checkbox"
                    checked={migrationChecks.includes(id)}
                    onChange={(event) => {
                      const next = event.currentTarget.checked
                        ? [...migrationChecks, id]
                        : migrationChecks.filter((item) => item !== id);
                      update('schema-lab', 'checks', JSON.stringify(next), schemaResult);
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
              {/just change the schema/i.test(read(schema, 'sql')) && (
                <p className="msg">
                  <span className="tag er">Unsafe</span> A migration needs a specific, reviewable
                  change.
                </p>
              )}
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="auth-flow-simulator">
          <section className="pn" id="phase-six-auth">
            <div className="ph">
              <span>Auth Flow Simulator</span>
              <span className="tag">Auth checklist</span>
            </div>
            <div className="pb">
              <p className="msg tu">
                Simulation only · No sign-up, login, reset link, or session is created.
              </p>
              <div className="r wr" role="group" aria-label="Choose simulated auth flow">
                {['Sign up', 'Login', 'Reset'].map((flow) => (
                  <button
                    className={`bt sm${read(auth, 'flow') === flow ? ' pr' : ''}`}
                    type="button"
                    aria-pressed={read(auth, 'flow') === flow}
                    key={flow}
                    onClick={() => update('auth-simulator', 'flow', flow, authResult)}
                  >
                    {flow}
                  </button>
                ))}
              </div>
              {authChecks.map(([id, label]) => (
                <label className="r phase-six-tools__check" key={id}>
                  <input
                    type="checkbox"
                    checked={authSelected.includes(id)}
                    onChange={(event) => {
                      const next = event.currentTarget.checked
                        ? [...authSelected, id]
                        : authSelected.filter((item) => item !== id);
                      update('auth-simulator', 'checks', JSON.stringify(next), authResult);
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
              <p className="msg tu">
                Authentication is who you are. Authorization is what you may do. Which boundary
                needs a check?
              </p>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="payment-sandbox">
          <section className="pn" id="phase-six-payments">
            <div className="ph">
              <span>Payment Sandbox</span>
              <span className="tag">Test mode</span>
            </div>
            <div className="pb">
              <p className="msg">
                <span className="tag ac">TEST</span> Hosted checkout practice · Never enter card
                data
              </p>
              <label className="c">
                <span className="lbl">Sample event</span>
                <select
                  className="in"
                  aria-label="Sample payment event"
                  value={read(payment, 'event', 'checkout.session.completed')}
                  onChange={(event) =>
                    update('payment-sandbox', 'event', event.currentTarget.value, paymentResult)
                  }
                >
                  <option value="checkout.session.completed">checkout.session.completed</option>
                  <option value="payment_intent.payment_failed">
                    payment_intent.payment_failed
                  </option>
                </select>
              </label>
              <label className="r phase-six-tools__check">
                <input
                  type="checkbox"
                  checked={read(payment, 'signature') === 'true'}
                  onChange={(event) =>
                    update(
                      'payment-sandbox',
                      'signature',
                      String(event.currentTarget.checked),
                      paymentResult,
                    )
                  }
                />
                <span>Verify sample webhook signature</span>
              </label>
              <div className="c">
                <span
                  className={`r ${read(payment, 'event', 'checkout.session.completed') === 'checkout.session.completed' ? 'ok' : 'er'}`}
                >
                  <span>●</span>
                  <span>{read(payment, 'event', 'checkout.session.completed')}</span>
                </span>
                <span className={`r ${read(payment, 'signature') === 'true' ? 'ok' : 'er'}`}>
                  <span>●</span>
                  <span>
                    {read(payment, 'signature') === 'true'
                      ? 'Signature check enabled in simulation'
                      : 'Signature check skipped in simulation'}
                  </span>
                </span>
              </div>
              <pre className="code phase-six-tools__code">
                premium = true # set only after a verified event
              </pre>
              <p className="sm mu">
                Local scenario only · No real payment processing, webhook, or network request.
              </p>
            </div>
          </section>
        </SpecPackTool>
      </div>
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local simulations only</span>
      </div>
    </section>
  );
}
