import { describe, expect, it } from 'vitest';
import { readWeekIndex, recordingOf } from './week-index';

const chapter = { file: 'file:///abc.ogg', hash: 'abc', seconds: 3, starts: [0.15] };
const saved = {
  week: 7,
  fingerprint: 'an-earlier-course',
  sha256: 'pack',
  lessons: { 'week-4-day-2': { chapters: { 'step-section-1': chapter } } },
};

describe('downloaded week', () => {
  it('stays usable after an app update that changed other lessons', () => {
    const index = readWeekIndex(JSON.stringify(saved))!;
    expect(index).toEqual(saved);
    expect(recordingOf(index, 'week-4-day-2', { id: 'step-section-1', audio: 'abc' })).toEqual(
      chapter,
    );
  });

  it('never plays a chapter whose words changed, or that it does not hold', () => {
    const index = readWeekIndex(JSON.stringify(saved))!;
    const find = (lesson: string, id: string, audio: string) =>
      recordingOf(index, lesson, { id, audio });
    expect(find('week-4-day-2', 'step-section-1', 'new-words')).toBeNull();
    expect(find('week-7-day-6', 'step-section-1', 'abc')).toBeNull();
    expect(recordingOf(undefined, 'week-4-day-2', { id: 'a', audio: 'abc' })).toBeNull();
  });

  it('keeps the recording of a chapter that moved to another place in its lesson', () => {
    const index = readWeekIndex(JSON.stringify(saved))!;
    expect(recordingOf(index, 'week-4-day-2', { id: 'step-section-2', audio: 'abc' })).toEqual(
      chapter,
    );
  });

  it('treats a broken file as not downloaded', () => {
    for (const text of ['', '{"week":7', 'null', '{}', '{"week":7}', '{"lessons":{}}'])
      expect(readWeekIndex(text), text).toBeNull();
  });
});
