import { describe, expect, it } from 'vitest';
import { replySpeech } from '@learn-to-vibe-code/shared';
import { arrivedTutorReply, removeTutorPromptEnvelopeTags } from './tutor-envelope.js';

const ANSWER = 'Oh, the phone, it never stops. People ring R&D all day.';

/** Everything the voice says when the reply arrives in pieces of `size` characters. */
const voiced = (reply: string, size: number): string => {
  const said: string[] = [];
  let from = 0;
  let before = '';
  for (let end = size; ; end += size) {
    const finished = end >= reply.length;
    const text = finished
      ? removeTutorPromptEnvelopeTags(reply)
      : arrivedTutorReply(reply.slice(0, end));
    // What was already said must never change afterwards.
    expect(text.startsWith(before.slice(0, from))).toBe(true);
    const { sentences, next } = replySpeech(text, from, finished);
    said.push(...sentences);
    from = next;
    before = text;
    if (finished) return said.join(' ');
  }
};

describe('copied prompt tags', () => {
  it.each([
    ['raw', '<conversation_history role="assistant">', '</conversation_history>'],
    [
      'escaped',
      '&lt;conversation_history role=&quot;assistant&quot;&gt;',
      '&lt;/conversation_history&gt;',
    ],
    ['numeric', '&#60;learner_message&#62;', '&#x3C;/learner_message&#x3E;'],
  ])('are never voiced, however the reply is cut up (%s)', (_form, open, close) => {
    for (let size = 1; size <= 60; size += 1)
      expect(voiced(`${open}${ANSWER}${close}`, size)).toBe(voiced(ANSWER, 1_000));
  });

  it('keep ordinary signs in an answer', () => {
    expect(arrivedTutorReply('If a < b, use R&D now')).toBe('If a < b, use R&D now');
    expect(removeTutorPromptEnvelopeTags('Press <button> &')).toBe('Press <button> &');
  });
});
