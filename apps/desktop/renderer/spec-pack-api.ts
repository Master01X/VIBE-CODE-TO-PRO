import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type PreloadApi,
  type SpecPackContent,
  type SpecPackRecord,
} from '@learn-to-vibe-code/shared';

export type SpecPackApi = Pick<PreloadApi, 'getSpecPack' | 'saveSpecPack' | 'exportSpecPack'>;

export const loadSpecPack = async (api: SpecPackApi): Promise<SpecPackRecord | null> => {
  const request = validateIpcRequest('spec-pack:get', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {},
  });
  const response = await api.getSpecPack(request);
  return validateIpcResponse('spec-pack:get', request, response).payload.pack;
};

export const saveSpecPack = async (
  api: SpecPackApi,
  content: SpecPackContent,
): Promise<SpecPackRecord> => {
  const request = validateIpcRequest('spec-pack:save', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { content },
  });
  const response = await api.saveSpecPack(request);
  return validateIpcResponse('spec-pack:save', request, response).payload.pack;
};

export const exportSpecPack = async (
  api: SpecPackApi,
  content: SpecPackContent,
  format: 'markdown' | 'pdf' = 'markdown',
): Promise<'exported' | 'cancelled'> => {
  const request = validateIpcRequest('spec-pack:export', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { content, format },
  });
  const response = await api.exportSpecPack(request);
  return validateIpcResponse('spec-pack:export', request, response).payload.status;
};
