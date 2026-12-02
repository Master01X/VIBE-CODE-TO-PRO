import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseLessonMarkdown } from '../main/lesson-content.js';

const lessonsRoot = fileURLToPath(new URL('../../../packages/content/lessons/', import.meta.url));

const loadLesson = async (relativePath: string) =>
  parseLessonMarkdown(relativePath, await readFile(`${lessonsRoot}${relativePath}`, 'utf8'));

describe('lesson section kinds', () => {
  it('treats the Week 1 Day 3 "Experiments" block as the practice section', async () => {
    const lesson = await loadLesson('week-01/day-3.md');
    const practice = lesson.sections.filter((section) => section.kind === 'practice');

    expect(practice.map((section) => section.title)).toEqual(['Experiments (≈45 min)']);
  });

  it('keeps lesson headings that only mention experiments as lesson text', async () => {
    const lesson = await loadLesson('week-06/day-2.md');
    const branches = lesson.sections.find((section) =>
      section.title.includes('a safe place for risky experiments'),
    );

    expect(branches?.kind).toBe('lesson');
  });

  it('keeps headings that only mention the practice as lesson text', async () => {
    const titles = async (path: string) =>
      (await loadLesson(path)).sections
        .filter((section) => section.kind === 'practice')
        .map((section) => section.title);

    expect(await titles('week-08/day-1.md')).toEqual([
      'Practice / Exercise (≈35 min): paper/local schema planning (no live database)',
    ]);
    expect(await titles('week-08/day-2.md')).toEqual([
      'Practice / Exercise (≈35 min): Paper/local-only auth-flow checklist',
    ]);
    expect(await titles('week-02/day-3.md')).toContain('Answer key (Practice)');
  });

  it('keeps key terms in the Lesson steps, never in the Notes tab', async () => {
    const { loadLessonCatalog } = await import('../main/lesson-content.js');
    const lessons = await loadLessonCatalog(lessonsRoot);
    const misplaced = lessons.flatMap((lesson) =>
      lesson.sections
        .filter((section) => /key terms?/i.test(section.title) && section.kind !== 'lesson')
        .map((section) => `${lesson.id}: ${section.title}`),
    );

    expect(misplaced).toEqual([]);
  });

  it('gives every lesson in the course a practice section', async () => {
    const { loadLessonCatalog } = await import('../main/lesson-content.js');
    const lessons = await loadLessonCatalog(lessonsRoot);
    const withoutPractice = lessons
      .filter((lesson) => !lesson.sections.some((section) => section.kind === 'practice'))
      .map((lesson) => lesson.id);

    expect(withoutPractice).toEqual([]);
  });
});
