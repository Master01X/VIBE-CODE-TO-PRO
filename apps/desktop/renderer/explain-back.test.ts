import { describe, expect, it } from 'vitest';
import type { MarkdownLessonCatalogEntry, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  explainPractice,
  explainSteps,
  lessonReference,
  reviewedLessonIds,
} from './explain-back.js';
import { parseReview, reviewNote, saysFinished, shownReview } from './spoken-practice.js';

const lessonWith = (...sections: readonly (readonly [string, string, string])[]) =>
  ({
    title: 'How AI Works',
    sections: sections.map(([kind, title, markdown]) => ({ id: title, kind, title, markdown })),
  }) as unknown as MarkdownLessonContent;

describe('explain it back', () => {
  it('checks against the lesson only, never the practice or the quiz answers', () => {
    const reference = lessonReference(
      lessonWith(
        ['lesson', '1. Tokens', 'Chunks of text.'],
        ['practice', 'Practice', 'Try it.'],
        ['quiz', 'Quiz', 'Answer: B'],
      ),
    );
    expect(reference).toBe('STEPS\n1. Tokens\n\n## 1. Tokens\nChunks of text.');
  });

  it('asks about the first step only, and leaves out sections without an idea', () => {
    const lesson = lessonWith(
      ['lesson', "What you'll learn today", ''],
      ['lesson', '1. Tokens: what `AI` reads (briefly)', ''],
      ['lesson', '2. Context', ''],
      ['lesson', '3. Worked example: two prompts', ''],
      ['lesson', 'Key terms', ''],
    );
    expect(explainSteps(lesson)).toEqual(['Tokens: what AI reads', 'Context']);
    const { opening } = explainPractice(lesson);
    expect(opening).toContain('one step at a time');
    expect(opening).toContain('Step one: “Tokens: what AI reads”.');
    expect(opening).not.toContain('Context');
  });

  it('asks from a new angle each time, and starts with what was missed last time', () => {
    const lesson = lessonWith(
      ['lesson', '1. Tokens', 'Chunks of text.'],
      ['lesson', '2. Context', 'The desk.'],
    );
    const second = explainPractice(lesson, [], { attempts: 1, missed: [] });
    expect(second.opening).toContain('teacher again');
    expect(second.opening).toContain('“Tokens”. Can you give me an everyday example of it?');
    expect(second.reference(1, false)).toMatch(/^ATTEMPT 2\n\nSTEPS/);

    const retry = explainPractice(lesson, [], { attempts: 2, missed: [1] });
    expect(retry.opening).toContain('Last time, “Context” needed more work, so we start there');
    expect(retry.opening).toContain('What would go wrong if someone ignored it?');
    expect(retry.reference(1, false)).toMatch(/^ATTEMPT 3\nSTART WITH: 2\. Context\n\nSTEPS/);

    expect(explainPractice(lesson).reference(1, false)).toMatch(/^STEPS/);
    const again = explainPractice(lesson, [], { attempts: 1, missed: [] }, true);
    expect(again.review).toBeUndefined();
    expect(again.reference(1, false)).toMatch(/^NO FINISH\nATTEMPT 2\n/);
    expect(explainPractice(lesson).review?.mode).toBe('explain-back-review');
  });

  it('asks for one idea on a review day, which has no numbered steps', () => {
    const lesson = lessonWith(['lesson', 'Part 1: Last week in one page', 'Recap.']);
    expect(explainPractice(lesson).opening).toContain('tell me just one idea');
    expect(lessonReference(lesson)).not.toContain('STEPS');
  });

  it('stays on the day: sections about other days are left out', () => {
    const reference = lessonReference(
      lessonWith(
        ['lesson', '1. Tokens', 'Chunks.'],
        ['lesson', '2. Looking ahead: APIs (tomorrow)', 'APIs.'],
        ['lesson', 'Tomorrow', 'Servers.'],
        ['lesson', 'Next', 'Databases.'],
      ),
    );
    expect(reference).toBe('STEPS\n1. Tokens\n\n## 1. Tokens\nChunks.');
  });

  it('covers every lesson of the week in a review, and only in a review', () => {
    const entry = (week: number, day: number, title = 'A lesson', extra = '') =>
      ({ id: `week-${week}-day-${day}${extra}`, week, day, title }) as MarkdownLessonCatalogEntry;
    const review = entry(1, 7, 'Review, Quiz and Your Manifesto');
    const catalog = [entry(2, 1), review, entry(1, 2), entry(1, 1), entry(1, 5, '', '-optional')];
    expect(reviewedLessonIds(review, catalog)).toEqual(['week-1-day-1', 'week-1-day-2']);
    expect(reviewedLessonIds(entry(1, 2), catalog)).toEqual([]);
    expect(
      reviewedLessonIds(entry(1, 7, 'Assembling and Reviewing Your Spec Pack'), catalog),
    ).toEqual([]);

    const lesson = lessonWith(['lesson', 'Part 1: Last week in one page', 'Recap.']);
    const week = [
      { ...lessonWith(['lesson', '1. Tokens', 'Chunks.']), title: 'How AI Works' },
      { ...lessonWith(['lesson', '1. Scope', 'Limits.']), title: 'The Magic Wand' },
    ];
    const practice = explainPractice(lesson, week);
    expect(practice.opening).toContain('The first lesson is “How AI Works”. To begin: “Tokens”.');
    const reference = practice.reference(1, false);
    expect(reference).toContain('STEPS\n1. How AI Works\n2. The Magic Wand');
    expect(reference).toContain('Limits.');
  });

  it('reads the review while it arrives, whatever the line breaks and bold text', () => {
    const review =
      '**Explained well:** Tokens are chunks.\n\nMissed or unclear: The limit. Try next: Say why cost grows.';
    const labels = explainPractice(lessonWith()).review!.labels;
    expect(parseReview(review, labels)).toEqual([
      { tone: 'good', label: 'Explained well', text: 'Tokens are chunks.' },
      { tone: 'gap', label: 'Missed or unclear', text: 'The limit.' },
      { tone: 'next', label: 'Try next', text: 'Say why cost grows.' },
    ]);
    expect(parseReview('Explained well: Tok', labels)).toHaveLength(1);
    expect(parseReview('You did fine.', labels)).toEqual([]);
    expect(reviewNote('Explain it back', parseReview(review, labels), new Date(2026, 11, 16))).toBe(
      'Explain it back (16 Dec 2026)\n\nExplained well\nTokens are chunks.\n\nMissed or unclear\nThe limit.\n\nTry next\nSay why cost grows.',
    );
  });

  it('leaves app directions and empty points out of the note', () => {
    const labels = explainPractice(lessonWith()).review!.labels;
    const review =
      'Explained well: You covered every step clearly.\nMissed or unclear: Nothing is missing.\nTry next: Press Finish or move on to the next lesson.';
    expect(reviewNote('Explain it back', parseReview(review, labels), new Date(2026, 11, 18))).toBe(
      'Explain it back (18 Dec 2026)\n\nExplained well\nYou covered every step clearly.',
    );
    const mixed =
      'Explained well: Goals. Missed or unclear: The how. Try next: Say one check aloud. Then press Finish.';
    expect(reviewNote('Explain it back', parseReview(mixed, labels), new Date(2026, 11, 18))).toBe(
      'Explain it back (18 Dec 2026)\n\nExplained well\nGoals.\n\nMissed or unclear\nThe how.\n\nTry next\nSay one check aloud.',
    );
    const ordinary =
      'Explained well: Goals. Missed or unclear: You did not finish step three. Try next: Ask what is going on.';
    expect(
      reviewNote('Explain it back', parseReview(ordinary, labels), new Date(2026, 11, 18)),
    ).toContain('You did not finish step three.\n\nTry next\nAsk what is going on.');
  });

  it('keeps advice that only mentions moving on, finishing or e.g.', () => {
    const labels = explainPractice(lessonWith()).review!.labels;
    const note = (review: string) =>
      reviewNote('Explain it back', parseReview(review, labels), new Date(2026, 11, 18));
    expect(
      note(
        'Explained well: Goals. Missed or unclear: Nothing is missing from step one, but caching was vague. Try next: Before you move on, say why a branch protects main',
      ),
    ).toBe(
      'Explain it back (18 Dec 2026)\n\nExplained well\nGoals.\n\nMissed or unclear\nNothing is missing from step one, but caching was vague.\n\nTry next\nBefore you move on, say why a branch protects main',
    );
    expect(note('Explained well: Goals. Try next: Use it to finish step three.')).toContain(
      'Use it to finish step three.',
    );
    expect(
      note(
        'Explained well: Goals. Try next: Ask about limits, e.g. payments. You can now move on.',
      ),
    ).toContain('Try next\nAsk about limits, e.g. payments.');
    expect(
      note('Explained well: Goals. Try next: Hit the green Finish to see your score.'),
    ).not.toContain('Try next');
  });

  it('never points at the Finish button once the review is shown', () => {
    const labels = explainPractice(lessonWith()).review!.labels;
    const review =
      'Explained well: Every step. Missed or unclear: Nothing is missing. Try next: Press Finish to see your score. Then move on to the next lesson.';
    expect(shownReview(parseReview(review, labels))).toEqual([
      { tone: 'good', label: 'Explained well', text: 'Every step.' },
      { tone: 'gap', label: 'Missed or unclear', text: 'Nothing is missing.' },
      { tone: 'next', label: 'Try next', text: 'Then move on to the next lesson.' },
    ]);
    expect(
      shownReview(parseReview('Explained well: Goals. Try next: Press Finish.', labels)),
    ).toEqual([{ tone: 'good', label: 'Explained well', text: 'Goals.' }]);
  });

  it('knows when the learner says they are done', () => {
    for (const text of ['I’m done.', 'Finish.', "Okay, I'm finished.", 'I am done now'])
      expect(saysFinished(text)).toBe(true);
    for (const text of ['When is a feature done?', 'I finished the plan first.'])
      expect(saysFinished(text)).toBe(false);
  });
});
