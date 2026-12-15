import { describe, expect, it } from 'vitest';
import { replySpeech } from './lesson-speech.js';

/** Feeds a reply in pieces, the way it arrives, and returns what is said after each piece. */
const stream = (reply: string, size: number): string[] => {
  const said: string[] = [];
  let next = 0;
  for (let end = size; end < reply.length + size; end += size) {
    const result = replySpeech(reply.slice(0, end), next, end >= reply.length);
    said.push(...result.sentences);
    next = result.next;
  }
  return said;
};

describe('replySpeech', () => {
  it('starts on a short first phrase, then waits for whole sentences', () => {
    expect(replySpeech('Good thinking, now', 0, false)).toEqual({
      sentences: ['Good thinking.'],
      next: 14,
    });
    expect(replySpeech('Good thinking, now look, and', 14, false).sentences).toEqual([]);
    expect(replySpeech('Well, now', 0, false).sentences).toEqual([]);
  });

  it.each([1, 3, 7, 500])(
    'says the same words however the reply arrives (%i at a time)',
    (size) => {
      const reply =
        'You are close. Use **one** goal, e.g. a login page, and say what done means.\n\n1. Name it.\n2. Test it. What would you test first?';
      expect(stream(reply, size)).toEqual([
        'You are close.',
        'Use one goal, for example a login page, and say what done means.',
        'Name it.',
        'Test it.',
        'What would you test first?',
      ]);
    },
  );

  it.each([1, 5, 500])('never reads code aloud (%i at a time)', (size) => {
    const reply = 'Try this.\n\n```js\nconst a = 1. ;\nsend(a);\n```\nWhat does it do?';
    expect(stream(reply, size)).toEqual([
      'Try this.',
      'The code is on your screen.',
      'What does it do?',
    ]);
  });

  it('finishes a reply that stops in the middle', () => {
    expect(stream('It saves the', 4)).toEqual(['It saves the.']);
    expect(stream('See here.\n```js\nlet a', 6)).toEqual([
      'See here.',
      'The code is on your screen.',
    ]);
    expect(replySpeech('', 0, true)).toEqual({ sentences: [], next: 0 });
  });
});
