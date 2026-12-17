import { createContext, useContext, type ReactNode } from 'react';
import { SPEC_PACK_TOOLS, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import { specPackToolLesson, type CourseLessonTarget } from './course-resource-unlocks.js';

export interface SpecPackToolAccess {
  isUnlocked: (toolId: SpecPackToolId) => boolean;
  /** Title of the lesson from `specPackToolLesson`, or null when the course has no such lesson. */
  lessonTitle: (toolId: SpecPackToolId) => string | null;
  openLesson: (toolId: SpecPackToolId) => void;
  /** Whether the learner has passed the lesson at this point of the course. */
  isReached?: (target: CourseLessonTarget) => boolean;
  /**
   * In a lab, only this tool is shown, as the lab's workspace (the lab itself shows where it
   * is taught). The work area's other tools render nothing.
   */
  only?: SpecPackToolId;
}

const SpecPackToolAccessContext = createContext<SpecPackToolAccess | null>(null);

export const SpecPackToolAccessProvider = SpecPackToolAccessContext.Provider;

const NOT_REACHED = () => false;

/** Whether a point of the course is reached; nothing is, without a provider (as in tests). */
export const useCourseReached = (): ((target: CourseLessonTarget) => boolean) =>
  useContext(SpecPackToolAccessContext)?.isReached ?? NOT_REACHED;

export const specPackToolAnchor = (toolId: SpecPackToolId): string => `spec-tool-${toolId}`;

/**
 * Wraps one Spec Pack tool: says which lesson teaches it, links back to that lesson, and
 * shows a lock card instead of the tool until the lesson is passed. Without a provider
 * (a phase rendered on its own, as in tests) it renders the tool unchanged.
 */
export const SpecPackTool = ({
  toolId,
  children,
}: {
  toolId: SpecPackToolId;
  children: ReactNode;
}) => {
  const access = useContext(SpecPackToolAccessContext);
  if (!access) return <>{children}</>;
  if (access.only !== undefined) {
    return access.only === toolId ? (
      <div className="sp-tool sp-tool-solo" data-tool={toolId}>
        {children}
      </div>
    ) : null;
  }
  const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
  const lessonTitle = access.lessonTitle(toolId);
  const unlocked = access.isUnlocked(toolId);
  const target = specPackToolLesson(toolId, unlocked);
  const where = `Week ${target.week} · Day ${target.day}${lessonTitle ? `: ${lessonTitle}` : ''}`;

  return (
    <div className="sp-tool" id={specPackToolAnchor(toolId)} data-tool={toolId}>
      <div className="sp-tool-taught">
        <span className="sm mu">
          {unlocked ? 'Taught in' : 'Opens after'} {where}
        </span>
        {lessonTitle && (
          <button className="bt sm" type="button" onClick={() => access.openLesson(toolId)}>
            Open lesson
          </button>
        )}
      </div>
      {unlocked ? (
        children
      ) : (
        <section className="pn sp-tool-locked" aria-label={`${title}, locked`}>
          <div className="ph">
            <span>{title}</span>
            <span className="tag lock">Locked</span>
          </div>
          <div className="pb">
            <p className="mu">
              Pass {where} to use {title}.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
