import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { TerminalSandbox } from './TerminalSandbox.js';
import { HttpExplorer } from './HttpExplorer.js';
import { ProjectStructureExplorer } from './ProjectStructureExplorer.js';

const TERMINAL_ID: SpecPackToolId = 'terminal-sandbox';
const HTTP_ID: SpecPackToolId = 'http-explorer';
const READER_ID: SpecPackToolId = 'code-reader';

type Session = Record<string, string>;

const sessionFor = (content: SpecPackToolScreenProps['content'], toolId: SpecPackToolId): Session =>
  content.toolSessions[toolId] ?? {};

const stringField = (session: Session, field: string, fallback = ''): string =>
  session[field] ?? fallback;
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

const codeLines = [
  'async function load() {',
  '  const response = await fetch(url)',
  '  if (!response.ok) throw new Error()',
  '  return response.json()',
  '}',
] as const;

export function PhaseTwoLiteracyTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const reader = sessionFor(content, READER_ID);
  const explainedLines = stringList(reader, 'explainedLines');
  const explanation = stringField(reader, 'explanation');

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
          The terminal and HTTP panels are practice simulations. No commands run and no network
          request is sent.
        </p>
      </header>
      <div className="phase-tools-grid phase-literacy-grid">
        <SpecPackTool toolId="terminal-sandbox">
          <TerminalSandbox
            session={content.toolSessions[TERMINAL_ID]}
            onChangeField={(field, value) => onChangeToolField(TERMINAL_ID, field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="http-explorer">
          <HttpExplorer
            session={content.toolSessions[HTTP_ID]}
            onChangeField={(field, value) => onChangeToolField(HTTP_ID, field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="project-structure-explorer">
          <ProjectStructureExplorer
            session={content.toolSessions['project-structure-explorer']}
            onChangeField={(field, value) =>
              onChangeToolField('project-structure-explorer', field, value)
            }
          />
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
