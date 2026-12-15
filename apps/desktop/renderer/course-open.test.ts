import { afterEach, describe, expect, it } from 'vitest';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import { isCourseResourceUnlocked } from './course-resource-unlocks.js';
import { buildLessonProgress } from './lesson-progress.js';

const catalog = [
  { id: 'a', week: 4, day: 1 },
  { id: 'b', week: 4, day: 2 },
  { id: 'c', week: 5, day: 1 },
] as MarkdownLessonCatalogEntry[];
const entries = () => buildLessonProgress(catalog, {}, false, new Set<number>());

describe('the dev app', () => {
  afterEach(() => {
    globalThis.vibelyCourseOpen = undefined;
  });

  it.each([undefined, false])('keeps the locks in the installed app (%s)', (open) => {
    globalThis.vibelyCourseOpen = open;
    expect(entries().every(({ locked }) => locked)).toBe(true);
    expect(isCourseResourceUnlocked([], catalog, { week: 4, day: 1 })).toBe(false);
  });

  it('opens every lesson and tool without marking anything as passed', () => {
    globalThis.vibelyCourseOpen = true;
    expect(entries().some(({ locked }) => locked)).toBe(false);
    expect(entries().some(({ passed }) => passed)).toBe(false);
    expect(isCourseResourceUnlocked([], catalog, { week: 4, day: 1 })).toBe(true);
  });
});
