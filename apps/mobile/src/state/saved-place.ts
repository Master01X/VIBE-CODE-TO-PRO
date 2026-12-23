/**
 * The phone saves its place in a lesson as a chapter number. Edition 2 of the course (app 0.6.0)
 * added chapters inside three lessons, so a place saved before it moves to the same chapter's
 * new number. No device code here, so it can be tested.
 */
export const COURSE_EDITION = 2;

/** Chapters added before the end of a lesson. New quiz questions come last and move nothing. */
const ADDED_CHAPTERS: Readonly<Record<string, readonly string[]>> = {
  'week-4-day-2': ['step-section-user-settings', 'solution-6'],
  'week-4-day-7': ['step-section-app-map', 'solution-1'],
  'week-7-day-2': ['step-section-spacing-and-grouping', 'solution-5'],
};

/** Where a saved chapter is now, among the chapters the learner listens to. */
export const currentPlace = (
  lessonId: string,
  chapters: readonly { readonly id: string }[],
  saved: number,
  edition: number | undefined,
): number => {
  const added = ADDED_CHAPTERS[lessonId];
  if (!added || edition === COURSE_EDITION) return saved;
  const chapter = chapters.filter(({ id }) => !added.includes(id))[saved];
  return chapter ? chapters.indexOf(chapter) : saved;
};

/** The same for every lesson a phone remembers. */
export const currentPlaces = (
  positions: Readonly<Record<string, number>>,
  chaptersOf: (lessonId: string) => readonly { readonly id: string }[] | undefined,
  edition: number | undefined,
): Readonly<Record<string, number>> =>
  Object.fromEntries(
    Object.entries(positions).map(([lessonId, saved]) => {
      const chapters = lessonId in ADDED_CHAPTERS ? chaptersOf(lessonId) : undefined;
      return [lessonId, chapters ? currentPlace(lessonId, chapters, saved, edition) : saved];
    }),
  );
