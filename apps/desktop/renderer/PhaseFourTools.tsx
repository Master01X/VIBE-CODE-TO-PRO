import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import { useUiMemory, type PromptingToolTabId } from './ui-memory.js';
import './phase-four-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { PromptAnatomyBuilder } from './PromptAnatomyBuilder.js';
import { PromptLibrary } from './PromptLibrary.js';
import { PromptGauntlet } from './PromptGauntlet.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'prompt-anatomy': 'prompt-anatomy',
  'prompt-gauntlet': 'prompt-gauntlet',
  'rules-file': 'rules-file-editor',
  'prompt-library': 'prompt-library',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

const read = (data: ToolData, field: string, fallback = ''): string => data[field] ?? fallback;

const ruleLint = (text: string): string[] => {
  const findings: string[] = [];
  if (/keep it clean|be careful|good code/i.test(text)) {
    findings.push('"Keep it clean" is vague. Say what clean means.');
  }
  if (!/do not|never|avoid/i.test(text)) {
    findings.push('Add a Do Not section for boundaries and secrets.');
  }
  if (!text.trim()) findings.push('Add at least one project rule to review.');
  return findings;
};

export function PhaseFourTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const memory = useUiMemory();
  const [activeTab, setActiveTab] = useState<PromptingToolTabId>(
    () => memory.memory.promptingToolTab,
  );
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
  const rules = data('rules-file');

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
            <div className="ph">
              <span>Rules File Editor</span>
              <span className="tag">Output: Rules file</span>
            </div>
            <div className="pb">
              <label className="lbl" htmlFor="phase-four-rules-text">
                CLAUDE.md practice draft
              </label>
              <textarea
                id="phase-four-rules-text"
                className="in phase-four-tools__rules"
                aria-label="Rules file contents"
                placeholder={
                  '- Stack: React, Postgres, managed auth\n- Follow existing patterns in src/components\n- Never edit files outside the task\n- Run tests before saying done'
                }
                value={read(rules, 'text')}
                rows={8}
                onChange={(event) =>
                  update('rules-file', 'text', event.currentTarget.value, (next) =>
                    read(next, 'text'),
                  )
                }
              />
              <div className="c" aria-live="polite">
                {ruleLint(read(rules, 'text')).map((finding, index) => (
                  <p className="r" key={finding}>
                    <span className={`tag ${index === 0 ? 'er' : 'ac'}`}>Lint</span>
                    <span>{finding}</span>
                  </p>
                ))}
                {read(rules, 'text').trim() && ruleLint(read(rules, 'text')).length === 0 && (
                  <p className="r">
                    <span className="tag ok">Review</span>
                    <span>No local practice hints found.</span>
                  </p>
                )}
              </div>
            </div>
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
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local practice</span>
      </div>
    </section>
  );
}
