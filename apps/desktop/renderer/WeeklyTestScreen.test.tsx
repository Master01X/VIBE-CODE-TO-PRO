// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEEKLY_TEST_CONCEPTS } from '@learn-to-vibe-code/shared';
import { WeeklyTestScreen } from './WeeklyTestScreen.js';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const takeTest = (week: number, choose: 'correct' | 'wrong') => {
  const onPassed = vi.fn();
  render(
    <WeeklyTestScreen
      week={week}
      attemptNumber={1}
      previousAttempt={null}
      onClose={() => {}}
      onPassed={onPassed}
    />,
  );
  for (const item of WEEKLY_TEST_CONCEPTS[week]!)
    fireEvent.click(
      screen.getByLabelText(choose === 'correct' ? item.correct : item.distractors[0]),
    );
  fireEvent.click(screen.getByRole('button', { name: 'Submit test' }));
  return onPassed;
};

describe('weekly test', () => {
  it('passes a learner who picks the right option every time, and shows the score', () => {
    const onPassed = takeTest(1, 'correct');
    expect(onPassed).toHaveBeenCalledOnce();
    expect(screen.getByText('Score: 100% · Passed')).toBeTruthy();
  });

  it('names the lessons to revisit as the course map does', () => {
    expect(takeTest(4, 'wrong')).not.toHaveBeenCalled();
    const advice = screen.getByText(/^Revisit:/).textContent;
    expect(advice).toContain('Week 4 Day 1');
    expect(advice).not.toContain('week-0');
  });

  it('takes the focus when it opens, as the button can be far below it', () => {
    render(
      <WeeklyTestScreen
        week={2}
        attemptNumber={1}
        previousAttempt={null}
        onClose={() => {}}
        onPassed={() => {}}
      />,
    );
    expect(document.activeElement).toBe(screen.getByRole('region', { name: /Week 2/ }));
  });
});
