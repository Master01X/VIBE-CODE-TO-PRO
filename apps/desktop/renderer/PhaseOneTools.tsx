import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';

const ASSUMPTION_ID: SpecPackToolId = 'assumption-hunter';
const HALLUCINATION_ID: SpecPackToolId = 'hallucination-spotter';
const MANIFESTO_ID: SpecPackToolId = 'manifesto-editor';

const assumptions = [
  ['framework', 'It chose a framework without asking'],
  ['accounts', 'It decided there are no user accounts'],
  ['storage', 'It chose where data is stored'],
  ['theme', 'It chose a visual theme'],
  ['tasks', 'It added titles and due dates'],
  ['port', 'It picked a development port'],
  ['styling', 'It chose a styling system'],
  ['responsive', 'It assumed a screen size'],
  ['auth', 'It skipped sign-in'],
  ['offline', 'It assumed an internet connection'],
] as const;

const seededIssues = [
  {
    id: 'package',
    title: 'Fake package',
    detail: '"fast-date-utils-pro" may be a made-up or lookalike package.',
  },
  {
    id: 'method',
    title: 'Invented method',
    detail: 'Date has no toHumanString() method.',
  },
  {
    id: 'api',
    title: 'Unverified API',
    detail: 'Check the documented endpoint and response before trusting this call.',
  },
] as const;

const seededManifesto =
  'I direct the AI; it does not direct me. Before I accept a change I read the diff and can explain it. I never paste secrets. I commit a working state before every new request, and when a chat gets foggy I restart with a summary.';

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

