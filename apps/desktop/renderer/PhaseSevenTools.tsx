import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-six-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { FlawSpotter } from './FlawSpotter.js';
import { PrivacyDesk } from './PrivacyDesk.js';

/** Security & launch: the checks before an app goes live. */
export function PhaseSevenTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  const sessions = content.toolSessions;

  return (
    <section className="phase-six-tools">
      <header className="phase-six-tools__heading">
        <h1>Security and launch tools</h1>
      </header>
      <SpecPackTool toolId="flaw-spotter">
        <FlawSpotter
          session={sessions['flaw-spotter']}
          onChangeField={(field, value) => onChangeToolField('flaw-spotter', field, value)}
        />
      </SpecPackTool>
      <SpecPackTool toolId="privacy-desk">
        <PrivacyDesk
          session={sessions['privacy-desk']}
          onChangeField={(field, value) => onChangeToolField('privacy-desk', field, value)}
        />
      </SpecPackTool>
      <div className="ft">
        <span>Changes are stored with this Spec Pack.</span>
        <span className="sm">Fictional apps only</span>
      </div>
    </section>
  );
}
