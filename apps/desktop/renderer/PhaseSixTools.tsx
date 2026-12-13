import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-six-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { ComponentPlayground } from './ComponentPlayground.js';
import { ApiBuilder } from './ApiBuilder.js';
import { AuthFlowSimulator } from './AuthFlowSimulator.js';
import { SchemaMigrationLab } from './SchemaMigrationLab.js';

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
  const payment = data('payment-sandbox');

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

      <SpecPackTool toolId="component-playground">
        <ComponentPlayground
          projectName={content.projectName}
          session={sessions['component-playground']}
          onChangeField={(field, value) => onChangeToolField('component-playground', field, value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="api-builder">
        <ApiBuilder
          projectName={content.projectName}
          session={sessions['api-builder']}
          onChangeField={(field, value) => onChangeToolField('api-builder', field, value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="schema-migration-lab">
        <SchemaMigrationLab
          projectName={content.projectName}
          session={sessions['schema-migration-lab']}
          onChangeField={(field, value) => onChangeToolField('schema-migration-lab', field, value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="auth-flow-simulator">
        <AuthFlowSimulator
          projectName={content.projectName}
          session={sessions['auth-flow-simulator']}
          onChangeField={(field, value) => onChangeToolField('auth-flow-simulator', field, value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="payment-sandbox">
        <section className="pn" id="phase-six-payments">
          <div className="ph">
            <span>Payment Sandbox</span>
            <span className="tag">Test mode</span>
          </div>
          <div className="pb">
            <p className="msg">
              <span className="tag ac">TEST</span> Hosted checkout practice · Never enter card data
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
                <option value="payment_intent.payment_failed">payment_intent.payment_failed</option>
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
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local simulations only</span>
      </div>
    </section>
  );
}
