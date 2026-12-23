import { describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import {
  compareSemver,
  createUpdateCheckIpcHandlers,
  isAllowedUpdateUrl,
  UPDATE_RELEASES_API_URL,
  UPDATE_REQUEST_TIMEOUT_MS,
} from '../main/update-check.js';

const rendererUrl = 'file:///app/index.html';
const authorizedEvent = { senderFrame: { url: rendererUrl } };
const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} };

const makeRelease = (overrides: Record<string, unknown> = {}) => ({
  tag_name: 'v1.1.0',
  name: 'Vibely 1.1',
  published_at: '2026-11-30T12:00:00Z',
  html_url: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/tag/v1.1.0',
  prerelease: false,
  assets: [
    {
      name: 'Vibely-Setup-1.1.0-x64.exe',
      browser_download_url:
        'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/v1.1.0/Vibely-Setup-1.1.0-x64.exe',
    },
  ],
  ...overrides,
});

const makeResponse = (status: number, body?: unknown): Response =>
  ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  }) as Response;

const createHarness = (
  response: Response,
  options?: {
    readonly fetch?: typeof fetch;
    readonly openExternal?: (url: string) => Promise<void>;
    readonly installerPath?: string | null;
  },
) => {
  const fetcher = options?.fetch ?? vi.fn(async () => response);
  const openExternal = options?.openExternal ?? vi.fn(async () => undefined);
  const downloader = {
    status: {
      state: 'ready' as const,
      version: '1.1.0',
      downloadedBytes: 5,
      totalBytes: 5,
      error: null,
    },
    start: vi.fn(async () => undefined),
    clear: vi.fn(async () => undefined),
    verifiedInstaller: vi.fn(async () => options?.installerPath ?? null),
  };
  const install = vi.fn();
  const handlers = createUpdateCheckIpcHandlers({
    expectedRendererUrl: rendererUrl,
    currentVersion: '1.0.0',
    fetch: fetcher,
    openExternal,
    downloader,
    install,
  });
  return { handlers, fetcher, openExternal, downloader, install };
};

describe('update release checking', () => {
  it('compares semantic versions including v prefixes and prerelease identifiers', () => {
    expect(compareSemver('v1.2.3', '1.2.3')).toBe(0);
    expect(compareSemver('1.2.4', '1.2.3')).toBe(1);
    expect(compareSemver('1.2.3', '1.2.4')).toBe(-1);
    expect(compareSemver('1.2.3-rc.2', '1.2.3-rc.10')).toBe(-1);
    expect(compareSemver('1.2.3', '1.2.3-rc.10')).toBe(1);
    expect(() => compareSemver('1.02.3', '1.2.3')).toThrow('Invalid semantic version.');
  });

  it('checks GitHub with fixed headers and a bounded request timeout', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => makeResponse(200, makeRelease()));
    const { handlers } = createHarness(makeResponse(200, makeRelease()), { fetch: fetcher });

    await handlers.check(authorizedEvent, request);

    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      UPDATE_RELEASES_API_URL,
      expect.objectContaining({
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Vibely-update-check',
        },
        signal: expect.any(AbortSignal),
      }),
    );
    const init = fetcher.mock.calls[0]?.[1];
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(UPDATE_REQUEST_TIMEOUT_MS).toBe(10_000);
  });

  it('returns update, same-version, and older-release states from parsed release data', async () => {
    const newer = createHarness(makeResponse(200, makeRelease()));
    const result = await newer.handlers.check(authorizedEvent, request);
    expect(result.payload).toMatchObject({
      status: 'update_available',
      currentVersion: '1.0.0',
      latestVersion: '1.1.0',
      releaseName: 'Vibely 1.1',
      publishedAt: '2026-11-30T12:00:00Z',
      downloadUrl: makeRelease().assets[0]?.browser_download_url,
      summary: [],
    });

    const withNotes = createHarness(
      makeResponse(200, makeRelease({ body: '### Fixed\n- **Saving** works again. More.' })),
    );
    expect((await withNotes.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      summary: [{ title: 'Fixed', items: ['Saving works again.'] }],
    });

    const same = createHarness(makeResponse(200, makeRelease({ tag_name: '1.0.0' })));
    expect((await same.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'up_to_date',
      latestVersion: '1.0.0',
    });

    const older = createHarness(makeResponse(200, makeRelease({ tag_name: 'v0.9.9' })));
    expect((await older.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'up_to_date',
      latestVersion: '0.9.9',
    });
  });

  it('ignores prereleases and falls back to the release page when the installer asset is absent', async () => {
    const prerelease = createHarness(makeResponse(200, makeRelease({ prerelease: true })));
    expect((await prerelease.handlers.check(authorizedEvent, request)).payload.status).toBe(
      'no_release',
    );

    const withoutInstaller = createHarness(makeResponse(200, makeRelease({ assets: [] })));
    expect((await withoutInstaller.handlers.check(authorizedEvent, request)).payload).toMatchObject(
      {
        status: 'update_available',
        downloadUrl: makeRelease().html_url,
      },
    );
  });

  it('reports no release, rate limits, offline errors, and malformed release data safely', async () => {
    const missing = createHarness(makeResponse(404));
    expect((await missing.handlers.check(authorizedEvent, request)).payload.status).toBe(
      'no_release',
    );

    const limited = createHarness(makeResponse(403));
    expect((await limited.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'could_not_check',
      reason: 'rate_limited',
    });

    const offline = createHarness(makeResponse(200), {
      fetch: vi.fn(async () => {
        throw new Error('network details are not exposed');
      }),
    });
    expect((await offline.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'could_not_check',
      reason: 'offline',
    });

    const malformed = createHarness(makeResponse(200, { tag_name: 'latest' }));
    expect((await malformed.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'could_not_check',
      reason: 'invalid_response',
    });

    const invalidVersion = createHarness(makeResponse(200, makeRelease({ tag_name: 'latest' })));
    expect((await invalidVersion.handlers.check(authorizedEvent, request)).payload).toMatchObject({
      status: 'could_not_check',
      reason: 'invalid_response',
    });
  });
});

