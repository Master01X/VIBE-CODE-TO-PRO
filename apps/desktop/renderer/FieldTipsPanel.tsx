import { useEffect, useState, type FormEvent } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { fieldTips } from './field-tips.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { isCourseResourceUnlocked } from './course-resource-unlocks.js';
import './field-tips.css';

const STORAGE_KEY = 'learn-to-vibe-code:field-tips:v1';

interface TipSubmission {
  id: string;
  title: string;
  tip: string;
  example: string;
}

interface FieldTipProgress {
  completedIds: string[];
  submissions: TipSubmission[];
}

const orderedFieldTips = [...fieldTips].sort(
  (left, right) => left.unlock.week - right.unlock.week || left.unlock.day - right.unlock.day,
);

const emptyProgress = (): FieldTipProgress => ({ completedIds: [], submissions: [] });

const readProgress = (): { progress: FieldTipProgress; error: string | null } => {
  if (typeof window === 'undefined') return { progress: emptyProgress(), error: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: emptyProgress(), error: null };
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== 'object' ||
      value === null ||
      !('completedIds' in value) ||
      !Array.isArray(value.completedIds) ||
      !value.completedIds.every((id) => typeof id === 'string') ||
      !('submissions' in value) ||
      !Array.isArray(value.submissions) ||
      !value.submissions.every(
        (submission) =>
          typeof submission === 'object' &&
          submission !== null &&
          'id' in submission &&
          typeof submission.id === 'string' &&
          'title' in submission &&
          typeof submission.title === 'string' &&
          'tip' in submission &&
          typeof submission.tip === 'string' &&
          'example' in submission &&
          typeof submission.example === 'string',
      )
    ) {
      return { progress: emptyProgress(), error: 'Saved field-tip data is invalid.' };
    }
    return {
      progress: value as FieldTipProgress,
      error: null,
    };
  } catch {
    return { progress: emptyProgress(), error: 'Saved field-tip data could not be read.' };
  }
};

