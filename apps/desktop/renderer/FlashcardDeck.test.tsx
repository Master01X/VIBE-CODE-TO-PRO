// @vitest-environment jsdom
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FlashcardDeck } from './FlashcardDeck.js';
import { emptyToolsData, type Flashcard, type ToolsData } from './tool-storage.js';

afterEach(cleanup);

const card = (overrides: Partial<Flashcard> = {}): Flashcard => ({
  id: 'card-1',
  front: 'What does a state variable hold?',
  back: 'It holds a value that React remembers.',
  reviewCount: 0,
  ...overrides,
});

const lesson = {
  id: 'lesson-1',
  week: 1,
  day: 2,
  title: 'React state',
  sections: [
    {
      title: 'Key terms',
      kind: 'lesson',
      markdown: '| Term | Meaning |\n| State | A React value that updates the view |\n',
    },
  ],
  quizQuestions: [{ id: 'quiz-1', prompt: 'What is state?', modelAnswer: 'Remembered UI values.' }],
} as unknown as MarkdownLessonContent;

const Harness = ({
  initial,
  storageError = null,
  lessonValue = null,
  quizAnswers = [],
  onOpenLessonTab = vi.fn(),
}: {
  initial?: ToolsData;
  storageError?: string | null;
  lessonValue?: MarkdownLessonContent | null;
  quizAnswers?: LessonPlayerState['quizAnswers'];
  onOpenLessonTab?: (tab: string) => void;
}) => {
  const [data, setData] = useState(initial ?? emptyToolsData());
  const made = useRef(0);
  return (
    <>
      <FlashcardDeck
        data={data}
        setData={setData as Dispatch<SetStateAction<ToolsData>>}
        storageError={storageError}
        makeId={() => `made-${(made.current += 1)}`}
        lesson={lessonValue}
        quizAnswers={quizAnswers}
        onOpenLessonTab={onOpenLessonTab}
      />
      <button
        type="button"
        onClick={() =>
          setData((current) => ({ ...current, flashcards: current.flashcards.slice(1) }))
        }
      >
        Remove first elsewhere
      </button>
      <output aria-label="Latest data">{JSON.stringify(data)}</output>
    </>
  );
};

const latest = (): ToolsData =>
  JSON.parse(screen.getByLabelText('Latest data').textContent ?? '{}') as ToolsData;
const deck = (...flashcards: Flashcard[]): ToolsData => ({ ...emptyToolsData(), flashcards });
const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const type = (name: string, value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
const show = (typed = '') => {
  type('Your answer', typed);
  press('Show answer');
};
const key = (value: string, options = {}) => fireEvent.keyDown(window, { key: value, ...options });
const status = (name: string) => screen.getByRole('status', { name }).textContent;
const terms = (id: string, names: string[]) =>
  ({
    ...lesson,
    id,
    quizQuestions: [],
    sections: [
      {
        title: 'Key terms',
        kind: 'lesson',
        markdown: names.map((name) => `| ${name} | Meaning of ${name} |`).join('\n'),
      },
    ],
  }) as unknown as MarkdownLessonContent;

describe('FlashcardDeck start page', () => {
  it('greets an empty deck with what to do, and no tabs or counters', () => {
    render(<Harness lessonValue={lesson} />);
    expect(screen.getByRole('heading', { name: 'Remember what you learn' })).toBeTruthy();
    expect(button(/Add this lesson’s cards/).textContent).toContain('1 card from Week 1 · Day 2');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByText('Next 7 days')).toBeNull();
  });

  it('says why there are no lesson cards to add', () => {
    const { rerender } = render(<Harness />);
    expect(button(/Open a lesson first/)).toHaveProperty('disabled', true);
    rerender(<Harness lessonValue={terms('none', [])} />);
    expect(button(/has no cards to add yet/)).toHaveProperty('disabled', true);
  });

  it('opens each way to add with focus in its place', () => {
    render(<Harness lessonValue={lesson} />);
    press(/Add this lesson’s cards/);
    expect(document.activeElement?.textContent).toBe('From the open lesson');
    press('Today');
    expect(document.activeElement?.textContent).toBe('Remember what you learn');
    press(/Write your own card/);
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Question' }));
  });

  it('runs a whole sample review without saving anything', () => {
    render(<Harness storageError="Saved tool data could not be read." />);
    press(/Try a sample review/);
    expect(screen.getByText('Sample. Nothing here is saved.')).toBeTruthy();
    for (const answer of ['1', '3', '3', '3']) {
      show();
      key(answer);
    }
    expect(status('Review result')).toContain('3 cards, 1 forgotten at least once.');
    expect(latest().flashcards).toEqual([]);
    press('Add cards of your own');
    expect(screen.getByRole('region', { name: 'From the open lesson' })).toBeTruthy();
  });

  it('closes the sample back to the start page', () => {
    render(<Harness />);
    press(/Try a sample review/);
    press('Close sample');
    expect(document.activeElement?.textContent).toBe('Remember what you learn');
  });
});

