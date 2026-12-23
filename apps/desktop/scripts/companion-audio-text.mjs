/**
 * What a recorded chapter says and its fingerprint. The course file and the recorder both use
 * this, so the phone can tell whether a recording still matches the words on screen.
 */
import { createHash } from 'node:crypto';
import { stepIntro } from '@learn-to-vibe-code/shared';

export const VOICE = 'am_michael';
export const MODEL = 'kokoro-82m-v1.0-fp32';

/** The chapter's sentences; a lesson step starts with its intro, as the phone plays it. */
export const spokenSentences = (lesson, segment) => {
  const intro = stepIntro(lesson.opening, lesson.segments, segment.id);
  return intro === null ? [...segment.sentences] : [intro, ...segment.sentences];
};

export const textHash = (sentences) =>
  createHash('sha256')
    .update(`${VOICE}|${MODEL}|${sentences.join('\n')}`)
    .digest('hex')
    .slice(0, 16);
