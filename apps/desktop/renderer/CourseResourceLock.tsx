import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { findUnlockLesson, type CourseLessonTarget } from './course-resource-unlocks.js';

export const CourseResourceLock = ({
  title,
  target,
  catalog,
  onOpenLesson,
}: {
  title: string;
  target: CourseLessonTarget;
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenLesson?: (lessonId: string) => void;
}) => {
  const lesson = findUnlockLesson(catalog, target);

  return (
    <section className="pn course-resource-lock" aria-label={`${title} locked`}>
      <div className="ph">
        <h3 className="h2">{title}</h3>
        <span className="tag lock">Locked</span>
      </div>
      <div className="pb">
        {lesson ? (
          <>
            <p className="mu" role="status">
              Pass Week {lesson.week} Day {lesson.day}: <strong>{lesson.title}</strong> to unlock
              this area.
            </p>
            {onOpenLesson && (
              <button className="bt sm" type="button" onClick={() => onOpenLesson(lesson.id)}>
                Open that lesson
              </button>
            )}
          </>
        ) : (
          <p className="mu" role="status">
            This area is locked because its required lesson is not available in the course catalog.
          </p>
        )}
      </div>
    </section>
  );
};
