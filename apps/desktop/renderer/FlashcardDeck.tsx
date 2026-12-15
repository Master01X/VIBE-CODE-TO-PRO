import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type {
  LessonPlayerState,
  LessonTabId,
  MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import {
  CARD_BACK_MAX,
  CARD_FRONT_MAX,
  CARD_GRADES,
  NEW_CARDS_PER_SESSION,
  advanceQueue,
  cardsFromLesson,
  cardsToAdd,
  checkRecall,
  createCard,
  deckStats,
  filterCards,
  gradeCard,
  gradeGap,
  isNewCard,
  studyQueue,
  type CardGrade,
  type NewCard,
} from './flashcards.js';
import type { Flashcard, ToolsData } from './tool-storage.js';
import './flashcard-deck.css';

type DeckView = 'review' | 'add' | 'all';

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

const dayName = (now: Date, index: number): string =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + index),
  );

const nextReviewText = (card: Flashcard, now: Date): string => {
  const due = card.dueAt ? new Date(card.dueAt) : null;
  if (!due || Number.isNaN(due.getTime()) || due.getTime() <= now.getTime()) return 'today';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const days = Math.max(1, Math.round((dueDay - today) / 86_400_000));
  return days === 1 ? 'tomorrow' : `in ${days} days`;
};

