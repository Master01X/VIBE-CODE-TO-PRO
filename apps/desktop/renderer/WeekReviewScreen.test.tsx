// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { WeekReviewScreen } from './WeekReviewScreen.js';
import { WEEK_REVIEWS } from './week-reviews.js';

const catalog = [1, 2, 3, 4, 5, 6].map((day) => ({
  id: `week-1-day-${day}`,
  week: 1,
  day,
  title: `Lesson ${day}`,
})) as MarkdownLessonCatalogEntry[];
const { quiz, checks, recap } = WEEK_REVIEWS[1]!;

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const open = () => {
  const calls = { onBack: vi.fn(), onOpenTest: vi.fn(), onOpenLesson: vi.fn() };
  render(<WeekReviewScreen week={1} catalog={catalog} {...calls} />);
  return calls;
};
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const write = (value: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value } });

describe('week review page', () => {
  it('shows the recap first and opens a day to read again', () => {
    const { onOpenLesson } = open();
    for (const { title } of recap) expect(screen.getByText(new RegExp(title))).toBeTruthy();
    click('Day 3 · Lesson 3');
    expect(onOpenLesson).toHaveBeenCalledWith('week-1-day-3');
  });

  it('opens an answer only after the learner wrote one, and says what is left', () => {
    open();
    click('Start the quiz');
    expect(button('Check my answer').disabled).toBe(true);
    expect(screen.queryByText(quiz[0]!.answer)).toBeNull();
    write('It predicts text.');
    click('Check my answer');
    expect(screen.getByText(quiz[0]!.answer)).toBeTruthy();
    expect(screen.getByText(/^Still to do: questions 1, 2/)).toBeTruthy();
    click('I had it');
    expect(screen.getByText(/^Still to do: questions 2, 3/)).toBeTruthy();
    expect(screen.queryByText(/^You had \d/)).toBeNull();
  });

  it('counts the marks only when every question is marked, and names the missed days', () => {
    open();
    click('Start the quiz');
    quiz.forEach((_, index) => {
      write('Answer');
      click('Check my answer');
      click(index === 5 ? 'I missed it' : 'I had it');
      if (index < quiz.length - 1) click('Next question');
    });
    expect(screen.getByText(`You had ${quiz.length - 1} of ${quiz.length}`)).toBeTruthy();
    expect(button('Day 3 · Lesson 3')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Day 1 · Lesson 1' })).toBeNull();
  });

  it('keeps the work, reopens where the learner stopped, and leads to the test', () => {
    open();
    click('Start the quiz');
    write('Half an answer');
    cleanup();
    open();
    expect(screen.queryByText('Day by day')).toBeNull();
    cleanup();
    const { onOpenTest } = open();
    click('Go to the self-check');
    checks.forEach((_, index) =>
      fireEvent.click(
        within(screen.getByLabelText(`Check ${index + 1}`)).getByRole('button', {
          name: index === 3 ? 'Not yet' : 'Yes',
        }),
      ),
    );
    expect(button(`Day ${checks[3]!.day} · Lesson ${checks[3]!.day}`)).toBeTruthy();
    expect(screen.getByText('The quiz still has open questions')).toBeTruthy();
    click('Open the Week 1 test');
    expect(onOpenTest).toHaveBeenCalledWith(1);
  });
});

describe('review of a week with one lesson', () => {
  it('gives the main points of the lesson instead of a list of days', () => {
    const one = [
      { id: 'week-1-day-7', week: 1, day: 7, title: 'My rules' },
    ] as MarkdownLessonCatalogEntry[];
    render(
      <WeekReviewScreen
        week={2}
        catalog={one}
        onBack={vi.fn()}
        onOpenTest={vi.fn()}
        onOpenLesson={vi.fn()}
      />,
    );
    expect(screen.getByText('The main points')).toBeTruthy();
    expect(screen.getByText(/It looks back at Day 1\./)).toBeTruthy();
    for (const { title } of WEEK_REVIEWS[2]!.recap) expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Day 1 · My rules' })).toHaveLength(1);
  });
});
