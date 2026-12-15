import { useEffect, useState } from 'react';
import {
  CARD_GRADES,
  advanceQueue,
  checkRecall,
  deckStats,
  gradeCard,
  gradeGap,
  nextReviewLine,
  studyQueue,
  type CardGrade,
} from './flashcards.js';
import { SAMPLE_CARDS } from './tool-examples.js';
import { count, focusOnMount } from './tool-kit.js';
import type { Flashcard } from './tool-storage.js';

/** One review, with nothing else on the screen. The caller keeps the cards and their schedule. */
export const ReviewSession = ({
  cards,
  sample = false,
  onGrade,
  onDone,
}: {
  cards: readonly Flashcard[];
  sample?: boolean;
  onGrade: (id: string, grade: CardGrade, at: Date) => void;
  /** `graded` is false when the learner left before grading a card. */
  onDone: (graded: boolean) => void;
}) => {
  const [queue, setQueue] = useState(() => studyQueue(cards, new Date()));
  const [size] = useState(queue.length);
  // Ids, not presses: a forgotten card comes back and is graded more than once.
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(new Set());
  const [forgotten, setForgotten] = useState<ReadonlySet<string>>(new Set());
  const [showing, setShowing] = useState(false);
  const [answer, setAnswer] = useState('');
  const [stopped, setStopped] = useState(false);

  const left = queue.filter((id) => cards.some((card) => card.id === id));
  const card = stopped ? undefined : cards.find(({ id }) => id === left[0]);
  const recall = card && answer.trim() ? checkRecall(answer, card.back) : null;

  const grade = (choice: CardGrade): void => {
    if (!card) return;
    onGrade(card.id, choice, new Date());
    setQueue(advanceQueue(left, choice));
    setReviewed((ids) => new Set(ids).add(card.id));
    if (choice === 'again') setForgotten((ids) => new Set(ids).add(card.id));
    setAnswer('');
    setShowing(false);
  };

  useEffect(() => {
    if (!showing || !card) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select')) return;
      const choice = CARD_GRADES[['1', '2', '3', '4'].indexOf(event.key)];
      if (!choice) return;
      event.preventDefault();
      grade(choice.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!card) {
    const now = new Date();
    const { due, fresh } = deckStats(cards, now);
    const waiting = due + fresh;
    return (
      <div className="fc-end">
        <div className="tk-banner worked">
          <i aria-hidden="true">✓</i>
          <div role="status" aria-label="Review result">
            <strong>{sample ? 'That is a review' : 'Review finished'}</strong>
            <p>
              {count(reviewed.size, 'card')}, {forgotten.size} forgotten at least once.
            </p>
          </div>
        </div>
        <p className="fc-end-next">
          {sample
            ? 'With your own cards, the ones you know come back after longer and longer gaps.'
            : waiting > 0
              ? `${count(waiting, 'card')} still waiting for you.`
              : nextReviewLine(cards, now)}
        </p>
        <button type="button" className="bt tk-big pr" autoFocus onClick={() => onDone(true)}>
          {sample ? 'Add cards of your own' : 'Back to today'}
        </button>
      </div>
    );
  }

  return (
    <div className="fc-review">
      <div className="fc-review-head">
        <div
          className="fc-progress"
          role="progressbar"
          aria-label="Cards finished"
          aria-valuemin={0}
          aria-valuemax={size}
          aria-valuenow={size - left.length}
        >
          <span style={{ width: `${((size - left.length) / size) * 100}%` }} />
        </div>
        <strong>{left.length} left</strong>
        <button
          type="button"
          className="tk-link"
          onClick={() => (reviewed.size > 0 ? setStopped(true) : onDone(false))}
        >
          Stop here
        </button>
      </div>
      <article className="fc-card" aria-label="Card">
        <header>
          {card.source && <p className="tk-meta">{card.source}</p>}
          <h2>{card.front}</h2>
        </header>
        {showing ? (
          <>
            <div className="fc-compare">
              <section>
                <h3>You said</h3>
                <p>{answer.trim() || 'No answer typed.'}</p>
              </section>
              <section className="real">
                <h3>The answer</h3>
                <p>{card.back}</p>
              </section>
            </div>
            {recall && (recall.exact || recall.total > 0) && (
              <div className="fc-recall-check" role="status" aria-label="Recall check">
                <p>
                  {recall.exact
                    ? 'Same answer.'
                    : recall.reversed
                      ? 'Careful: only one of these says “not”. Check that you mean the same thing.'
                      : `You covered ${recall.covered} of ${recall.total} key words.`}
                </p>
                {!recall.reversed && recall.missing.length > 0 && (
                  <p>
                    Missing:{' '}
                    {recall.missing.map((word) => (
                      <span key={word}>{word} </span>
                    ))}
                  </p>
                )}
              </div>
            )}
            <section>
              <h3 id="fc-grade-title">How well did you know it?</h3>
              <div
                ref={focusOnMount}
                className="fc-grades"
                role="group"
                aria-labelledby="fc-grade-title"
                tabIndex={-1}
              >
                {CARD_GRADES.map(({ id, label, meaning }, index) => {
                  const suggested = recall?.suggested === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`fc-grade ${id} ${suggested ? 'suggested' : ''}`}
                      onClick={() => grade(id)}
                    >
                      <strong>
                        {label} <kbd>{index + 1}</kbd>
                      </strong>
                      <span>{meaning}</span>
                      <small>Comes back {gradeGap(card, id)}</small>
                      {suggested && <em>Suggested</em>}
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <textarea
              ref={focusOnMount}
              className="in fc-answer"
              aria-label="Your answer"
              rows={5}
              placeholder="Say it in your own words, or just think it."
              value={answer}
              onChange={(event) => setAnswer(event.currentTarget.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault();
                  setShowing(true);
                }
              }}
            />
            <div className="fc-show">
              <button type="button" className="bt tk-big pr" onClick={() => setShowing(true)}>
                Show answer
              </button>
              <span className="tk-hint">Ctrl+Enter</span>
            </div>
          </>
        )}
      </article>
    </div>
  );
};

/** The same review on sample cards. It has no way to reach the saved deck. */
export const SampleReview = ({ onClose, onAdd }: { onClose: () => void; onAdd: () => void }) => {
  const [cards, setCards] = useState(SAMPLE_CARDS);
  return (
    <>
      <div className="tk-note example">
        <span>Sample. Nothing here is saved.</span>
        <button type="button" className="tk-link" onClick={onClose}>
          Close sample
        </button>
      </div>
      <ReviewSession
        sample
        cards={cards}
        onGrade={(id, grade, at) =>
          setCards((current) =>
            current.map((card) => (card.id === id ? gradeCard(card, grade, at) : card)),
          )
        }
        onDone={(graded) => (graded ? onAdd() : onClose())}
      />
    </>
  );
};