export const FlashcardDeck = ({
  data,
  setData,
  storageError,
  makeId,
  lesson,
  quizAnswers,
  onOpenLessonTab,
}: {
  data: ToolsData;
  setData: Dispatch<SetStateAction<ToolsData>>;
  storageError: string | null;
  makeId: () => string;
  lesson: MarkdownLessonContent | null;
  quizAnswers: LessonPlayerState['quizAnswers'];
  onOpenLessonTab: (tab: LessonTabId) => void;
}) => {
  const [now, setNow] = useState(() => new Date());
  const [view, setView] = useState<DeckView>(() => {
    const stats = deckStats(data.flashcards, new Date());
    if (stats.due > 0 || stats.fresh > 0) return 'review';
    if (stats.total === 0) return 'add';
    return 'all';
  });
  const [queue, setQueue] = useState<string[]>([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [finished, setFinished] = useState(false);
  // Ids, not presses: a forgotten card comes back and is graded more than once.
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(new Set());
  const [forgotten, setForgotten] = useState<ReadonlySet<string>>(new Set());
  const [step, setStep] = useState<'recall' | 'compare'>('recall');
  const [learnerAnswer, setLearnerAnswer] = useState('');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [cardStatus, setCardStatus] = useState<string | null>(null);
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [lessonStatus, setLessonStatus] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCount, setShowCount] = useState(100);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const recallRef = useRef<HTMLTextAreaElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const gradesRef = useRef<HTMLDivElement>(null);

  // The app may stay open overnight: count again when the learner comes back to it.
  useEffect(() => {
    const refresh = (): void => setNow(new Date());
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const stats = useMemo(() => deckStats(data.flashcards, now), [data.flashcards, now]);
  const activeQueue = useMemo(
    () => queue.filter((id) => data.flashcards.some((card) => card.id === id)),
    [queue, data.flashcards],
  );
  const currentCard =
    sessionActive && !finished
      ? (data.flashcards.find((card) => card.id === activeQueue[0]) ?? null)
      : null;
  const matches = useMemo(() => filterCards(data.flashcards, search), [data.flashcards, search]);
  const visibleCards = matches.slice(0, showCount);
  const locked = Boolean(storageError);
  const lessonCards = useMemo<NewCard[]>(
    () => (lesson ? cardsFromLesson(lesson, quizAnswers) : []),
    [lesson, quizAnswers],
  );
  const offered = useMemo(
    () => cardsToAdd(lessonCards, data.flashcards),
    [lessonCards, data.flashcards],
  );
  const selectedOffered = offered.filter((card) => !unticked.has(card.front));
  const revealedQuizIds = new Set(
    (quizAnswers ?? [])
      .filter((answer) => answer.modelAnswerRevealed)
      .map((answer) => answer.questionId),
  );
  const hiddenQuiz = Boolean(
    lesson?.quizQuestions?.some((question) => !revealedQuizIds.has(question.id)),
  );

  const startReview = (): void => {
    if (locked) return;
    const started = new Date();
    setNow(started);
    setQueue(studyQueue(data.flashcards, started));
    setSessionActive(true);
    setFinished(false);
    setReviewed(new Set());
    setForgotten(new Set());
    setStep('recall');
    setLearnerAnswer('');
    setView('review');
    requestAnimationFrame(() => recallRef.current?.focus());
  };

  const stopReview = (): void => {
    setFinished(reviewed.size > 0);
    setSessionActive(false);
    setNow(new Date());
  };

  const backToDeck = (): void => {
    setSessionActive(false);
    setFinished(false);
    setLearnerAnswer('');
    setStep('recall');
    setNow(new Date());
  };

  const gradeCurrent = (grade: CardGrade): void => {
    if (!currentCard || !sessionActive || step !== 'compare' || locked) return;
    const gradedAt = new Date();
    setData((current) => ({
      ...current,
      flashcards: current.flashcards.map((card) =>
        card.id === currentCard.id ? gradeCard(card, grade, gradedAt) : card,
      ),
    }));
    const nextQueue = advanceQueue(activeQueue, grade);
    setQueue(nextQueue);
    setReviewed((ids) => new Set(ids).add(currentCard.id));
    if (grade === 'again') setForgotten((ids) => new Set(ids).add(currentCard.id));
    setNow(gradedAt);
    setLearnerAnswer('');
    setStep('recall');
    if (nextQueue.length === 0) {
      setFinished(true);
      setSessionActive(false);
    } else {
      requestAnimationFrame(() => recallRef.current?.focus());
    }
  };

  useEffect(() => {
    if (view !== 'review' || !sessionActive || step !== 'compare' || !currentCard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      )
        return;
      const grade = (['1', '2', '3', '4'] as const).indexOf(event.key as '1' | '2' | '3' | '4');
      if (grade >= 0) {
        event.preventDefault();
        gradeCurrent(CARD_GRADES[grade]!.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const showAnswer = (): void => {
    if (!currentCard) return;
    setStep('compare');
    requestAnimationFrame(() => gradesRef.current?.focus());
  };

  const recallCheck =
    currentCard && learnerAnswer.trim() ? checkRecall(learnerAnswer, currentCard.back) : null;

  const addOwnCard = (): void => {
    if (locked) return;
    const question = front.trim();
    const answer = back.trim();
    if (!question || !answer) return;
    if (cardsToAdd([{ front: question, back: answer }], data.flashcards).length === 0) {
      setCardStatus('That question is already in your deck.');
      return;
    }
    const card = createCard(makeId(), { front: question, back: answer });
    setData((current) => ({ ...current, flashcards: [...current.flashcards, card] }));
    setFront('');
    setBack('');
    setCardStatus('Card added.');
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const addLessonCards = (): void => {
    if (locked || selectedOffered.length === 0) return;
    const cards = selectedOffered.map((card) => createCard(makeId(), card));
    setData((current) => ({ ...current, flashcards: [...current.flashcards, ...cards] }));
    setLessonStatus(`${count(cards.length, 'card')} added.`);
  };

  const toggleLessonCard = (card: NewCard): void => {
    const next = new Set(unticked);
    if (!next.delete(card.front)) next.add(card.front);
    setUnticked(next);
    setLessonStatus(null);
  };

  const startEdit = (card: Flashcard): void => {
    setEditingId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
    setConfirmDeleteId(null);
  };

  const saveEdit = (card: Flashcard): void => {
    if (locked) return;
    const question = editFront.trim();
    const answer = editBack.trim();
    if (!question || !answer) return;
    setData((current) => ({
      ...current,
      flashcards: current.flashcards.map((item) =>
        item.id === card.id ? { ...item, front: question, back: answer } : item,
      ),
    }));
    setEditingId(null);
  };

  const deleteCard = (card: Flashcard): void => {
    if (locked) return;
    setData((current) => ({
      ...current,
      flashcards: current.flashcards.filter((item) => item.id !== card.id),
    }));
    setConfirmDeleteId(null);
    setEditingId(null);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const toStudy = stats.due > 0 || stats.fresh > 0;
  const nextDay = stats.week.findIndex((reviews) => reviews > 0);
  const busiestDay = Math.max(1, ...stats.week);
  const statusText =
    stats.total === 0
      ? 'No cards yet. Add this lesson’s key terms, or write your own.'
      : toStudy
        ? `${stats.due} to review · ${Math.min(stats.fresh, NEW_CARDS_PER_SESSION)} new`
        : nextDay < 0
          ? 'All caught up.'
          : `All caught up. The next review is ${nextDay === 0 ? 'tomorrow' : `in ${nextDay + 1} days`}.`;

  const keyTerms = offered.filter((card) => card.source?.endsWith('Key terms'));
  const quizCards = offered.filter((card) => card.source?.endsWith('Quiz'));

  return (
    <div className="deck">
      <div
        className={`deck-verdict ${stats.total === 0 ? 'idle' : toStudy ? 'study' : 'good'}`}
        role="status"
        aria-label="Deck status"
      >
        <strong>{statusText}</strong>
        {toStudy && !sessionActive && (
          <button className="bt sm pr" type="button" onClick={startReview} disabled={locked}>
            Start review
          </button>
        )}
      </div>

      <div className="deck-counts" role="group" aria-label="Deck counts">
        <span>
          <span className="tag tu">New</span> {stats.fresh}
        </span>
        <span>
          <span className="tag ac">Learning</span> {stats.learning}
        </span>
        <span>
          <span className="tag ok">Solid</span> {stats.solid}
        </span>
        <span className="deck-week" role="group" aria-label="Reviews in the next 7 days">
          {stats.week.map((reviews, index) => (
            <span className="deck-day" key={dayName(now, index + 1)}>
              <span className="deck-bar" aria-hidden="true">
                <span style={{ height: `${(reviews / busiestDay) * 100}%` }} />
              </span>
              <span>{dayName(now, index + 1)}</span>
              <strong>{reviews}</strong>
            </span>
          ))}
        </span>
      </div>

      <div className="deck-views" role="group" aria-label="Flashcard views">
        <button
          className="bt sm"
          type="button"
          aria-pressed={view === 'review'}
          onClick={() => setView('review')}
        >
          Review
        </button>
        <button
          className="bt sm"
          type="button"
          aria-pressed={view === 'add'}
          onClick={() => setView('add')}
        >
          Add cards
        </button>
        <button
          className="bt sm"
          type="button"
          aria-pressed={view === 'all'}
          onClick={() => setView('all')}
        >
          All cards ({data.flashcards.length})
        </button>
      </div>

      {view === 'review' && (
        <section className="deck-panel" aria-label="Review cards">
          {!sessionActive && !finished ? (
            <p className="mu">
              {toStudy
                ? 'Answer each card before you look. The ones you know come back after longer and longer gaps.'
                : 'Nothing to review now.'}
            </p>
          ) : finished || (sessionActive && activeQueue.length === 0) ? (
            <div className="deck-finished">
              <strong>
                Review finished: {count(reviewed.size, 'card')}, {forgotten.size} forgotten at least
                once.
              </strong>
              <button className="bt sm" type="button" autoFocus onClick={backToDeck}>
                Back to the deck
              </button>
            </div>
          ) : !currentCard ? (
            <p className="mu">No cards are due.</p>
          ) : (
            <div className="deck-review-card">
              <div className="deck-review-head">
                <strong>{activeQueue.length} left</strong>
                {currentCard.source && <span className="mu sm">{currentCard.source}</span>}
              </div>
              {step === 'recall' ? (
                <>
                  <h3>{currentCard.front}</h3>
                  <label className="deck-field">
                    Your answer (say it in your own words)
                    <textarea
                      ref={recallRef}
                      className="in deck-recall"
                      rows={4}
                      value={learnerAnswer}
                      disabled={locked}
                      onChange={(event) => setLearnerAnswer(event.currentTarget.value)}
                      onKeyDown={(event) => {
                        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                          event.preventDefault();
                          showAnswer();
                        }
                      }}
                    />
                  </label>
                  <div className="r deck-actions">
                    <button
                      className="bt sm pr"
                      type="button"
                      onClick={showAnswer}
                      disabled={locked}
                    >
                      Show answer
                    </button>
                    <span className="sp" />
                    <button className="bt sm" type="button" onClick={stopReview}>
                      Stop here
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="deck-compare">
                    <div>
                      <span className="lbl">Your answer</span>
                      <p>{learnerAnswer || 'No answer typed.'}</p>
                    </div>
                    <div>
                      <span className="lbl">Real answer</span>
                      <p>{currentCard.back}</p>
                    </div>
                  </div>
                  {recallCheck && (recallCheck.exact || recallCheck.total > 0) && (
                    <p className="deck-recall-check" role="status" aria-label="Recall check">
                      {recallCheck.exact
                        ? 'Same answer.'
                        : recallCheck.reversed
                          ? 'Careful: only one of these says “not”. Check that you mean the same thing.'
                          : `You covered ${recallCheck.covered} of ${recallCheck.total} key words.`}
                      {!recallCheck.exact &&
                        !recallCheck.reversed &&
                        recallCheck.missing.length > 0 && (
                          <span> Missing: {recallCheck.missing.join(', ')}.</span>
                        )}
                    </p>
                  )}
                  <p className="sm mu deck-hint">How well did you know it? Press 1 to 4.</p>
                  <div
                    ref={gradesRef}
                    className="deck-grades"
                    role="group"
                    aria-label="Grade recall"
                    tabIndex={-1}
                  >
                    {CARD_GRADES.map((grade, index) => {
                      const suggested = recallCheck?.suggested === grade.id;
                      return (
                        <button
                          key={grade.id}
                          className="deck-grade bt"
                          type="button"
                          title={grade.meaning}
                          disabled={locked}
                          onClick={() => gradeCurrent(grade.id)}
                        >
                          <span>
                            {grade.label} <small>{index + 1}</small>
                          </span>
                          {suggested && <span className="tag tu">Suggested</span>}
                          <small>{gradeGap(currentCard, grade.id)}</small>
                        </button>
                      );
                    })}
                  </div>
                  <button className="bt sm" type="button" onClick={stopReview}>
                    Stop here
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      )}

      {view === 'add' && (
        <section className="deck-panel deck-add" aria-label="Add cards">
          <div className="deck-add-column">
            <h3>From the open lesson</h3>
            {!lesson ? (
              <p className="mu">Open a lesson to add its key terms.</p>
            ) : (
              <>
                <p>
                  Week {lesson.week} · Day {lesson.day}: {lesson.title}
                </p>
                {offered.length === 0 ? (
                  lessonCards.length > 0 ? (
                    <p className="mu">Every card from this lesson is in your deck.</p>
                  ) : (
                    !hiddenQuiz && <p className="mu">This lesson has no key terms to add.</p>
                  )
                ) : (
                  <>
                    {[
                      { title: 'Key terms', cards: keyTerms },
                      { title: 'Quiz', cards: quizCards },
                    ].map(
                      (group) =>
                        group.cards.length > 0 && (
                          <fieldset key={group.title}>
                            <legend>{group.title}</legend>
                            {group.cards.map((card) => (
                              <label key={card.front} className="deck-offered">
                                <input
                                  type="checkbox"
                                  checked={!unticked.has(card.front)}
                                  disabled={locked}
                                  onChange={() => toggleLessonCard(card)}
                                />
                                <span>
                                  <strong>{card.front}</strong>
                                  <span className="mu sm">{card.back}</span>
                                </span>
                              </label>
                            ))}
                          </fieldset>
                        ),
                    )}
                    <button
                      className="bt sm pr"
                      type="button"
                      disabled={locked || selectedOffered.length === 0}
                      onClick={addLessonCards}
                    >
                      Add {count(selectedOffered.length, 'card')}
                    </button>
                  </>
                )}
                {lessonStatus && (
                  <p role="status" aria-label="Lesson cards status">
                    {lessonStatus}
                  </p>
                )}
                {hiddenQuiz && (
                  <div className="deck-hidden-quiz">
                    <p className="mu">
                      Quiz questions appear here after you reveal their answers in the lesson.
                    </p>
                    <button className="bt sm" type="button" onClick={() => onOpenLessonTab('quiz')}>
                      Open lesson quiz
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="deck-add-column">
            <h3>Write your own</h3>
            <label className="deck-field">
              Question
              <textarea
                ref={questionRef}
                className="in deck-create"
                rows={3}
                maxLength={CARD_FRONT_MAX}
                value={front}
                disabled={locked}
                onChange={(event) => {
                  setFront(event.currentTarget.value);
                  setCardStatus(null);
                }}
              />
            </label>
            <label className="deck-field">
              Answer
              <textarea
                className="in deck-create"
                rows={4}
                maxLength={CARD_BACK_MAX}
                value={back}
                disabled={locked}
                onChange={(event) => {
                  setBack(event.currentTarget.value);
                  setCardStatus(null);
                }}
              />
            </label>
            {front.trim() &&
              back.trim() &&
              cardsToAdd([{ front: front.trim(), back: back.trim() }], data.flashcards).length ===
                0 && (
                <p className="deck-dupe mu" role="alert">
                  That question is already in your deck.
                </p>
              )}
            <button
              className="bt sm pr"
              type="button"
              disabled={locked || !front.trim() || !back.trim()}
              onClick={addOwnCard}
            >
              Add card
            </button>
            {cardStatus && (
              <p role="status" aria-label="Card status">
                {cardStatus}
              </p>
            )}
          </div>
        </section>
      )}

      {view === 'all' && (
        <section className="deck-panel deck-all" aria-label="All cards">
          <input
            ref={searchRef}
            className="in deck-search"
            type="search"
            aria-label="Search cards"
            placeholder="Search cards"
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value);
              setShowCount(100);
            }}
          />
          {visibleCards.length === 0 ? (
            <p className="mu">No cards match.</p>
          ) : (
            <div className="deck-card-list">
              {visibleCards.map((card) => (
                <article className="deck-card" key={card.id}>
                  {editingId === card.id ? (
                    <>
                      <label className="deck-field">
                        Question
                        <textarea
                          className="in deck-edit"
                          rows={2}
                          autoFocus
                          maxLength={CARD_FRONT_MAX}
                          value={editFront}
                          disabled={locked}
                          onChange={(event) => setEditFront(event.currentTarget.value)}
                        />
                      </label>
                      <label className="deck-field">
                        Answer
                        <textarea
                          className="in deck-edit"
                          rows={3}
                          maxLength={CARD_BACK_MAX}
                          value={editBack}
                          disabled={locked}
                          onChange={(event) => setEditBack(event.currentTarget.value)}
                        />
                      </label>
                      <div className="r deck-actions">
                        <button
                          className="bt sm pr"
                          type="button"
                          disabled={locked || !editFront.trim() || !editBack.trim()}
                          onClick={() => saveEdit(card)}
                        >
                          Save
                        </button>
                        <button className="bt sm" type="button" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <h3>{card.front}</h3>
                      <p>{card.back}</p>
                      {card.source && <p className="mu sm">{card.source}</p>}
                      <div className="deck-card-meta">
                        <span className="tag tu">
                          {isNewCard(card) ? 'New' : `Next review: ${nextReviewText(card, now)}`}
                        </span>
                        {(card.lapses ?? 0) > 0 && (
                          <span className="tag er">
                            Forgotten {count(card.lapses ?? 0, 'time')}
                          </span>
                        )}
                      </div>
                      {confirmDeleteId === card.id ? (
                        <div
                          className="deck-delete-confirm"
                          role="group"
                          aria-label="Confirm delete"
                        >
                          <span>Delete this card?</span>
                          <button
                            className="bt sm er"
                            type="button"
                            disabled={locked}
                            onClick={() => deleteCard(card)}
                          >
                            Delete card
                          </button>
                          <button
                            className="bt sm"
                            type="button"
                            autoFocus
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="r deck-actions">
                          <button
                            className="bt sm"
                            type="button"
                            disabled={locked}
                            onClick={() => startEdit(card)}
                          >
                            Edit
                          </button>
                          <button
                            className="bt sm"
                            type="button"
                            disabled={locked}
                            onClick={() => setConfirmDeleteId(card.id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
          {matches.length > visibleCards.length && (
            <button
              className="bt sm"
              type="button"
              onClick={() => setShowCount((shown) => shown + 100)}
            >
              Show {matches.length - visibleCards.length} more
            </button>
          )}
        </section>
      )}
    </div>
  );
};
