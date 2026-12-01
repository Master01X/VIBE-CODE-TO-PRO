import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseWorkedSolution } from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../main/lesson-content.js';

const contentRoot = fileURLToPath(new URL('../../../packages/content/', import.meta.url));

/** Every worked solution for the Android companion, as `week-NN/day-N.md` paths. */
const solutionFiles = async (): Promise<string[]> => {
  const root = `${contentRoot}solutions/`;
  const weeks = await readdir(root).catch(() => [] as string[]);
  const files = await Promise.all(
    weeks.map(async (week) =>
      (await readdir(`${root}${week}`))
        .filter((file) => file.endsWith('.md'))
        .map((file) => `${week}/${file}`),
    ),
  );
  return files.flat().sort();
};

describe('worked solutions', () => {
  it('each belongs to a lesson, matches its title and is written for listening', async () => {
    const lessons = await loadLessonCatalog(`${contentRoot}lessons/`);
    const files = await solutionFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const [week, day] = file.replace(/\.md$/, '').split('/') as [string, string];
      const lessonId = `week-${Number(week.slice(5))}-${day}`;
      const lesson = lessons.find((item) => item.id === lessonId);
      expect(lesson, `${file} has no matching lesson`).toBeDefined();
      const markdown = await readFile(`${contentRoot}solutions/${file}`, 'utf8');
      const solution = parseWorkedSolution(markdown);

      const lessonHeading = (await readFile(`${contentRoot}lessons/${file}`, 'utf8'))
        .split(/\r?\n/, 1)[0]!
        .replace(/^#\s+/, '');
      expect(solution.title, `${file} title`).toBe(lessonHeading);
      expect(solution.intro.length, `${file} intro`).toBeGreaterThan(0);
      expect(solution.sections.at(-1)?.title, file).toBe('What a strong answer shows');
      expect(solution.sections.length, file).toBeGreaterThan(1);
      expect(markdown, `${file} has a table`).not.toMatch(/^\s*\|/m);
      // Plain web addresses are fine (the reader speaks them); Markdown links are not.
      expect(markdown, `${file} has a Markdown link`).not.toMatch(/\]\(/);
    }
  });
});