describe('FlashcardDeck today', () => {
  it('counts what is waiting and offers the review', () => {
    const seen = { lastReviewedAt: '2026-01-01' };
    render(
      <Harness
        initial={deck(
          card({ ...seen, id: 'due', dueAt: '2020-01-01', box: 2 }),
          card({ ...seen, id: 'later', dueAt: inDays(3), box: 3 }),
          card({ id: 'fresh' }),
        )}
      />,
    );
    expect(status('Deck status')).toBe('1 to review, 1 new');
    const mine = within(screen.getByRole('region', { name: 'Your deck' }));
    expect(mine.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1 New',
      '1 Learning',
      '1 Solid',
    ]);
    const week = within(screen.getByRole('region', { name: 'Reviews in the next 7 days' }));
    expect(week.getAllByRole('listitem')).toHaveLength(7);
    expect(week.getAllByRole('listitem')[2]!.textContent).toMatch(/^1/);
    expect(screen.getByText(/About 1 minute\./)).toBeTruthy();
    expect(button('Start review')).toHaveProperty('disabled', false);
  });

  it('counts only the new cards one review takes', () => {
    const many = Array.from({ length: 20 }, (_, index) => card({ id: `c${index}` }));
    render(<Harness initial={deck(...many)} />);
    expect(status('Deck status')).toBe('15 new');
    press('Start review');
    expect(screen.getByText('15 left')).toBeTruthy();
  });

  it('says when the next review comes when nothing is waiting', () => {
    render(
      <Harness
        initial={deck(card({ box: 2, dueAt: inDays(3), lastReviewedAt: '2026-01-01', lapses: 1 }))}
      />,
    );
    expect(status('Deck status')).toBe('All caught upThe next review is in 3 days.');
    expect(screen.queryByRole('button', { name: 'Start review' })).toBeNull();
    press('All cards');
    expect(screen.getByText('Next review: in 3 days · Forgotten 1 time')).toBeTruthy();
  });
});

describe('FlashcardDeck review', () => {
  it('shows one card and nothing else, with the answer box ready', () => {
    render(
      <Harness initial={deck(card({ source: 'Week 1 · Day 2 · Quiz' }), card({ id: 'b' }))} />,
    );
    press('Start review');
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByText('2 left')).toBeTruthy();
    expect(screen.getByText('Week 1 · Day 2 · Quiz')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Your answer' }));
  });

  it('shows the answer with Ctrl+Enter and keeps the question in view', () => {
    render(<Harness initial={deck(card())} />);
    press('Start review');
    type('Your answer', 'It holds a value that React remembers.');
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true });
    expect(status('Recall check')).toBe('Same answer.');
    expect(screen.getByRole('heading', { name: card().front })).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole('group', { name: 'How well did you know it?' }),
    );
  });

  it('names the missing words once and suggests a grade', () => {
    render(<Harness initial={deck(card({ back: 'Props pass data between components.' }))} />);
    press('Start review');
    show('data components');
    expect(status('Recall check')).toMatch(/^You covered 2 of 5 key words\.Missing: /);
    expect(screen.getAllByText(/^pass/)).toHaveLength(1);
    expect(button(/Suggested/).textContent).toContain('Hard');
  });

  it('warns when the meaning may be reversed', () => {
    render(<Harness initial={deck(card({ back: 'Never store a secret in code.' }))} />);
    press('Start review');
    show('store secret code');
    expect(status('Recall check')).toContain('Careful: only one of these says “not”.');
  });

  it('suggests nothing when nothing was typed', () => {
    render(<Harness initial={deck(card())} />);
    press('Start review');
    show();
    expect(screen.getByText('No answer typed.')).toBeTruthy();
    expect(screen.queryByText('Suggested')).toBeNull();
  });

  it('saves a grade and moves to the next card with its box ready', () => {
    render(
      <Harness initial={deck(card({ id: 'first' }), card({ id: 'second', front: 'Second?' }))} />,
    );
    press('Start review');
    show();
    press(/^Good/);
    expect(screen.getByRole('heading', { name: 'Second?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Your answer' }));
    expect(latest().flashcards[0]).toMatchObject({ box: 1, reviewCount: 1 });
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1');
  });

  it('grades with the number keys, only while the answer is on screen', () => {
    render(<Harness initial={deck(card())} />);
    press('Start review');
    key('3');
    show();
    key('3', { ctrlKey: true });
    key('3', { repeat: true });
    key('5');
    expect(latest().flashcards[0]!.lastReviewedAt).toBeUndefined();
    key('3');
    expect(latest().flashcards[0]).toMatchObject({ box: 1, reviewCount: 1 });
    expect(status('Review result')).toContain('1 card, 0 forgotten at least once.');
    expect(screen.getByText('The next review is tomorrow.')).toBeTruthy();
  });

  it('brings a forgotten card back with its new gaps, and counts it as one card', () => {
    const solid = { box: 3, dueAt: '2020-01-01', lastReviewedAt: '2019-12-31' };
    render(<Harness initial={deck(card(solid))} />);
    press('Start review');
    show();
    expect(button(/^Good/).textContent).toContain('Comes back in 14 days');
    key('1');
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    show();
    expect(button(/^Good/).textContent).toContain('Comes back tomorrow');
    key('1');
    show();
    key('3');
    expect(status('Review result')).toContain('1 card, 1 forgotten at least once.');
  });

  it('stops early with a result, or straight back when nothing was graded', () => {
    render(<Harness initial={deck(card(), card({ id: 'two', front: 'Second?' }))} />);
    press('Start review');
    press('Stop here');
    expect(document.activeElement?.textContent).toBe('2 new');
    press('Start review');
    show();
    press(/^Good/);
    press('Stop here');
    expect(status('Review result')).toContain('1 card, 0 forgotten');
    expect(screen.getByText('1 card still waiting for you.')).toBeTruthy();
    expect(document.activeElement).toBe(button('Back to today'));
    press('Back to today');
    expect(status('Deck status')).toBe('1 new');
  });

  it('skips a card that is deleted during the review', () => {
    render(<Harness initial={deck(card(), card({ id: 'two', front: 'Second?' }))} />);
    press('Start review');
    press('Remove first elsewhere');
    expect(screen.getByRole('heading', { name: 'Second?' })).toBeTruthy();
    expect(screen.getByText('1 left')).toBeTruthy();
  });
});

