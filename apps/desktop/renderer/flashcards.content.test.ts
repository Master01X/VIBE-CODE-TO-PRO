import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadLessonCatalog } from '../main/lesson-content.js';
import { cardsFromLesson } from './flashcards.js';

describe('key terms in the course', () => {
  it('every lesson that lists key terms offers them as cards', async () => {
    const lessons = await loadLessonCatalog(
      fileURLToPath(new URL('../../../packages/content/lessons', import.meta.url)),
    );
    const listing = lessons.filter((lesson) =>
      lesson.sections.some(({ title, markdown }) =>
        /^#+.*key terms/im.test(`# ${title}\n${markdown}`),
      ),
    );
    expect(listing.length).toBeGreaterThan(80);
    expect(
      listing
        .filter((lesson) => cardsFromLesson(lesson, undefined).length === 0)
        .map(({ id }) => id),
    ).toEqual([]);
  }, 30_000);
});