export const FieldTipsPanel = ({
  catalog,
  lessonProgress,
  onOpenLesson,
}: {
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  onOpenLesson: (lessonId: string) => void;
}) => {
  const [loaded] = useState(readProgress);
  const [progress, setProgress] = useState(loaded.progress);
  const [selectedTipId, setSelectedTipId] = useState(
    () =>
      orderedFieldTips.find((tip) => isCourseResourceUnlocked(lessonProgress, catalog, tip.unlock))
        ?.id ??
      fieldTips[0]?.id ??
      '',
  );
  const [submissionTitle, setSubmissionTitle] = useState('');
  const [submissionTip, setSubmissionTip] = useState('');
  const [submissionExample, setSubmissionExample] = useState('');
  const [storageError, setStorageError] = useState<string | null>(loaded.error);
  const selectedTip =
    orderedFieldTips.find((tip) => tip.id === selectedTipId) ?? orderedFieldTips[0];
  const availableTips = orderedFieldTips.filter((tip) =>
    isCourseResourceUnlocked(lessonProgress, catalog, tip.unlock),
  );
  const completedCount = availableTips.filter((tip) =>
    progress.completedIds.includes(tip.id),
  ).length;
  const selectedTipUnlocked =
    selectedTip !== undefined &&
    isCourseResourceUnlocked(lessonProgress, catalog, selectedTip.unlock);

  useEffect(() => {
    if (loaded.error || storageError) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setStorageError('Field-tip progress could not be saved on this device.');
    }
  }, [loaded.error, progress, storageError]);

  const toggleCompleted = (): void => {
    if (!selectedTip) return;
    const completed = progress.completedIds.includes(selectedTip.id);
    setProgress((current) => ({
      ...current,
      completedIds: completed
        ? current.completedIds.filter((id) => id !== selectedTip.id)
        : [...current.completedIds, selectedTip.id],
    }));
  };

  const submitTip = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const title = submissionTitle.trim();
    const tip = submissionTip.trim();
    const example = submissionExample.trim();
    if (!title || !tip || !example) return;
    setProgress((current) => ({
      ...current,
      submissions: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title,
          tip,
          example,
        },
        ...current.submissions,
      ],
    }));
    setSubmissionTitle('');
    setSubmissionTip('');
    setSubmissionExample('');
  };

  return (
    <div className="field-tips">
      <div className="field-tips-topline">
        <p className="field-tips-summary">
          {availableTips.length} of {orderedFieldTips.length} tips unlocked · {completedCount}{' '}
          practiced
        </p>
        <p className="sm mu">
          Use a tip, try its drill, then keep the ones that improve your work.
        </p>
      </div>
      {storageError && (
        <p className="sm er" role="alert">
          {storageError}
          <button
            className="bt sm"
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem(STORAGE_KEY);
                setProgress(emptyProgress());
                setStorageError(null);
              } catch {
                setStorageError('Saved field-tip data could not be cleared.');
              }
            }}
          >
            Clear saved tip data
          </button>
        </p>
      )}
      <div className="field-tips-layout">
        <nav className="field-tips-list" aria-label="Field tips">
          {orderedFieldTips.map((tip) => {
            const unlocked = isCourseResourceUnlocked(lessonProgress, catalog, tip.unlock);
            const completed = unlocked && progress.completedIds.includes(tip.id);
            return (
              <button
                className={`field-tip-choice${tip.id === selectedTipId ? ' selected' : ''}`}
                key={tip.id}
                type="button"
                aria-pressed={tip.id === selectedTipId}
                aria-label={
                  unlocked
                    ? `${tip.title}, ${completed ? 'Practiced' : 'Not practiced'}`
                    : `${tip.title}, locked until Week ${tip.unlock.week} Day ${tip.unlock.day} is passed`
                }
                onClick={() => setSelectedTipId(tip.id)}
              >
                <span className={`dot${completed ? ' ok' : ' tu'}`} aria-hidden="true" />
                <span className="field-tip-choice-title">{tip.title}</span>
                <span className={`field-tip-choice-status${completed ? ' practiced' : ''}`}>
                  {unlocked
                    ? completed
                      ? 'Practiced'
                      : 'Not practiced'
                    : `Unlocks after Week ${tip.unlock.week} Day ${tip.unlock.day}`}
                </span>
              </button>
            );
          })}
        </nav>
        {selectedTip && (
          <article className="field-tip-detail" aria-live="polite">
            <h3 className="h2">{selectedTip.title}</h3>
            <p>{selectedTip.principle}</p>
            <div className="field-tip-example">
              <strong>In practice</strong>
              <p>{selectedTip.example}</p>
            </div>
            <div className="field-tip-drill">
              <strong>Try it</strong>
              <p>{selectedTip.drill}</p>
              {selectedTipUnlocked ? (
                <button className="bt sm pr" type="button" onClick={toggleCompleted}>
                  {progress.completedIds.includes(selectedTip.id)
                    ? 'Mark as not practiced'
                    : 'Mark drill practiced'}
                </button>
              ) : null}
            </div>
            {!selectedTipUnlocked ? (
              <CourseResourceLock
                title={selectedTip.title}
                target={selectedTip.unlock}
                catalog={catalog}
                onOpenLesson={onOpenLesson}
                compact
              />
            ) : null}
          </article>
        )}
      </div>
      {availableTips.length === 0 ? (
        <section className="field-tip-submit">
          <h3 className="h2">Add your own tip</h3>
          <p className="mu" role="status">
            Pass a lesson linked to a field tip to add your own tips.
          </p>
        </section>
      ) : (
        <form className="field-tip-submit" onSubmit={submitTip}>
          <h3 className="h2">Add your own tip</h3>
          <div className="field-tip-form-grid">
            <label>
              Tip name
              <input
                className="in"
                maxLength={80}
                required
                value={submissionTitle}
                onChange={(event) => setSubmissionTitle(event.currentTarget.value)}
              />
            </label>
            <label>
              What works
              <textarea
                className="in"
                maxLength={500}
                required
                rows={3}
                value={submissionTip}
                onChange={(event) => setSubmissionTip(event.currentTarget.value)}
              />
            </label>
            <label>
              Example
              <textarea
                className="in"
                maxLength={500}
                required
                rows={3}
                value={submissionExample}
                onChange={(event) => setSubmissionExample(event.currentTarget.value)}
              />
            </label>
          </div>
          <div className="r field-tip-submit-actions">
            <span className="sm mu">Saved locally on this device.</span>
            <span className="sp" />
            <button className="bt sm pr" type="submit" disabled={Boolean(storageError)}>
              Save my tip
            </button>
          </div>
        </form>
      )}
      {progress.submissions.length > 0 && (
        <div className="field-tip-submissions" aria-label="Your saved tips">
          {progress.submissions.map((submission) => (
            <article className="field-tip-submission" key={submission.id}>
              <strong>{submission.title}</strong>
              <p>{submission.tip}</p>
              <p className="sm mu">{submission.example}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
