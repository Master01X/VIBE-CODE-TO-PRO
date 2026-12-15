import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type {
  LessonPlayerState,
  LessonTabId,
  MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import {
  NEW_CARDS_PER_SESSION,
  cardsFromLesson,
  cardsToAdd,
  createCard,
  deckStats,
  gradeCard,
  nextReviewLine,
  type NewCard,
} from './flashcards.js';
import { ReviewSession, SampleReview } from './FlashcardReview.js';
import {
  AddCardsView,
  AllCardsView,
  StartPage,
  TodayView,
  type CardEdit,
  type CardText,
} from './FlashcardViews.js';
import { focusOnMount } from './tool-kit.js';
import type { Flashcard, ToolsData } from './tool-storage.js';
import './tool-kit.css';
import './flashcard-deck.css';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'add', label: 'Add cards' },
  { id: 'all', label: 'All cards' },
] as const;

type DeckView = (typeof TABS)[number]['id'] | 'review' | 'sample';
/** What gets focus when a view opens from a button that is gone afterwards. */
type FocusTarget = 'heading' | 'lesson' | 'write' | null;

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
  const [view, setView] = useState<DeckView>('today');
  const [focus, setFocus] = useState<FocusTarget>(null);
  const [draft, setDraft] = useState<CardText>({ front: '', back: '' });
  const [editing, setEditing] = useState<CardEdit | null>(null);

  // The app may stay open overnight: count again when the learner comes back to it.
  useEffect(() => {
    const refresh = (): void => setNow(new Date());
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const deck = data.flashcards;
  const locked = Boolean(storageError);
  const stats = useMemo(() => deckStats(deck, now), [deck, now]);
  const lessonCards = useMemo<NewCard[]>(
    () => (lesson ? cardsFromLesson(lesson, quizAnswers) : []),
    [lesson, quizAnswers],
  );
  const hiddenQuiz = Boolean(
    lesson?.quizQuestions?.some(
      ({ id }) =>
        !quizAnswers?.some((answer) => answer.questionId === id && answer.modelAnswerRevealed),
    ),
  );

  const go = (next: DeckView, target: FocusTarget = null): void => {
    setNow(new Date());
    setView(next);
    setFocus(target);
  };

  const changeCards = (change: (cards: Flashcard[]) => Flashcard[]): void => {
    if (!locked) setData((current) => ({ ...current, flashcards: change(current.flashcards) }));
  };

  if (view === 'sample') {
    return (
      <div className="tk fc-focus">
        <SampleReview onClose={() => go('today', 'heading')} onAdd={() => go('add', 'write')} />
      </div>
    );
  }

  if (view === 'review') {
    return (
      <div className="tk fc-focus">
        <ReviewSession
          cards={deck}
          onGrade={(id, grade, at) =>
            changeCards((cards) =>
              cards.map((card) => (card.id === id ? gradeCard(card, grade, at) : card)),
            )
          }
          onDone={() => go('today', 'heading')}
        />
      </div>
    );
  }

  if (stats.total === 0 && view !== 'add') {
    return (
      <div className="tk">
        <StartPage
          lesson={lesson}
          offered={cardsToAdd(lessonCards, deck).length}
          locked={locked}
          focusHeading={focus === 'heading'}
          onLesson={() => go('add', 'lesson')}
          onWrite={() => go('add', 'write')}
          onSample={() => go('sample')}
        />
      </div>
    );
  }

  const fresh = Math.min(stats.fresh, NEW_CARDS_PER_SESSION);
  const waiting = [
    ...(stats.due > 0 ? [`${stats.due} to review`] : []),
    ...(fresh > 0 ? [`${fresh} new`] : []),
  ].join(', ');
  const nextReview = nextReviewLine(deck, now);

  return (
    <div className="tk">
      <div className="tk-grid">
        <div className="tk-main">
          <header className="tk-head">
            <div className="tk-name" role="status" aria-label="Deck status">
              <h2
                ref={focus === 'heading' ? focusOnMount : undefined}
                className="fc-title"
                tabIndex={-1}
              >
                {stats.total === 0 ? 'No cards yet' : waiting || 'All caught up'}
              </h2>
              {!waiting && nextReview && <p className="tk-meta">{nextReview}</p>}
            </div>
            <nav className="tk-steps fc-tabs" aria-label="Flashcard views">
              {TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={view === id ? 'page' : undefined}
                  disabled={id === 'all' && stats.total === 0}
                  onClick={() => go(id, id === 'today' && stats.total === 0 ? 'heading' : null)}
                >
                  {label}
                </button>
              ))}
            </nav>
          </header>
          {view === 'today' && (
            <TodayView
              stats={stats}
              now={now}
              nextReview={nextReview}
              locked={locked}
              onReview={() => go('review')}
              onAdd={() => go('add', 'lesson')}
            />
          )}
          {view === 'add' && (
            <AddCardsView
              deck={deck}
              lesson={lesson}
              lessonCards={lessonCards}
              hiddenQuiz={hiddenQuiz}
              draft={draft}
              locked={locked}
              focus={focus === 'heading' ? null : focus}
              onDraft={setDraft}
              onAdd={(cards) => {
                const added = cards.map((card) => createCard(makeId(), card));
                changeCards((current) => [...current, ...added]);
              }}
              onOpenQuiz={() => onOpenLessonTab('quiz')}
            />
          )}
          {view === 'all' && (
            <AllCardsView
              deck={deck}
              now={now}
              locked={locked}
              editing={editing}
              onEditing={setEditing}
              onSave={(id, text) => {
                changeCards((cards) =>
                  cards.map((card) => (card.id === id ? { ...card, ...text } : card)),
                );
                setEditing(null);
              }}
              onDelete={(id) => {
                changeCards((cards) => cards.filter((card) => card.id !== id));
                if (stats.total === 1) go('today', 'heading');
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
