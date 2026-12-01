import { describe, expect, it } from 'vitest';
import { parseLessonMarkdown } from '../main/lesson-content.js';

const optionalMarkdown = `# Week 6 · Optional: Testing an AI-written change

**Study time:** ~1 hour

## What you'll learn today
- Verify one small code change with evidence.

## 1. Start with a clear expectation
Write down what should happen before checking the change.

## Worked example
Compare one expected result with one observed result.

## Key terms (add to your notes)
- Regression test: a check that catches a problem returning.

## Practice (≈30 min)
1. Write and run one focused check.

## Quiz (answers at the bottom)
1. What should a test prove?

### Answers
1. It should compare an expected result with observed behavior.

## Your notes template
- Expected result:
- Evidence:

**Tomorrow:** Continue with the next regular lesson.
`;

describe('optional lesson placement', () => {
  it('keeps the approved numeric position while adding an optional lesson ID suffix', () => {
    const lesson = parseLessonMarkdown('week-06/day-5-optional.md', optionalMarkdown);

    expect(lesson).toMatchObject({
      id: 'week-6-day-5-optional',
      week: 6,
      day: 5,
      estimatedMinutes: 60,
      title: 'Testing an AI-written change',
    });
  });

  it('rejects an optional lesson whose title names a different week', () => {
    expect(() =>
      parseLessonMarkdown(
        'week-06/day-5-optional.md',
        optionalMarkdown.replace('# Week 6 · Optional:', '# Week 7 · Optional:'),
      ),
    ).toThrow('path identifies Week 6, but the title identifies Week 7.');
  });

  it('requires the Optional title format for optional lesson files', () => {
    expect(() =>
      parseLessonMarkdown(
        'week-06/day-5-optional.md',
        optionalMarkdown.replace('# Week 6 · Optional:', '# Week 6 · Day 5:'),
      ),
    ).toThrow('missing an optional lesson title like "# Week 1 · Optional: Lesson title".');
  });
});
