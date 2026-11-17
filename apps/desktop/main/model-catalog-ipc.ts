import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type AiRole,
  type IpcResponse,
  type ParsedIpcRequest,
} from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import { isTrustedRendererUrl } from './security.js';
import {
  NvidiaFatalFailure,
  NvidiaInvalidOutputFailure,
  NvidiaTransientFailure,
  requestNvidiaModelList,
  type FetchLike,
} from './nvidia.js';

export const MODEL_CATALOG_INPUT_ERROR_MESSAGE = 'The model catalog request is invalid.';

export interface ModelCatalogIpcDependencies {
  readonly vault: Pick<KeyVaultPort, 'getKey'>;
  readonly fetch: FetchLike;
  readonly expectedRendererUrl: string;
  readonly timeoutMs: number;
}

interface ModelCatalogSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

const parseRequest = (request: unknown): ParsedIpcRequest<'models:list'> => {
  try {
    return validateIpcRequest('models:list', request);
  } catch {
    throw new Error(MODEL_CATALOG_INPUT_ERROR_MESSAGE);
  }
};

const emptyCatalog = (
  role: AiRole,
  status: IpcResponse<'models:list'>['payload']['status'],
): IpcResponse<'models:list'>['payload'] => ({ role, status, modelIds: [] });

export const createModelCatalogIpcHandlers = (dependencies: ModelCatalogIpcDependencies) => {
  return {
    async list(
      event: ModelCatalogSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'models:list'>> {
      if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
        throw new Error('Unauthorized IPC sender.');
      }

      const parsed = parseRequest(request);

      const { role } = parsed.payload;
      const apiKey = await dependencies.vault.getKey(role);
      let payload: IpcResponse<'models:list'>['payload'];

      if (apiKey === undefined) {
        payload = emptyCatalog(role, 'missing_key');
      } else {
        try {
          const result = await requestNvidiaModelList({
            fetch: dependencies.fetch,
            apiKey,
            timeoutMs: dependencies.timeoutMs,
          });
          payload = {
            role,
            status: 'available',
            modelIds: [...new Set(result.modelIds)].slice(0, 500),
          };
        } catch (error) {
          if (error instanceof NvidiaFatalFailure || error instanceof NvidiaTransientFailure) {
            payload = emptyCatalog(role, error.code);
          } else if (error instanceof NvidiaInvalidOutputFailure) {
            payload = emptyCatalog(role, 'provider_error');
          } else {
            throw error;
          }
        }
      }

      return validateIpcResponse('models:list', parsed, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload,
      });
    },
  };
};