describe('background update', () => {
  const sha256 = 'a'.repeat(64);
  const asset = {
    ...makeRelease().assets[0]!,
    size: 5,
    digest: `sha256:${sha256}`,
  };

  it('starts the download of a newer version with the size and hash GitHub gives', async () => {
    const { handlers, downloader } = createHarness(
      makeResponse(200, makeRelease({ assets: [asset] })),
    );
    await handlers.checkInBackground();
    expect(downloader.start).toHaveBeenCalledExactlyOnceWith({
      version: '1.1.0',
      url: asset.browser_download_url,
      size: 5,
      sha256,
    });
    expect(downloader.clear).not.toHaveBeenCalled();
  });

  it.each([
    ['no hash', { digest: null }],
    ['another kind of hash', { digest: 'md5:abc' }],
    ['no size', { size: undefined }],
    ['an address outside the repository', { browser_download_url: 'https://example.com/a.exe' }],
    ['a name for another version', { name: 'Vibely-Setup-9.9.9-x64.exe' }],
  ])('downloads nothing when the release has %s', async (_, change) => {
    const { handlers, downloader } = createHarness(
      makeResponse(200, makeRelease({ assets: [{ ...asset, ...change }] })),
    );
    expect((await handlers.check(authorizedEvent, request)).payload.status).toBe(
      'update_available',
    );
    expect(downloader.start).not.toHaveBeenCalled();
  });

  it('clears old installers once the app is up to date', async () => {
    const { handlers, downloader } = createHarness(
      makeResponse(200, makeRelease({ tag_name: 'v1.0.0', assets: [asset] })),
    );
    await handlers.check(authorizedEvent, request);
    expect(downloader.clear).toHaveBeenCalledOnce();
    expect(downloader.start).not.toHaveBeenCalled();
  });

  it('remembers what a version found in the background brings, until it is no longer newer', async () => {
    const newer = makeResponse(200, makeRelease({ body: '### New\n\n- A test for each week.' }));
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(newer);
    const { handlers } = createHarness(newer, { fetch: fetcher });
    const release = () => handlers.status(authorizedEvent, request).payload.release;
    expect(release()).toBeNull();

    await handlers.checkInBackground();
    expect(release()).toMatchObject({
      latestVersion: '1.1.0',
      summary: [{ title: 'New', items: ['A test for each week.'] }],
    });

    fetcher.mockRejectedValueOnce(new Error('offline'));
    await handlers.checkInBackground();
    expect(release()?.latestVersion).toBe('1.1.0');

    fetcher.mockResolvedValueOnce(makeResponse(200, makeRelease({ tag_name: 'v1.0.0' })));
    await handlers.checkInBackground();
    expect(release()).toBeNull();
  });

  it('installs only a verified file, and only for the app’s own window', async () => {
    const good = createHarness(makeResponse(404), { installerPath: 'C:/updates/setup.exe' });
    expect(good.handlers.status(authorizedEvent, request).payload.state).toBe('ready');
    expect((await good.handlers.install(authorizedEvent, request)).payload.started).toBe(true);
    expect(good.install).toHaveBeenCalledExactlyOnceWith('C:/updates/setup.exe');

    const bad = createHarness(makeResponse(404));
    expect((await bad.handlers.install(authorizedEvent, request)).payload.started).toBe(false);
    expect(bad.install).not.toHaveBeenCalled();

    const stranger = { senderFrame: { url: 'https://untrusted.invalid' } };
    await expect(good.handlers.install(stranger, request)).rejects.toThrow('Unauthorized');
    expect(() => good.handlers.status(stranger, request)).toThrow('Unauthorized');
    expect(good.install).toHaveBeenCalledOnce();
  });
});

describe('update URL allow-list', () => {
  it.each([
    'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/tag/v1.1.0',
    'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases/download/v1.1.0/Vibely-Setup-1.1.0-x64.exe',
  ])('allows repository release URL %s', (url) => {
    expect(isAllowedUpdateUrl(url)).toBe(true);
  });

  it.each([
    'http://github.com/Master01X/VIBE-CODE-TO-PRO/releases',
    'https://github.com.evil.example/Master01X/VIBE-CODE-TO-PRO/releases',
    'https://github.com/Master01X/VIBE-CODE-TO-PRO-evil/releases',
    'https://user@github.com/Master01X/VIBE-CODE-TO-PRO/releases',
    'https://objects.githubusercontent.com/download.exe',
  ])('rejects disallowed update URL %s', (url) => {
    expect(isAllowedUpdateUrl(url)).toBe(false);
  });

  it('opens only allow-listed URLs from a trusted renderer', async () => {
    const { handlers, openExternal } = createHarness(makeResponse(404));
    const url = makeRelease().html_url;

    await handlers.openUrl(authorizedEvent, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { url },
    });
    expect(openExternal).toHaveBeenCalledExactlyOnceWith(url);

    await expect(
      handlers.openUrl(authorizedEvent, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { url: 'https://example.com' },
      }),
    ).rejects.toThrow('The update URL is not allowed.');
    await expect(
      handlers.check({ senderFrame: { url: 'https://untrusted.invalid' } }, request),
    ).rejects.toThrow('Unauthorized IPC sender.');
    expect(openExternal).toHaveBeenCalledOnce();
  });
});
