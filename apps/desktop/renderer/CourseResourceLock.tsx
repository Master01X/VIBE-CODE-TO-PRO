import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { findUnlockLesson, type CourseLessonTarget } from './course-resource-unlocks.js';
import { lessonPositionLabel } from './lesson-progress.js';

export const CourseResourceLock = ({
  title,
  target,
  catalog,
  onOpenLesson,
  compact = false,
}: {
  title: string;
  target: CourseLessonTarget;
  catalog: readonly MarkdownLessonCatalogEntry[];
  onOpenLesson?: (lessonId: string) => void;
  compact?: boolean;
}) => {
  const lesson = findUnlockLesson(catalog, target);
  const lockDetails = lesson ? (
    <>
      <p className="mu" role="status">
        Pass {lessonPositionLabel(lesson)}: <strong>{lesson.title}</strong> to unlock this area.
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
  );

  if (compact) {
    return (
      <div className="course-resource-lock-inline" role="group" aria-label={`${title} locked`}>
        <span className="tag lock">Locked</span>
        {lockDetails}
      </div>
    );
  }

  return (
    <section className="pn course-resource-lock" aria-label={`${title} locked`}>
      <div className="ph">
        <h3 className="h2">{title}</h3>
        <span className="tag lock">Locked</span>
      </div>
      <div className="pb">{lockDetails}</div>
    </section>
  );
};
