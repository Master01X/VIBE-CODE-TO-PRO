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

export type SpecPackExportResult =
  | { readonly status: 'exported'; readonly folder: string; readonly count: number }
  | { readonly status: 'cancelled' };

/** Asks where to save, then writes the files into a new folder there. */
export const exportSpecPack = async (
  api: SpecPackApi,
  projectName: string,
  files: readonly { path: string; text: string }[],
): Promise<SpecPackExportResult> => {
  const request = validateIpcRequest('spec-pack:export', {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { projectName, files: [...files] },
  });
  const response = await api.exportSpecPack(request);
  return validateIpcResponse('spec-pack:export', request, response).payload;
};
