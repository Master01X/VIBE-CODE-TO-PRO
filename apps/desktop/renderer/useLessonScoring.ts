import { useCallback, useEffect, useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  buildLessonRubric,
  type LessonAttempt,
  type LessonScoreResult,
  type LessonScoreSummary,
  type MarkdownLessonContent,
  type ScorerSubmitResponse,
} from '@learn-to-vibe-code/shared';
import { scorerErrorMessage, scorerPendingMessage } from './scorer-test.js';

interface LessonScoreRecord {
  readonly summary: LessonScoreSummary | null;
  readonly latest: LessonScoreResult | null;
  /** Newest first. */
  readonly attempts: readonly LessonAttempt[];
}

const loadRecord = async (lessonId: string): Promise<LessonScoreRecord> => {
  const { payload } = await window.learnToVibeCode.getLessonScore({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { lessonId },
  });
  return payload;
};

/** An attempt with its feedback and the answers given then. */
export const loadAttempt = async (
  lessonId: string,
  number: number,
): Promise<LessonScoreResult | null> => {
  const { payload } = await window.learnToVibeCode.getLessonAttempt({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { lessonId, number },
  });
  return payload.result;
};

/** Scores a lesson's practice answers, and keeps the saved result at hand (also after a restart). */
export const useLessonScoring = ({
  lesson,
  submission,
  hintCount,
  completedSections,
  totalSections,
  onScored,
}: {
  readonly lesson: MarkdownLessonContent;
  readonly submission: string;
  readonly hintCount: number;
  readonly completedSections: number;
  readonly totalSections: number;
  readonly onScored: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Why the Scorer could not mark it yet, such as no key or no internet. */
  const [pending, setPending] = useState<string | null>(null);
  const [record, setRecord] = useState<LessonScoreRecord>({
    summary: null,
    latest: null,
    attempts: [],
  });

  useEffect(() => {
    let active = true;
    loadRecord(lesson.id)
      .then((loaded) => {
        if (active) setRecord(loaded);
      })
      // Without the saved result the learner can still write and submit.
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lesson.id]);

  const submit = useCallback(async (): Promise<void> => {
    setBusy(true);
    setError(null);
    setPending(null);
    let response: ScorerSubmitResponse;
    try {
      ({ payload: response } = await window.learnToVibeCode.submitForScore({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: crypto.randomUUID(),
          lessonId: lesson.id,
          submission,
          rubric: buildLessonRubric(lesson),
          evidence: {
            hintCount,
            timeSpentSeconds: 0,
            toolChecks: [
              {
                id: 'sections-complete',
                description: `Completed ${completedSections} of ${totalSections} lesson steps.`,
                status: completedSections >= totalSections ? 'pass' : 'warning',
              },
            ],
          },
        },
      }));
    } catch (caught) {
      setError(scorerErrorMessage(caught));
      setBusy(false);
      return;
    }
    if (response.status === 'scored') {
      const { score } = response;
      const saved = await loadRecord(lesson.id).catch(() => null);
      // The score is in hand, so it shows even if reading it back fails.
      setRecord(
        (before) =>
          saved ?? {
            summary: before.summary,
            latest: {
              score,
              submission,
              scoredAt: new Date().toISOString(),
              previous: before.latest?.score ?? null,
            },
            // Unknown until the record can be read again.
            attempts: [],
          },
      );
      onScored();
    } else setPending(scorerPendingMessage(response.reason));
    setBusy(false);
  }, [lesson, submission, hintCount, completedSections, totalSections, onScored]);

  return { busy, error, pending, ...record, submit };
};
