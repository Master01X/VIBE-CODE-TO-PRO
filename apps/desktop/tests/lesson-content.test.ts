import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  LessonContentError,
  loadLessonCatalog,
  parseLessonMarkdown,
} from '../main/lesson-content.js';

const lessonMarkdown = ({
  week = 1,
  day = 1,
  title = 'A small lesson',
  separator = '·',
  objectives = '- Explain the key idea.\n- Apply it to a project.',
  quiz = true,
}: {
  week?: number;
  day?: number;
  title?: string;
  separator?: string;
  objectives?: string;
  quiz?: boolean;
} = {}): string => `# Week ${week} ${separator} Day ${day}: ${title}

**Study time:** ~1.5 hrs  |  **Practice:** ~50 min

## What you'll learn today
${objectives}

## 1. The lesson step
Read this lesson text.

## Practice (≈50 min)
Try one small exercise.

${
  quiz
    ? `## Quiz (answers at the bottom)

1. What should the learner explain?

<details>
<summary>Answers</summary>

1. The learner should explain the idea in their own words.
</details>
`
    : ''
}
## Notes template
Write a short reflection.

**Tomorrow:** Apply the idea to another example.
`;

describe('lesson content loader', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'ltvc-lessons-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('maps source metadata, objectives, sections, practice, quiz answers, notes, and next lesson', () => {
    const lesson = parseLessonMarkdown(
      'week-01/day-1.md',
      lessonMarkdown({ title: 'Source-backed title' }),
    );

    expect(lesson).toMatchObject({
      id: 'week-1-day-1',
      week: 1,
      day: 1,
      title: 'Source-backed title',
      estimatedMinutes: 90,
      learningObjectives: ['Explain the key idea.', 'Apply it to a project.'],
      nextLesson: 'Apply the idea to another example.',
      quizQuestions: [
        {
          id: 'quiz-1-question-1',
          prompt: 'What should the learner explain?',
          modelAnswer: 'The learner should explain the idea in their own words.',
        },
      ],
    });
    expect(lesson.sections.map(({ kind }) => kind)).toEqual([
      'lesson',
      'lesson',
      'practice',
      'quiz',
      'notes',
    ]);
  });

  it('keeps absent objectives and an exercise day absent instead of inventing content', () => {
    const source = lessonMarkdown({
      day: 6,
      title: 'Exercise day',
      objectives: '',
      quiz: false,
    }).replace(
      "## What you'll learn today\n\n",
      '## Exercise overview\nReview the weekly work.\n\n',
    );
    const lesson = parseLessonMarkdown('week-01/day-6.md', source);

    expect(lesson.learningObjectives).toEqual([]);
    expect(lesson.quizQuestions).toBeUndefined();
  });

  it('supports alternate title separators and rejects a path/title mismatch', () => {
    expect(
      parseLessonMarkdown(
        'week-03/day-5.md',
        lessonMarkdown({ week: 3, day: 5, separator: '—', quiz: false }),
      ).id,
    ).toBe('week-3-day-5');
    expect(() =>
      parseLessonMarkdown(
        'week-03/day-5.md',
        lessonMarkdown({ week: 3, day: 4, separator: '-', quiz: false }),
      ),
    ).toThrow('path identifies Week 3 Day 5, but the title identifies Week 3 Day 4');
  });

  it('ignores level-two headings inside fenced code blocks', () => {
    const source = lessonMarkdown({ quiz: false }).replace(
      'Read this lesson text.',
      'Read this lesson text.\n\n```md\n## Not a lesson section\n```\n',
    );
    const lesson = parseLessonMarkdown('week-01/day-1.md', source);

    expect(lesson.sections.map(({ title }) => title)).not.toContain('Not a lesson section');
  });

  it('preserves indentation and hard line breaks in section Markdown', () => {
    const source = `# Week 1 · Day 1: Markdown fidelity

**Study time:** 30 minutes

## 1. Lesson
    const example = 1;
A hard break.${'  '}

## Practice
Try the example.
`;
    const lesson = parseLessonMarkdown('week-01/day-1.md', source);

    expect(lesson.sections[0]?.markdown).toBe(
      '    const example = 1;\nA hard break.' + '  ' + '\n',
    );
  });

  it('preserves introductory text and extracts explicit key ideas and four-item criteria', () => {
    const source = `# Week 4 · Day 7: Wireframes

**Study time:** ~2 hrs

This opening paragraph is part of the lesson.

## What you'll learn today
- Explain wireframes.

## Key idea
> **Key idea:** A wireframe is a planning tool.

## Done when
You are done when:
- [ ] Describe a screen.
- [ ] Label the main actions.
- [ ] Check the user flow.
- [ ] Review the wireframe.

## Next
Week 5 begins with interviewing the AI.
`;
    const lesson = parseLessonMarkdown('week-04/day-7.md', source);

    expect(lesson.introMarkdown).toBe('\n\nThis opening paragraph is part of the lesson.\n');
    expect(lesson.keyIdea).toBe('A wireframe is a planning tool.');
    expect(lesson.doneWhen).toEqual([
      { id: 'done-when-1', label: 'Describe a screen.' },
      { id: 'done-when-2', label: 'Label the main actions.' },
      { id: 'done-when-3', label: 'Check the user flow.' },
      { id: 'done-when-4', label: 'Review the wireframe.' },
    ]);
    expect(lesson.nextLesson).toBe('Week 5 begins with interviewing the AI.');
  });

  it('fails with the source filename when quiz model-answer counts differ', () => {
    const source = lessonMarkdown().replace(
      '1. The learner should explain the idea in their own words.',
      '1. The learner should explain the idea in their own words.\n2. An unexpected answer.',
    );
    expect(() => parseLessonMarkdown('week-01/day-1.md', source)).toThrow(
      'week-01/day-1.md: quiz "Quiz (answers at the bottom)" has 1 questions and 2 model answers.',
    );
  });

  it('loads whatever week/day files exist and sorts them without fixed day counts', async () => {
    const laterWeek = join(directory, 'week-07');
    const earlierWeek = join(directory, 'week-03');
    mkdirSync(laterWeek);
    mkdirSync(earlierWeek);
    writeFileSync(
      join(laterWeek, 'day-5.md'),
      lessonMarkdown({ week: 7, day: 5, separator: '—', quiz: false }),
    );
    writeFileSync(
      join(earlierWeek, 'day-2.md'),
      lessonMarkdown({ week: 3, day: 2, separator: '-', quiz: false }),
    );

    const lessons = await loadLessonCatalog(directory);

    expect(lessons.map(({ id }) => id)).toEqual(['week-3-day-2', 'week-7-day-5']);
  });

  it('loads all seven existing Week 1 lessons from the local content tree', async () => {
    const lessonRoot = fileURLToPath(
      new URL('../../../packages/content/lessons/', import.meta.url),
    );
    const lessons = await loadLessonCatalog(lessonRoot);
    const weekOne = lessons.filter((lesson) => lesson.week === 1);

    expect(weekOne.map((lesson) => lesson.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(weekOne.find((lesson) => lesson.day === 6)?.quizQuestions).toBeUndefined();
    expect(weekOne.find((lesson) => lesson.day === 7)?.learningObjectives).toEqual([]);
  });

  it('names the unreadable lesson source on catalog errors', async () => {
    const weekDirectory = join(directory, 'week-01');
    mkdirSync(weekDirectory);
    writeFileSync(join(weekDirectory, 'unexpected.md'), '# Not a lesson');

    await expect(loadLessonCatalog(directory)).rejects.toBeInstanceOf(LessonContentError);
    await expect(loadLessonCatalog(directory)).rejects.toThrow(
      'week-01/unexpected.md: expected a Markdown filename shaped like day-N.md.',
    );
  });
});
