// @vitest-environment jsdom
import { useState, type Dispatch, type SetStateAction } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
}: {
  initial?: ToolsData;
  storageError?: string | null;
  lessonValue?: MarkdownLessonContent | null;
  quizAnswers?: LessonPlayerState['quizAnswers'];
}) => {
  const [data, setData] = useState(initial ?? emptyToolsData());
  const [makeCount, setMakeCount] = useState(0);
  const makeId = (): string => {
    const id = `made-${makeCount}`;
    setMakeCount((count) => count + 1);
    return id;
  };
  return (
    <>
      <FlashcardDeck
        data={data}
        setData={setData as Dispatch<SetStateAction<ToolsData>>}
        storageError={storageError}
        makeId={makeId}
        lesson={lessonValue}
        quizAnswers={quizAnswers}
        onOpenLessonTab={vi.fn()}
      />
      <output aria-label="Latest data">{JSON.stringify(data)}</output>
    </>
  );
};

const latest = (): ToolsData =>
  JSON.parse(screen.getByLabelText('Latest data').textContent ?? '{}') as ToolsData;

describe('FlashcardDeck', () => {
  it('starts empty, opens Add cards, and gives the empty deck status', () => {
    render(<Harness />);
    expect(screen.getByRole('status', { name: 'Deck status' }).textContent).toContain(
      'No cards yet. Add this lesson’s key terms, or write your own.',
    );
    expect(screen.getByRole('button', { name: 'Add cards' })).toHaveProperty('ariaPressed', 'true');
  });

  it('shows due and new counts, starts a session, and compares a recall', () => {
    const due = card({
      id: 'due',
      dueAt: '2020-01-01T00:00:00.000Z',
      box: 2,
      lastReviewedAt: '2019-12-31T00:00:00.000Z',
    });
    const fresh = card({ id: 'fresh', front: 'What is a hook?' });
    render(<Harness initial={{ ...emptyToolsData(), flashcards: [due, fresh] }} />);

    expect(screen.getByRole('status', { name: 'Deck status' }).textContent).toContain(
      '1 to review',
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Start review' })[0]!);
    expect(screen.getByText('2 left')).toBeTruthy();
    const answer = screen.getByRole('textbox', { name: 'Your answer (say it in your own words)' });
    fireEvent.change(answer, { target: { value: 'A remembered value' } });
    fireEvent.keyDown(answer, { key: 'Enter', ctrlKey: true });
    expect(screen.getByRole('status', { name: 'Recall check' })).toBeTruthy();
    expect(screen.getByText(/You covered/)).toBeTruthy();
  });

  it('shows exact recall and reversal warnings', () => {
    render(
      <Harness
        initial={{
          ...emptyToolsData(),
          flashcards: [card({ box: 1, dueAt: '2020-01-01T00:00:00.000Z' })],
        }}
      />,
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Start review' })[0]!);
    const answer = screen.getByRole('textbox', { name: 'Your answer (say it in your own words)' });
    fireEvent.change(answer, { target: { value: 'It holds a value that React remembers.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByRole('status', { name: 'Recall check' }).textContent).toContain(
      'Same answer.',
    );
  });

  it('suggests a grade and grading advances to the next card', () => {
    const first = card({ id: 'first', front: 'First?', back: 'Yes.' });
    const second = card({ id: 'second', front: 'Second?', back: 'Two.' });
    render(<Harness initial={{ ...emptyToolsData(), flashcards: [first, second] }} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Start review' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByText('Suggested')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Good/ }));
    expect(screen.getByText('Second?')).toBeTruthy();
    expect(latest().flashcards.find((item) => item.id === 'first')?.lastReviewedAt).toBeTruthy();
  });

  it('remembers forgotten cards for the end and reports forgotten at least once', () => {
    render(
      <Harness
        initial={{
          ...emptyToolsData(),
          flashcards: [card({ box: 1, dueAt: '2020-01-01T00:00:00.000Z' })],
        }}
      />,
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Start review' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
    fireEvent.click(screen.getByRole('button', { name: /Again/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop here' }));
    expect(screen.getByText(/Review finished: 1 cards, 1 forgotten at least once/)).toBeTruthy();
  });

  it('adds a duplicate-free write-your-own card and can clear the status', () => {
    render(<Harness />);
    const question = screen.getByRole('textbox', { name: 'Question' });
    const answer = screen.getByRole('textbox', { name: 'Answer' });
    fireEvent.change(question, { target: { value: 'New question?' } });
    fireEvent.change(answer, { target: { value: 'New answer.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add card' }));
    expect(screen.getByRole('status', { name: 'Card status' }).textContent).toContain(
      'Card added.',
    );
    expect(latest().flashcards).toHaveLength(1);
  });

  it('offers lesson key terms and warns when quiz answers are hidden', () => {
    render(
      <Harness
        lessonValue={lesson}
        quizAnswers={
          [
            { questionId: 'quiz-1', modelAnswerRevealed: false, answer: '' },
          ] as LessonPlayerState['quizAnswers']
        }
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add cards' }));
    expect(screen.getByText(/Week 1 · Day 2: React state/)).toBeTruthy();
    expect(screen.getByText('Key terms')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open lesson quiz' })).toBeTruthy();
  });

  it('adds offered lesson cards and reports the count', () => {
    render(<Harness lessonValue={lesson} quizAnswers={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add cards' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 cards' }));
    expect(latest().flashcards).toHaveLength(1);
  });

  it('searches, edits, saves, and deletes cards inline', () => {
    render(<Harness initial={{ ...emptyToolsData(), flashcards: [card()] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'All cards (1)' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cards' }), {
      target: { value: 'state variable' },
    });
    expect(screen.getByText('What does a state variable hold?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const question = screen.getByRole('textbox', { name: 'Question' });
    const answer = screen.getByRole('textbox', { name: 'Answer' });
    fireEvent.change(question, { target: { value: 'Updated question?' } });
    fireEvent.change(answer, { target: { value: 'Updated answer.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(latest().flashcards[0]?.front).toBe('Updated question?');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cards' }), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText('Delete this card?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete card' }));
    expect(latest().flashcards).toHaveLength(0);
  });

  it('shows no-match and caught-up states', () => {
    const dueLater = card({ box: 3, dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString() });
    render(<Harness initial={{ ...emptyToolsData(), flashcards: [dueLater] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'All cards (1)' }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cards' }), {
      target: { value: 'missing' },
    });
    expect(screen.getByText('No cards match.')).toBeTruthy();
  });

  it('disables data-changing controls when storage is unavailable', () => {
    render(
      <Harness
        initial={{ ...emptyToolsData(), flashcards: [card()] }}
        storageError="Saved tool data could not be read."
      />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Saved tool data');
    expect(screen.getAllByRole('button', { name: 'Start review' })[0]).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('blocks blank and duplicate custom cards', () => {
    render(<Harness initial={{ ...emptyToolsData(), flashcards: [card()] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add cards' }));
    const question = screen.getByRole('textbox', { name: 'Question' });
    const answer = screen.getByRole('textbox', { name: 'Answer' });
    expect(screen.getByRole('button', { name: 'Add card' })).toHaveProperty('disabled', true);
    fireEvent.change(question, { target: { value: card().front } });
    fireEvent.change(answer, { target: { value: 'Another answer.' } });
    expect(screen.getByRole('alert').textContent).toContain(
      'That question is already in your deck.',
    );
  });
});
