import { createHash } from 'node:crypto';
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { LessonAudioStatus } from '@learn-to-vibe-code/shared';

/**
 * The lesson voice (Kokoro-82M v1.0, full-precision ONNX, Apache-2.0) is downloaded once on
 * request. The fp16 build is not used: it returns NaN (silent) audio for some sentences.
 * Files come from one pinned Hugging Face revision and are checked against fixed sizes and
 * SHA-256 hashes, so a changed or tampered file is never used.
 */
export const LESSON_VOICE_REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX';
export const LESSON_VOICE_REVISION = '1939ad2a8e416c0acfeecc08a694d14ef25f2231';
export const LESSON_VOICE_ID = 'am_michael';
/** transformers.js resolves model id `kokoro` to `<root>/kokoro/`. */
export const LESSON_VOICE_MODEL_ID = 'kokoro';

export const LESSON_VOICE_FILES = [
  {
    path: 'config.json',
    size: 44,
    sha256: 'df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f',
  },
  {
    path: 'tokenizer.json',
    size: 3_497,
    sha256: '77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34',
  },
  {
    path: 'tokenizer_config.json',
    size: 113,
    sha256: 'be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20',
  },
  {
    path: 'onnx/model.onnx',
    size: 325_532_232,
    sha256: '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb',
  },
] as const;

export interface LocalModel {
  /** Folder name, which is also the model id transformers.js loads. */
  readonly id: string;
  readonly repo: string;
  readonly revision: string;
  readonly files: readonly LessonVoiceFile[];
}

export const LESSON_VOICE_MODEL: LocalModel = {
  id: LESSON_VOICE_MODEL_ID,
  repo: LESSON_VOICE_REPO,
  revision: LESSON_VOICE_REVISION,
  files: LESSON_VOICE_FILES,
};

const VERIFIED_MARKER = 'verified.json';
const DOWNLOAD_TIMEOUT_MS = 30 * 60 * 1000;

export const modelFileUrl = ({ repo, revision }: LocalModel, path: string): string =>
  `https://huggingface.co/${repo}/resolve/${revision}/${path}`;

export const lessonVoiceFileUrl = (path: string): string => modelFileUrl(LESSON_VOICE_MODEL, path);

type LessonAudioError = NonNullable<LessonAudioStatus['error']>;

class LessonVoiceDownloadError extends Error {
  constructor(readonly code: LessonAudioError) {
    super(code);
  }
}

export interface LessonVoiceStoreOptions {
  /** Folder that will hold the model's own folder once installed. */
  readonly rootDirectory: string;
  readonly fetch: typeof fetch;
  /** Which model this store keeps. The lesson voice unless given. */
  readonly model?: LocalModel;
  /** Overridable for tests; the app always uses the pinned list. */
  readonly files?: readonly LessonVoiceFile[];
}

export interface LessonVoiceFile {
  readonly path: string;
  readonly size: number;
  readonly sha256: string;
}

export class LessonVoiceStore {
  private downloading: { controller: AbortController; downloadedBytes: number } | null = null;
  private lastError: LessonAudioError | null = null;
  private installed: boolean | null = null;

  constructor(private readonly options: LessonVoiceStoreOptions) {}

  private get files(): readonly LessonVoiceFile[] {
    return this.options.files ?? this.model.files;
  }

  private get model(): LocalModel {
    return this.options.model ?? LESSON_VOICE_MODEL;
  }

  private get totalBytes(): number {
    return this.files.reduce((sum, file) => sum + file.size, 0);
  }

  /** `<root>`: the path transformers.js uses as its local model folder. */
  get modelRoot(): string {
    return this.options.rootDirectory;
  }

  private get modelDirectory(): string {
    return join(this.options.rootDirectory, this.model.id);
  }

  private get partialDirectory(): string {
    return join(this.options.rootDirectory, `${this.model.id}.partial`);
  }

