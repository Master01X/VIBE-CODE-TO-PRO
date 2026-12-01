// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { LessonStepList, stepTitle } from './LessonStepList.js';

afterEach(cleanup);

const lesson = {
  id: 'week-1-day-2',
  sections: [
    { id: 'first', kind: 'lesson', title: '1. First idea', markdown: 'One.' },
    { id: 'second', kind: 'lesson', title: '2. Second idea', markdown: 'Two.' },
    { id: 'practice', kind: 'practice', title: 'Practice', markdown: 'Do it.' },
  ],
} as unknown as MarkdownLessonContent;

const state: LessonPlayerState = {
  activeLessonId: 'week-1-day-2',
  activeTab: 'notes',
  activeSectionId: 'first',
  completedSectionIds: ['first'],
};

describe('LessonStepList', () => {
  it('strips source numbering from step titles', () => {
    expect(stepTitle('2. Second idea')).toBe('Second idea');
    expect(stepTitle('Key terms')).toBe('Key terms');
  });

  it('lists only lesson steps with done marks and the done count', () => {
    const { container } = render(
      <LessonStepList lesson={lesson} state={state} onSelect={vi.fn()} />,
    );
    const nav = within(container.querySelector('nav') as HTMLElement);

    expect(nav.getAllByRole('button')).toHaveLength(2);
    expect(nav.getByText('1 of 2 done')).toBeTruthy();
    expect(container.querySelectorAll('.lesson-step-list-item.done')).toHaveLength(1);
    expect(container.querySelector('.lesson-step-list-item.current')?.textContent).toContain(
      'First idea',
    );
  });

  it('opens the Lesson tab at the chosen step without marking it complete', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <LessonStepList lesson={lesson} state={state} onSelect={onSelect} />,
    );

    fireEvent.click(within(container).getByRole('button', { name: /Second idea/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith({
      ...state,
      activeTab: 'lesson',
      activeSectionId: 'second',
    });
  });
});