describe('FlashcardDeck add cards', () => {
  it('adds lesson cards, stays on the tab and says so', () => {
    render(<Harness lessonValue={lesson} />);
    press(/Add this lesson’s cards/);
    press('Add 1 card');
    expect(latest().flashcards).toEqual([
      expect.objectContaining({
        front: 'What does “State” mean?',
        source: 'Week 1 · Day 2 · Key terms',
      }),
    ]);
    expect(status('Lesson cards status')).toBe('1 card added.');
    expect(screen.getByText('Every card from this lesson is in your deck.')).toBeTruthy();
    expect(button('Add cards').getAttribute('aria-current')).toBe('page');
    expect(document.activeElement?.textContent).toBe('From the open lesson');
  });

  it('leaves out unticked cards and ticks the cards of the next lesson', () => {
    const { rerender } = render(<Harness lessonValue={terms('a', ['One', 'Two'])} />);
    press(/Add this lesson’s cards/);
    fireEvent.click(screen.getAllByRole('checkbox')[0]!);
    press('Add 1 card');
    expect(latest().flashcards.map(({ front }) => front)).toEqual(['What does “Two” mean?']);
    rerender(<Harness lessonValue={terms('b', ['Three', 'Four'])} />);
    expect(button('Add 2 cards')).toBeTruthy();
    press('Select none');
    expect(button('Add 0 cards')).toHaveProperty('disabled', true);
    press('Select all');
    expect(button('Add 2 cards')).toHaveProperty('disabled', false);
    rerender(<Harness lessonValue={terms('c', [])} />);
    expect(screen.getByText('This lesson has no key terms to add.')).toBeTruthy();
  });

  it('keeps hidden quiz answers out and links to the quiz', () => {
    const open = vi.fn();
    const answers = (modelAnswerRevealed: boolean) =>
      [
        { questionId: 'quiz-1', modelAnswerRevealed, answer: '' },
      ] as LessonPlayerState['quizAnswers'];
    const { rerender } = render(
      <Harness lessonValue={lesson} quizAnswers={answers(false)} onOpenLessonTab={open} />,
    );
    press(/Add this lesson’s cards/);
    expect(screen.queryByText('Remembered UI values.')).toBeNull();
    press('Open lesson quiz');
    expect(open).toHaveBeenCalledWith('quiz');
    rerender(<Harness lessonValue={lesson} quizAnswers={answers(true)} />);
    expect(screen.getByRole('group', { name: 'Quiz' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open lesson quiz' })).toBeNull();
  });

  it('adds a card of your own and gets ready for the next', () => {
    render(<Harness />);
    press(/Write your own card/);
    expect(button('Add card')).toHaveProperty('disabled', true);
    type('Question', ' New question? ');
    type('Answer', 'New answer.');
    press('Add card');
    expect(latest().flashcards).toEqual([
      { id: 'made-1', front: 'New question?', back: 'New answer.', reviewCount: 0 },
    ]);
    expect(status('Card status')).toBe('Card added.');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Question' }));
    type('Question', 'x');
    expect(screen.queryByRole('status', { name: 'Card status' })).toBeNull();
  });

  it('blocks a question that is already in the deck', () => {
    render(<Harness initial={deck(card())} />);
    press('Add cards');
    type('Question', card().front);
    type('Answer', 'Another answer.');
    expect(screen.getByRole('alert').textContent).toBe('That question is already in your deck.');
    expect(button('Add card')).toHaveProperty('disabled', true);
  });

  it('keeps a half-written card while you look at another tab', () => {
    render(<Harness initial={deck(card())} />);
    press('Add cards');
    type('Question', 'Half');
    press('All cards');
    press('Add cards');
    expect(screen.getByRole('textbox', { name: 'Question' })).toHaveProperty('value', 'Half');
  });
});

describe('FlashcardDeck all cards', () => {
  const two = () => deck(card(), card({ id: 'two', front: 'Second?', back: 'Two.' }));
  const rail = () => within(screen.getByRole('complementary', { name: 'Cards' }));

  it('opens one card at a time', () => {
    render(<Harness initial={two()} />);
    press('All cards');
    expect(screen.getByRole('heading', { name: card().front })).toBeTruthy();
    fireEvent.click(rail().getByRole('button', { name: /Second/ }));
    expect(screen.getByRole('heading', { name: 'Second?' })).toBeTruthy();
    expect(screen.getByText('Two.')).toBeTruthy();
  });

  it('searches and filters, and says when nothing matches', () => {
    const solid = card({ id: 's', front: 'Solid?', box: 4, lastReviewedAt: '2026-01-01' });
    render(<Harness initial={deck(card(), solid)} />);
    press('All cards');
    fireEvent.change(screen.getByRole('combobox', { name: 'Show' }), {
      target: { value: 'solid' },
    });
    expect(rail().getAllByRole('button')).toHaveLength(1);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'missing' } });
    expect(screen.getByText('No cards match.')).toBeTruthy();
  });

  it('shows long decks a hundred at a time', () => {
    const many = Array.from({ length: 130 }, (_, index) => card({ id: `c${index}` }));
    render(<Harness initial={deck(...many)} />);
    press('All cards');
    expect(rail().getAllByRole('button')).toHaveLength(101);
    press('Show 30 more');
    expect(rail().getAllByRole('button')).toHaveLength(130);
  });

  it('edits a card and keeps its schedule', () => {
    const seen = { box: 3, dueAt: '2099-01-01T00:00:00.000Z', lastReviewedAt: '2026-01-01' };
    render(<Harness initial={deck(card(seen))} />);
    press('All cards');
    press('Edit');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Question' }));
    type('Answer', ' ');
    expect(button('Save')).toHaveProperty('disabled', true);
    type('Answer', 'New');
    press('Save');
    expect(latest().flashcards[0]).toEqual({ ...card(seen), back: 'New' });
    expect(document.activeElement).toBe(button('Edit'));
  });

  it('drops an edit on Cancel', () => {
    render(<Harness initial={deck(card())} />);
    press('All cards');
    press('Edit');
    type('Answer', 'New');
    press('Cancel');
    expect(latest().flashcards[0]).toEqual(card());
    expect(document.activeElement).toBe(button('Edit'));
  });

  it('asks before deleting, then opens the next card', () => {
    render(<Harness initial={two()} />);
    press('All cards');
    press('Delete');
    expect(document.activeElement).toBe(button('Cancel'));
    press('Cancel');
    expect(document.activeElement).toBe(button('Delete'));
    press('Delete');
    press('Delete card');
    expect(latest().flashcards.map(({ id }) => id)).toEqual(['two']);
    expect(screen.getByRole('heading', { name: 'Second?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  });

  it('returns to the start page after the last card', () => {
    render(<Harness initial={deck(card())} />);
    press('All cards');
    press('Delete');
    press('Delete card');
    expect(document.activeElement?.textContent).toBe('Remember what you learn');
  });
});

it('changes nothing while storage is unavailable', () => {
  render(<Harness initial={deck(card())} lessonValue={lesson} storageError="Unreadable." />);
  expect(button('Start review')).toHaveProperty('disabled', true);
  press('All cards');
  expect(button('Edit')).toHaveProperty('disabled', true);
  expect(button('Delete')).toHaveProperty('disabled', true);
  press('Add cards');
  expect(button('Add 1 card')).toHaveProperty('disabled', true);
  expect(screen.getByRole('checkbox')).toHaveProperty('disabled', true);
  expect(screen.getByRole('textbox', { name: 'Question' })).toHaveProperty('disabled', true);
});
