import { describe, expect, it } from 'vitest';
import { lessonPositionLabel } from './lesson-progress.js';

describe('lessonPositionLabel', () => {
  it('labels course lessons by week and day', () => {
    expect(lessonPositionLabel({ id: 'week-3-day-2', week: 3, day: 2 })).toBe('Week 3 · Day 2');
  });

  it('labels optional lessons as optional instead of repeating a day number', () => {
    expect(lessonPositionLabel({ id: 'week-11-day-8-optional', week: 11, day: 8 })).toBe(
      'Week 11 · Optional',
    );
  });
});
