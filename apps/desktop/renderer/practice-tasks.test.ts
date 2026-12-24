import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MarkdownLessonSection } from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../main/lesson-content.js';
import {
  practicePlan,
  readAnswers,
  taskNamedIn,
  taskQuotedIn,
  withoutTitles,
  writeAnswers,
} from './practice-tasks.js';

const plan = (markdown: string, title = 'Practice') =>
  practicePlan({
    sections: [{ id: 'p', kind: 'practice', title, markdown } as MarkdownLessonSection],
  });
const letters = (text: string): string => text.replace(/[^\p{L}]/gu, '');

describe('practice tasks', () => {
  it('splits headings into tasks, with the rules before them and the checklist after', () => {
    const result = plan(
      [
        'Intro.',
        '### Safety rules',
        'No real data.',
        '### Step 1: Look (5 min)',
        'Look.',
        '```sh',
        '### Step 9: not a heading',
        '```',
        '#### Detail',
        'More.',
        '### Step 2: Write',
        'Write.',
        '### Final checklist',
        '- [ ] Done',
        '---',
      ].join('\n'),
    );
    expect(result.tasks.map(({ title }) => title)).toEqual([
      'Step 1: Look (5 min)',
      'Step 2: Write',
    ]);
    expect(result.tasks[0]!.markdown).toContain('### Step 9: not a heading');
    expect(result.tasks[0]!.markdown).toContain('#### Detail\nMore.');
    expect(result.background.map(({ title }) => title)).toEqual(['Practice', 'Safety rules']);
    expect(result.afterwards).toEqual([{ title: 'Final checklist', markdown: '- [ ] Done' }]);
  });

  it('splits bold steps and titled lists, and keeps a plain practice whole', () => {
    expect(plan('**Step 1 (5 min): Hunt.** Find ten.\n\n**Step 2: Compare.** Ask.').tasks).toEqual([
      { title: 'Step 1 (5 min): Hunt', markdown: 'Find ten.', section: 'Practice' },
      { title: 'Step 2: Compare', markdown: 'Ask.', section: 'Practice' },
    ]);
    expect(
      plan('1. **Path:** Write.\n2. **Label:** List.').tasks.map(({ title }) => title),
    ).toEqual(['Path', 'Label']);
    expect(plan('1. Open it.\n2. Read it.').tasks).toHaveLength(1);
  });

  it('splits every lesson without losing text, and gives every task its own title', async () => {
    const lessons = await loadLessonCatalog(resolve('packages/content/lessons'));
    expect(lessons.length).toBeGreaterThan(90);
    for (const lesson of lessons) {
      const { tasks, background, afterwards } = practicePlan(lesson);
      expect(tasks.length, lesson.id).toBeLessThanOrEqual(6);
      expect(new Set(tasks.map(({ title }) => title)).size, lesson.id).toBe(tasks.length);
      for (const { title, markdown } of tasks)
        expect(letters(markdown), `${lesson.id} ${title}`).not.toBe('');
      const shown = letters(
        [...tasks, ...background, ...afterwards].map((part) => part.title + part.markdown).join(''),
      ).length;
      const headings = /^#{2,6} .*$/gm;
      const written = letters(
        lesson.sections
          .filter(({ kind }) => kind === 'practice')
          .map(({ markdown }) => markdown.replace(headings, ''))
          .join(''),
      ).length;
      expect(shown, lesson.id).toBeGreaterThanOrEqual(written);
    }
  });
});

describe('practice answers', () => {
  const { tasks } = plan('**Task 1: One.** A\n\n**Task 2: Two.** B\n\n**Task 3: Three.** C');

  it.each([
    { earlier: '', answers: ['', '', ''] },
    { earlier: '', answers: ['one', '', 'three\n\n'] },
    { earlier: 'Old text\n\n## My heading\nmore\n', answers: ['', ' \n two  \n', ''] },
    { earlier: '\n', answers: ['\n\n', '\n', '## Task 1: One\nagain'] },
  ])('reads back exactly what was written: %j', (work) => {
    expect(readAnswers(tasks, writeAnswers(tasks, work))).toEqual(work);
  });

  it('keeps text from before the tasks were split, to the last character', () => {
    const old = 'Step 1:\n\nI found ten.  \n\nStep 2: two more\n';
    expect(readAnswers(tasks, old)).toEqual({ earlier: old, answers: ['', '', ''] });
    expect(readAnswers(tasks, 'text\n## Task 2: Two\nanswer').earlier).toBe('text');
  });

  it('gives one task the whole text, without a title', () => {
    const [only] = tasks;
    expect(readAnswers([only!], 'all of it')).toEqual({ earlier: '', answers: ['all of it'] });
    expect(writeAnswers([only!], { earlier: '', answers: ['all of it'] })).toBe('all of it');
  });

  it('finds the one task that feedback is about', () => {
    expect(taskNamedIn(tasks, 'The comparison in Task 3 is thin.')).toBe(2);
    expect(taskNamedIn(tasks, 'Finish task 2 first.')).toBe(1);
    expect(taskNamedIn(tasks, 'Task 1 and Task 2 repeat each other.')).toBeNull();
    expect(taskNamedIn(tasks, 'For the most part a good answer. Task 9 is missing.')).toBeNull();
    expect(taskNamedIn(plan('1. **Path:** W.\n2. **Label:** L.').tasks, 'See task 2.')).toBe(1);

    const answers = ['It assumed one\nuser per app.', 'It assumed a login.', ''];
    expect(taskQuotedIn(answers, '"it assumed one user per app."')).toBe(0);
    expect(taskQuotedIn(answers, 'It assumed')).toBeNull();
    expect(taskQuotedIn(answers, 'Not in the answers')).toBeNull();
    expect(taskQuotedIn(answers, '')).toBeNull();
    expect(withoutTitles(tasks, '## Task 1: One\nIt assumed\n## Mine')).toBe('It assumed\n## Mine');
  });
});
