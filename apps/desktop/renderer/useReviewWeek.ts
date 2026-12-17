import { useEffect, useMemo, useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  type MarkdownLessonCatalogEntry,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { reviewedLessonIds } from './explain-back.js';

const NONE: readonly MarkdownLessonContent[] = [];

/** The lessons a week's review looks back on; none for any other lesson, or while they load. */
export const useReviewWeek = (
  lesson: MarkdownLessonContent | null,
  catalog: readonly MarkdownLessonCatalogEntry[],
): readonly MarkdownLessonContent[] => {
  const ids = useMemo(() => (lesson ? reviewedLessonIds(lesson, catalog) : []), [lesson, catalog]);
  const [week, setWeek] = useState(NONE);
  useEffect(() => {
    setWeek(NONE);
    if (ids.length === 0) return;
    let active = true;
    Promise.all(
      ids.map((lessonId) =>
        window.learnToVibeCode.getLesson({
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { lessonId },
        }),
      ),
    )
      .then((responses) => {
        if (active) setWeek(responses.flatMap(({ payload }) => payload.lesson ?? []));
      })
      // The review's own summary of the week is still there to go on.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [ids]);
  return week;
};
