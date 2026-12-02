import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON_VOICE_FILES,
  LESSON_VOICE_REVISION,
  LessonVoiceStore,
  lessonVoiceFileUrl,
} from '../main/lesson-voice-store.js';

const directories: string[] = [];
afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  );
});

const content: Record<string, string> = {
  'config.json': '{"a":1}',
  'onnx/model.onnx': 'model-bytes-here',
};
const files = Object.entries(content).map(([path, text]) => ({
  path,
  size: Buffer.byteLength(text),
  sha256: createHash('sha256').update(text).digest('hex'),
}));

const respond = (text: string): Response =>
  new Response(new Blob([text]).stream(), { status: 200 });

const createStore = async (fetcher: typeof fetch) => {
  const root = await mkdtemp(join(tmpdir(), 'vibely-voice-'));
  directories.push(root);
  return { root, store: new LessonVoiceStore({ rootDirectory: root, fetch: fetcher, files }) };
};

const waitForIdle = async (store: LessonVoiceStore) => {
  await vi.waitFor(async () => expect((await store.status()).state).not.toBe('downloading'));
  return store.status();
};

describe('LessonVoiceStore', () => {
  it('pins every app download to one Hugging Face revision with SHA-256 hashes', () => {
    for (const file of LESSON_VOICE_FILES) {
      expect(lessonVoiceFileUrl(file.path)).toBe(
        `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/${LESSON_VOICE_REVISION}/${file.path}`,
      );
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('downloads, verifies and installs the voice', async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      const path = String(url).split(`${LESSON_VOICE_REVISION}/`)[1] ?? '';
      return respond(content[path] ?? '');
    }) as unknown as typeof fetch;
    const { root, store } = await createStore(fetcher);

    expect((await store.status()).state).toBe('not_installed');
    expect((await store.startDownload()).state).toBe('downloading');
    const status = await waitForIdle(store);

    expect(status).toMatchObject({ state: 'ready', error: null });
    expect(status.downloadedBytes).toBe(status.totalBytes);
    expect(await readFile(join(root, 'kokoro', 'onnx', 'model.onnx'), 'utf8')).toBe(
      'model-bytes-here',
    );
    expect(await store.isInstalled()).toBe(true);
  });

  it('discards a download whose hash does not match', async () => {
    const fetcher = vi.fn(async () => respond('tampered')) as unknown as typeof fetch;
    const { store } = await createStore(fetcher);

    await store.startDownload();
    const status = await waitForIdle(store);

    expect(status).toMatchObject({ state: 'error', error: 'checksum_mismatch' });
    expect(await store.isInstalled()).toBe(false);
  });

  it('reports offline when the server cannot be reached, and can be removed', async () => {
    const fetcher = vi.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const { store } = await createStore(fetcher);

    await store.startDownload();
    expect(await waitForIdle(store)).toMatchObject({ state: 'error', error: 'offline' });

    await store.remove();
    expect((await store.status()).state).toBe('not_installed');
  });
});
