import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SAFE_AI_ERROR_MESSAGES,
  SAFE_KEY_INPUT_ERROR_MESSAGE,
  type KeyTestResponse,
} from '@learn-to-vibe-code/shared';
import {
  UNAUTHORIZED_IPC_MESSAGE,
  createKeyIpcHandlers,
  type KeyTestHook,
} from '../main/key-ipc.js';
import { KeyVault } from '../main/key-vault.js';
import { createFakeSafeStorage } from './support/fake-safe-storage.js';

const FAKE_KEY = 'nvapi-TEST-000';
const UNRECOGNIZED_KEY = 'test-key-0000';
const RENDERER_URL = 'file:///app/renderer/index.html';

const authorizedSender = { senderFrame: { url: RENDERER_URL } };
const unauthorizedSender = { senderFrame: { url: 'https://example.invalid/' } };
const emptySender = {};

const setRequest = (role: 'tutor' | 'scorer', key: string) => ({
  schemaVersion: 1,
  payload: { role, key },
});

const roleRequest = (role: 'tutor' | 'scorer') => ({
  schemaVersion: 1,
  payload: { role },
});

const unavailableKeyTestHook: KeyTestHook = ({ role }) => ({
  status: 'provider_error',
  role,
  error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
});

describe('key IPC handlers', () => {
  let directory: string;

  const createHandlers = (testConnection: KeyTestHook = unavailableKeyTestHook) => {
    const vault = new KeyVault({ directory, safeStorage: createFakeSafeStorage() });
    return {
      vault,
      handlers: createKeyIpcHandlers({
        vault,
        expectedRendererUrl: RENDERER_URL,
        testConnection,
      }),
    };
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'ltvc-key-ipc-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('stores a key and returns only masked metadata', async () => {
    const { vault, handlers } = createHandlers();

    const response = await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));

    expect(response).toEqual({
      schemaVersion: 1,
      payload: {
        role: 'tutor',
        lastFour: '-000',
        configured: true,
        prefixWarning: null,
      },
    });
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY);
    expect(await vault.getKey('tutor')).toBe(FAKE_KEY);
  });

  it('warns about an unrecognized prefix without exposing the key', async () => {
    const { handlers } = createHandlers();

    const response = await handlers.set(authorizedSender, setRequest('scorer', UNRECOGNIZED_KEY));

    expect(response.payload.prefixWarning).toBe('unrecognized_prefix');
    expect(response.payload.lastFour).toBe('0000');
    expect(JSON.stringify(response)).not.toContain(UNRECOGNIZED_KEY);
  });

  it('rejects invalid keys with the shared fixed safe message', async () => {
    const { handlers } = createHandlers();

    for (const key of ['short', `${FAKE_KEY} with-space`, '']) {
      try {
        await handlers.set(authorizedSender, setRequest('tutor', key));
        throw new Error('Expected the key request to fail.');
      } catch (error) {
        expect((error as Error).message).toBe(SAFE_KEY_INPUT_ERROR_MESSAGE);
      }
    }
  });

  it('rejects unauthorized senders before processing the request', async () => {
    const { handlers } = createHandlers();
    const valid = setRequest('tutor', FAKE_KEY);

    await expect(handlers.set(unauthorizedSender, valid)).rejects.toThrow(UNAUTHORIZED_IPC_MESSAGE);
    await expect(handlers.set(emptySender, valid)).rejects.toThrow(UNAUTHORIZED_IPC_MESSAGE);
    await expect(handlers.remove(unauthorizedSender, roleRequest('tutor'))).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
  });

  it('rejects unauthorized key-test callers', async () => {
    const hook = vi.fn<KeyTestHook>();
    const { handlers } = createHandlers(hook);

    await expect(handlers.test(unauthorizedSender, roleRequest('tutor'))).rejects.toThrow(
      UNAUTHORIZED_IPC_MESSAGE,
    );
    expect(hook).not.toHaveBeenCalled();
  });

  it('removes each role independently and reports whether a key existed', async () => {
    const { vault, handlers } = createHandlers();
    await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));
    await handlers.set(authorizedSender, setRequest('scorer', FAKE_KEY));

    expect(await handlers.remove(authorizedSender, roleRequest('scorer'))).toEqual({
      schemaVersion: 1,
      payload: { role: 'scorer', removed: true },
    });
    expect(await vault.getKey('scorer')).toBeUndefined();
    expect(await vault.getKey('tutor')).toBe(FAKE_KEY);
    expect((await handlers.remove(authorizedSender, roleRequest('scorer'))).payload.removed).toBe(
      false,
    );
  });

  it('normalizes invalid role requests to a fixed safe message', async () => {
    const { handlers } = createHandlers();

    await expect(
      handlers.remove(authorizedSender, { schemaVersion: 1, payload: { role: 'admin' } }),
    ).rejects.toThrow(SAFE_KEY_INPUT_ERROR_MESSAGE);
  });

  it('delegates keys:test to the injected hook with the stored role key', async () => {
    const hook = vi.fn<KeyTestHook>(async ({ role }) => ({ status: 'valid', role }));
    const { handlers } = createHandlers(hook);
    await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));

    const response = await handlers.test(authorizedSender, roleRequest('tutor'));

    expect(response.payload).toEqual({ status: 'valid', role: 'tutor' });
    expect(hook).toHaveBeenCalledOnce();
    expect(hook).toHaveBeenCalledWith({ role: 'tutor', key: FAKE_KEY });
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY);
  });

  it('reports a missing key without invoking the connection hook', async () => {
    const hook = vi.fn<KeyTestHook>();
    const { handlers } = createHandlers(hook);

    const response = await handlers.test(authorizedSender, roleRequest('scorer'));

    expect(response.payload).toEqual({
      status: 'missing_key',
      role: 'scorer',
      error: { code: 'missing_key', message: SAFE_AI_ERROR_MESSAGES.missing_key },
    });
    expect(hook).not.toHaveBeenCalled();
  });

  it('normalizes an unavailable provider hook without leaking the key', async () => {
    const { handlers } = createHandlers(unavailableKeyTestHook);
    await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));

    const response = await handlers.test(authorizedSender, roleRequest('tutor'));

    expect(response.payload).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
    });
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY);
  });

  it('normalizes a throwing hook to a fixed provider error', async () => {
    const hook = vi.fn<KeyTestHook>(() => {
      throw new Error(`Provider failed for ${FAKE_KEY}`);
    });
    const { handlers } = createHandlers(hook);
    await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));

    const response = await handlers.test(authorizedSender, roleRequest('tutor'));

    expect(response.payload).toEqual({
      status: 'provider_error',
      role: 'tutor',
      error: { code: 'provider_error', message: SAFE_AI_ERROR_MESSAGES.provider_error },
    });
    expect(JSON.stringify(response)).not.toContain(FAKE_KEY);
  });

  it('rejects a hook response that leaks key-shaped payload fields', async () => {
    const invalidHook = vi.fn<KeyTestHook>(
      async ({ role }) =>
        ({
          status: 'valid',
          role,
          key: FAKE_KEY,
        }) as unknown as KeyTestResponse,
    );
    const { handlers } = createHandlers(invalidHook);
    await handlers.set(authorizedSender, setRequest('tutor', FAKE_KEY));

    await expect(handlers.test(authorizedSender, roleRequest('tutor'))).rejects.toThrow(
      'The key operation response was invalid.',
    );
  });
});
