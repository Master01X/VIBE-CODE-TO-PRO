import { describe, expect, it } from 'vitest';
import {
  compareVersions,
  encodeLevels,
  levelAt,
  LEVELS_PER_SECOND,
  parsePlayerSession,
  pickListenUpdate,
  updateNotificationText,
  type GithubRelease,
} from './companion-app.js';

const apk = (version: string, digest: string | null = null) => ({
  name: `Vibely-Listen-${version}-arm64.apk`,
  browser_download_url: `https://example.org/Vibely-Listen-${version}-arm64.apk`,
  size: 1000,
  digest,
});

const release = (assets: GithubRelease['assets'], extra: Partial<GithubRelease> = {}) => ({
  draft: false,
  prerelease: false,
  html_url: 'https://example.org/release',
  assets,
  ...extra,
});

describe('compareVersions', () => {
  it('compares each part as a number', () => {
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0);
    expect(compareVersions('0.2.0', '0.2.0')).toBe(0);
    expect(compareVersions('0.1.1', '0.2.0')).toBeLessThan(0);
  });
});

describe('pickListenUpdate', () => {
  it('picks the newest phone app newer than the installed one', () => {
    const hex = 'A'.repeat(64);
    const update = pickListenUpdate(
      [
        release([{ ...apk('0.2.0'), name: 'Vibely-Setup-0.3.0.exe' }]),
        release([apk('0.3.0', `sha256:${hex}`)]),
        release([apk('0.2.0')]),
      ],
      '0.2.0',
    );
    expect(update).toMatchObject({
      version: '0.3.0',
      fileName: 'Vibely-Listen-0.3.0-arm64.apk',
      sha256: 'a'.repeat(64),
    });
  });

  it('ignores drafts, pre-releases and versions that are not newer', () => {
    expect(
      pickListenUpdate(
        [
          release([apk('0.9.0')], { draft: true }),
          release([apk('0.8.0')], { prerelease: true }),
          release([apk('0.2.0')]),
        ],
        '0.2.0',
      ),
    ).toBeNull();
  });

  it("summarises the phone app's own notes, also when the PC release lists the APK first", () => {
    const update = pickListenUpdate(
      [
        release([apk('0.3.1')], { tag_name: 'v0.9.0', body: '### New\n- A PC screen.' }),
        release([apk('0.3.1')], {
          tag_name: 'listen-v0.3.1',
          body: '## Vibely Mobile 0.3.1\n\n- Weeks say "1 lesson".',
        }),
        release([apk('0.3.0')], { tag_name: 'listen-v0.3.0', body: '- Older.' }),
      ],
      '0.3.0',
    );
    expect(update).toMatchObject({
      version: '0.3.1',
      summary: [{ title: 'What changed', items: ['Weeks say "1 lesson".'] }],
    });
  });

  it('writes a short notification from the summary', () => {
    expect(updateNotificationText({ version: '0.4.0', summary: [] })).toEqual({
      title: 'Vibely Mobile 0.4.0 is available',
      body: 'Tap to see what is new and update.',
    });
    expect(
      updateNotificationText({
        version: '0.4.0',
        summary: [
          { title: 'New', items: ['Sleep timer.', 'Faster start.'] },
          { title: 'Fixed', items: ['Week names.'] },
        ],
      }).body,
    ).toBe('Sleep timer. Faster start. And 1 more. Tap to update.');
  });

  it('reports no checksum when GitHub gives none', () => {
    expect(pickListenUpdate([release([apk('1.0.0')])], '0.2.0')?.sha256).toBeNull();
  });
});

describe('parsePlayerSession', () => {
  const known = (id: string) => id.startsWith('w');
  const saved = {
    queue: ['w1d1', 'gone', 'w1d2', 'w1d3'],
    lessonIndex: 2,
    segment: 3,
    sentence: 4,
    resumeAt: 12.5,
    include: { lesson: true, solution: true, quiz: false },
    repeat: 'lesson',
    shuffle: true,
  };

  it('restores where the player was left, without lessons that no longer exist', () => {
    expect(parsePlayerSession(JSON.stringify(saved), known)).toEqual({
      ...saved,
      queue: ['w1d1', 'w1d2', 'w1d3'],
      lessonIndex: 1,
    });
  });

  it('gives nothing to resume for damaged data or a removed current lesson', () => {
    expect(parsePlayerSession(JSON.stringify({ ...saved, edition: 2 }), known)?.edition).toBe(2);
    expect(parsePlayerSession(null, known)).toBeNull();
    expect(parsePlayerSession('{not json', known)).toBeNull();
    expect(parsePlayerSession(JSON.stringify({ ...saved, lessonIndex: 1 }), known)).toBeNull();
    expect(parsePlayerSession(JSON.stringify({ ...saved, segment: -1 }), known)).toBeNull();
  });

  it('falls back to safe values for unknown options', () => {
    const session = parsePlayerSession(
      JSON.stringify({ ...saved, repeat: 'forever', resumeAt: 'x', include: { lesson: 1 } }),
      known,
    );
    expect(session).toMatchObject({ repeat: 'off' });
    expect(session?.resumeAt).toBeUndefined();
    expect(session?.include).toBeUndefined();
  });
});

describe('chapter loudness levels', () => {
  it('stores one character per frame and reads levels back by time', () => {
    const levels = encodeLevels([0, 0.0005, 0.25, 1]);
    expect(levels).toHaveLength(4);
    expect(levelAt(levels, 0)).toBe(0);
    expect(levelAt(levels, 2 / LEVELS_PER_SECOND)).toBeCloseTo(1, 1);
    expect(levelAt(levels, 3 / LEVELS_PER_SECOND)).toBe(1);
    expect(levelAt(levels, 1 / LEVELS_PER_SECOND)).toBeLessThan(levelAt(levels, 2.5 / 20));
  });

  it('reads silence outside the chapter', () => {
    expect(levelAt(encodeLevels([1]), -1)).toBe(0);
    expect(levelAt(encodeLevels([1]), 10)).toBe(0);
  });
});
