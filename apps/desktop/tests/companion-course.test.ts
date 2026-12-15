import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildWalkthrough,
  courseFingerprint,
  getScheduledLessonPosition,
  type WalkthroughSource,
} from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../main/lesson-content.js';

interface PhoneLesson {
  id: string;
  week: number;
  day: number;
  opening: string;
  source: WalkthroughSource & { solution: Parameters<typeof buildWalkthrough>[1] };
  audio: string[];
}

/** Fails when a lesson changed and build-companion-content.mjs was not run again. */
describe('phone app course file', () => {
  const course = JSON.parse(readFileSync(resolve('apps/mobile/assets/course.json'), 'utf8')) as {
    fingerprint: string;
    weeks: { week: number; lessons: PhoneLesson[] }[];
  };
  const phone = course.weeks.flatMap(({ lessons }) => lessons);

  it('has the same lessons, words and week numbers as the PC', async () => {
    const lessons = await loadLessonCatalog(resolve('packages/content/lessons'));
    expect(course.fingerprint).toBe(courseFingerprint(lessons.map(({ id }) => id)));
    expect(course.weeks).toHaveLength(22);
    for (const lesson of lessons) {
      const onPhone = phone.find(({ id }) => id === lesson.id)!;
      expect(onPhone).toMatchObject(getScheduledLessonPosition(lesson.id)!);
      for (const section of onPhone.source.sections) {
        expect(lesson.sections.find(({ id }) => id === section.id)).toMatchObject(section);
      }
    }
  });

  it('can build every lesson, and every sentence on screen is spoken', () => {
    for (const lesson of phone) {
      const segments = buildWalkthrough(lesson.source, lesson.source.solution);
      expect(segments).toHaveLength(lesson.audio.length);
      expect(lesson.opening).toContain(`eek ${lesson.week}, `);
      for (const { blocks, sentences } of segments) {
        for (const { s, n } of blocks) expect(s + n).toBeLessThanOrEqual(sentences.length);
      }
    }
  });
});
