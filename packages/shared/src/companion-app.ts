/**
 * Vibely Mobile (phone app) logic that needs no React Native, so it can be tested here:
 * picking an app update from the GitHub releases, and reading back a saved player session.
 */
import { summarizeReleaseNotes, type ReleaseSummarySection } from './release-notes.js';

/**
 * Release asset name of the phone app, e.g. `Vibely-Listen-0.2.0-arm64.apk`. The app was called
 * Vibely Listen: installed phones look for this file name, so it must stay.
 */
export const LISTEN_APK_PATTERN = /^Vibely-Listen-(\d+\.\d+\.\d+)-arm64\.apk$/;

/** Compares `major.minor.patch` versions: negative when a < b, 0 when equal, positive when a > b. */
export const compareVersions = (a: string, b: string): number => {
  const parts = (version: string) =>
    version.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const left = parts(a);
  const right = parts(b);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

/** The fields Vibely reads from GitHub's `GET /repos/{owner}/{repo}/releases`. */
export interface GithubReleaseAsset {
  readonly name: string;
  readonly browser_download_url: string;
  readonly size: number;
  /** `sha256:<hex>` on current GitHub; may be missing on old assets. */
  readonly digest?: string | null;
}

export interface GithubRelease {
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly html_url: string;
  /** `listen-v0.3.1` for the phone app's own release; the PC release carries the APK too. */
  readonly tag_name?: string;
  /** The release notes in Markdown. */
  readonly body?: string | null;
  readonly assets: readonly GithubReleaseAsset[];
}

export interface ListenAppUpdate {
  readonly version: string;
  readonly fileName: string;
  readonly url: string;
  readonly bytes: number;
  /** Lower-case hex SHA-256 of the APK, when GitHub reports one. */
  readonly sha256: string | null;
  readonly releaseUrl: string;
  /** What changed, in short, from the release notes. */
  readonly summary: readonly ReleaseSummarySection[];
}

/** The newest published phone app newer than `currentVersion`, or null when up to date. */
export const pickListenUpdate = (
  releases: readonly GithubRelease[],
  currentVersion: string,
): ListenAppUpdate | null => {
  let best: ListenAppUpdate | null = null;
  let ownNotes = false;
  for (const release of releases) {
    if (release.draft || release.prerelease) continue;
    for (const asset of release.assets) {
      const version = LISTEN_APK_PATTERN.exec(asset.name)?.[1];
      if (!version || compareVersions(version, currentVersion) <= 0) continue;
      // The same APK is attached to the PC release: the phone app's own notes describe it best.
      const own = release.tag_name?.startsWith('listen-') === true;
      const order = best ? compareVersions(version, best.version) : 1;
      if (order < 0 || (order === 0 && (!own || ownNotes))) continue;
      ownNotes = own;
      const digest = /^sha256:([0-9a-f]{64})$/i.exec(asset.digest ?? '')?.[1];
      best = {
        version,
        fileName: asset.name,
        url: asset.browser_download_url,
        bytes: asset.size,
        sha256: digest ? digest.toLowerCase() : null,
        releaseUrl: release.html_url,
        summary: summarizeReleaseNotes(release.body),
      };
    }
  }
  return best;
};

/** The phone notification for a new version: its points, or a plain line when there are none. */
export const updateNotificationText = (
  update: Pick<ListenAppUpdate, 'version' | 'summary'>,
): { title: string; body: string } => {
  const points = update.summary.flatMap(({ items }) => items);
  const shown = points.slice(0, 2).join(' ');
  return {
    title: `Vibely Mobile ${update.version} is available`,
    body: shown
      ? `${shown}${points.length > 2 ? ` And ${points.length - 2} more.` : ''} Tap to update.`
      : 'Tap to see what is new and update.',
  };
};

export type ListenRepeatMode = 'off' | 'lesson' | 'chapter' | 'week';
const REPEAT_MODES: readonly ListenRepeatMode[] = ['off', 'lesson', 'chapter', 'week'];

/** Where the player was left, saved so a restart continues from the same place. */
export interface SavedPlayerSession {
  readonly queue: readonly string[];
  readonly lessonIndex: number;
  readonly segment: number;
  readonly sentence: number;
  /** Seconds into the recorded chapter, when a recorded week pack was playing. */
  readonly resumeAt?: number;
  readonly include?: Readonly<{ lesson: boolean; solution: boolean; quiz: boolean }>;
  readonly repeat: ListenRepeatMode;
  readonly shuffle: boolean;
  /** The course the chapter numbers belong to; missing before phone app 0.6.0. */
  readonly edition?: number;
}

const wholeNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;

/**
 * Reads a saved session back. Lessons no longer in the course are dropped from the queue;
 * when the lesson that was playing is gone, or the data is damaged, there is nothing to resume.
 */
export const parsePlayerSession = (
  raw: string | null,
  isLesson: (lessonId: string) => boolean,
): SavedPlayerSession | null => {
  if (!raw) return null;
  let data: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    data = parsed as Record<string, unknown>;
  } catch {
    return null;
  }
  const lessonIndex = wholeNumber(data.lessonIndex);
  const segment = wholeNumber(data.segment);
  const sentence = wholeNumber(data.sentence);
  if (!Array.isArray(data.queue) || lessonIndex === null || segment === null || sentence === null)
    return null;
  const queue = data.queue as unknown[];
  const current = queue[lessonIndex];
  if (typeof current !== 'string' || !isLesson(current)) return null;
  const kept = queue.filter((id): id is string => typeof id === 'string' && isLesson(id));
  const resumeAt =
    typeof data.resumeAt === 'number' && Number.isFinite(data.resumeAt) && data.resumeAt >= 0
      ? data.resumeAt
      : undefined;
  const include = data.include as Record<string, unknown> | undefined;
  const validInclude =
    include &&
    typeof include === 'object' &&
    ['lesson', 'solution', 'quiz'].every((key) => typeof include[key] === 'boolean')
      ? (include as unknown as SavedPlayerSession['include'])
      : undefined;
  const edition = wholeNumber(data.edition);
  return {
    queue: kept,
    lessonIndex: kept.indexOf(current),
    segment,
    sentence,
    ...(resumeAt === undefined ? {} : { resumeAt }),
    ...(validInclude ? { include: validInclude } : {}),
    repeat: REPEAT_MODES.includes(data.repeat as ListenRepeatMode)
      ? (data.repeat as ListenRepeatMode)
      : 'off',
    shuffle: data.shuffle === true,
    ...(edition === null ? {} : { edition }),
  };
};

/** Loudness frames per second stored for each recorded chapter (drives the Now Playing bars). */
export const LEVELS_PER_SECOND = 20;
const LEVEL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Loudness range mapped onto 0..1: quieter is silence, louder is full height. */
const QUIET_DB = -55;
const LOUD_DB = -12;

/** Packs loudness (RMS per frame, 0..1 of full scale) as one character per frame. */
export const encodeLevels = (rms: readonly number[]): string =>
  rms
    .map((value) => {
      const db = 20 * Math.log10(Math.max(value, 1e-6));
      const level = Math.min(1, Math.max(0, (db - QUIET_DB) / (LOUD_DB - QUIET_DB)));
      return LEVEL_ALPHABET[Math.round(level * 63)];
    })
    .join('');

/** The loudness at `seconds` into a chapter, 0..1 (0 past either end or for unknown data). */
export const levelAt = (levels: string, seconds: number): number => {
  const index = Math.floor(seconds * LEVELS_PER_SECOND);
  if (index < 0 || index >= levels.length) return 0;
  return Math.max(0, LEVEL_ALPHABET.indexOf(levels[index]!)) / 63;
};
