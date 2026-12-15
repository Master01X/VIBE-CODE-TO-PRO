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

const dayName = (now: Date, index: number): string =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + index),
  );

const nextReviewText = (card: Flashcard, now: Date): string => {
  if (isNewCard(card)) return 'New';
  const due = card.dueAt ? new Date(card.dueAt) : null;
  if (!due || Number.isNaN(due.getTime()) || due.getTime() <= now.getTime()) return 'Today';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const days = Math.max(1, Math.round((dueDay - today) / 86_400_000));
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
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
  const [finishedCount, setFinishedCount] = useState(0);
  const [forgottenCount, setForgottenCount] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [step, setStep] = useState<'recall' | 'compare'>('recall');
  const [learnerAnswer, setLearnerAnswer] = useState('');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [cardStatus, setCardStatus] = useState<string | null>(null);
  const [selectedAddCards, setSelectedAddCards] = useState<Set<string> | null>(null);
  const [search, setSearch] = useState('');
  const [showCount, setShowCount] = useState(100);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFront, setEditFront] = useState('');
  const [editBack, setEditBack] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const recallRef = useRef<HTMLTextAreaElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const suggestedRef = useRef<HTMLButtonElement>(null);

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
  const offered = useMemo<NewCard[]>(() => {
    if (!lesson) return [];
    return cardsToAdd(cardsFromLesson(lesson, quizAnswers), data.flashcards);
  }, [lesson, quizAnswers, data.flashcards]);
  const selectedOffered = useMemo(
    () =>
      offered.filter((card) =>
        selectedAddCards === null ? true : selectedAddCards.has(card.front),
      ),
    [offered, selectedAddCards],
  );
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
    setFinishedCount(0);
    setForgottenCount(0);
    setReviewedCount(0);
    setStep('recall');
    setLearnerAnswer('');
    setView('review');
    requestAnimationFrame(() => recallRef.current?.focus());
  };

  const stopReview = (): void => {
    setFinished(true);
    setFinishedCount(reviewedCount);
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
    const nextReviewed = reviewedCount + 1;
    const nextForgotten = forgottenCount + (grade === 'again' ? 1 : 0);
    setQueue(nextQueue);
    setReviewedCount(nextReviewed);
    setForgottenCount(nextForgotten);
    setNow(gradedAt);
    setLearnerAnswer('');
    setStep('recall');
    if (nextQueue.length === 0) {
      setFinishedCount(nextReviewed);
      setFinished(true);
      setSessionActive(false);
    } else {
      requestAnimationFrame(() => recallRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!sessionActive || step !== 'compare' || !currentCard) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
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
    requestAnimationFrame(() => suggestedRef.current?.focus());
  };

  const recallCheck = currentCard ? checkRecall(learnerAnswer, currentCard.back) : null;

  const addOwnCard = (): void => {
    if (locked) return;
    const question = front.trim();
    const answer = back.trim();
    if (!question || !answer) return;
    if (cardsToAdd([{ front: question, back: answer }], data.flashcards).length === 0) {
      setCardStatus('That question is already in your deck.');
      return;
    }
    setData((current) => ({
      ...current,
      flashcards: [...current.flashcards, createCard(makeId(), { front: question, back: answer })],
    }));
    setFront('');
    setBack('');
    setCardStatus('Card added.');
    requestAnimationFrame(() => questionRef.current?.focus());
  };

  const addLessonCards = (): void => {
    if (locked || selectedOffered.length === 0) return;
    setData((current) => ({
      ...current,
      flashcards: [
        ...current.flashcards,
        ...selectedOffered.map((card) => createCard(makeId(), card)),
      ],
    }));
    setSelectedAddCards(new Set());
    setCardStatus(
      `${selectedOffered.length} ${selectedOffered.length === 1 ? 'card' : 'cards'} added.`,
    );
  };

  const toggleLessonCard = (card: NewCard): void => {
    const all = new Set(offered.map((item) => item.front));
    const next = new Set(selectedAddCards === null ? all : selectedAddCards);
    if (next.has(card.front)) next.delete(card.front);
    else next.add(card.front);
    setSelectedAddCards(next);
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

  const caughtUpNext = stats.week.findIndex((count) => count > 0);
  const statusText =
    stats.total === 0
      ? 'No cards yet. Add this lesson’s key terms, or write your own.'
      : stats.due > 0 || stats.fresh > 0
        ? `${stats.due} to review · ${stats.fresh} new`
        : `All caught up. The next review is ${caughtUpNext < 0 ? '' : caughtUpNext === 0 ? 'tomorrow' : `in ${caughtUpNext + 1} days`}.`;
  const caughtUpWithNoWeek =
    stats.total > 0 && stats.due === 0 && stats.fresh === 0 && caughtUpNext < 0;

  const keyTerms = offered.filter((card) => card.source?.endsWith('Key terms'));
  const quizCards = offered.filter((card) => card.source?.endsWith('Quiz'));

  return (
    <div className="deck">
      {storageError && (
        <p className="deck-error" role="alert">
          {storageError}
        </p>
      )}
      <div
        className={`deck-verdict ${stats.total === 0 ? 'idle' : stats.due > 0 || stats.fresh > 0 ? 'study' : 'good'}`}
        role="status"
        aria-label="Deck status"
      >
        <strong>{caughtUpWithNoWeek ? 'All caught up.' : statusText}</strong>
        {(stats.due > 0 || stats.fresh > 0) && (
          <button className="bt sm pr" type="button" onClick={startReview} disabled={locked}>
            Start review
          </button>
        )}
      </div>

      <div className="deck-counts" aria-label="Deck counts">
        <span>
          <span className="tag tu">New</span> {stats.fresh}
        </span>
        <span>
          <span className="tag ac">Learning</span> {stats.learning}
        </span>
        <span>
          <span className="tag ok">Solid</span> {stats.solid}
        </span>
        <span className="deck-week" aria-label="Next 7 days">
          {stats.week.map((count, index) => (
            <span className="deck-day" key={dayName(now, index + 1)}>
              <span className="deck-bar" aria-hidden="true">
                <span style={{ height: `${Math.min(100, count * 20)}%` }} />
              </span>
              <span>{dayName(now, index + 1)}</span>
              <strong>{count}</strong>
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
            stats.total === 0 ? (
              <p className="mu">No cards yet.</p>
            ) : stats.due === 0 && stats.fresh === 0 ? (
              <p className="mu">No cards are due.</p>
            ) : (
              <button className="bt sm pr" type="button" onClick={startReview} disabled={locked}>
                Start review
              </button>
            )
          ) : finished || (sessionActive && activeQueue.length === 0) ? (
            <div className="deck-finished">
              <strong>
                Review finished: {finished ? finishedCount : reviewedCount} cards, {forgottenCount}{' '}
                forgotten at least once.
              </strong>
              <button className="bt sm" type="button" onClick={backToDeck}>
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
                        if (event.ctrlKey && event.key === 'Enter') {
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
                  {learnerAnswer.trim() && recallCheck && (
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
                  <div className="deck-grades" aria-label="Grade recall">
                    {CARD_GRADES.map((grade, index) => {
                      const suggested =
                        recallCheck?.suggested === grade.id ||
                        (!learnerAnswer.trim() &&
                          grade.id === checkRecall('', currentCard.back).suggested);
                      return (
                        <button
                          key={grade.id}
                          ref={suggested ? suggestedRef : undefined}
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
                  <p className="mu">Every card from this lesson is in your deck.</p>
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
                                  checked={
                                    selectedAddCards === null
                                      ? true
                                      : selectedAddCards.has(card.front)
                                  }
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
                      Add {selectedOffered.length} cards
                    </button>
                  </>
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
                          <span className="tag er">Forgotten {card.lapses} times</span>
                        )}
                      </div>
                      {confirmDeleteId === card.id ? (
                        <div className="deck-delete-confirm" role="alert">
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
              onClick={() => setShowCount((count) => count + 100)}
            >
              Show {matches.length - visibleCards.length} more
            </button>
          )}
        </section>
      )}
    </div>
  );
};
