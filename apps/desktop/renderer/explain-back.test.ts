import { describe, expect, it } from 'vitest';
import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { explainPractice, lessonReference } from './explain-back.js';
import { parseReview, reviewNote, saysFinished } from './spoken-practice.js';

describe('explain it back', () => {
  it('checks against the lesson only, never the practice or the quiz answers', () => {
    const section = (kind: string, title: string, markdown: string) => ({
      id: kind,
      kind,
      title,
      markdown,
    });
    const reference = lessonReference({
      sections: [
        section('lesson', '1. Tokens', 'Chunks of text.'),
        section('practice', 'Practice', 'Try it.'),
        section('quiz', 'Quiz', 'Answer: B'),
      ] as MarkdownLessonContent['sections'],
    });
    expect(reference).toBe('## 1. Tokens\nChunks of text.');
  });

  it('reads the review while it arrives, whatever the line breaks and bold text', () => {
    const review =
      '**Explained well:** Tokens are chunks.\n\nMissed or unclear: The limit. Try next: Say why cost grows.';
    const labels = explainPractice({ title: 'Tokens' } as MarkdownLessonContent).review!.labels;
    expect(parseReview(review, labels)).toEqual([
      { tone: 'good', label: 'Explained well', text: 'Tokens are chunks.' },
      { tone: 'gap', label: 'Missed or unclear', text: 'The limit.' },
      { tone: 'next', label: 'Try next', text: 'Say why cost grows.' },
    ]);
    expect(parseReview('Explained well: Tok', labels)).toHaveLength(1);
    expect(parseReview('You did fine.', labels)).toEqual([]);
    expect(reviewNote('Explain it back', parseReview(review, labels), new Date(2026, 11, 16))).toBe(
      'Explain it back, 16 December 2026\n- Explained well: Tokens are chunks.\n- Missed or unclear: The limit.\n- Try next: Say why cost grows.',
    );
  });

  it('knows when the learner says they are done', () => {
    for (const text of ['I’m done.', 'Finish.', "Okay, I'm finished.", 'I am done now'])
      expect(saysFinished(text)).toBe(true);
    for (const text of ['When is a feature done?', 'I finished the plan first.'])
      expect(saysFinished(text)).toBe(false);
  });
});
