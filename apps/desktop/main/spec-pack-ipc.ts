import type { JsonValue, Repositories } from '@learn-to-vibe-code/db';
import {
  IPC_SCHEMA_VERSION,
  SpecPackContentSchema,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type SpecPackContent,
} from '@learn-to-vibe-code/shared';
import { isTrustedRendererUrl } from './security.js';
import { LOCAL_COURSE_ID, LOCAL_USER_ID, ensureLocalLearner } from './local-records.js';

export const SPEC_PACK_IPC_UNAUTHORIZED_MESSAGE = 'Unauthorized IPC sender.';

export interface SpecPackIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface SpecPackIpcDependencies {
  readonly repositories: Pick<Repositories, 'users' | 'courses' | 'specPacks'>;
  readonly expectedRendererUrl: string;
  readonly files: {
    /** Asks where to put the export; undefined when the learner cancels. */
    chooseFolder: () => Promise<string | undefined>;
    /** Writes the files into a new folder inside `parent`, and returns that folder's path. */
    writeExport: (
      parent: string,
      folderName: string,
      files: readonly { path: string; text: string }[],
    ) => Promise<string>;
  };
}

const toJsonValue = (content: SpecPackContent): JsonValue => {
  const toolSessions: Record<string, JsonValue> = {};
  for (const [toolId, session] of Object.entries(content.toolSessions)) {
    if (session !== undefined) toolSessions[toolId] = session;
  }
  return {
    projectName: content.projectName,
    toolSessions,
    outputs: content.outputs,
  };
};

/** The export folder's name: the project name made safe for every file system. */
export const exportFolderName = (projectName: string): string => {
  const name = [...projectName.trim()]
    .map((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return /[<>:"/\\|?*]/.test(character) || codePoint <= 0x1f ? '-' : character;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .slice(0, 80)
    .replace(/[. ]+$/g, '');
  return `${name || 'My project'} Spec Pack`;
};

export const createSpecPackIpcHandlers = (dependencies: SpecPackIpcDependencies) => {
  const assertAuthorized = (event: SpecPackIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(SPEC_PACK_IPC_UNAUTHORIZED_MESSAGE);
    }
  };

  const ensureLocalRecords = (): void => {
    ensureLocalLearner(dependencies.repositories);
  };

  const publicPack = (pack: NonNullable<ReturnType<Repositories['specPacks']['getByCourse']>>) => ({
    id: pack.id,
    version: pack.version,
    content: SpecPackContentSchema.parse(pack.content),
    createdAt: pack.createdAt,
    updatedAt: pack.updatedAt,
  });

  return {
    get(event: SpecPackIpcSenderEvent, request: unknown): IpcResponse<'spec-pack:get'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('spec-pack:get', request);
      ensureLocalRecords();
      const pack = dependencies.repositories.specPacks.getByCourse(LOCAL_USER_ID, LOCAL_COURSE_ID);
      return validateIpcResponse('spec-pack:get', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { pack: pack ? publicPack(pack) : null },
      });
    },

    save(event: SpecPackIpcSenderEvent, request: unknown): IpcResponse<'spec-pack:save'> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('spec-pack:save', request);
      ensureLocalRecords();
      const existing = dependencies.repositories.specPacks.getByCourse(
        LOCAL_USER_ID,
        LOCAL_COURSE_ID,
      );
      const saved = existing
        ? dependencies.repositories.specPacks.update(existing.id, {
            version: existing.version + 1,
            content: toJsonValue(parsedRequest.payload.content),
          })
        : dependencies.repositories.specPacks.create({
            userId: LOCAL_USER_ID,
            courseId: LOCAL_COURSE_ID,
            version: 1,
            content: toJsonValue(parsedRequest.payload.content),
          });
      return validateIpcResponse('spec-pack:save', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { pack: publicPack(saved) },
      });
    },

    async export(
      event: SpecPackIpcSenderEvent,
      request: unknown,
    ): Promise<IpcResponse<'spec-pack:export'>> {
      assertAuthorized(event);
      const parsedRequest = validateIpcRequest('spec-pack:export', request);
      const { projectName, files } = parsedRequest.payload;
      const parent = await dependencies.files.chooseFolder();
      if (!parent) {
        return validateIpcResponse('spec-pack:export', parsedRequest, {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { status: 'cancelled' },
        });
      }
      const folder = await dependencies.files.writeExport(
        parent,
        exportFolderName(projectName),
        files,
      );
      return validateIpcResponse('spec-pack:export', parsedRequest, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { status: 'exported', folder, count: files.length },
      });
    },
  };
};
