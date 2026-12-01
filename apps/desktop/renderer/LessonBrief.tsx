import type { LessonPlayerState } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { LessonStepList } from './LessonStepList.js';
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
          <ul>
            {lesson.learningObjectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </>
      )}
      <LessonStepList lesson={lesson} state={state} onSelect={workspace.updatePlayerState} />
      {lesson.keyIdea?.trim() && (
        <>
          <h3 className="lbl">Key idea</h3>
          <p>{lesson.keyIdea}</p>
        </>
      )}
      {lesson.doneWhen && lesson.doneWhen.length > 0 && (
        <>
          <h3 className="lbl">Done when</h3>
          <div className="c">
            {lesson.doneWhen.map((item) => (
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
