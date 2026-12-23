import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { lessonSteps } from './lesson-player-state.js';
import { InlineMarkdown } from './InlineMarkdown.js';

/** Step titles in lesson files are numbered ("2. What…"); the list shows its own numbers. */
export const stepTitle = (title: string): string => title.replace(/^\d+\.\s*/, '');

/**
 * The lesson's step outline, shown in the Brief pane. Selecting a step opens the Lesson tab
 * at that step; only "Next step" in the lesson marks steps complete.
 */
export const LessonStepList = ({
  lesson,
  state,
  onSelect,
}: {
  lesson: MarkdownLessonContent;
  state: LessonPlayerState;
  onSelect: (state: LessonPlayerState) => void;
}) => {
  const steps = lessonSteps(lesson);
  if (steps.length === 0) return null;

  const foundIndex = steps.findIndex((step) => step.id === state.activeSectionId);
  const currentIndex = foundIndex < 0 ? 0 : foundIndex;
  const completedCount = steps.filter((step) => state.completedSectionIds.includes(step.id)).length;
  const onLessonTab = state.activeTab === 'lesson';

  return (
    <nav className="lesson-step-list" aria-label="Lesson steps">
      <div className="lesson-step-list-head">
        <h3 className="lbl">Steps</h3>
        <span className="mu sm">
          {completedCount} of {steps.length} done
        </span>
      </div>
      <ol>
        {steps.map((step, index) => {
          const done = state.completedSectionIds.includes(step.id);
          const isCurrent = index === currentIndex;
          return (
            <li key={step.id}>
              <button
                type="button"
                className={`lesson-step-list-item${isCurrent ? ' current' : ''}${done ? ' done' : ''}`}
                aria-current={isCurrent && onLessonTab ? 'step' : undefined}
                onClick={() =>
                  onSelect({ ...state, activeTab: 'lesson', activeSectionId: step.id })
                }
              >
                <span className="lesson-step-list-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="lesson-step-list-title">
                  <InlineMarkdown text={stepTitle(step.title)} />
                </span>
                {done && (
                  <span className="lesson-step-list-done" aria-label="done">
                    ✓
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
