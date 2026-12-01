// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CourseProgressRing, LessonScoresChart, WeekProgressChart } from './HomeDashboardCharts.js';

afterEach(cleanup);

describe('Home dashboard charts', () => {
  it('renders weekly lesson bars with an accessible text table', () => {
    const { container } = render(
      <WeekProgressChart
        weeks={[
          {
            week: 1,
            requiredPassed: 2,
            requiredRemaining: 3,
            optionalPassed: 1,
            optionalRemaining: 0,
          },
          {
            week: 2,
            requiredPassed: 0,
            requiredRemaining: 5,
            optionalPassed: 0,
            optionalRemaining: 1,
          },
        ]}
      />,
    );

    expect(container.querySelectorAll('.home-week-bar').length).toBe(5);
    expect(screen.getByRole('img', { name: /Week 1: 2 required passed/ })).toBeTruthy();
    expect(screen.getByRole('table').textContent).toContain('Optional remaining');
  });

  it('renders ordered score points and exposes their values accessibly', () => {
    const { container } = render(
      <LessonScoresChart
        scores={[
          { lessonId: 'week-1-day-1', title: 'First lesson', week: 1, day: 1, score: 82 },
          { lessonId: 'week-1-day-2', title: 'Second lesson', week: 1, day: 2, score: 70 },
        ]}
      />,
    );

    expect(container.querySelectorAll('.home-score-point')).toHaveLength(2);
    expect(screen.getByRole('img', { name: /Pass mark 70/ })).toBeTruthy();
    expect(screen.getByRole('table').textContent).toContain('Second lesson');
    expect(screen.getByRole('table').textContent).toContain('70');
  });

  it('renders a course progress ring with a plain-language summary', () => {
    const { container } = render(<CourseProgressRing passed={14} total={80} percent={18} />);

    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByRole('img', { name: /14 of 80 lessons passed, 18 percent/ })).toBeTruthy();
    expect(screen.getByText('18%')).toBeTruthy();
  });
});
