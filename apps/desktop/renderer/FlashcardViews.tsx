import { useEffect, useRef, useState } from 'react';
import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  CARD_BACK_MAX,
  CARD_FRONT_MAX,
  NEW_CARDS_PER_SESSION,
  cardStage,
  cardsToAdd,
  filterCards,
  nextReviewText,
  type CardFilter,
  type DeckStats,
  type NewCard,
} from './flashcards.js';
import { count, focusOnMount } from './tool-kit.js';
import type { Flashcard } from './tool-storage.js';
import { lessonPositionLabel } from './lesson-progress.js';

const PAGE = 100;

const StartCard = ({
  icon,
  title,
  text,
  plain = false,
  disabled = false,
  onClick,
}: {
  icon: string;
  title: string;
  text: string;
  plain?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={`tk-card ${plain ? 'plain' : ''}`}
    disabled={disabled}
    onClick={onClick}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={icon} />
    </svg>
    <strong>{title}</strong>
    <span>{text}</span>
  </button>
);

export const StartPage = ({
  lesson,
  offered,
  locked,
  focusHeading,
  onLesson,
  onWrite,
  onSample,
}: {
  lesson: MarkdownLessonContent | null;
  offered: number;
  locked: boolean;
  focusHeading: boolean;
  onLesson: () => void;
  onWrite: () => void;
  onSample: () => void;
}) => (
  <div className="tk-start">
    <div className="tk-hero">
      <h2 ref={focusHeading ? focusOnMount : undefined} tabIndex={-1}>
        Remember what you learn
      </h2>
      <p>
        Answer from memory, check yourself, and the cards you know come back less and less often.
      </p>
    </div>
    <div className="tk-cards">
      <StartCard
        icon="M4 5h16v14H4zM8 9h8M8 13h5"
        title="Add this lesson’s cards"
        text={
          !lesson
            ? 'Open a lesson first. Its key terms become cards.'
            : offered > 0
              ? `${count(offered, 'card')} from ${lessonPositionLabel(lesson)}`
              : 'The open lesson has no cards to add yet.'
        }
        disabled={locked || offered === 0}
        onClick={onLesson}
      />
      <StartCard
        icon="M5 19l2-6L16 4l4 4-9 9zM13 7l4 4"
        title="Write your own card"
        text="One question, one answer."
        disabled={locked}
        onClick={onWrite}
      />
      <StartCard
        plain
        icon="M8 5v14l11-7z"
        title="Try a sample review"
        text="Three cards, about a minute. Nothing is saved."
        onClick={onSample}
      />
    </div>
  </div>
);

export const TodayView = ({
  stats,
  now,
  nextReview,
  locked,
  onReview,
  onAdd,
}: {
  stats: DeckStats;
  now: Date;
  nextReview: string | null;
  locked: boolean;
  onReview: () => void;
  onAdd: () => void;
}) => {
  const waiting = stats.due + Math.min(stats.fresh, NEW_CARDS_PER_SESSION);
  const busiest = Math.max(1, ...stats.week);
  const stages = [
    { id: 'new', label: 'New', cards: stats.fresh },
    { id: 'learning', label: 'Learning', cards: stats.learning },
    { id: 'solid', label: 'Solid', cards: stats.solid },
  ];
  return (
    <div className="tk-body fc-today">
      <section className={`tk-panel fc-now ${waiting > 0 ? '' : 'done'}`} aria-label="Today">
        {waiting > 0 ? (
          <>
            <p className="fc-big">{waiting}</p>
            <h3>{waiting === 1 ? 'card is waiting' : 'cards are waiting'}</h3>
            <p className="tk-hint">
              About {count(Math.ceil(waiting / 3), 'minute')}. Answer each one before you look.
            </p>
            <button type="button" className="bt tk-big pr" disabled={locked} onClick={onReview}>
              Start review
            </button>
          </>
        ) : (
          <>
            <p className="fc-big" aria-hidden="true">
              ✓
            </p>
            <h3>Nothing to review now</h3>
            <p className="tk-hint">{nextReview}</p>
            <button type="button" className="tk-link" onClick={onAdd}>
              Add more cards
            </button>
          </>
        )}
      </section>
      <div className="fc-facts">
        <section aria-label="Your deck">
          <h3>Your deck</h3>
          <div className="fc-mix" aria-hidden="true">
            {stages.map(
              ({ id, cards }) =>
                cards > 0 && <span key={id} className={id} style={{ flexGrow: cards }} />,
            )}
          </div>
          <ul className="fc-stages">
            {stages.map(({ id, label, cards }) => (
              <li key={id} className={id}>
                <strong>{cards}</strong> {label}
              </li>
            ))}
          </ul>
          <p className="tk-hint">Solid means remembered for a week or more.</p>
        </section>
        <section aria-label="Reviews in the next 7 days">
          <h3>Next 7 days</h3>
          <ol className="fc-week">
            {stats.week.map((reviews, index) => {
              const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index + 1);
              return (
                <li key={day.getTime()}>
                  <span className="fc-bar" aria-hidden="true">
                    <span style={{ height: `${(reviews / busiest) * 100}%` }} />
                  </span>
                  <strong>{reviews}</strong>
                  <span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
};

/** A question and its answer, as they are typed. */
export interface CardText {
  readonly front: string;
  readonly back: string;
}

const CardFields = ({
  value,
  locked,
  focus,
  onChange,
}: {
  value: CardText;
  locked: boolean;
  focus: boolean;
  onChange: (value: CardText) => void;
}) => (
  <>
    <label className="fc-field">
      Question
      <textarea
        ref={focus ? focusOnMount : undefined}
        className="in"
        rows={3}
        maxLength={CARD_FRONT_MAX}
        value={value.front}
        disabled={locked}
        onChange={(event) => onChange({ ...value, front: event.currentTarget.value })}
      />
    </label>
    <label className="fc-field">
      Answer
      <textarea
        className="in"
        rows={5}
        maxLength={CARD_BACK_MAX}
        value={value.back}
        disabled={locked}
        onChange={(event) => onChange({ ...value, back: event.currentTarget.value })}
      />
    </label>
  </>
);

export const AddCardsView = ({
  deck,
  lesson,
  lessonCards,
  hiddenQuiz,
  draft,
  locked,
  focus,
  onDraft,
  onAdd,
  onOpenQuiz,
}: {
  deck: readonly Flashcard[];
  lesson: MarkdownLessonContent | null;
  lessonCards: readonly NewCard[];
  hiddenQuiz: boolean;
  draft: CardText;
  locked: boolean;
  focus: 'lesson' | 'write' | null;
  onDraft: (draft: CardText) => void;
  onAdd: (cards: readonly NewCard[]) => void;
  onOpenQuiz: () => void;
}) => {
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [lessonStatus, setLessonStatus] = useState<string | null>(null);
  const [cardStatus, setCardStatus] = useState<string | null>(null);
  const lessonRef = useRef<HTMLHeadingElement>(null);
  const writeRef = useRef<HTMLFormElement>(null);

  const offered = cardsToAdd(lessonCards, deck);
  const chosen = offered.filter((card) => !unticked.has(card.front));
  const allChosen = chosen.length === offered.length;
  const own = { front: draft.front.trim(), back: draft.back.trim() };
  const complete = Boolean(own.front && own.back);
  const duplicate = complete && cardsToAdd([own], deck).length === 0;

  // Opened from a button that is gone now: put the learner where the new cards are.
  useEffect(() => {
    if (focus === 'lesson') lessonRef.current?.focus();
  }, [focus]);

  const tick = (next: ReadonlySet<string>): void => {
    setUnticked(next);
    setLessonStatus(null);
  };

  const toggle = (card: NewCard): void => {
    const next = new Set(unticked);
    if (!next.delete(card.front)) next.add(card.front);
    tick(next);
  };

  return (
    <div className="tk-body tk-split">
      <section className="tk-panel" aria-label="From the open lesson">
        <div>
          <h3 ref={lessonRef} tabIndex={-1}>
            From the open lesson
          </h3>
          <p className="tk-hint">
            {lesson
              ? `${lessonPositionLabel(lesson)}: ${lesson.title}`
              : 'Open a lesson to add its key terms.'}
          </p>
        </div>
        {offered.length > 0 ? (
          <>
            <div className="fc-offers">
              {(['Key terms', 'Quiz'] as const).map((title) => {
                const group = offered.filter((card) => card.source?.endsWith(title));
                return (
                  group.length > 0 && (
                    <fieldset key={title}>
                      <legend>{title}</legend>
                      {group.map((card) => (
                        <label key={card.front} className="fc-offer">
                          <input
                            type="checkbox"
                            checked={!unticked.has(card.front)}
                            disabled={locked}
                            onChange={() => toggle(card)}
                          />
                          <span>
                            <strong>{card.front}</strong>
                            <span>{card.back}</span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  )
                );
              })}
            </div>
            <div className="tk-foot">
              <button
                type="button"
                className="bt tk-big pr"
                disabled={locked || chosen.length === 0}
                onClick={() => {
                  onAdd(chosen);
                  setLessonStatus(`${count(chosen.length, 'card')} added.`);
                  lessonRef.current?.focus();
                }}
              >
                Add {count(chosen.length, 'card')}
              </button>
              <button
                type="button"
                className="tk-link"
                disabled={locked}
                onClick={() => tick(new Set(allChosen ? offered.map(({ front }) => front) : []))}
              >
                {allChosen ? 'Select none' : 'Select all'}
              </button>
            </div>
          </>
        ) : lessonCards.length > 0 ? (
          <p>Every card from this lesson is in your deck.</p>
        ) : (
          lesson && !hiddenQuiz && <p>This lesson has no key terms to add.</p>
        )}
        {lessonStatus && (
          <p className="fc-ok" role="status" aria-label="Lesson cards status">
            {lessonStatus}
          </p>
        )}
        {hiddenQuiz && (
          <div className="fc-quiz">
            <p className="tk-hint">
              Quiz questions appear here after you reveal their answers in the lesson.
            </p>
            <button type="button" className="tk-link" onClick={onOpenQuiz}>
              Open lesson quiz
            </button>
          </div>
        )}
      </section>
      <form
        ref={writeRef}
        className="tk-panel"
        aria-label="Write your own"
        onSubmit={(event) => {
          event.preventDefault();
          if (locked || !complete || duplicate) return;
          onAdd([own]);
          onDraft({ front: '', back: '' });
          setCardStatus('Card added.');
          writeRef.current?.querySelector('textarea')?.focus();
        }}
      >
        <div>
          <h3>Write your own</h3>
          <p className="tk-hint">One fact per card is easier to remember.</p>
        </div>
        <CardFields
          value={draft}
          locked={locked}
          focus={focus === 'write'}
          onChange={(value) => {
            onDraft(value);
            setCardStatus(null);
          }}
        />
        {duplicate && (
          <p className="tk-alert" role="alert">
            That question is already in your deck.
          </p>
        )}
        <div className="tk-foot">
          <button
            type="submit"
            className={`bt tk-big ${offered.length > 0 ? '' : 'pr'}`}
            disabled={locked || !complete || duplicate}
          >
            Add card
          </button>
          {cardStatus && (
            <p className="fc-ok" role="status" aria-label="Card status">
              {cardStatus}
            </p>
          )}
        </div>
      </form>
    </div>
  );
};

export type CardEdit = CardText & { readonly id: string };

const DOTS = { new: '', learning: 'partly', solid: 'worked' } as const;

export const AllCardsView = ({
  deck,
  now,
  locked,
  editing,
  onEditing,
  onSave,
  onDelete,
}: {
  deck: readonly Flashcard[];
  now: Date;
  locked: boolean;
  editing: CardEdit | null;
  onEditing: (editing: CardEdit | null) => void;
  onSave: (id: string, text: CardText) => void;
  onDelete: (id: string) => void;
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CardFilter>('all');
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  // The button that gets focus back when the edit form or the delete question closes.
  const [returnTo, setReturnTo] = useState<'edit' | 'delete' | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const matches = filterCards(deck, search, filter);
  const card = matches.find(({ id }) => id === openId) ?? matches[0];
  const draft = card && editing?.id === card.id ? editing : null;
  const draftReady = Boolean(draft?.front.trim() && draft.back.trim());

  const open = (id: string | null): void => {
    setOpenId(id);
    setConfirmId(null);
    setReturnTo(null);
  };

  return (
    <div className="tk-grid with-rail fc-all">
      <aside className="tk-rail" aria-label="Cards">
        <div className="tk-find">
          <input
            ref={searchRef}
            className="in"
            type="search"
            aria-label="Search cards"
            placeholder="Search cards"
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value);
              setShown(PAGE);
            }}
          />
          <select
            className="in"
            aria-label="Show"
            value={filter}
            onChange={(event) => {
              setFilter(event.currentTarget.value as CardFilter);
              setShown(PAGE);
            }}
          >
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="learning">Learning</option>
            <option value="solid">Solid</option>
            <option value="forgotten">Forgotten</option>
          </select>
        </div>
        <div className="tk-list">
          {matches.slice(0, shown).map((item) => {
            const stage = cardStage(item);
            return (
              <button
                key={item.id}
                type="button"
                className={`tk-item ${DOTS[stage]}`}
                aria-current={item.id === card?.id ? 'true' : undefined}
                onClick={() => open(item.id)}
              >
                <strong>{item.front}</strong>
                <span>{stage === 'new' ? 'New' : `Next review: ${nextReviewText(item, now)}`}</span>
              </button>
            );
          })}
          {matches.length > shown && (
            <button type="button" className="tk-link" onClick={() => setShown(shown + PAGE)}>
              Show {matches.length - shown} more
            </button>
          )}
        </div>
      </aside>
      {!card ? (
        <p className="fc-none" role="status">
          No cards match.
        </p>
      ) : draft ? (
        <form
          className="tk-panel fc-open"
          aria-label="Edit card"
          onSubmit={(event) => {
            event.preventDefault();
            if (locked || !draftReady) return;
            setReturnTo('edit');
            onSave(card.id, { front: draft.front.trim(), back: draft.back.trim() });
          }}
        >
          <CardFields
            value={draft}
            locked={locked}
            focus
            onChange={(value) => onEditing({ ...value, id: card.id })}
          />
          <div className="tk-foot">
            <button type="submit" className="bt tk-big pr" disabled={locked || !draftReady}>
              Save
            </button>
            <button
              type="button"
              className="tk-link"
              onClick={() => {
                setReturnTo('edit');
                onEditing(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <article className="tk-panel fc-open" aria-label="Open card">
          <div className="fc-open-text">
            {card.source && <p className="tk-meta">{card.source}</p>}
            <h2>{card.front}</h2>
            <p>{card.back}</p>
          </div>
          <p className="tk-meta">
            {cardStage(card) === 'new'
              ? 'New. Not reviewed yet.'
              : `Next review: ${nextReviewText(card, now)}`}
            {(card.lapses ?? 0) > 0 && ` · Forgotten ${count(card.lapses ?? 0, 'time')}`}
          </p>
          <div className="tk-foot">
            {confirmId === card.id ? (
              <div className="tk-confirm" role="group" aria-label="Confirm delete">
                <span>Delete this card?</span>
                <button
                  type="button"
                  className="bt er"
                  disabled={locked}
                  onClick={() => {
                    const index = matches.indexOf(card);
                    open((matches[index + 1] ?? matches[index - 1])?.id ?? null);
                    searchRef.current?.focus();
                    onDelete(card.id);
                  }}
                >
                  Delete card
                </button>
                <button
                  type="button"
                  className="bt"
                  autoFocus
                  onClick={() => {
                    setReturnTo('delete');
                    setConfirmId(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <button
                  ref={returnTo === 'edit' ? focusOnMount : undefined}
                  type="button"
                  className="bt tk-big"
                  disabled={locked}
                  onClick={() => onEditing({ id: card.id, front: card.front, back: card.back })}
                >
                  Edit
                </button>
                <button
                  ref={returnTo === 'delete' ? focusOnMount : undefined}
                  type="button"
                  className="tk-link"
                  disabled={locked}
                  onClick={() => setConfirmId(card.id)}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </article>
      )}
    </div>
  );
};
