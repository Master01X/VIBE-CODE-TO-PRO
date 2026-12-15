import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getScheduledLessonPosition } from '@learn-to-vibe-code/shared';
import { lessonPositionLabel } from './lesson-progress.js';

describe('lessonPositionLabel', () => {
  it('labels course lessons by their week and day on the course map', () => {
    expect(lessonPositionLabel({ id: 'week-3-day-2', week: 3, day: 2 })).toBe('Week 5 · Day 2');
    expect(lessonPositionLabel({ id: 'week-1-day-7', week: 1, day: 7 })).toBe('Week 2 · Day 1');
  });

  it('labels optional lessons as optional instead of repeating a day number', () => {
    expect(lessonPositionLabel({ id: 'week-11-day-8-optional', week: 11, day: 8 })).toBe(
      'Week 20 · Optional',
    );
  });
});

describe('week numbers inside the lessons', () => {
  const root = resolve('packages/content/lessons');
  const lessons = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const [, week, day, optional] = /week-(\d+)[\\/]day-(\d+)(-optional)?\.md$/.exec(file)!;
      const id = `week-${Number(week)}-day-${Number(day)}${optional ?? ''}`;
      // The first line names the file, not the place on the map; the app never shows it.
      const body = readFileSync(join(root, file), 'utf8').split('\n').slice(1).join('\n');
      return { id, place: getScheduledLessonPosition(id)!, body };
    });
  const onMap = new Set(lessons.map(({ place }) => `${place.week}.${place.day}`));

  it('names only lessons that are on the course map', () => {
    const wrong = lessons.flatMap(({ id, body }) =>
      [...body.matchAll(/\bWeek (\d+)(?: ·| -)? Day (\d+)/g)]
        .filter(([, week, day]) => !onMap.has(`${week}.${day}`))
        .map(([text]) => `${id}: ${text}`),
    );
    expect(lessons.length).toBeGreaterThan(70);
    expect(wrong).toEqual([]);
  });

  it('points "Tomorrow" at a later lesson', () => {
    const wrong = lessons.flatMap(({ id, place, body }) =>
      [...body.matchAll(/\*\*Tomorrow:\*\*.*?\bWeek (\d+) Day (\d+)/g)]
        .filter(
          ([, week, day]) =>
            Number(week) * 10 + Number(day) <= place.week * 10 + (place.optional ? 0 : place.day),
        )
        .map(([text]) => `${id}: ${text}`),
    );
    expect(wrong).toEqual([]);
  });
});
