import { describe, expect, it } from 'vitest';
import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { lessonReference, parseReview, reviewNote, saysFinished } from './explain-back.js';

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
    expect(parseReview(review)).toEqual([
      { id: 'well', label: 'Explained well', text: 'Tokens are chunks.' },
      { id: 'missed', label: 'Missed or unclear', text: 'The limit.' },
      { id: 'next', label: 'Try next', text: 'Say why cost grows.' },
    ]);
    expect(parseReview('Explained well: Tok')).toHaveLength(1);
    expect(parseReview('You did fine.')).toEqual([]);
    expect(reviewNote(parseReview(review), new Date(2026, 11, 16))).toBe(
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
