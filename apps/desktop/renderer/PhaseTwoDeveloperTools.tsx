import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { GitPlayground } from './GitPlayground.js';
import { DebugLab } from './DebugLab.js';
import { DataApiLab } from './DataApiLab.js';

const GIT_ID: SpecPackToolId = 'git-playground';
const DEBUG_ID: SpecPackToolId = 'debug-lab';
const DATA_ID: SpecPackToolId = 'data-api-lab';

export function PhaseTwoDeveloperTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
  return (
    <div className="phase-tools phase-tools-two">
      <header className="phase-tools-heading">
        <h1 className="h1">Make a safe change, find the cause, inspect the shape</h1>
        <p className="mu">
          Git and API actions are local simulations. No Git command or network request is made.
        </p>
      </header>

      <SpecPackTool toolId="git-playground">
        <GitPlayground
          session={content.toolSessions[GIT_ID]}
          onChangeField={(field, value) => onChangeToolField(GIT_ID, field, value)}
        />
      </SpecPackTool>

      <div className="phase-tools-grid phase-developer-grid">
        <SpecPackTool toolId="debug-lab">
          <DebugLab
            session={content.toolSessions[DEBUG_ID]}
            onChangeField={(field, value) => onChangeToolField(DEBUG_ID, field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="data-api-lab">
          <DataApiLab
            session={content.toolSessions[DATA_ID]}
            onChangeField={(field, value) => onChangeToolField(DATA_ID, field, value)}
          />
        </SpecPackTool>
      </div>
    </div>
  );
}
