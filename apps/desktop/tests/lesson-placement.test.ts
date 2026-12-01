import { describe, expect, it } from 'vitest';
import { parseLessonMarkdown } from '../main/lesson-content.js';

const optionalMarkdown = `# Week 6 · Day 5: Testing an AI-written change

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
    });
  });
});