  /** Installed means every file is present at its pinned size and the hash check passed. */
  async isInstalled(): Promise<boolean> {
    if (this.installed !== null) return this.installed;
    try {
      const marker = JSON.parse(
        await readFile(join(this.modelDirectory, VERIFIED_MARKER), 'utf8'),
      ) as { revision?: unknown };
      if (marker.revision !== this.model.revision) return (this.installed = false);
      for (const file of this.files) {
        if ((await stat(join(this.modelDirectory, file.path))).size !== file.size) {
          return (this.installed = false);
        }
      }
      return (this.installed = true);
    } catch {
      return (this.installed = false);
    }
  }

  async status(): Promise<LessonAudioStatus> {
    if (this.downloading) {
      return {
        state: 'downloading',
        downloadedBytes: this.downloading.downloadedBytes,
        totalBytes: this.totalBytes,
        error: null,
      };
    }
    if (await this.isInstalled()) {
      return {
        state: 'ready',
        downloadedBytes: this.totalBytes,
        totalBytes: this.totalBytes,
        error: null,
      };
    }
    return {
      state: this.lastError ? 'error' : 'not_installed',
      downloadedBytes: 0,
      totalBytes: this.totalBytes,
      error: this.lastError,
    };
  }

  /** Starts the download in the background; progress is read through `status()`. */
  async startDownload(): Promise<LessonAudioStatus> {
    if (!this.downloading && !(await this.isInstalled())) {
      const controller = new AbortController();
      this.downloading = { controller, downloadedBytes: 0 };
      this.lastError = null;
      void this.download(controller)
        .then(
          () => {
            this.installed = true;
          },
          (error: unknown) => {
            if (!controller.signal.aborted) {
              this.lastError =
                error instanceof LessonVoiceDownloadError ? error.code : 'download_failed';
            }
          },
        )
        .finally(() => {
          this.downloading = null;
        });
    }
    return this.status();
  }

  cancelDownload(): void {
    this.downloading?.controller.abort();
  }

  async remove(): Promise<void> {
    this.cancelDownload();
    this.installed = false;
    this.lastError = null;
    await rm(this.modelDirectory, { recursive: true, force: true });
    await rm(this.partialDirectory, { recursive: true, force: true });
  }

  private async download(controller: AbortController): Promise<void> {
    const timeout = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
      await rm(this.partialDirectory, { recursive: true, force: true });
      for (const file of this.files) {
        await this.downloadFile(file, controller.signal);
      }
      await writeFile(
        join(this.partialDirectory, VERIFIED_MARKER),
        JSON.stringify({ revision: this.model.revision }),
      );
      await rm(this.modelDirectory, { recursive: true, force: true });
      await rename(this.partialDirectory, this.modelDirectory);
    } catch (error) {
      await rm(this.partialDirectory, { recursive: true, force: true }).catch(() => undefined);
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  private async downloadFile(file: LessonVoiceFile, signal: AbortSignal): Promise<void> {
    let response: Response;
    try {
      response = await this.options.fetch(modelFileUrl(this.model, file.path), { signal });
    } catch {
      throw new LessonVoiceDownloadError('offline');
    }
    if (!response.ok || !response.body) throw new LessonVoiceDownloadError('download_failed');

    const target = join(this.partialDirectory, file.path);
    if (signal.aborted) throw new LessonVoiceDownloadError('download_failed');
    const hash = createHash('sha256');
    let written = 0;
    const toDiskError = (): never => {
      throw new LessonVoiceDownloadError('disk_error');
    };
    await mkdir(dirname(target), { recursive: true }).catch(toDiskError);
    const handle = await open(target, 'w').catch(toDiskError);
    try {
      const reader = (response.body as ReadableStream<Uint8Array>).getReader();
      for (;;) {
        let next: Awaited<ReturnType<typeof reader.read>>;
        try {
          next = await reader.read();
        } catch {
          throw new LessonVoiceDownloadError('download_failed');
        }
        if (next.done) break;
        const chunk = next.value;
        written += chunk.byteLength;
        if (written > file.size) throw new LessonVoiceDownloadError('checksum_mismatch');
        hash.update(chunk);
        await handle.write(chunk).catch(toDiskError);
        if (this.downloading) this.downloading.downloadedBytes += chunk.byteLength;
      }
    } finally {
      await handle.close();
    }
    if (written !== file.size || hash.digest('hex') !== file.sha256) {
      throw new LessonVoiceDownloadError('checksum_mismatch');
    }
  }
}
