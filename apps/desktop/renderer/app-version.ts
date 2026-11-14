import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type PreloadApi,
} from '@learn-to-vibe-code/shared';

export const fetchAppVersion = async (api: Pick<PreloadApi, 'getAppVersion'>): Promise<string> => {
  const request = validateIpcRequest('app:get-version', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {},
  });
  const response = await api.getAppVersion(request);
  return validateIpcResponse('app:get-version', request, response).payload.version;
};
