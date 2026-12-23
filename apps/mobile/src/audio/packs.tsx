import { Directory, File, Paths } from 'expo-file-system';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { course, type CourseSegment } from '../course';

/**
 * Recorded "Michael" week packs. A pack is downloaded once, checked (size and SHA-256 from
 * the manifest), split into one Ogg Opus clip per chapter and then plays offline.
 * Pack format (apps/desktop/scripts/build-companion-audio.mjs):
 *   "VLP1" | uint32 LE header length | header JSON | clip bytes…
 */
export const PACK_MANIFEST_URL =
  'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/listen-audio-v3/manifest.json';

export interface PackManifestEntry {
  readonly week: number;
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly minutes: number;
  readonly chapters: number;
}

interface PackManifest {
  readonly version: number;
  readonly fingerprint: string;
  readonly weeks: readonly PackManifestEntry[];
}

export interface RecordedChapter {
  readonly file: string;
  /** Fingerprint of the words it says (CourseSegment.audio). */
  readonly hash: string;
  readonly seconds: number;
  /** When each spoken sentence starts, in seconds (the first is the step intro on steps). */
  readonly starts: readonly number[];
  /** Loudness, one character per frame (see levelAt); missing in packs made before 0.2.1. */
  readonly levels?: string;
}

interface WeekIndex {
  readonly week: number;
  readonly fingerprint: string;
  /** SHA-256 of the pack it came from, to spot a newer pack on the release. */
  readonly sha256?: string;
  readonly lessons: Record<string, { chapters: Record<string, RecordedChapter> }>;
}

const listenRoot = () => new Directory(Paths.document, 'listen-v3');
/** Recordings of earlier courses: their lessons no longer match, so the app cannot play them. */
const oldListenRoots = () =>
  ['listen', 'listen-v2'].map((name) => new Directory(Paths.document, name));
const weekDirectory = (week: number) =>
  new Directory(listenRoot(), `week-${String(week).padStart(2, '0')}`);

const packUrl = (file: string) => PACK_MANIFEST_URL.replace(/manifest\.json$/, file);

/** Always the current list: packs are replaced in place when a lesson is re-recorded. */
const fetchManifest = async (): Promise<PackManifest> => {
  const response = await fetch(`${PACK_MANIFEST_URL}?t=${Date.now()}`, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as PackManifest;
};

/** Splits a downloaded pack into chapter clips and an index. */
const unpack = async (pack: File, week: number, sha256: string): Promise<WeekIndex> => {
  const bytes = await pack.bytes();
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic !== 'VLP1') throw new Error('This is not a Vibely Mobile pack.');
  const headerLength = new DataView(bytes.buffer, bytes.byteOffset + 4, 4).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLength))) as {
    fingerprint: string;
    lessons: Record<
      string,
      {
        chapters: Record<
          string,
          {
            offset: number;
            length: number;
            seconds: number;
            starts: number[];
            levels?: string;
            hash: string;
          }
        >;
      }
    >;
  };
  const blob = 8 + headerLength;
  const directory = weekDirectory(week);
  if (directory.exists) directory.delete();
  directory.create({ intermediates: true });
  const lessons: WeekIndex['lessons'] = {};
  for (const [lessonId, lesson] of Object.entries(header.lessons)) {
    const chapters: Record<string, RecordedChapter> = {};
    for (const [segmentId, chapter] of Object.entries(lesson.chapters)) {
      const clip = new File(directory, `${chapter.hash}.ogg`);
      if (!clip.exists) {
        clip.create();
        await clip.write(
          bytes.subarray(blob + chapter.offset, blob + chapter.offset + chapter.length),
        );
      }
      chapters[segmentId] = {
        file: clip.uri,
        hash: chapter.hash,
        seconds: chapter.seconds,
        starts: chapter.starts,
        ...(chapter.levels ? { levels: chapter.levels } : {}),
      };
    }
    lessons[lessonId] = { chapters };
  }
  const index: WeekIndex = { week, fingerprint: header.fingerprint, sha256, lessons };
  const indexFile = new File(directory, 'index.json');
  indexFile.create({ overwrite: true });
  await indexFile.write(JSON.stringify(index));
  return index;
};

type DownloadState =
  | { readonly status: 'downloading'; readonly progress: number }
  | { readonly status: 'installing' }
  | { readonly status: 'error'; readonly message: string };

interface PacksValue {
  readonly manifest: PackManifest | null;
  readonly manifestError: string | null;
  readonly installed: ReadonlyMap<number, WeekIndex>;
  /** Downloaded weeks with a newer pack on the release (e.g. one that adds loudness levels). */
  readonly outdated: ReadonlySet<number>;
  readonly downloads: ReadonlyMap<number, DownloadState>;
  refreshManifest(): void;
  download(entry: PackManifestEntry): void;
  remove(week: number): void;
  /** The recording of a chapter, if it is on the phone and still says what the screen shows. */
  recordedChapter(week: number, lessonId: string, segment: CourseSegment): RecordedChapter | null;
}

