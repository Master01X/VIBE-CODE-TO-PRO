import {
  IPC_SCHEMA_VERSION,
  SAFE_KEY_INPUT_ERROR_MESSAGE,
  createMaskedKey,
  createSafeAiError,
  validateIpcRequest,
  validateIpcResponse,
  type AiRole,
  type IpcResponse,
  type KeyTestResponse,
  type ParsedIpcRequest,
} from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import { isTrustedRendererUrl } from './security.js';

export const UNAUTHORIZED_IPC_MESSAGE = 'Unauthorized IPC sender.';

export interface KeyIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface KeyTestInput {
  readonly role: AiRole;
  readonly key: string;
}

export type KeyTestHook = (input: KeyTestInput) => KeyTestResponse | Promise<KeyTestResponse>;

export interface KeyIpcDependencies {
  readonly vault: KeyVaultPort;
  /** Base `file://` URL of the local renderer; hash routes are allowed. */
  readonly expectedRendererUrl: string;
  readonly testConnection: KeyTestHook;
}

type KeyChannel = 'keys:set' | 'keys:remove' | 'keys:test';

const providerErrorResult = (role: AiRole): KeyTestResponse => ({
  status: 'provider_error',
  role,
  error: createSafeAiError('provider_error'),
});

/**
 * Temporary production hook for M0-06. It deliberately never reports success
 * and makes no network request.
 */
export const createUnavailableKeyTestHook = (): KeyTestHook => (input) =>
  providerErrorResult(input.role);

const parseKeyRequest = <C extends KeyChannel>(
  channel: C,
  request: unknown,
): ParsedIpcRequest<C> => {
  try {
    return validateIpcRequest(channel, request);
  } catch {
    throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
  }
};

export const createKeyIpcHandlers = (dependencies: KeyIpcDependencies) => {
  const assertAuthorized = (event: KeyIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(UNAUTHORIZED_IPC_MESSAGE);
    }
  };

  return {
    async set(event: KeyIpcSenderEvent, request: unknown): Promise<IpcResponse<'keys:set'>> {
      assertAuthorized(event);
      const parsedRequest = parseKeyRequest('keys:set', request);
      const { role, key } = parsedRequest.payload;
      const maskedKey = createMaskedKey(role, key);
      await dependencies.vault.setKey(role, key);

      return validateIpcResponse('keys:set', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: maskedKey,
      });
    },

    async remove(event: KeyIpcSenderEvent, request: unknown): Promise<IpcResponse<'keys:remove'>> {
      assertAuthorized(event);
      const parsedRequest = parseKeyRequest('keys:remove', request);
      const { role } = parsedRequest.payload;
      const removed = await dependencies.vault.removeKey(role);

      return validateIpcResponse('keys:remove', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { role, removed },
      });
    },

    async test(event: KeyIpcSenderEvent, request: unknown): Promise<IpcResponse<'keys:test'>> {
      assertAuthorized(event);
      const parsedRequest = parseKeyRequest('keys:test', request);
      const { role } = parsedRequest.payload;
      const key = await dependencies.vault.getKey(role);

      let payload: KeyTestResponse;
      if (key === undefined) {
        payload = {
          status: 'missing_key',
          role,
          error: createSafeAiError('missing_key'),
        };
      } else {
        try {
          payload = await dependencies.testConnection({ role, key });
        } catch {
          payload = providerErrorResult(role);
        }
      }

      return validateIpcResponse('keys:test', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload,
      });
    },
  };
};
