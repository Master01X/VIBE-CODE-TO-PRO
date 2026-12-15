import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateDownloader, type UpdateInstaller } from '../main/update-download.js';

const content = Buffer.from('the new version of Vibely');
const installer: UpdateInstaller = {
  version: '1.1.0',
  url: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/v1.1.0/Vibely-Setup-1.1.0-x64.exe',
  size: content.byteLength,
  sha256: createHash('sha256').update(content).digest('hex'),
};
const fileName = 'Vibely-Setup-1.1.0-x64.exe';

let directory: string;
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'vibely-update-'));
});
afterEach(() => rm(directory, { recursive: true, force: true }));

const serving = (body: Buffer, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(new Uint8Array(body), { status }));
const create = (fetcher: typeof fetch, stallTimeoutMs?: number) =>
  new UpdateDownloader({
    directory,
    fetch: fetcher,
    ...(stallTimeoutMs === undefined ? {} : { stallTimeoutMs }),
  });

describe('background update download', () => {
  it('downloads once, verifies the file and reports it ready', async () => {
    const fetcher = serving(content);
    const downloader = create(fetcher);
    expect(downloader.status.state).toBe('idle');
    expect(await downloader.verifiedInstaller()).toBeNull();

    const first = downloader.start(installer);
    expect(downloader.status).toMatchObject({ state: 'downloading', version: '1.1.0' });
    await Promise.all([first, downloader.start(installer)]);
    await downloader.start(installer);

    expect(fetcher).toHaveBeenCalledOnce();
    expect(downloader.status).toEqual({
      state: 'ready',
      version: '1.1.0',
      downloadedBytes: content.byteLength,
      totalBytes: content.byteLength,
      error: null,
    });
    expect(await downloader.verifiedInstaller()).toBe(join(directory, fileName));
    expect(await readFile(join(directory, fileName))).toEqual(content);
  });

  it.each([
    ['changed', Buffer.from('the old version of Vibely')],
    ['too long', Buffer.concat([content, content])],
    ['too short', content.subarray(4)],
  ])('refuses a download that is %s, and keeps nothing', async (_, body) => {
    const downloader = create(serving(body));
    await downloader.start(installer);
    expect(downloader.status).toMatchObject({ state: 'error', error: 'checksum_mismatch' });
    expect(await readdir(directory)).toEqual([]);
    expect(await downloader.verifiedInstaller()).toBeNull();
  });

  it('does not start an installer that was changed after the download', async () => {
    const downloader = create(serving(content));
    await downloader.start(installer);
    await writeFile(join(directory, fileName), 'the old version of Vibely');
    expect(await downloader.verifiedInstaller()).toBeNull();
    expect(downloader.status.error).toBe('checksum_mismatch');
  });

  it('uses the finished file of an earlier session, and removes other leftovers', async () => {
    await writeFile(join(directory, fileName), content);
    await writeFile(join(directory, 'Vibely-Setup-1.0.5-x64.exe'), 'old');
    await writeFile(join(directory, `${fileName}.partial`), 'half');
    const fetcher = serving(content);
    const downloader = create(fetcher);
    await downloader.start(installer);
    expect(downloader.status.state).toBe('ready');
    expect(fetcher).not.toHaveBeenCalled();
    expect(await readdir(directory)).toEqual([fileName]);
  });

  it('says why it failed, and can try again', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('private network detail'))
      .mockResolvedValueOnce(new Response('gone', { status: 500 }))
      .mockResolvedValueOnce(new Response(content));
    const downloader = create(fetcher);
    await downloader.start(installer);
    expect(downloader.status.error).toBe('offline');
    await downloader.start(installer);
    expect(downloader.status.error).toBe('download_failed');
    await downloader.start(installer);
    expect(downloader.status).toMatchObject({ state: 'ready', error: null });
  });

  it('gives up on a connection that went quiet', async () => {
    const fetcher = vi.fn<typeof fetch>(
      async (_, init) =>
        new Response(
          new ReadableStream({
            start(stream) {
              stream.enqueue(new Uint8Array(content.subarray(0, 4)));
              init?.signal?.addEventListener('abort', () => stream.error(new Error('aborted')));
            },
          }),
        ),
    );
    const downloader = create(fetcher, 30);
    await downloader.start(installer);
    expect(downloader.status).toMatchObject({ state: 'error', error: 'offline' });
    expect(await readdir(directory)).toEqual([]);
  });

  it('never builds a path from a strange version', async () => {
    const fetcher = serving(content);
    const downloader = create(fetcher);
    await downloader.start({ ...installer, version: '../../evil' });
    expect(downloader.status.error).toBe('download_failed');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('clears an installer that is no longer needed', async () => {
    const downloader = create(serving(content));
    await downloader.start(installer);
    await downloader.clear();
    expect(downloader.status.state).toBe('idle');
    await expect(readdir(directory)).rejects.toThrow();
  });
});