export function PhaseOneTools(props: SpecPackToolScreenProps) {
  const { content, onChangeToolField } = props;
  const assumptionsSession = sessionFor(content, ASSUMPTION_ID);
  const hallucinationSession = sessionFor(content, HALLUCINATION_ID);
  const manifestoSession = sessionFor(content, MANIFESTO_ID);

  const selectedAssumptions = stringList(assumptionsSession, 'selected');
  const customAssumptions = stringList(assumptionsSession, 'custom');
  const assumptionDraft = stringField(assumptionsSession, 'draft');
  const flaggedIssues = stringList(hallucinationSession, 'flagged');
  const manifesto = stringField(manifestoSession, 'manifesto', seededManifesto);
  const words = manifesto.trim() ? manifesto.trim().split(/\s+/).length : 0;

  const saveAssumptions = (field: 'selected' | 'custom' | 'draft', value: string | string[]) => {
    const updatedSelected =
      field === 'selected' && Array.isArray(value) ? value : selectedAssumptions;
    const updatedCustom = field === 'custom' && Array.isArray(value) ? value : customAssumptions;
    onChangeToolField(ASSUMPTION_ID, field, encode(value));
    onChangeToolField(
      ASSUMPTION_ID,
      'result',
      `${updatedSelected.length + updatedCustom.length} assumptions identified: ${
        [
          ...assumptions.filter(([id]) => updatedSelected.includes(id)).map(([, label]) => label),
          ...updatedCustom,
        ].join('; ') || 'none yet'
      }.`,
    );
  };

  const toggleAssumption = (id: string) => {
    const next = selectedAssumptions.includes(id)
      ? selectedAssumptions.filter((item) => item !== id)
      : [...selectedAssumptions, id];
    saveAssumptions('selected', next);
  };

  const addAssumption = () => {
    const value = assumptionDraft.trim();
    if (!value) return;
    const next = [...customAssumptions, value];
    saveAssumptions('custom', next);
    saveAssumptions('draft', '');
  };

  const toggleIssue = (id: string) => {
    const next = flaggedIssues.includes(id)
      ? flaggedIssues.filter((item) => item !== id)
      : [...flaggedIssues, id];
    onChangeToolField(HALLUCINATION_ID, 'flagged', encode(next));
    onChangeToolField(
      HALLUCINATION_ID,
      'result',
      `${next.length} of ${seededIssues.length} seeded issues flagged: ${
        seededIssues
          .filter((issue) => next.includes(issue.id))
          .map((issue) => issue.title)
          .join(', ') || 'none yet'
      }.`,
    );
  };

  const updateManifesto = (value: string) => {
    onChangeToolField(MANIFESTO_ID, 'manifesto', value);
    onChangeToolField(
      MANIFESTO_ID,
      'result',
      `Personal manifesto saved (${value.trim() ? value.trim().split(/\s+/).length : 0} words).`,
    );
  };

  return (
    <div className="phase-tools phase-tools-one">
      <header className="phase-tools-heading">
        <h1 className="h1">Assumptions, evidence, and your working rules</h1>
      </header>

      <div className="phase-tools-grid phase-one-grid">
        <SpecPackTool toolId="assumption-hunter">
          <section className="pn">
            <div className="ph">
              <span>Assumption Hunter</span>
              <span className="tag">Output: assumption list</span>
            </div>
            <div className="pb">
              <div className="card">
                <p className="lbl">Baseline prompt</p>
                <p className="mono">build me an app</p>
              </div>
              <div className="r phase-tools-between">
                <span className="lbl">What did the answer assume?</span>
                <span className="sm mu">
                  {selectedAssumptions.length + customAssumptions.length} found
                </span>
              </div>
              <p className="phase-assumption-copy">
                “I built a React to-do app with local storage, a dark theme and no login. Tasks have
                a title and a due date. It uses Tailwind and runs on port 3000.”
              </p>
              <div className="phase-check-list">
                {assumptions.map(([id, label]) => (
                  <label className="r phase-check-row" key={id}>
                    <input
                      type="checkbox"
                      checked={selectedAssumptions.includes(id)}
                      onChange={() => toggleAssumption(id)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
                {customAssumptions.map((label, index) => (
                  <div className="r phase-check-row" key={`custom-${index}`}>
                    <span>{label}</span>
                    <button
                      className="bt sm"
                      type="button"
                      aria-label={`Remove assumption: ${label}`}
                      onClick={() =>
                        saveAssumptions(
                          'custom',
                          customAssumptions.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <form
                className="r phase-tools-add"
                onSubmit={(event) => {
                  event.preventDefault();
                  addAssumption();
                }}
              >
                <input
                  className="in"
                  aria-label="Add an assumption"
                  placeholder="Add an assumption you spotted…"
                  value={assumptionDraft}
                  onChange={(event) => saveAssumptions('draft', event.target.value)}
                />
                <button className="bt pr" type="submit" disabled={!assumptionDraft.trim()}>
                  Add
                </button>
              </form>
            </div>
            <div className="ft">
              <span>Ask what it never asked you.</span>
              <span className="tag ac">Saved locally</span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="hallucination-spotter">
          <section className="pn">
            <div className="ph">
              <span>Hallucination Spotter</span>
              <span className="tag">Output: annotated review</span>
            </div>
            <div className="pb">
              <p className="lbl">Seeded code exercise · flag what needs verification</p>
              <pre className="code phase-code">
                <code>
                  <span className="del">import {'{ smartFormat }'} from "fast-date-utils-pro"</span>
                  {'\n'}const d = new Date(){'\n'}const out = d.
                  <span className="del">toHumanString()</span>("en-US"){'\n'}
                  fetch("/api/users").then(r =&gt; r.json()){'\n'}
                  <span className="add">console.log(out)</span>
                </code>
              </pre>
              <div className="phase-issue-list">
                {seededIssues.map((issue) => {
                  const checked = flaggedIssues.includes(issue.id);
                  return (
                    <button
                      className={`card phase-issue${checked ? ' flagged' : ''}`}
                      type="button"
                      key={issue.id}
                      aria-pressed={checked}
                      onClick={() => toggleIssue(issue.id)}
                    >
                      <span
                        className={`phase-issue-mark${checked ? ' found' : ''}`}
                        aria-hidden="true"
                      >
                        {checked ? '✓' : '!'}
                      </span>
                      <span className="c">
                        <strong>{issue.title}</strong>
                        <span className="sm mu">{issue.detail}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="tag ac">
                {flaggedIssues.length} of {seededIssues.length} seeded issues found
              </span>
            </div>
            <div className="ft">
              <span>Verify against official docs, not memory.</span>
              <span className="tag tu">Practice only</span>
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="manifesto-editor">
          <section className="pn phase-manifesto">
            <div className="ph">
              <span>Manifesto Editor · “How I’ll work with AI”</span>
              <span className="tag">Output: personal manifesto</span>
            </div>
            <div className="pb phase-manifesto-body">
              <div className="c">
                <textarea
                  className="in phase-manifesto-input"
                  aria-label="Your personal AI working manifesto"
                  maxLength={5000}
                  value={manifesto}
                  onChange={(event) => updateManifesto(event.target.value)}
                />
                <div className="r phase-tools-between">
                  <span className="sm mu">{words} / 250 suggested words</span>
                  <span className={`tag${words > 250 ? ' ac' : ' ok'}`}>
                    {words > 250 ? 'Consider tightening' : 'Within the guide'}
                  </span>
                </div>
              </div>
              <aside className="c phase-manifesto-prompts">
                <p className="lbl">Seeded reflection prompts</p>
                <p className="msg tu">
                  Where does “context is a resource” show up in how you work?
                </p>
                <p className="msg tu">What would you do if you noticed a secret had been pasted?</p>
                <div className="card">
                  <p className="lbl">Micro-challenge</p>
                  <p className="sm">
                    Cut one sentence that every developer would write. Keep the one only you would.
                  </p>
                </div>
              </aside>
            </div>
            <div className="ft">
              <span>Use your own words. This exercise runs without AI.</span>
              <span className="tag ok">Saved as you type</span>
            </div>
          </section>
        </SpecPackTool>
      </div>
    </div>
  );
}
