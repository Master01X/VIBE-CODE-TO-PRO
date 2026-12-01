// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { FieldTipsPanel } from './FieldTipsPanel.js';
import { fieldTips } from './field-tips.js';

const catalog: MarkdownLessonCatalogEntry[] = fieldTips.map((tip) => ({
  id: `week-${tip.unlock.week}-day-${tip.unlock.day}`,
  week: tip.unlock.week,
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
  it('shows the detail for the selected tip rather than the visually highlighted row', () => {
    render(<FieldTipsPanel catalog={catalog} lessonProgress={[]} onOpenLesson={vi.fn()} />);

    const tipButton = screen.getByRole('button', {
      name: 'Ask for diagnosis, not guesses, locked until Week 10 Day 5 is passed',
    });
    fireEvent.click(tipButton);

    const detail = screen.getByRole('article').textContent ?? '';
    expect(tipButton.classList.contains('selected')).toBe(true);
    expect(tipButton.getAttribute('aria-pressed')).toBe('true');
    expect(detail).toContain('Ask for diagnosis, not guesses');
    expect(detail).not.toContain('Keep a prompt notepad');
  });
});
