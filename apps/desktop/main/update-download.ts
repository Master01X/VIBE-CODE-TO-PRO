import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { UpdateDownloadStatus } from '@learn-to-vibe-code/shared';

/** No data for this long means the connection is gone. A slow one may take as long as it needs. */
export const UPDATE_STALL_TIMEOUT_MS = 60_000;
const FILE_NAME = /^Vibely-Setup-\d+\.\d+\.\d+-x64\.exe$/;

export interface UpdateInstaller {
  readonly version: string;
  readonly url: string;
  readonly size: number;
  /** From the GitHub release, never from the download itself. */
  readonly sha256: string;
}

type DownloadError = NonNullable<UpdateDownloadStatus['error']>;

class UpdateDownloadError extends Error {
  constructor(readonly code: DownloadError) {
    super(code);
  }
}

const fail = (code: DownloadError) => (): never => {
  throw new UpdateDownloadError(code);
};

const IDLE: UpdateDownloadStatus = {
  state: 'idle',
  version: null,
  downloadedBytes: 0,
  totalBytes: 0,
  error: null,
};

const hashFile = async (path: string): Promise<string> => {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
};

/**
 * Downloads a new version while the learner keeps working. The installer counts as ready only
 * when its size and SHA-256 match the release, and it is checked again before it is started.
 */
export class UpdateDownloader {
  private current: UpdateDownloadStatus = IDLE;
  private installer: UpdateInstaller | null = null;
  private running: Promise<void> | null = null;

  constructor(
    private readonly options: {
      readonly directory: string;
      readonly fetch: typeof fetch;
      readonly stallTimeoutMs?: number;
    },
  ) {}

  get status(): UpdateDownloadStatus {
    return this.current;
  }

  /** Resolves when the download has ended, well or badly. */
  start(installer: UpdateInstaller): Promise<void> {
    if (this.running) return this.running;
    if (this.current.state === 'ready' && this.current.version === installer.version)
      return Promise.resolve();
    this.installer = installer;
    this.set('downloading', 0);
    this.running = this.download(installer)
      .then(
        () => this.set('ready', installer.size),
        (error: unknown) =>
          this.set('error', 0, error instanceof UpdateDownloadError ? error.code : 'disk_error'),
      )
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  /** The installer's path if it is still the file that was verified, otherwise null. */
  async verifiedInstaller(): Promise<string | null> {
    if (this.current.state !== 'ready' || !this.installer) return null;
    const path = this.pathOf(this.installer);
    if (await this.isVerified(path, this.installer)) return path;
    this.set('error', 0, 'checksum_mismatch');
    return null;
  }

  /** Nothing newer is out, so an installer from an earlier update is only taking up space. */
  async clear(): Promise<void> {
    if (this.running) return;
    this.installer = null;
    this.current = IDLE;
    await rm(this.options.directory, { recursive: true, force: true }).catch(() => undefined);
  }

  private set(
    state: UpdateDownloadStatus['state'],
    downloadedBytes: number,
    error: DownloadError | null = null,
  ): void {
    this.current = {
      state,
      version: this.installer?.version ?? null,
      downloadedBytes,
      totalBytes: this.installer?.size ?? 0,
      error,
    };
  }

  private pathOf(installer: UpdateInstaller): string {
    const name = `Vibely-Setup-${installer.version}-x64.exe`;
    if (!FILE_NAME.test(name)) throw new UpdateDownloadError('download_failed');
    return join(this.options.directory, name);
  }

  private async isVerified(path: string, { size, sha256 }: UpdateInstaller): Promise<boolean> {
    try {
      return (await stat(path)).size === size && (await hashFile(path)) === sha256;
    } catch {
      return false;
    }
  }

  private async download(installer: UpdateInstaller): Promise<void> {
    const target = this.pathOf(installer);
    const partial = `${target}.partial`;
    await mkdir(this.options.directory, { recursive: true });
    // Only this version is kept: an older installer or half a download is never used again.
    for (const name of await readdir(this.options.directory)) {
      const path = join(this.options.directory, name);
      if (path !== target) await rm(path, { recursive: true, force: true });
    }
    if (await this.isVerified(target, installer)) return;
    await rm(target, { force: true });
    try {
      await this.fetchTo(partial, installer);
      await rename(partial, target);
    } catch (error) {
      await rm(partial, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  private async fetchTo(path: string, { url, size, sha256 }: UpdateInstaller): Promise<void> {
    const controller = new AbortController();
    const abort = (): void => controller.abort();
    const stallMs = this.options.stallTimeoutMs ?? UPDATE_STALL_TIMEOUT_MS;
    let stall = setTimeout(abort, stallMs);
    try {
      const response = await this.options
        .fetch(url, { signal: controller.signal })
        .catch(fail('offline'));
      if (!response.ok || !response.body) throw new UpdateDownloadError('download_failed');
      const reader = (response.body as ReadableStream<Uint8Array>).getReader();
      const hash = createHash('sha256');
      let written = 0;
      const handle = await open(path, 'w');
      try {
        for (;;) {
          const { done, value } = await reader.read().catch(fail('offline'));
          if (done) break;
          clearTimeout(stall);
          stall = setTimeout(abort, stallMs);
          written += value.byteLength;
          if (written > size) {
            abort();
            throw new UpdateDownloadError('checksum_mismatch');
          }
          hash.update(value);
          await handle.writeFile(value);
          this.set('downloading', written);
        }
      } finally {
        await handle.close();
      }
      if (written !== size || hash.digest('hex') !== sha256)
        throw new UpdateDownloadError('checksum_mismatch');
    } finally {
      clearTimeout(stall);
    }
  }
}
