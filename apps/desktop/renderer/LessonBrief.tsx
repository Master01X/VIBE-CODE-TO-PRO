import type { LessonPlayerState } from '@learn-to-vibe-code/shared';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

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
        <span className="tag">
          Week {lesson.week} · Day {lesson.day}
        </span>
        <span className="mu sm">{lesson.estimatedMinutes} min</span>
      </p>
      <h2>{lesson.title}</h2>
      <h3>You'll learn</h3>
      {lesson.learningObjectives.length > 0 ? (
        <ul>
          {lesson.learningObjectives.map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      ) : (
        <p className="mu">This lesson does not list learning objectives.</p>
      )}
      <h3>Key idea</h3>
      <p>{lesson.keyIdea ?? 'No key idea is provided in this lesson file.'}</p>
      <h3>Done when</h3>
      {lesson.doneWhen ? (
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
      ) : (
        <p className="mu">This lesson does not include a done-when checklist.</p>
      )}
      <h3>Scoring rubric</h3>
      <p className="mu" role="status">
        Rubric details are not included in this lesson content yet.
      </p>
      <h3>Micro-challenge</h3>
      <p>{lesson.microChallenge ?? 'No micro-challenge is provided in this lesson file.'}</p>
    </div>
  );
};
