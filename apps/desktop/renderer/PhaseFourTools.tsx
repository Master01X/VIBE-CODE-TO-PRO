import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import { useUiMemory, type PromptingToolTabId } from './ui-memory.js';
import './phase-four-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { PromptAnatomyBuilder } from './PromptAnatomyBuilder.js';
import { PromptLibrary } from './PromptLibrary.js';
import { RulesFileEditor } from './RulesFileEditor.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'prompt-anatomy': 'prompt-anatomy',
  'prompt-gauntlet': 'prompt-gauntlet',
  'rules-file': 'rules-file-editor',
  'prompt-library': 'prompt-library',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

const read = (data: ToolData, field: string, fallback = ''): string => data[field] ?? fallback;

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
  const gauntlet = data('prompt-gauntlet');
  const gauntletPrompts = Array.from({ length: 5 }, (_, index) =>
    read(gauntlet, `prompt-${index + 1}`),
  );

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
            <div className="ph">
              <span>Prompt Gauntlet · Compare five prompts for the same feature</span>
              <span className="tag">Local practice check</span>
            </div>
            <div className="pb">
              <div className="msg tu">
                Practice scenario · Compare how clearly each prompt defines a feature. This check is
                local and deterministic; it does not call a Tutor or assign a real score.
              </div>
              <div className="g2 phase-four-tools__prompt-grid">
                {gauntletPrompts.map((prompt, index) => (
                  <label className="card c" key={index}>
                    <span className="r">
                      <strong>
                        L{index + 1}{' '}
                        {['Lazy', 'Vague', 'Scoped', 'Constrained', 'Excellent'][index]}
                      </strong>
                      <span className="sp" />
                      <span className="tag">Practice prompt</span>
                    </span>
                    <textarea
                      aria-label={`Prompt ${index + 1}`}
                      className="in phase-four-tools__area"
                      placeholder={`Write prompt ${index + 1}…`}
                      value={prompt}
                      rows={2}
                      onChange={(event) => {
                        const next = [...gauntletPrompts];
                        next[index] = event.currentTarget.value;
                        update(
                          'prompt-gauntlet',
                          `prompt-${index + 1}`,
                          event.currentTarget.value,
                          () =>
                            next
                              .map((text, promptIndex) => {
                                const checks = [
                                  [
                                    'task',
                                    /\b(add|build|change|fix|create|implement)\b/i.test(text),
                                  ],
                                  [
                                    'scope',
                                    /\b(only|one file|one component|do not|don't)\b/i.test(text),
                                  ],
                                  [
                                    'acceptance',
                                    /\b(done when|acceptance|test|should)\b/i.test(text),
                                  ],
                                ];
                                const signals = checks
                                  .filter(([, met]) => met)
                                  .map(([label]) => label);
                                return `L${promptIndex + 1}: ${text || '(empty)'}\nLocal practice signals: ${signals.join(', ') || 'none detected'}`;
                              })
                              .join('\n\n'),
                        );
                      }}
                    />
                    <span className="phase-four-tools__checks">
                      {[
                        [
                          'Concrete task',
                          /\b(add|build|change|fix|create|implement)\b/i.test(prompt),
                        ],
                        [
                          'Scope or constraint',
                          /\b(only|one file|one component|do not|don't)\b/i.test(prompt),
                        ],
                        [
                          'Acceptance detail',
                          /\b(done when|acceptance|test|should)\b/i.test(prompt),
                        ],
                      ].map(([label, met]) => (
                        <span className={`tag${met ? ' ok' : ''}`} key={label as string}>
                          {label as string}: {met ? 'present' : 'not yet'}
                        </span>
                      ))}
                    </span>
                  </label>
                ))}
              </div>
              <p className="sm mu">
                Structure signals are practice feedback, not AI output or a quality score.
              </p>
            </div>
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
              onChangeField={(field, value) =>
                onChangeToolField('rules-file-editor', field, value)
              }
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
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local practice</span>
      </div>
    </section>
  );
}
