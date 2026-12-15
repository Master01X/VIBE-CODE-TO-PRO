// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { FieldTipsPanel } from './FieldTipsPanel.js';
import { fieldTips } from './field-tips.js';

/** Course map week → the older week in the lesson's id. */
const idWeek: Record<number, number> = { 7: 4, 9: 5, 11: 6, 13: 8, 15: 9, 17: 10 };

const catalog: MarkdownLessonCatalogEntry[] = fieldTips.map((tip) => ({
  id: `week-${idWeek[tip.unlock.week]}-day-${tip.unlock.day}`,
  week: idWeek[tip.unlock.week]!,
  day: tip.unlock.day,
  title: `Week ${tip.unlock.week} Day ${tip.unlock.day}`,
  estimatedMinutes: 30,
  learningObjectives: [],
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('FieldTipsPanel', () => {
  it('orders tips by lesson unlock and summarizes the locked list without disabled fields', () => {
    render(<FieldTipsPanel catalog={catalog} lessonProgress={[]} onOpenLesson={vi.fn()} />);

    expect(screen.getByText('0 of 15 taught · 0 tried')).toBeTruthy();
    expect(
      screen.getByText('Use a tip, try its drill, then keep the ones that improve your work.'),
    ).toBeTruthy();
    expect(
      screen.getByText('Pass a lesson linked to a field tip to add your own tips.'),
    ).toBeTruthy();
    expect(screen.queryByLabelText('Tip name')).toBeNull();
    expect(screen.queryByLabelText('What works')).toBeNull();
    expect(screen.queryByLabelText('Example')).toBeNull();

    const navigation = screen.getByRole('navigation', { name: 'Field tips' });
    const titles = Array.from(navigation.querySelectorAll('.field-tip-choice-title')).map(
      (title) => title.textContent,
    );
    const statuses = Array.from(navigation.querySelectorAll('.field-tip-choice-status')).map(
      (status) => status.textContent,
    );
    const expectedTitles = [...fieldTips]
      .sort(
        (left, right) => left.unlock.week - right.unlock.week || left.unlock.day - right.unlock.day,
      )
      .map((tip) => tip.title);
    const expectedStatuses = [...fieldTips].map(() => 'Not yet taught');
    expect(titles).toEqual(expectedTitles);
    expect(statuses).toEqual(expectedStatuses);
  });

  it('shows the compact add-tip form and practiced state after an unlock', () => {
    render(
      <FieldTipsPanel
        catalog={catalog}
        lessonProgress={[
          {
            lessonId: 'week-4-day-1',
            locked: false,
            passed: true,
            bestScore: 80,
            attempts: 1,
            note: 'Passed with 80 / 100.',
          },
        ]}
        onOpenLesson={vi.fn()}
      />,
    );

    expect(screen.getByText('1 of 15 taught · 0 tried')).toBeTruthy();
    expect(screen.getByLabelText('Tip name')).toBeTruthy();
    expect(screen.getByLabelText('What works')).toBeTruthy();
    expect(screen.getByLabelText('Example')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Define “done” before coding, Open' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Mark drill practiced' }));

    expect(screen.getByText('1 of 15 taught · 1 tried')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Define “done” before coding, Tried' })).toBeTruthy();
  });

  it('shows the detail for the selected tip rather than the visually highlighted row', () => {
    const onOpenLesson = vi.fn();
    render(<FieldTipsPanel catalog={catalog} lessonProgress={[]} onOpenLesson={onOpenLesson} />);

    const tipButton = screen.getByRole('button', {
      name: 'Ask for diagnosis, not guesses, Not yet taught',
    });
    fireEvent.click(tipButton);

    const detail = screen.getByRole('article').textContent ?? '';
    expect(tipButton.classList.contains('selected')).toBe(true);
    expect(tipButton.getAttribute('aria-pressed')).toBe('true');
    expect(detail).toContain('Ask for diagnosis, not guesses');
    expect(detail).not.toContain('Keep a prompt notepad');
    expect(detail).toContain(
      'A diagnosis should connect evidence to a cause before proposing a fix.',
    );
    expect(detail).toContain('Rewrite “fix the crash” as a request for evidence-led diagnosis.');

    fireEvent.click(screen.getByRole('button', { name: 'Open that lesson' }));
    expect(onOpenLesson).toHaveBeenCalledWith('week-10-day-5');
  });
});