const PacksContext = createContext<PacksValue | null>(null);

export const PacksProvider = ({ children }: { children: ReactNode }) => {
  const [manifest, setManifest] = useState<PackManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [installed, setInstalled] = useState<ReadonlyMap<number, WeekIndex>>(new Map());
  const [downloads, setDownloads] = useState<ReadonlyMap<number, DownloadState>>(new Map());

  const setDownload = (week: number, state: DownloadState | null) =>
    setDownloads((current) => {
      const next = new Map(current);
      if (state) next.set(week, state);
      else next.delete(week);
      return next;
    });

  // Load the weeks already on the phone.
  useEffect(() => {
    void (async () => {
      try {
        for (const old of oldListenRoots()) if (old.exists) old.delete();
      } catch {
        // Only takes up space; tried again on the next start.
      }
      const root = listenRoot();
      if (!root.exists) return;
      const found = new Map<number, WeekIndex>();
      for (const entry of root.list()) {
        if (!(entry instanceof Directory)) continue;
        const indexFile = new File(entry, 'index.json');
        if (!indexFile.exists) continue;
        try {
          const index = JSON.parse(await indexFile.text()) as WeekIndex;
          if (index.fingerprint === course.fingerprint) found.set(index.week, index);
        } catch {
          // A broken index is ignored; the week shows as not downloaded.
        }
      }
      setInstalled(found);
    })();
  }, []);

  const refreshManifest = useCallback(() => {
    setManifestError(null);
    fetchManifest()
      .then((loaded) => {
        if (loaded.fingerprint !== course.fingerprint) {
          setManifestError(
            'The recorded packs are for a different course version. Update the app.',
          );
        }
        setManifest(loaded);
      })
      .catch(() =>
        setManifestError(
          'Recorded packs are not available right now. The phone voice still works offline.',
        ),
      );
  }, []);

  useEffect(() => refreshManifest(), [refreshManifest]);

  const download = useCallback((listed: PackManifestEntry) => {
    void (async () => {
      setDownload(listed.week, { status: 'downloading', progress: 0 });
      let entry = listed;
      const target = new File(Paths.cache, listed.file);
      try {
        // Check against the latest list, not the one loaded when the app opened.
        const latest = await fetchManifest();
        setManifest(latest);
        entry = latest.weeks.find((item) => item.week === listed.week) ?? listed;
        if (target.exists) target.delete();
        let shown = 0;
        const task = File.createDownloadTask(packUrl(entry.file), target, {
          onProgress: ({ bytesWritten, totalBytes }) => {
            // Redraw once per percent, not for every piece that arrives.
            const progress =
              totalBytes > 0 ? Math.floor((bytesWritten / totalBytes) * 100) / 100 : 0;
            if (progress === shown) return;
            shown = progress;
            setDownload(entry.week, { status: 'downloading', progress });
          },
        });
        const file = await task.downloadAsync();
        if (!file) throw new Error('The download was cancelled.');
        setDownload(entry.week, { status: 'installing' });
        if (file.size !== entry.bytes || (await file.digest('SHA-256')) !== entry.sha256) {
          throw new Error('The download did not match the expected file. Try again.');
        }
        const index = await unpack(file, entry.week, entry.sha256);
        file.delete();
        setInstalled((current) => new Map(current).set(entry.week, index));
        setDownload(entry.week, null);
      } catch (error) {
        if (target.exists) target.delete();
        setDownload(entry.week, {
          status: 'error',
          message: error instanceof Error ? error.message : 'The download failed.',
        });
      }
    })();
  }, []);

  const remove = useCallback((week: number) => {
    const directory = weekDirectory(week);
    if (directory.exists) directory.delete();
    setInstalled((current) => {
      const next = new Map(current);
      next.delete(week);
      return next;
    });
  }, []);

  const recordedChapter = useCallback(
    (week: number, lessonId: string, segment: CourseSegment) => {
      const chapter = installed.get(week)?.lessons[lessonId]?.chapters[segment.id];
      return chapter?.hash === segment.audio ? chapter : null;
    },
    [installed],
  );

  const outdated = useMemo(() => {
    const weeks = new Set<number>();
    for (const [week, index] of installed) {
      const entry = manifest?.weeks.find((item) => item.week === week);
      if (entry && index.sha256 !== entry.sha256) weeks.add(week);
    }
    return weeks;
  }, [installed, manifest]);

  const value = useMemo(
    () => ({
      manifest,
      manifestError,
      installed,
      outdated,
      downloads,
      refreshManifest,
      download,
      remove,
      recordedChapter,
    }),
    [
      manifest,
      manifestError,
      installed,
      outdated,
      downloads,
      refreshManifest,
      download,
      remove,
      recordedChapter,
    ],
  );
  return <PacksContext.Provider value={value}>{children}</PacksContext.Provider>;
};

export const usePacks = (): PacksValue => {
  const value = useContext(PacksContext);
  if (!value) throw new Error('usePacks must be used inside PacksProvider.');
  return value;
};
