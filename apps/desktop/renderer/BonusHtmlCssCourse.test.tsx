// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BonusHtmlCssCourse } from './BonusHtmlCssCourse.js';
import { BONUS_COURSE_STORAGE_KEY } from './bonus-course-storage.js';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('BonusHtmlCssCourse', () => {
  it('shows the unit structure and lesson progress', () => {
    render(<BonusHtmlCssCourse />);
    expect(screen.getByRole('region', { name: 'HTML and CSS style field guide' })).toBeTruthy();
    expect(screen.getByText('Unit 1 · HTML building blocks')).toBeTruthy();
    expect(screen.getByText('Unit 2 · CSS styling')).toBeTruthy();
    expect(screen.getByText('Unit 3 · Prompting styling agents')).toBeTruthy();
    // Progress is shown once, in the card header, not again inside the course.
    expect(screen.queryByText(/of 11 done/)).toBeNull();
  });

  it('reports the done count up so the card header stays current', () => {
    const counts: number[] = [];
    render(<BonusHtmlCssCourse onDoneCountChange={(count) => counts.push(count)} />);
    fireEvent.click(screen.getByRole('button', { name: /Lesson 1 · Page layout/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Mark lesson done' }));
    expect(counts.at(-1)).toBe(1);
  });

  it('opens a filtered lesson and supports previous, next, and done persistence', () => {
    render(<BonusHtmlCssCourse />);
    fireEvent.click(screen.getByRole('button', { name: /Lesson 1 · Page layout/ }));

    expect(screen.getByText(/Lesson 1 · Page layout/)).toBeTruthy();
    expect(screen.getByLabelText('Reference entries')).toBeTruthy();
    expect(screen.queryByText(/<article>/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mark lesson done' }));
    expect(screen.getByText('Done ✓')).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(BONUS_COURSE_STORAGE_KEY) ?? '{}')).toEqual({
      completedLessonIds: ['bonus-html-1'],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(screen.getByText(/Lesson 2 · Content, media and links/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText(/Lesson 1 · Page layout/)).toBeTruthy();
  });

  it('falls back safely for bad stored JSON', () => {
    window.localStorage.setItem(BONUS_COURSE_STORAGE_KEY, '{bad');
    const counts: number[] = [];
    render(<BonusHtmlCssCourse onDoneCountChange={(count) => counts.push(count)} />);
    expect(counts.at(-1)).toBe(0);
  });

  it('does not let prompt lessons expose other prompt sections', () => {
    render(<BonusHtmlCssCourse />);
    fireEvent.click(screen.getByRole('button', { name: /Lesson 8 · Name the visible outcome/ }));
    expect(
      screen.getAllByRole('heading', { name: /Name the visible outcome/ }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/Point to the exact target/)).toBeNull();
  });
});
