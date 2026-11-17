import { describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import {
  createModelCatalogIpcHandlers,
  MODEL_CATALOG_INPUT_ERROR_MESSAGE,
  type ModelCatalogIpcDependencies,
} from '../main/model-catalog-ipc.js';
import type { KeyVaultPort } from '../main/key-vault.js';
import { NVIDIA_MODELS_URL, type FetchLike } from '../main/nvidia.js';

const RENDERER_URL = 'file:///app/renderer/index.html';
const authorizedSender = { senderFrame: { url: RENDERER_URL } };
const request = (role: 'tutor' | 'scorer') => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { role },
});

const createHandlers = (
  overrides: Partial<ModelCatalogIpcDependencies> = {},
  getKey: KeyVaultPort['getKey'] = async () => 'nvapi-test-key',
) => {
  const fetch = vi.fn<FetchLike>(
    async () =>
      new Response(JSON.stringify({ data: [{ id: 'vendor/model-a' }, { id: 'vendor/model-b' }] }), {
        status: 200,
      }),
  );
  const dependencies: ModelCatalogIpcDependencies = {
    vault: { getKey },
    fetch,
    expectedRendererUrl: RENDERER_URL,
    timeoutMs: 1_000,
    ...overrides,
  };
  return { handlers: createModelCatalogIpcHandlers(dependencies), fetch };
};

describe('model catalog IPC', () => {
  it('fetches model IDs from NVIDIA using the selected role key in the main process', async () => {
    const { handlers, fetch } = createHandlers();

    await expect(handlers.list(authorizedSender, request('tutor'))).resolves.toEqual({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        role: 'tutor',
        status: 'available',
        modelIds: ['vendor/model-a', 'vendor/model-b'],
      },
    });

    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      NVIDIA_MODELS_URL,
      expect.objectContaining({
        method: 'GET',
        redirect: 'error',
        headers: expect.objectContaining({ Authorization: 'Bearer nvapi-test-key' }),
      }),
    );
  });

  it('reports a missing role key without making a network request', async () => {
    const { handlers, fetch } = createHandlers({}, async () => undefined);

    await expect(handlers.list(authorizedSender, request('scorer'))).resolves.toMatchObject({
      payload: { role: 'scorer', status: 'missing_key', modelIds: [] },
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns a safe invalid-key status without exposing the key or provider body', async () => {
    const secret = 'nvapi-private-test-key';
    const { handlers } = createHandlers(
      {
        fetch: async () => new Response('private provider details', { status: 401 }),
      },
      async () => secret,
    );

    const response = await handlers.list(authorizedSender, request('tutor'));

    expect(response.payload).toEqual({
      role: 'tutor',
      status: 'invalid_key',
      modelIds: [],
    });
    expect(JSON.stringify(response)).not.toContain(secret);
    expect(JSON.stringify(response)).not.toContain('private provider details');
  });

  it('rejects unauthorized and malformed requests before fetching models', async () => {
    const { handlers, fetch } = createHandlers();

    await expect(
      handlers.list({ senderFrame: { url: 'https://example.invalid/' } }, request('tutor')),
    ).rejects.toThrow('Unauthorized IPC sender.');
    await expect(handlers.list(authorizedSender, { payload: { role: 'other' } })).rejects.toThrow(
      MODEL_CATALOG_INPUT_ERROR_MESSAGE,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('filters invalid model IDs and deduplicates provider entries', async () => {
    const { handlers } = createHandlers({
      fetch: async () =>
        new Response(
          JSON.stringify({
            data: [
              { id: 'vendor/model-a' },
              { id: 'vendor/model-a' },
              { id: 'nvapi-secret' },
              { id: '../unsafe' },
              { id: 12 },
            ],
          }),
          { status: 200 },
        ),
    });

    await expect(handlers.list(authorizedSender, request('tutor'))).resolves.toMatchObject({
      payload: { status: 'available', modelIds: ['vendor/model-a'] },
    });
  });
});
