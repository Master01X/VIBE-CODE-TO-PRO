import { useState } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-five-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';

type ToolData = Record<string, string>;

const TOOL_IDS = {
  'build-loop': 'build-loop-tracker',
  'diff-reviewer': 'diff-reviewer',
  'handoff-notes': 'handoff-notes',
  'test-writer': 'test-writer',
} satisfies Record<string, SpecPackToolId>;

type ToolAlias = keyof typeof TOOL_IDS;

const read = (data: ToolData, field: string, fallback = ''): string => data[field] ?? fallback;

const loopSteps = [
  'Pick a slice',
  'Plan',
  'Build',
  'Run it',
  'Review diff',
  'Fix or accept',
  'Commit',
  'Repeat',
];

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

const inspectDiff = (diff: string, scope: string) => {
  const findings: string[] = [];
  if (/\b(?:API_KEY|SECRET|PASSWORD|TOKEN)\s*=\s*['"]?[^'"\s]+/i.test(diff)) {
    findings.push(
      'Possible secret-like value in the sample diff. Verify locally; do not paste real secrets.',
    );
  }
  const changedPaths = [...diff.matchAll(/^(?:\+\+\+\s+b\/|diff --git a\/)([^\s]+)/gm)].map(
    (match) => match[1] ?? '',
  );
  if (
    scope.trim() &&
    changedPaths.some((path) => !scope.split(',').some((allowed) => path.includes(allowed.trim())))
  ) {
    findings.push('A changed path may be outside the written scope. Check the allowed files.');
  }
  if (!diff.trim()) findings.push('Add a diff to review.');
  return findings;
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
  const diff = data('diff-reviewer');
  const handoff = data('handoff-notes');
  const writer = data('test-writer');
  const completedSteps = parseList<number>(read(loop, 'completed', '[]'), []);
  const tests = parseList<{ text: string; done: boolean }>(read(writer, 'tests', '[]'), []);

  const loopResult = (next: ToolData) => {
    const completed = parseList<number>(read(next, 'completed', '[]'), []);
    return (
      loopSteps
        .map((step, index) => `${completed.includes(index) ? '[x]' : '[ ]'} ${index + 1} ${step}`)
        .join('\n') + `\n\nNotes: ${read(next, 'note') || '—'}`
    );
  };
  const handoffResult = (next: ToolData) => handoffText(next);
  const testResult = (next: ToolData) => {
    const items = parseList<{ text: string; done: boolean }>(read(next, 'tests', '[]'), []);
    return items.map((item) => `${item.done ? '[x]' : '[ ]'} ${item.text}`).join('\n');
  };
  const findings = inspectDiff(read(diff, 'text'), read(diff, 'scope'));
  const updateDiff = (field: string, value: string) => {
    const next = { ...diff, [field]: value };
    const notes = inspectDiff(read(next, 'text'), read(next, 'scope'));
    const toolId = TOOL_IDS['diff-reviewer'];
    onChangeToolField(toolId, field, value);
    onChangeToolField(toolId, 'verdict', '');
    onChangeToolField(
      toolId,
      'result',
      notes.join('\n') || 'No local pattern flags. Review the changes yourself before approval.',
    );
  };

  const writeTest = () => {
    const draft = read(writer, 'draft').trim();
    if (!draft) return;
    const next = [...tests, { text: draft, done: false }];
    update('test-writer', 'tests', JSON.stringify(next), testResult);
    onChangeToolField(TOOL_IDS['test-writer'], 'draft', '');
  };

  const generateHandoff = () => {
    const done = loopSteps.filter((_, index) => completedSteps.includes(index));
    const next = loopSteps.find((_, index) => !completedSteps.includes(index));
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
        <section className="pn" id="phase-five-loop">
          <div className="ph">
            <span>Build Loop Tracker · Work one small change at a time</span>
            <span className="tag">Output: Loop log</span>
          </div>
          <div className="pb">
            <div className="phase-five-tools__steps">
              {loopSteps.map((step, index) => {
                const checked = completedSteps.includes(index);
                return (
                  <label
                    className={`card phase-five-tools__step${checked ? ' is-done' : ''}`}
                    key={step}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        const next = event.currentTarget.checked
                          ? [...completedSteps, index].sort((a, b) => a - b)
                          : completedSteps.filter((item) => item !== index);
                        update('build-loop', 'completed', JSON.stringify(next), loopResult);
                      }}
                    />
                    <span>
                      {index + 1} {step}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="g2">
              <label className="c">
                <span className="lbl">Loop note</span>
                <textarea
                  className="in phase-five-tools__area"
                  aria-label="Build loop note"
                  placeholder="What happened at this step?"
                  rows={3}
                  value={read(loop, 'note')}
                  onChange={(event) =>
                    update('build-loop', 'note', event.currentTarget.value, loopResult)
                  }
                />
              </label>
              <p className="msg tu phase-five-tools__reminder">
                Practice reminder · Is this slice working? Do not start a new change from a broken
                state.
              </p>
            </div>
          </div>
        </section>
      </SpecPackTool>

      <div className="g2 phase-five-tools__middle">
        <SpecPackTool toolId="diff-reviewer">
          <section className="pn" id="phase-five-diff">
            <div className="ph">
              <span>Diff Reviewer</span>
              <span className="tag">Output: Review notes</span>
            </div>
            <div className="pb">
              <p className="msg tu">
                Local practice review · The checks below are simple pattern checks, not a security
                audit or AI review.
              </p>
              <label className="c">
                <span className="lbl">Changed-file scope (comma-separated names)</span>
                <input
                  className="in"
                  aria-label="Allowed changed-file scope"
                  placeholder="Home.tsx"
                  value={read(diff, 'scope')}
                  onChange={(event) => updateDiff('scope', event.currentTarget.value)}
                />
              </label>
              <label className="c">
                <span className="lbl">Paste a sample diff (not executed)</span>
                <textarea
                  className="in phase-five-tools__diff"
                  aria-label="Sample diff for local review"
                  placeholder={'+++ b/Home.tsx\n+function checkIn() { /* behavior */ }'}
                  value={read(diff, 'text')}
                  rows={7}
                  onChange={(event) => updateDiff('text', event.currentTarget.value)}
                />
              </label>
              <div className="c" aria-live="polite">
                {findings.map((item) => (
                  <p className="r" key={item}>
                    <span className="tag ac">Practice check</span>
                    <span>{item}</span>
                  </p>
                ))}
                {!findings.length && (
                  <p className="r">
                    <span className="tag">Local check</span>
                    <span>
                      No pattern flags in the current text. Manual review is still needed.
                    </span>
                  </p>
                )}
              </div>
              <div className="r phase-five-tools__verdict" aria-label="Review decision">
                {['Reject', 'Request changes', 'Approve'].map((verdict) => (
                  <button
                    className={`bt${verdict === 'Approve' ? ' pr' : verdict === 'Reject' ? ' er' : ''}${read(diff, 'verdict') === verdict ? ' is-selected' : ''}`}
                    type="button"
                    key={verdict}
                    aria-pressed={read(diff, 'verdict') === verdict}
                    onClick={() =>
                      update('diff-reviewer', 'verdict', verdict, (next) => {
                        const notes = inspectDiff(read(next, 'text'), read(next, 'scope'));
                        return `Local review decision: ${verdict}\n${notes.join('\n') || 'No local pattern flags. Manual review is still needed.'}`;
                      })
                    }
                  >
                    {verdict}
                  </button>
                ))}
              </div>
            </div>
          </section>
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
