import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  BackupDocumentSchema,
  IPC_SCHEMA_VERSION,
  MAX_BACKUP_FILE_BYTES,
  validateIpcRequest,
  validateIpcResponse,
  type BackupData,
  type IpcRequest,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import { redact, scanForSecrets } from './redact.js';
import { isTrustedRendererUrl } from './security.js';

export const BACKUP_REQUEST_ERROR_MESSAGE = 'The backup request is invalid.';
export const UNAUTHORIZED_BACKUP_IPC_MESSAGE = 'Unauthorized IPC sender.';

export interface BackupIpcSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface BackupFilePort {
  chooseExportPath(): Promise<string | undefined>;
  chooseImportPath(): Promise<string | undefined>;
  statFile(path: string): Promise<{ readonly size: number }>;
  readFile(path: string): Promise<string | Uint8Array>;
  writeAtomically(path: string, contents: string): Promise<void>;
  confirmImport(): Promise<boolean>;
}

export interface BackupServicePort {
  exportData(): BackupData;
  importData(input: unknown): void;
}

export interface BackupIpcDependencies {
  readonly backup: BackupServicePort;
  readonly vault: Pick<KeyVaultPort, 'getKey'>;
  readonly files: BackupFilePort;
  readonly expectedRendererUrl: string;
  readonly appVersion: string;
  readonly now?: () => Date;
}

type ExportRequest = IpcRequest<'settings:export'>;
type ImportRequest = IpcRequest<'settings:import'>;
type ExportResponse = IpcResponse<'settings:export'>;
type ImportResponse = IpcResponse<'settings:import'>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const redactJson = (value: unknown, configuredKeys: readonly string[]): unknown => {
  if (typeof value === 'string') return redact(value, configuredKeys);
  if (Array.isArray(value)) return value.map((entry) => redactJson(entry, configuredKeys));
  if (!isRecord(value)) return value;

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    const safeKey = redact(key, configuredKeys);
    if (Object.hasOwn(result, safeKey)) {
      throw new TypeError('Backup data contains conflicting redacted fields.');
    }
    result[safeKey] = redactJson(entry, configuredKeys);
  }
  return result;
};

const parseRequest = <Channel extends 'settings:export' | 'settings:import'>(
  channel: Channel,
  request: unknown,
): Channel extends 'settings:export' ? ExportRequest : ImportRequest => {
  try {
    return validateIpcRequest(channel, request) as Channel extends 'settings:export'
      ? ExportRequest
      : ImportRequest;
  } catch {
    throw new Error(BACKUP_REQUEST_ERROR_MESSAGE);
  }
};

const getConfiguredKeys = async (
  vault: Pick<KeyVaultPort, 'getKey'>,
): Promise<string[] | undefined> => {
  try {
    const keys = await Promise.all([vault.getKey('tutor'), vault.getKey('scorer')]);
    return keys.filter((key): key is string => key !== undefined);
  } catch {
    return undefined;
  }
};

const createExportResponse = (
  request: ExportRequest,
  status: 'exported' | 'cancelled' | 'failed',
): ExportResponse =>
  validateIpcResponse('settings:export', request, {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { status },
  });

const createImportResponse = (
  request: ImportRequest,
  status:
    'imported' | 'cancelled' | 'too_large' | 'unsupported_version' | 'invalid_file' | 'failed',
): ImportResponse =>
  validateIpcResponse('settings:import', request, {
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { status },
  });

const decodeFile = (contents: string | Uint8Array): { text: string; byteLength: number } =>
  typeof contents === 'string'
    ? { text: contents, byteLength: Buffer.byteLength(contents, 'utf8') }
    : {
        text: Buffer.from(contents).toString('utf8'),
        byteLength: contents.byteLength,
      };

export const createBackupIpcHandlers = (dependencies: BackupIpcDependencies) => {
  const assertAuthorized = (event: BackupIpcSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error(UNAUTHORIZED_BACKUP_IPC_MESSAGE);
    }
  };

  return {
    async exportBackup(event: BackupIpcSenderEvent, input: unknown): Promise<ExportResponse> {
      assertAuthorized(event);
      const request = parseRequest('settings:export', input);

      let path: string | undefined;
      try {
        path = await dependencies.files.chooseExportPath();
      } catch {
        return createExportResponse(request, 'failed');
      }
      if (!path) return createExportResponse(request, 'cancelled');

      const configuredKeys = await getConfiguredKeys(dependencies.vault);
      if (configuredKeys === undefined) return createExportResponse(request, 'failed');

      try {
        const document = BackupDocumentSchema.parse({
          format: BACKUP_FORMAT,
          formatVersion: BACKUP_FORMAT_VERSION,
          exportedAt: (dependencies.now ?? (() => new Date()))().toISOString(),
          appVersion: dependencies.appVersion,
          data: dependencies.backup.exportData(),
        });
        const safeDocument = BackupDocumentSchema.parse(redactJson(document, configuredKeys));
        const serialized = `${JSON.stringify(safeDocument, null, 2)}\n`;
        if (scanForSecrets(serialized, configuredKeys).found) {
          return createExportResponse(request, 'failed');
        }

        await dependencies.files.writeAtomically(path, serialized);
        return createExportResponse(request, 'exported');
      } catch {
        return createExportResponse(request, 'failed');
      }
    },

    async importBackup(event: BackupIpcSenderEvent, input: unknown): Promise<ImportResponse> {
      assertAuthorized(event);
      const request = parseRequest('settings:import', input);

      let path: string | undefined;
      try {
        path = await dependencies.files.chooseImportPath();
      } catch {
        return createImportResponse(request, 'failed');
      }
      if (!path) return createImportResponse(request, 'cancelled');

      const configuredKeys = await getConfiguredKeys(dependencies.vault);
      if (configuredKeys === undefined) return createImportResponse(request, 'failed');

      let fileSize: number;
      try {
        fileSize = (await dependencies.files.statFile(path)).size;
      } catch {
        return createImportResponse(request, 'invalid_file');
      }
      if (!Number.isSafeInteger(fileSize) || fileSize < 0) {
        return createImportResponse(request, 'invalid_file');
      }
      if (fileSize > MAX_BACKUP_FILE_BYTES) return createImportResponse(request, 'too_large');

      let text: string;
      try {
        const decoded = decodeFile(await dependencies.files.readFile(path));
        if (decoded.byteLength > MAX_BACKUP_FILE_BYTES) {
          return createImportResponse(request, 'too_large');
        }
        text = decoded.text;
      } catch {
        return createImportResponse(request, 'invalid_file');
      }

      if (scanForSecrets(text, configuredKeys).found) {
        return createImportResponse(request, 'invalid_file');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return createImportResponse(request, 'invalid_file');
      }

      if (
        isRecord(parsed) &&
        parsed.format === BACKUP_FORMAT &&
        parsed.formatVersion !== BACKUP_FORMAT_VERSION
      ) {
        return createImportResponse(request, 'unsupported_version');
      }

      const document = BackupDocumentSchema.safeParse(parsed);
      if (!document.success) return createImportResponse(request, 'invalid_file');

      let confirmed: boolean;
      try {
        confirmed = await dependencies.files.confirmImport();
      } catch {
        return createImportResponse(request, 'failed');
      }
      if (!confirmed) return createImportResponse(request, 'cancelled');

      try {
        dependencies.backup.importData(document.data.data);
        return createImportResponse(request, 'imported');
      } catch {
        return createImportResponse(request, 'failed');
      }
    },
  };
};
