import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-one-two-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { TerminalSandbox } from './TerminalSandbox.js';
import { HttpExplorer } from './HttpExplorer.js';
import { ProjectStructureExplorer } from './ProjectStructureExplorer.js';
import { AccountLockdown } from './AccountLockdown.js';
import { CodeReader } from './CodeReader.js';
import { BUG_HUNT_CASES } from './bug-hunt-cases.js';
import { BUG_HUNT_STEPS } from './bug-hunt-steps.generated.js';

const TERMINAL_ID: SpecPackToolId = 'terminal-sandbox';
const HTTP_ID: SpecPackToolId = 'http-explorer';

export function PhaseTwoLiteracyTools({ content, onChangeToolField }: SpecPackToolScreenProps) {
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
          <CodeReader
            session={content.toolSessions['code-reader']}
            onChangeField={(field, value) => onChangeToolField('code-reader', field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="bug-hunt">
          <CodeReader
            title="Building Blocks Bug Hunt"
            cases={BUG_HUNT_CASES}
            steps={BUG_HUNT_STEPS}
            session={content.toolSessions['bug-hunt']}
            onChangeField={(field, value) => onChangeToolField('bug-hunt', field, value)}
          />
        </SpecPackTool>

        <SpecPackTool toolId="account-lockdown">
          <AccountLockdown
            session={content.toolSessions['account-lockdown']}
            onChangeField={(field, value) => onChangeToolField('account-lockdown', field, value)}
          />
        </SpecPackTool>
      </div>
    </div>
  );
}
