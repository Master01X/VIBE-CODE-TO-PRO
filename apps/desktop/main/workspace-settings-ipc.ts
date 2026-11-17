import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type ParsedIpcRequest,
} from '@learn-to-vibe-code/shared';
import { isTrustedRendererUrl } from './security.js';
import type { WorkspaceSettingsStore } from './workspace-settings.js';

export const WORKSPACE_FOLDER_REQUEST_ERROR_MESSAGE = 'The workspace folder request is invalid.';

export interface WorkspaceSettingsIpcDependencies {
  readonly store: WorkspaceSettingsStore;
  readonly expectedRendererUrl: string;
  readonly chooseFolder: () => Promise<string | null>;
}

interface WorkspaceSettingsSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

type WorkspaceFolderChannel =
  'workspace:get-folder' | 'workspace:choose-folder' | 'workspace:clear-folder';
type WorkspaceFolderValueChannel = 'workspace:get-folder' | 'workspace:clear-folder';

const parseRequest = <Channel extends WorkspaceFolderChannel>(
  channel: Channel,
  request: unknown,
): ParsedIpcRequest<Channel> => {
  try {
    return validateIpcRequest(channel, request);
  } catch {
    throw new Error(WORKSPACE_FOLDER_REQUEST_ERROR_MESSAGE);
  }
};

const validateFolderResponse = <Channel extends WorkspaceFolderValueChannel>(
  channel: Channel,
  request: ParsedIpcRequest<Channel>,
  folderPath: string | null,
): IpcResponse<Channel> =>
  validateIpcResponse(channel, request, {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { folderPath },
  });

export const createWorkspaceSettingsIpcHandlers = (
  dependencies: WorkspaceSettingsIpcDependencies,
) => {
  const assertAuthorized = (event: WorkspaceSettingsSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error('Unauthorized IPC sender.');
    }
  };

  return {
    async getFolder(
      event: WorkspaceSettingsSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'workspace:get-folder'>> {
      assertAuthorized(event);
      const request = parseRequest('workspace:get-folder', input);
      return validateFolderResponse(
        'workspace:get-folder',
        request,
        await dependencies.store.getFolderPath(),
      );
    },

    async chooseFolder(
      event: WorkspaceSettingsSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'workspace:choose-folder'>> {
      assertAuthorized(event);
      const request = parseRequest('workspace:choose-folder', input);
      const folderPath = await dependencies.chooseFolder();
      if (folderPath === null) {
        return validateIpcResponse('workspace:choose-folder', request, {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { status: 'cancelled', folderPath: null },
        });
      }

      await dependencies.store.setFolderPath(folderPath);
      return validateIpcResponse('workspace:choose-folder', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { status: 'selected', folderPath },
      });
    },

    async clearFolder(
      event: WorkspaceSettingsSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'workspace:clear-folder'>> {
      assertAuthorized(event);
      const request = parseRequest('workspace:clear-folder', input);
      await dependencies.store.setFolderPath(null);
      return validateFolderResponse('workspace:clear-folder', request, null);
    },
  };
};
