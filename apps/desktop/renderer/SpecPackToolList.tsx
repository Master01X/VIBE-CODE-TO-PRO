import {
  SPEC_PACK_TOOLS,
  type SpecPackContent,
  type SpecPackPhaseId,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import { specPackToolLesson } from './course-resource-unlocks.js';
import { labBestScore, labFor, readLabAttempts } from './spec-pack-labs.js';
import type { SpecPackToolAccess } from './SpecPackToolFrame.js';

/** A work area's tools as cards; each opens its own lab page. */
export const SpecPackToolList = ({
  phase,
  content,
  access,
  onOpenTool,
}: {
  phase: SpecPackPhaseId;
  content: SpecPackContent;
  access: SpecPackToolAccess;
  onOpenTool: (toolId: SpecPackToolId) => void;
}) => (
  <div className="lab-tool-list" role="list" aria-label="Tools in this work area">
    {SPEC_PACK_TOOLS.filter((tool) => tool.phase === phase).map((tool) => {
      const lab = labFor(tool.id);
      const session = content.toolSessions[tool.id];
      const rounds = readLabAttempts(session).length;
      const best = labBestScore(session);
      const unlocked = access.isUnlocked(tool.id);
      const target = specPackToolLesson(tool.id, unlocked);
      const lessonTitle = access.lessonTitle(tool.id);
      return (
        <div role="listitem" key={tool.id} className="lab-tool-card-wrap">
          <button
            type="button"
            className={`lab-tool-card${unlocked ? '' : ' locked'}`}
            aria-label={unlocked ? `Open ${tool.title}` : `${tool.title}, locked`}
            disabled={!unlocked}
            onClick={() => onOpenTool(tool.id)}
          >
            <span className="lab-tool-card-head">
              <strong>{tool.title}</strong>
              {unlocked ? (
                best !== null ? (
                  <span className={`tag${best >= 70 ? ' ok' : ' ac'}`}>Best {best}</span>
                ) : (
                  <span className="tag">Not started</span>
                )
              ) : (
                <span className="tag lock">Locked</span>
              )}
            </span>
            {lab && <span className="lab-tool-card-what">{lab.brief.what}</span>}
            <span className="lab-tool-card-meta">
              {unlocked ? `${rounds} ${rounds === 1 ? 'round' : 'rounds'} · ` : 'Opens after '}
              Week {target.week} · Day {target.day}
              {lessonTitle ? `: ${lessonTitle}` : ''}
            </span>
          </button>
        </div>
      );
    })}
  </div>
);
