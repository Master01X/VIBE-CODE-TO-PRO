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
  },
) => {
  const fetcher = options?.fetch ?? vi.fn(async () => response);
  const openExternal = options?.openExternal ?? vi.fn(async () => undefined);
  const handlers = createUpdateCheckIpcHandlers({
    expectedRendererUrl: rendererUrl,
    currentVersion: '1.0.0',
    fetch: fetcher,
    openExternal,
  });
  return { handlers, fetcher, openExternal };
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
