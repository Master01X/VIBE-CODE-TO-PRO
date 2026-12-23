import { useState } from 'react';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import { useUiMemory, type PromptingToolTabId } from './ui-memory.js';
import './phase-four-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { PromptAnatomyBuilder } from './PromptAnatomyBuilder.js';
import { PromptLibrary } from './PromptLibrary.js';
import { PromptGauntlet } from './PromptGauntlet.js';
import { RulesFileEditor } from './RulesFileEditor.js';
import { AgentGatekeeper } from './AgentGatekeeper.js';
import { CheckRunner } from './CheckRunner.js';
import { PullRequestDesk } from './PullRequestDesk.js';
import { TestBench } from './TestBench.js';

export function PhaseFourTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const memory = useUiMemory();
  const [activeTab, setActiveTab] = useState<PromptingToolTabId>(
    () => memory.memory.promptingToolTab,
  );
  const sessions = content.toolSessions;

  return (
    <section className="phase-four-tools">
      <header className="phase-four-tools__heading">
        <h1>Prompting tools</h1>
      </header>
      <nav className="phase-four-tools__tabs" aria-label="Prompting tools" role="tablist">
        {(
          [
            ['phase-four-anatomy', 'Anatomy'],
            ['phase-four-gauntlet', 'Gauntlet'],
            ['phase-four-rules', 'Rules file'],
            ['phase-four-library', 'Library'],
            ['phase-four-agent', 'Agent safety'],
            ['phase-four-checks', 'Code checks'],
            ['phase-four-review', 'Code review'],
            ['phase-four-tests', 'Automated tests'],
          ] as const
        ).map(([id, label]) => (
          <button
            className={`phase-four-tools__tab${activeTab === id ? ' is-selected' : ''}`}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={activeTab === id}
            aria-controls={id}
            key={id}
            onClick={() => {
              setActiveTab(id);
              memory.update({ promptingToolTab: id });
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === 'phase-four-anatomy' && (
        <SpecPackTool toolId="prompt-anatomy">
          <section
            className="pn"
            id="phase-four-anatomy"
            role="tabpanel"
            aria-labelledby="tab-phase-four-anatomy"
          >
            <PromptAnatomyBuilder
              projectName={content.projectName}
              session={sessions['prompt-anatomy']}
              onChangeField={(field, value) => onChangeToolField('prompt-anatomy', field, value)}
            />
          </section>
        </SpecPackTool>
      )}

      {activeTab === 'phase-four-gauntlet' && (
        <SpecPackTool toolId="prompt-gauntlet">
          <section
            className="pn"
            id="phase-four-gauntlet"
            role="tabpanel"
            aria-labelledby="tab-phase-four-gauntlet"
          >
            <PromptGauntlet
              projectName={content.projectName}
              session={sessions['prompt-gauntlet']}
              onChangeField={(field, value) => onChangeToolField('prompt-gauntlet', field, value)}
            />
          </section>
        </SpecPackTool>
      )}

      {activeTab === 'phase-four-rules' && (
        <SpecPackTool toolId="rules-file-editor">
          <section
            className="pn"
            id="phase-four-rules"
            role="tabpanel"
            aria-labelledby="tab-phase-four-rules"
          >
            <RulesFileEditor
              projectName={content.projectName}
              session={sessions['rules-file-editor']}
              onChangeField={(field, value) => onChangeToolField('rules-file-editor', field, value)}
            />
          </section>
        </SpecPackTool>
      )}

      {activeTab === 'phase-four-library' && (
        <SpecPackTool toolId="prompt-library">
          <section
            className="pn"
            id="phase-four-library"
            role="tabpanel"
            aria-labelledby="tab-phase-four-library"
          >
            <PromptLibrary
              projectName={content.projectName}
              session={sessions['prompt-library']}
              onChangeField={(field, value) => onChangeToolField('prompt-library', field, value)}
            />
          </section>
        </SpecPackTool>
      )}
      {activeTab === 'phase-four-agent' && (
        <SpecPackTool toolId="agent-gatekeeper">
          <section id="phase-four-agent" role="tabpanel" aria-labelledby="tab-phase-four-agent">
            <AgentGatekeeper
              session={sessions['agent-gatekeeper']}
              onChangeField={(field, value) => onChangeToolField('agent-gatekeeper', field, value)}
            />
          </section>
        </SpecPackTool>
      )}
      {activeTab === 'phase-four-checks' && (
        <SpecPackTool toolId="check-runner">
          <section id="phase-four-checks" role="tabpanel" aria-labelledby="tab-phase-four-checks">
            <CheckRunner
              session={sessions['check-runner']}
              onChangeField={(field, value) => onChangeToolField('check-runner', field, value)}
            />
          </section>
        </SpecPackTool>
      )}
      {activeTab === 'phase-four-review' && (
        <SpecPackTool toolId="pull-request-desk">
          <section id="phase-four-review" role="tabpanel" aria-labelledby="tab-phase-four-review">
            <PullRequestDesk
              session={sessions['pull-request-desk']}
              onChangeField={(field, value) => onChangeToolField('pull-request-desk', field, value)}
            />
          </section>
        </SpecPackTool>
      )}
      {activeTab === 'phase-four-tests' && (
        <SpecPackTool toolId="test-bench">
          <section id="phase-four-tests" role="tabpanel" aria-labelledby="tab-phase-four-tests">
            <TestBench
              session={sessions['test-bench']}
              onChangeField={(field, value) => onChangeToolField('test-bench', field, value)}
            />
          </section>
        </SpecPackTool>
      )}
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local practice</span>
      </div>
    </section>
  );
}
