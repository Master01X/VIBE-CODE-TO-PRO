import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { AssumptionHunter } from './AssumptionHunter.js';
import { HallucinationSpotter } from './HallucinationSpotter.js';

const ASSUMPTION_ID: SpecPackToolId = 'assumption-hunter';
const HALLUCINATION_ID: SpecPackToolId = 'hallucination-spotter';
const MANIFESTO_ID: SpecPackToolId = 'manifesto-editor';

const seededManifesto =
  'I direct the AI; it does not direct me. Before I accept a change I read the diff and can explain it. I never paste secrets. I commit a working state before every new request, and when a chat gets foggy I restart with a summary.';

type Session = Record<string, string>;

const sessionFor = (content: SpecPackToolScreenProps['content'], toolId: SpecPackToolId): Session =>
  content.toolSessions[toolId] ?? {};

const stringField = (session: Session, field: string, fallback = ''): string =>
  session[field] ?? fallback;

export function PhaseOneTools(props: SpecPackToolScreenProps) {
  const { content, onChangeToolField } = props;
  const manifestoSession = sessionFor(content, MANIFESTO_ID);

  const manifesto = stringField(manifestoSession, 'manifesto', seededManifesto);
  const words = manifesto.trim() ? manifesto.trim().split(/\s+/).length : 0;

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
          <AssumptionHunter
            session={content.toolSessions[ASSUMPTION_ID]}
            onChangeField={(field, value) => onChangeToolField(ASSUMPTION_ID, field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="hallucination-spotter">
          <HallucinationSpotter
            session={content.toolSessions[HALLUCINATION_ID]}
            onChangeField={(field, value) => onChangeToolField(HALLUCINATION_ID, field, value)}
          />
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
