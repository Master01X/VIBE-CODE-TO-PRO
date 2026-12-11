import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-five-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { BuildLoopTracker } from './BuildLoopTracker.js';
import { DiffReviewer } from './DiffReviewer.js';
import { completedSteps as getCompletedSteps, LOOP_STEPS } from './build-loop-own-checks.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'build-loop': 'build-loop-tracker',
  'diff-reviewer': 'diff-reviewer',
  'handoff-notes': 'handoff-notes',
  'test-writer': 'test-writer',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

const read = (data: ToolData, field: string, fallback = ''): string => data[field] ?? fallback;

const handoffFields = [
  ['done', 'Done'],
  ['next', 'Next'],
  ['decisions', 'Decisions'],
  ['issues', 'Known issues'],
  ['doNotTouch', 'Do not touch'],
] as const;

const parseList = <T,>(serialized: string, fallback: T[]): T[] => {
  try {
    const parsed: unknown = JSON.parse(serialized);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
};

const handoffText = (data: ToolData) =>
  [
    'PROGRESS.md',
    `Done: ${read(data, 'done') || '—'}`,
    `Next: ${read(data, 'next') || '—'}`,
    `Decisions: ${read(data, 'decisions') || '—'}`,
    `Known issues: ${read(data, 'issues') || '—'}`,
    `Do not touch: ${read(data, 'doNotTouch') || '—'}`,
  ].join('\n');

export function PhaseFiveTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const [activeTab, setActiveTab] = useState('phase-five-loop');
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
  const loop = data('build-loop');
  const handoff = data('handoff-notes');
  const writer = data('test-writer');
  const completedLoopSteps = getCompletedSteps(loop);
  const tests = parseList<{ text: string; done: boolean }>(read(writer, 'tests', '[]'), []);

  const handoffResult = (next: ToolData) => handoffText(next);
  const testResult = (next: ToolData) => {
    const items = parseList<{ text: string; done: boolean }>(read(next, 'tests', '[]'), []);
    return items.map((item) => `${item.done ? '[x]' : '[ ]'} ${item.text}`).join('\n');
  };
  const writeTest = () => {
    const draft = read(writer, 'draft').trim();
    if (!draft) return;
    const next = [...tests, { text: draft, done: false }];
    update('test-writer', 'tests', JSON.stringify(next), testResult);
    onChangeToolField(TOOL_IDS['test-writer'], 'draft', '');
  };

  const generateHandoff = () => {
    const done = LOOP_STEPS.filter((_, index) => completedLoopSteps.includes(index)).map(
      (step) => step.label,
    );
    const next = LOOP_STEPS.find((_, index) => !completedLoopSteps.includes(index))?.label;
    const generated = {
      ...handoff,
      done: done.length ? done.join(', ') : 'No build-loop steps marked complete yet.',
      next: next ?? 'All build-loop steps are marked complete.',
    };
    const toolId = TOOL_IDS['handoff-notes'];
    onChangeToolField(toolId, 'done', generated.done);
    onChangeToolField(toolId, 'next', generated.next);
    onChangeToolField(toolId, 'result', handoffResult(generated));
  };

  const saveHandoffDraft = () => {
    const toolId = TOOL_IDS['handoff-notes'];
    onChangeToolField(toolId, 'savedLocally', 'true');
    onChangeToolField(toolId, 'result', handoffText(handoff));
  };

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

      <div className="g2 phase-five-tools__middle">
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
          <section className="pn" id="phase-five-handoff">
            <div className="ph">
              <span>Handoff Notes Generator</span>
              <span className="tag">Output: PROGRESS file</span>
            </div>
            <div className="pb">
              {handoffFields.map(([field, label]) => (
                <label className="c" key={field}>
                  <span className="lbl">{label}</span>
                  <textarea
                    className="in phase-five-tools__area"
                    aria-label={label}
                    placeholder={`Add ${label.toLowerCase()}…`}
                    rows={field === 'done' || field === 'next' ? 2 : 1}
                    value={read(handoff, field)}
                    onChange={(event) =>
                      update('handoff-notes', field, event.currentTarget.value, handoffResult)
                    }
                  />
                </label>
              ))}
              <pre className="code phase-five-tools__output">{handoffText(handoff)}</pre>
              <div className="r wr">
                <button className="bt" type="button" onClick={generateHandoff}>
                  Generate from loop log
                </button>
                <button className="bt pr" type="button" onClick={saveHandoffDraft}>
                  Save draft locally
                </button>
                {read(handoff, 'savedLocally') === 'true' && (
                  <span className="tag ok" role="status">
                    Saved with this Spec Pack
                  </span>
                )}
              </div>
              <p className="sm mu">Local draft · No workspace file is written by this simulator.</p>
            </div>
          </section>
        </SpecPackTool>
      </div>

      <SpecPackTool toolId="test-writer">
        <section className="pn" id="phase-five-tests">
          <div className="ph">
            <span>Test Writer · Describe behavior before the feature</span>
            <span className="tag">Output: Test list</span>
          </div>
          <div className="pb phase-five-tools__test-layout">
            <div className="c">
              {tests.map((test, index) => (
                <label className="card r phase-five-tools__test" key={`${test.text}-${index}`}>
                  <input
                    type="checkbox"
                    checked={test.done}
                    onChange={(event) => {
                      const next = tests.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, done: event.currentTarget.checked } : item,
                      );
                      update('test-writer', 'tests', JSON.stringify(next), testResult);
                    }}
                  />
                  <span>{test.text}</span>
                </label>
              ))}
              {tests.length === 0 && (
                <p className="sm mu">
                  No behavior tests yet. Add one that describes what the user should observe.
                </p>
              )}
              <label className="r">
                <span className="phase-five-tools__sr-only">New behavior test</span>
                <input
                  className="in"
                  aria-label="New behavior test"
                  placeholder="Add a behavior test…"
                  value={read(writer, 'draft')}
                  onChange={(event) =>
                    update('test-writer', 'draft', event.currentTarget.value, testResult)
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      writeTest();
                    }
                  }}
                />
                <button className="bt pr" type="button" onClick={writeTest}>
                  Add test
                </button>
              </label>
            </div>
            <aside className="c">
              <p className="msg tu">
                Good tests describe behavior, not code. What should happen at an edge case?
              </p>
              <div className="r wr">
                <span className="tag ok">{tests.length} written</span>
                <span className="tag">
                  {
                    tests.filter((test) =>
                      /midnight|empty|twice|rapid|boundary|edge/i.test(test.text),
                    ).length
                  }{' '}
                  edge cases
                </span>
              </div>
            </aside>
          </div>
        </section>
      </SpecPackTool>
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Local practice</span>
      </div>
    </section>
  );
}
