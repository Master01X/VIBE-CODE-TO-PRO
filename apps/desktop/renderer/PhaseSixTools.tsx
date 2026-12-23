import { useState } from 'react';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-six-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { ComponentPlayground } from './ComponentPlayground.js';
import { ApiBuilder } from './ApiBuilder.js';
import { AppOrganizer } from './AppOrganizer.js';
import { AuthFlowSimulator } from './AuthFlowSimulator.js';
import { SchemaMigrationLab } from './SchemaMigrationLab.js';
import { PaymentSandbox } from './PaymentSandbox.js';

export function PhaseSixTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const [activeTab, setActiveTab] = useState('phase-six-components');
  const sessions = content.toolSessions;

  return (
    <section className="phase-six-tools">
      <header className="phase-six-tools__heading">
        <h1>Components, APIs, app structure, schema, auth, and payments</h1>
      </header>
      <nav className="phase-six-tools__tabs" aria-label="Full-stack tools">
        {(
          [
            ['phase-six-components', 'Components'],
            ['phase-six-api', 'API'],
            ['phase-six-organizer', 'Organizer'],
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

      <SpecPackTool toolId="app-organizer">
        <AppOrganizer
          session={sessions['app-organizer']}
          onChangeField={(field, value) => onChangeToolField('app-organizer', field, value)}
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
        <PaymentSandbox
          projectName={content.projectName}
          session={sessions['payment-sandbox']}
          onChangeField={(field, value) => onChangeToolField('payment-sandbox', field, value)}
        />
      </SpecPackTool>
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local simulations only</span>
      </div>
    </section>
  );
}
