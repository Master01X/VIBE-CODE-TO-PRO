import {
  GitHubLatestReleaseSchema,
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type GitHubLatestRelease,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';
import { isTrustedRendererUrl } from './security.js';

export const UPDATE_RELEASES_API_URL =
  'https://api.github.com/repos/Master01X/VIBE-CODE-TO-PRO/releases/latest';
export const UPDATE_RELEASES_PAGE_URL = 'https://github.com/Master01X/VIBE-CODE-TO-PRO/';
export const UPDATE_REQUEST_TIMEOUT_MS = 10_000;

const VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

interface ParsedVersion {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly string[];
}

const parseVersion = (version: string): ParsedVersion => {
  const normalized = version.startsWith('v') ? version.slice(1) : version;
  const match = VERSION_PATTERN.exec(normalized);
  if (!match) throw new Error('Invalid semantic version.');
  const prerelease = match[4]?.split('.') ?? [];
  if (prerelease.some((part) => /^\d+$/.test(part) && part.length > 1 && part.startsWith('0'))) {
    throw new Error('Invalid semantic version.');
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease,
  };
};

const compareIdentifiers = (left: string, right: string): number => {
  const leftNumeric = /^\d+$/.test(left);
  const rightNumeric = /^\d+$/.test(right);
  if (leftNumeric && rightNumeric) {
    const leftNumber = Number(left);
    const rightNumber = Number(right);
    return leftNumber === rightNumber ? 0 : leftNumber < rightNumber ? -1 : 1;
  }
  if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1;
  return left === right ? 0 : left < right ? -1 : 1;
};

export const compareSemver = (leftVersion: string, rightVersion: string): -1 | 0 | 1 => {
  const left = parseVersion(leftVersion);
  const right = parseVersion(rightVersion);
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (left[key] !== right[key]) return left[key] < right[key] ? -1 : 1;
  }
  if (left.prerelease.length === 0 || right.prerelease.length === 0) {
    if (left.prerelease.length === right.prerelease.length) return 0;
    return left.prerelease.length === 0 ? 1 : -1;
  }
  const sharedLength = Math.min(left.prerelease.length, right.prerelease.length);
  for (let index = 0; index < sharedLength; index += 1) {
    const compared = compareIdentifiers(left.prerelease[index]!, right.prerelease[index]!);
    if (compared !== 0) return compared < 0 ? -1 : 1;
  }
  if (left.prerelease.length === right.prerelease.length) return 0;
  return left.prerelease.length < right.prerelease.length ? -1 : 1;
};

export const isAllowedUpdateUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'github.com' &&
      url.port === '' &&
      url.username === '' &&
      url.password === '' &&
      (url.pathname === '/Master01X/VIBE-CODE-TO-PRO' ||
        url.pathname.startsWith('/Master01X/VIBE-CODE-TO-PRO/'))
    );
  } catch {
    return false;
  }
};

type UpdateResult = IpcResponse<'updates:check'>['payload'];

const checkLatestRelease = async (
  currentVersion: string,
  fetcher: typeof fetch,
): Promise<UpdateResult> => {
  let response: Response;
  try {
    response = await fetcher(UPDATE_RELEASES_API_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Vibely-update-check',
      },
      signal: AbortSignal.timeout(UPDATE_REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { status: 'could_not_check', currentVersion, reason: 'offline' };
  }

  if (response.status === 404) return { status: 'no_release', currentVersion };
  if (response.status === 403) {
    return { status: 'could_not_check', currentVersion, reason: 'rate_limited' };
  }
  if (!response.ok) return { status: 'could_not_check', currentVersion, reason: 'unavailable' };

  let release: GitHubLatestRelease;
  try {
    release = GitHubLatestReleaseSchema.parse(await response.json());
    if (!isAllowedUpdateUrl(release.html_url)) throw new Error('Untrusted release URL.');
  } catch {
    return { status: 'could_not_check', currentVersion, reason: 'invalid_response' };
  }

  if (release.prerelease) return { status: 'no_release', currentVersion };

  let latestVersion: string;
  let comparison: number;
  try {
    latestVersion = release.tag_name.startsWith('v') ? release.tag_name.slice(1) : release.tag_name;
    comparison = compareSemver(latestVersion, currentVersion);
  } catch {
    return { status: 'could_not_check', currentVersion, reason: 'invalid_response' };
  }
  if (comparison <= 0) return { status: 'up_to_date', currentVersion, latestVersion };

  const installer = release.assets.find(
    ({ name, browser_download_url }) =>
      /^Vibely-Setup-.*-x64\.exe$/i.test(name) && isAllowedUpdateUrl(browser_download_url),
  );
  return {
    status: 'update_available',
    currentVersion,
    latestVersion,
    releaseName: release.name?.trim() || release.tag_name,
    publishedAt: release.published_at,
    releaseUrl: release.html_url,
    downloadUrl: installer?.browser_download_url ?? release.html_url,
  };
};

export interface UpdateCheckSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface UpdateCheckDependencies {
  readonly expectedRendererUrl: string;
  readonly currentVersion: string;
  readonly fetch?: typeof fetch;
  readonly openExternal: (url: string) => Promise<void>;
}

export const createUpdateCheckIpcHandlers = (dependencies: UpdateCheckDependencies) => {
  const assertAuthorized = (event: UpdateCheckSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error('Unauthorized IPC sender.');
    }
  };

  return {
    async check(
      event: UpdateCheckSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'updates:check'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('updates:check', input);
      const payload = await checkLatestRelease(
        dependencies.currentVersion,
        dependencies.fetch ?? globalThis.fetch.bind(globalThis),
      );
      return validateIpcResponse('updates:check', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload,
      });
    },

    async openUrl(
      event: UpdateCheckSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'updates:open-url'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('updates:open-url', input);
      if (!isAllowedUpdateUrl(request.payload.url)) {
        throw new Error('The update URL is not allowed.');
      }
      await dependencies.openExternal(request.payload.url);
      return validateIpcResponse('updates:open-url', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { opened: true },
      });
    },
  };
};
