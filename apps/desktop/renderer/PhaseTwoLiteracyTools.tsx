import type { FormEvent } from 'react';
import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';

const TERMINAL_ID: SpecPackToolId = 'terminal-sandbox';
const HTTP_ID: SpecPackToolId = 'http-explorer';
const TREE_ID: SpecPackToolId = 'project-structure-explorer';
const READER_ID: SpecPackToolId = 'code-reader';

type Session = Record<string, string>;

const sessionFor = (content: SpecPackToolScreenProps['content'], toolId: SpecPackToolId): Session =>
  content.toolSessions[toolId] ?? {};

const stringField = (session: Session, field: string, fallback = ''): string =>
  session[field] ?? fallback;
const numberField = (session: Session, field: string, fallback: number): number =>
  Number.isFinite(Number(session[field])) ? Number(session[field]) : fallback;
const stringList = (session: Session, field: string): string[] => {
  try {
    const value: unknown = JSON.parse(session[field] ?? '[]');
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};
const encode = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? 'null');

const missions = [
  { task: 'Show the current folder', accepted: ['pwd', 'get-location'] },
  { task: 'List the files here', accepted: ['ls', 'dir', 'get-childitem'] },
  {
    task: 'Create a folder named habits',
    accepted: ['mkdir habits', 'new-item habits -itemtype directory'],
  },
  { task: 'Move into the habits folder', accepted: ['cd habits', 'set-location habits'] },
  { task: 'Return to the project folder', accepted: ['cd ..', 'set-location ..'] },
  { task: 'Make a local note file', accepted: ['new-item note.txt', 'ni note.txt'] },
] as const;

const requestPresets = [
  {
    id: 'habit',
    label: 'Habit detail',
    path: '/mock/habits/42',
    status: 200,
    body: { id: 42, name: 'Read 20 pages', streak: 6 },
  },
  {
    id: 'missing',
    label: 'Missing item',
    path: '/mock/habits/404',
    status: 404,
    body: { error: 'Habit not found' },
  },
  {
    id: 'slow',
    label: 'Rate limited',
    path: '/mock/habits?limit=2',
    status: 429,
    body: { error: 'Local mock rate limit reached' },
  },
] as const;

const treeOptions = [
  'Lists project dependencies and scripts',
  'Stores private API keys',
  'Holds the production database',
] as const;

const codeLines = [
  'async function load() {',
  '  const response = await fetch(url)',
  '  if (!response.ok) throw new Error()',
  '  return response.json()',
  '}',
] as const;

export function PhaseTwoLiteracyTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const terminal = sessionFor(content, TERMINAL_ID);
  const http = sessionFor(content, HTTP_ID);
  const tree = sessionFor(content, TREE_ID);
  const reader = sessionFor(content, READER_ID);
  const missionIndex = Math.min(numberField(terminal, 'missionIndex', 0), missions.length);
  const history = stringList(terminal, 'history');
  const commandDraft = stringField(terminal, 'commandDraft');
  const presetId = stringField(http, 'presetId', 'habit');
  const selectedPreset =
    requestPresets.find((preset) => preset.id === presetId) ?? requestPresets[0]!;
  const treeAnswer = stringField(tree, 'answer');
  const treeComplete = treeAnswer === 'correct';
  const explainedLines = stringList(reader, 'explainedLines');
  const explanation = stringField(reader, 'explanation');

  const saveTerminal = (field: string, value: unknown, result: string) => {
    onChangeToolField(TERMINAL_ID, field, encode(value));
    onChangeToolField(TERMINAL_ID, 'result', result);
  };
  const runMission = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (missionIndex >= missions.length) return;
    const normalized = commandDraft.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!normalized) return;
    const accepted = missions[missionIndex]!.accepted as readonly string[];
    const success = accepted.includes(normalized);
    const nextIndex = success ? Math.min(missionIndex + 1, missions.length) : missionIndex;
    const nextHistory = [
      ...history,
      `PS> ${commandDraft.trim()}${success ? '\n  ✓ Local simulation: mission step complete.' : '\n  × Try a command from the PowerShell examples.'}`,
    ];
    saveTerminal(
      'history',
      nextHistory,
      `Mission ${success ? Math.min(missionIndex + 2, missions.length) : missionIndex + 1} of ${missions.length}: ${success ? 'step complete' : 'command not recognized'}. Transcript has ${nextHistory.length} entries.`,
    );
    if (success)
      saveTerminal(
        'missionIndex',
        nextIndex,
        `Mission ${Math.min(nextIndex + 1, missions.length)} of ${missions.length}: step complete.`,
      );
    saveTerminal(
      'commandDraft',
      '',
      `Mission ${success ? Math.min(nextIndex + 1, missions.length) : missionIndex + 1} of ${missions.length}: ${success ? 'step complete' : 'command not recognized'}.`,
    );
  };

  const choosePreset = (id: string) => {
    onChangeToolField(HTTP_ID, 'presetId', id);
    onChangeToolField(
      HTTP_ID,
      'result',
      `Selected local HTTP preset ${id}; no request has left this screen.`,
    );
  };
  const sendPreset = () => {
    onChangeToolField(HTTP_ID, 'sent', 'true');
    onChangeToolField(
      HTTP_ID,
      'result',
      `Local mock ${selectedPreset.status} response for ${selectedPreset.path}; no network request was made.`,
    );
  };
  const chooseTreeAnswer = (answer: string) => {
    onChangeToolField(TREE_ID, 'answer', answer);
    onChangeToolField(
      TREE_ID,
      'result',
      answer === 'correct'
        ? 'Correct: package.json lists project dependencies and scripts.'
        : 'Not quite: package.json describes dependencies and runnable scripts.',
    );
  };
  const saveExplanation = (field: string, value: unknown) => {
    const lines = field === 'explainedLines' ? (value as string[]) : explainedLines;
    const text = field === 'explanation' ? (value as string) : explanation;
    onChangeToolField(READER_ID, field, encode(value));
    onChangeToolField(
      READER_ID,
      'result',
      `${lines.length} code line${lines.length === 1 ? '' : 's'} annotated. ${text.trim() ? 'Explanation saved.' : 'Add your explanation to complete the exercise.'}`,
    );
  };

  return (
    <div className="phase-tools phase-tools-two">
      <header className="phase-tools-heading">
        <h1 className="h1">Learn the shape of the work</h1>
        <p className="mu">
          Terminal and HTTP panels below are local simulations. No commands run and no network
          request is sent.
        </p>
      </header>
      <div className="phase-tools-grid phase-literacy-grid">
        <SpecPackTool toolId="terminal-sandbox">
          <section className="pn">
            <div className="ph">
              <span>Terminal Sandbox</span>
              <span className="tag ac">
                Mission {Math.min(missionIndex + 1, missions.length)} of {missions.length}
              </span>
            </div>
            <div className="pb">
              <div className="r phase-tools-between">
                <strong>
                  {missionIndex >= missions.length
                    ? 'All missions complete'
                    : missions[missionIndex]!.task}
                </strong>
                <span className="tag">Simulation</span>
              </div>
              <div className="phase-terminal-output" aria-live="polite">
                <p className="mono mu">PS&gt; Get-Location</p>
                <p className="mono">Path · [practice workspace]</p>
                {history.map((line, index) => (
                  <p className="mono phase-terminal-line" key={`${index}-${line}`}>
                    {line}
                  </p>
                ))}
                <p className="mono mu">
                  Type a command below; it is checked locally, never executed.
                </p>
              </div>
              <form className="r phase-tools-add" onSubmit={runMission}>
                <input
                  className="in mono"
                  aria-label="Simulated PowerShell command"
                  placeholder="Example: Get-ChildItem"
                  value={commandDraft}
                  onChange={(event) =>
                    saveTerminal(
                      'commandDraft',
                      event.target.value,
                      `Drafting mission ${missionIndex + 1}: ${event.target.value || 'empty command'}.`,
                    )
                  }
                />
                <button className="bt pr" type="submit" disabled={missionIndex >= missions.length}>
                  Check
                </button>
              </form>
              <div className="phase-command-guides">
                <div className="card">
                  <span className="lbl">PowerShell</span>
                  <p className="mono">Get-ChildItem · Set-Location · New-Item</p>
                </div>
                <div className="card">
                  <span className="lbl">Git Bash / macOS</span>
                  <p className="mono">ls · cd · mkdir</p>
                </div>
              </div>
              <p className="msg">
                Windows paths use backslashes. This guided exercise does not touch the filesystem.
              </p>
            </div>
            <div className="ft">
              <span>Commands are matched against practice missions only.</span>
              <span className="tag ok">
                {Math.min(missionIndex, missions.length)} / {missions.length} done
              </span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="http-explorer">
          <section className="pn">
            <div className="ph">
              <span>HTTP Explorer</span>
              <span className="tag">Output: request notebook</span>
            </div>
            <div className="pb">
              <p className="msg tu">
                A local response fixture helps you predict status codes and inspect JSON.
              </p>
              <div className="r phase-tools-add">
                <span className="tag ok">GET · mock</span>
                <input
                  className="in mono"
                  aria-label="Mock HTTP path"
                  value={selectedPreset.path}
                  readOnly
                />
                <button className="bt pr" type="button" onClick={sendPreset}>
                  Send mock
                </button>
              </div>
              <div className="r wr" aria-label="Local HTTP response presets">
                {requestPresets.map((preset) => (
                  <button
                    className={`bt sm${preset.id === presetId ? ' pr' : ''}`}
                    type="button"
                    key={preset.id}
                    aria-pressed={preset.id === presetId}
                    onClick={() => choosePreset(preset.id)}
                  >
                    {preset.label} · {preset.status}
                  </button>
                ))}
              </div>
              <div className="card">
                <p className="lbl">
                  Mock response · {selectedPreset.status}{' '}
                  {selectedPreset.status === 200
                    ? 'OK'
                    : selectedPreset.status === 404
                      ? 'Not Found'
                      : 'Too Many Requests'}
                </p>
                <pre className="code phase-code">
                  <code>{JSON.stringify(selectedPreset.body, null, 2)}</code>
                </pre>
              </div>
              <p className="sm mu">
                Latency and payload are seeded examples. “Send mock” makes no external request.
              </p>
            </div>
            <div className="ft">
              <span>Predict first: what changes when the item is missing?</span>
              <span className="tag tu">Local only</span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="project-structure-explorer">
          <section className="pn">
            <div className="ph">
              <span>Project Structure Explorer</span>
              <span className="tag">Output: labeled map</span>
            </div>
            <div className="pb phase-tree-layout">
              <div className="phase-tree code mono" aria-label="Example project tree">
                <div>▾ my-app</div>
                <div className="phase-tree-child">package.json</div>
                <div className="phase-tree-child">.env</div>
                <div className="phase-tree-child">README.md</div>
                <div>▾ src</div>
                <div className="phase-tree-child phase-tree-indent">App.jsx</div>
                <div className="phase-tree-child phase-tree-indent">index.css</div>
                <div>▸ node_modules</div>
              </div>
              <div className="c">
                <p className="lbl">What is package.json?</p>
                {treeOptions.map((option, index) => {
                  const value = index === 0 ? 'correct' : `wrong-${index}`;
                  return (
                    <button
                      className={`card phase-choice${treeAnswer === value ? ' chosen' : ''}`}
                      type="button"
                      key={option}
                      aria-pressed={treeAnswer === value}
                      onClick={() => chooseTreeAnswer(value)}
                    >
                      <span
                        className={`rd${treeAnswer === value ? ' on' : ''}`}
                        aria-hidden="true"
                      />
                      {option}
                    </button>
                  );
                })}
                <div className="r wr">
                  <span className={`tag${treeComplete ? ' ok' : ' ac'}`}>
                    {treeComplete ? 'Labeled 1 / 1' : 'Quiz · choose one'}
                  </span>
                  <span className="tag er">.env: secrets, never shared</span>
                </div>
              </div>
            </div>
            <div className="ft">
              <span>Example tree only · no files are opened.</span>
              <span className="tag">Practice</span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="code-reader">
          <section className="pn">
            <div className="ph">
              <span>Code Reader</span>
              <span className="tag">Output: explanation</span>
            </div>
            <div className="pb phase-reader-layout">
              <div className="phase-numbered-code">
                {codeLines.map((line, index) => {
                  const id = String(index + 1);
                  const checked = explainedLines.includes(id);
                  return (
                    <button
                      className={`phase-code-line${checked ? ' explained' : ''}`}
                      type="button"
                      key={id}
                      aria-pressed={checked}
                      onClick={() =>
                        saveExplanation(
                          'explainedLines',
                          checked
                            ? explainedLines.filter((item) => item !== id)
                            : [...explainedLines, id],
                        )
                      }
                    >
                      <span className="mono mu">{id}</span>
                      <code>{line}</code>
                    </button>
                  );
                })}
              </div>
              <div className="c">
                <label className="lbl" htmlFor="phase-reader-explanation">
                  Your explanation
                </label>
                <textarea
                  id="phase-reader-explanation"
                  className="in phase-reader-input"
                  placeholder="What does this line do, and what happens if it fails?"
                  value={explanation}
                  onChange={(event) => saveExplanation('explanation', event.target.value)}
                />
                <p className="msg tu">
                  Seeded prompt: what happens to the caller when this throws? Where is that caught?
                </p>
                <span className="tag">
                  {explainedLines.length} line{explainedLines.length === 1 ? '' : 's'} selected
                </span>
              </div>
            </div>
            <div className="ft">
              <span>Select a line and describe it in your own words.</span>
              <span className="tag ok">Autosaved</span>
            </div>
          </section>
        </SpecPackTool>
      </div>
    </div>
  );
}
