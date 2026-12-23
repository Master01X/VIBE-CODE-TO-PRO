import { SPEC_PACK_TOOLS, type LessonPlayerState } from '@learn-to-vibe-code/shared';
import { specPackToolsForLesson } from './course-resource-unlocks.js';
import { LAB_ROUNDS_FOR_LESSON, labFor, lessonPracticeResult } from './spec-pack-labs.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { LessonStepList } from './LessonStepList.js';
import { MarkdownContent } from './MarkdownContent.js';
import { lessonPositionLabel } from './lesson-progress.js';

const currentState = (workspace: LessonWorkspaceModel): LessonPlayerState | null =>
  workspace.playerState?.activeLessonId === workspace.lesson?.id ? workspace.playerState : null;

export const LessonBrief = ({ workspace }: { workspace: LessonWorkspaceModel }) => {
  const lesson = workspace.lesson;
  const state = currentState(workspace);

  if (!lesson || !state) {
    return (
      <div className="empty-panel">
        <span className="empty-mark" aria-hidden="true">
          B
        </span>
        <h3>{workspace.loadStatus === 'error' ? 'Lesson unavailable' : 'No lesson selected'}</h3>
        <p className="mu" role={workspace.loadStatus === 'error' ? 'alert' : undefined}>
          {workspace.loadError ??
            'A lesson brief will show its goals, key ideas, and checkpoints here.'}
        </p>
      </div>
    );
  }

  // Lab practice the lesson sends the learner to counts here, ticked automatically.
  const practiceItems = specPackToolsForLesson(lesson)
    .filter((toolId) => labFor(toolId))
    .map((toolId) => {
      const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
      const result = lessonPracticeResult(workspace.specPackContent, toolId, lesson.id);
      return {
        toolId,
        complete: result?.complete ?? false,
        label: result
          ? `Practise in ${title}: ${Math.min(result.done, result.rounds)} of ${result.rounds} rounds${result.best !== null ? `, best ${result.best}` : ''}`
          : `Practise in ${title}: ${LAB_ROUNDS_FOR_LESSON} rounds (open it from the lesson)`,
      };
    });

  return (
    <div className="lesson-brief-content">
      <p className="r wr">
        <span className="tag">{lessonPositionLabel(lesson)}</span>
        <span className="mu sm">{lesson.estimatedMinutes} min</span>
      </p>
      <h2>{lesson.title}</h2>
      {lesson.learningObjectives.length > 0 && (
        <>
          <h3 className="lbl">You'll learn</h3>
          {/* Objectives are written in Markdown (bold terms, code): render it, never show the marks. */}
          <MarkdownContent
            className="lesson-brief-md"
            source={lesson.learningObjectives.map((objective) => `- ${objective}`).join('\n')}
          />
        </>
      )}
      <LessonStepList lesson={lesson} state={state} onSelect={workspace.updatePlayerState} />
      {lesson.keyIdea?.trim() && (
        <>
          <h3 className="lbl">Key idea</h3>
          <MarkdownContent className="lesson-brief-md" source={lesson.keyIdea} />
        </>
      )}
      {((lesson.doneWhen && lesson.doneWhen.length > 0) || practiceItems.length > 0) && (
        <>
          <h3 className="lbl">Done when</h3>
          <div className="c">
            {practiceItems.map((item) => (
              <label key={item.toolId} className="r lesson-practice-item">
                <input type="checkbox" checked={item.complete} disabled readOnly />
                <span>{item.label}</span>
              </label>
            ))}
            {(lesson.doneWhen ?? []).map((item) => (
              <label key={item.id} className="r">
                <input
                  type="checkbox"
                  checked={state.doneWhenCompletedIds?.includes(item.id) ?? false}
                  onChange={(event) => {
                    const completed = new Set(state.doneWhenCompletedIds ?? []);
                    if (event.currentTarget.checked) completed.add(item.id);
                    else completed.delete(item.id);
                    workspace.updatePlayerState({
                      ...state,
                      doneWhenCompletedIds: [...completed],
                    });
                  }}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </>
      )}
      {lesson.microChallenge?.trim() && (
        <>
          <h3 className="lbl">Micro-challenge</h3>
          <p>{lesson.microChallenge}</p>
        </>
      )}
    </div>
  );
};
