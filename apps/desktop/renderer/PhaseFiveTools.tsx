import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-five-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { BuildLoopTracker } from './BuildLoopTracker.js';
import { DiffReviewer } from './DiffReviewer.js';
import { TestWriter } from './TestWriter.js';
import { HandoffNotes } from './HandoffNotes.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'build-loop': 'build-loop-tracker',
  'diff-reviewer': 'diff-reviewer',
  'handoff-notes': 'handoff-notes',
  'test-writer': 'test-writer',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

export function PhaseFiveTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const [activeTab, setActiveTab] = useState('phase-five-loop');
  const sessions = content.toolSessions;
  const data = (alias: ToolAlias): ToolData => sessions[TOOL_IDS[alias]] ?? {};
  const loop = data('build-loop');

  return (
    <section className="phase-five-tools">
      <header className="phase-five-tools__heading">
        <h1>Build, review, and hand off</h1>
      </header>
      <nav className="phase-five-tools__tabs" aria-label="Workflow tools">
        {(
          [
            ['phase-five-loop', 'Build loop'],
            ['phase-five-diff', 'Diff reviewer'],
            ['phase-five-handoff', 'Handoff notes'],
            ['phase-five-tests', 'Test writer'],
          ] as const
        ).map(([id, label]) => (
          <a
            className={`phase-five-tools__tab${activeTab === id ? ' is-selected' : ''}`}
            href={`#${id}`}
            key={id}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </a>
        ))}
      </nav>

      <SpecPackTool toolId="build-loop-tracker">
        <div id="phase-five-loop">
          <BuildLoopTracker
            projectName={content.projectName}
            session={loop}
            onChangeField={(field, value) => onChangeToolField('build-loop-tracker', field, value)}
          />
        </div>
      </SpecPackTool>

      <SpecPackTool toolId="diff-reviewer">
        <div id="phase-five-diff">
          <DiffReviewer
            projectName={content.projectName}
            session={data('diff-reviewer')}
            onChangeField={(field, value) => onChangeToolField('diff-reviewer', field, value)}
          />
        </div>
      </SpecPackTool>

      <SpecPackTool toolId="handoff-notes">
        <div id="phase-five-handoff">
          <HandoffNotes
            projectName={content.projectName}
            session={data('handoff-notes')}
            loop={loop}
            onChangeField={(field, value) => onChangeToolField('handoff-notes', field, value)}
          />
        </div>
      </SpecPackTool>

      <SpecPackTool toolId="test-writer">
        <div id="phase-five-tests">
          <TestWriter
            projectName={content.projectName}
            session={data('test-writer')}
            onChangeField={(field, value) => onChangeToolField('test-writer', field, value)}
          />
        </div>
      </SpecPackTool>
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local practice</span>
      </div>
    </section>
  );
}
