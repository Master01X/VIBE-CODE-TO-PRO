import { describe, expect, it, vi } from 'vitest';
import type { PreloadApi } from '@learn-to-vibe-code/shared';
import { fetchAppVersion } from './app-version.js';

describe('app version lookup', () => {
  it('uses the named preload method with a shared versioned envelope', async () => {
    const getAppVersion = vi.fn(async (request: unknown) => {
      expect(request).toEqual({ schemaVersion: 1, payload: {} });
      return { schemaVersion: 1 as const, payload: { version: '0.1.0' } };
    });

    await expect(
      fetchAppVersion({ getAppVersion } as Pick<PreloadApi, 'getAppVersion'>),
    ).resolves.toBe('0.1.0');
    expect(getAppVersion).toHaveBeenCalledOnce();
  });

  it('rejects invalid responses so the UI can show its safe error state', async () => {
    const getAppVersion = vi.fn(async () => ({
      schemaVersion: 2 as const,
      payload: { version: '0.1.0' },
    }));

    await expect(
      fetchAppVersion({ getAppVersion } as unknown as Pick<PreloadApi, 'getAppVersion'>),
    ).rejects.toThrow();
  });
});
