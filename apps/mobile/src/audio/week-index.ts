/** What the phone keeps about a downloaded week. No device code here, so it can be tested. */
export interface RecordedChapter {
  readonly file: string;
  /** Fingerprint of the words it says (CourseSegment.audio). */
  readonly hash: string;
  readonly seconds: number;
  /** When each spoken sentence starts, in seconds (the first is the step intro on steps). */
  readonly starts: readonly number[];
  /** Loudness, one character per frame (see levelAt); missing in packs made before 0.2.1. */
  readonly levels?: string;
}

export interface WeekIndex {
  readonly week: number;
  /** The course the pack was recorded for. Not compared: a pack stays good while its words do. */
  readonly fingerprint: string;
  /** SHA-256 of the pack it came from, to spot a newer pack on the release. */
  readonly sha256?: string;
  readonly lessons: Record<string, { chapters: Record<string, RecordedChapter> }>;
}

/**
 * Reads a saved week. A week recorded for an earlier course is kept, because most lessons stay
 * the same between versions; recordingOf() checks each chapter. Null if the file is broken.
 */
export const readWeekIndex = (text: string): WeekIndex | null => {
  try {
    const index = JSON.parse(text) as WeekIndex | null;
    return typeof index?.week === 'number' && index.lessons && typeof index.lessons === 'object'
      ? index
      : null;
  } catch {
    return null;
  }
};

/**
 * The recording of a chapter, only if it says exactly the words on the screen. A chapter that
 * moved to another place in its lesson (solution-5 became solution-6) keeps its recording.
 */
export const recordingOf = (
  index: WeekIndex | undefined,
  lessonId: string,
  segment: { readonly id: string; readonly audio: string },
): RecordedChapter | null => {
  const chapters = index?.lessons[lessonId]?.chapters ?? {};
  const chapter = chapters[segment.id];
  if (chapter?.hash === segment.audio) return chapter;
  return Object.values(chapters).find(({ hash }) => hash === segment.audio) ?? null;
};
