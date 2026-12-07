import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { AssumptionHunter } from './AssumptionHunter.js';
import { HallucinationSpotter } from './HallucinationSpotter.js';
import { ManifestoEditor } from './ManifestoEditor.js';

const ASSUMPTION_ID: SpecPackToolId = 'assumption-hunter';
const HALLUCINATION_ID: SpecPackToolId = 'hallucination-spotter';
const MANIFESTO_ID: SpecPackToolId = 'manifesto-editor';

export function PhaseOneTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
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
          <ManifestoEditor
            session={content.toolSessions[MANIFESTO_ID]}
            onChangeField={(field, value) => onChangeToolField(MANIFESTO_ID, field, value)}
          />
        </SpecPackTool>
      </div>
    </div>
  );
}
