import { useEffect, useState, type FormEvent } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { fieldTips } from './field-tips.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import { CourseResourceLock } from './CourseResourceLock.js';
import { isCourseResourceUnlocked, remapLegacyCourseTarget } from './course-resource-unlocks.js';
import {
  clearFieldTipProgress,
  emptyFieldTipProgress,
  readFieldTipProgress,
  writeFieldTipProgress,
} from './field-tip-storage.js';
import './field-tips.css';

/** Tips in the order they are taught (week, then day of the 22-week schedule). */
export const orderedFieldTips = [...fieldTips]
  .map((tip) => ({ ...tip, unlock: remapLegacyCourseTarget(tip.unlock) }))
  .sort(
    (left, right) => left.unlock.week - right.unlock.week || left.unlock.day - right.unlock.day,
  );
export const FieldTipsPanel = ({
  catalog,
  lessonProgress,
  onOpenLesson,
  initialTipId,
}: {
  catalog: readonly MarkdownLessonCatalogEntry[];
  lessonProgress: readonly LessonProgressEntry[];
  onOpenLesson: (lessonId: string) => void;
  /** Opens on this tip (picked on the course map card) instead of the first taught one. */
  initialTipId?: string;
}) => {
  const [loaded] = useState(readFieldTipProgress);
  const [progress, setProgress] = useState(loaded.progress);
  const [selectedTipId, setSelectedTipId] = useState(
    () =>
      initialTipId ??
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
    const error = writeFieldTipProgress(progress);
    if (error) setStorageError(error);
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
          {availableTips.length} of {orderedFieldTips.length} taught · {completedCount} tried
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
                clearFieldTipProgress();
                setProgress(emptyFieldTipProgress());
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
          {Array.from(new Set(orderedFieldTips.map((tip) => tip.unlock.week)))
            .sort((left, right) => left - right)
            .map((week) => (
              <section className="field-tip-week" aria-label={`Week ${week}`} key={week}>
                <h3 className="h3 curriculum-week-heading">Week {week}</h3>
                {orderedFieldTips
                  .filter((tip) => tip.unlock.week === week)
                  .map((tip) => {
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
                            ? `${tip.title}, ${completed ? 'Tried' : 'Open'}`
                            : `${tip.title}, Not yet taught`
                        }
                        onClick={() => setSelectedTipId(tip.id)}
                      >
                        <span className={`dot${completed ? ' ok' : ' tu'}`} aria-hidden="true" />
                        <span className="field-tip-choice-title">{tip.title}</span>
                        <span className={`field-tip-choice-status${completed ? ' practiced' : ''}`}>
                          {unlocked ? (completed ? 'Tried' : 'Open') : 'Not yet taught'}
                        </span>
                      </button>
                    );
                  })}
              </section>
            ))}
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
          <h3 className="h2">Your own tips · Add your own tip</h3>
          <p className="mu" role="status">
            Pass a lesson linked to a field tip to add your own tips.
          </p>
        </section>
      ) : (
        <form className="field-tip-submit" onSubmit={submitTip}>
          <h3 className="h2">Your own tips · Add your own tip</h3>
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
