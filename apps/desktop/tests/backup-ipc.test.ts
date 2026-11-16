import { describe, expect, it, vi } from 'vitest';
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  MAX_BACKUP_FILE_BYTES,
  type BackupData,
} from '@learn-to-vibe-code/shared';
import {
  createBackupIpcHandlers,
  type BackupFilePort,
  type BackupServicePort,
} from '../main/backup-ipc.js';
import { REDACTION_MARKER, scanForSecrets } from '../main/redact.js';

const emptyData: BackupData = {
  users: [],
  courses: [],
  phases: [],
  lessons: [],
  toolSessions: [],
  checkpoints: [],
  submissions: [],
  scores: [],
  aiMessages: [],
  specPacks: [],
  achievements: [],
};

const makeDocument = (data: BackupData = emptyData) => ({
  format: BACKUP_FORMAT,
  formatVersion: BACKUP_FORMAT_VERSION,
  exportedAt: '2026-01-01T00:00:00.000Z',
  appVersion: '1.0.0',
  data,
});

const request = { schemaVersion: 4, payload: {} };
const authorizedEvent = { senderFrame: { url: 'file:///app/index.html' } };

const createHarness = (options?: {
  data?: BackupData;
  contents?: string | Uint8Array;
  configuredKey?: string;
  files?: Partial<BackupFilePort>;
  backup?: Partial<BackupServicePort>;
}) => {
  const files: BackupFilePort = {
    chooseExportPath: vi.fn(async () => 'C:\\private\\backup.json'),
    chooseImportPath: vi.fn(async () => 'C:\\private\\backup.json'),
    statFile: vi.fn(async () => ({ size: Buffer.byteLength(JSON.stringify(makeDocument())) })),
    readFile: vi.fn(async () => options?.contents ?? JSON.stringify(makeDocument())),
    writeAtomically: vi.fn(async () => undefined),
    confirmImport: vi.fn(async () => true),
    ...options?.files,
  };
  const backup: BackupServicePort = {
    exportData: vi.fn(() => options?.data ?? emptyData),
    importData: vi.fn(),
    ...options?.backup,
  };
  const vault = {
    getKey: vi.fn(async () => options?.configuredKey),
  };
  const handlers = createBackupIpcHandlers({
    backup,
    vault,
    files,
    expectedRendererUrl: 'file:///app/index.html',
    appVersion: '1.0.0',
    now: () => new Date('2026-01-01T00:00:00.000Z'),
  });

  return { handlers, files, backup, vault };
};

describe('backup IPC handlers', () => {
  it('exports validated data after recursively redacting configured and recognizable keys', async () => {
    const data: BackupData = {
      ...emptyData,
      toolSessions: [
        {
          id: 'session-1',
          userId: 'user-1',
          lessonId: 'lesson-1',
          status: 'active',
          state: { nested: ['configured-key-value', 'nvapi-SYNTHETIC-TOKEN'] },
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };
    const { handlers, files } = createHarness({ data, configuredKey: 'configured-key-value' });

    const response = await handlers.exportBackup(authorizedEvent, request);
    const serialized = vi.mocked(files.writeAtomically).mock.calls[0]?.[1] ?? '';

    expect(response.payload.status).toBe('exported');
    expect(serialized).toContain(REDACTION_MARKER);
    expect(serialized).not.toContain('configured-key-value');
    expect(serialized).not.toContain('nvapi-SYNTHETIC-TOKEN');
    expect(scanForSecrets(serialized, ['configured-key-value']).found).toBe(false);
    expect(JSON.stringify(response)).not.toContain('C:\\private\\backup.json');
  });

  it('rejects unauthorized senders before opening a file dialog', async () => {
    const { handlers, files } = createHarness();

    await expect(
      handlers.exportBackup({ senderFrame: { url: 'https://untrusted.invalid' } }, request),
    ).rejects.toThrow('Unauthorized IPC sender.');
    expect(files.chooseExportPath).not.toHaveBeenCalled();
  });

  it('returns fixed cancellation statuses for export and import dialogs', async () => {
    const { handlers } = createHarness({
      files: {
        chooseExportPath: vi.fn(async () => undefined),
        chooseImportPath: vi.fn(async () => undefined),
      },
    });

    expect((await handlers.exportBackup(authorizedEvent, request)).payload.status).toBe(
      'cancelled',
    );
    expect((await handlers.importBackup(authorizedEvent, request)).payload.status).toBe(
      'cancelled',
    );
  });

  it('checks the file size before reading and rejects files over 50 MiB', async () => {
    const { handlers, files } = createHarness({
      files: {
        statFile: vi.fn(async () => ({ size: MAX_BACKUP_FILE_BYTES + 1 })),
      },
    });

    const response = await handlers.importBackup(authorizedEvent, request);

    expect(response.payload.status).toBe('too_large');
    expect(files.readFile).not.toHaveBeenCalled();
  });

  it('rejects unsupported backup versions before confirmation or import', async () => {
    const document = { ...makeDocument(), formatVersion: BACKUP_FORMAT_VERSION + 1 };
    const { handlers, files, backup } = createHarness({
      contents: JSON.stringify(document),
      files: {
        statFile: vi.fn(async () => ({ size: Buffer.byteLength(JSON.stringify(document)) })),
      },
    });

    const response = await handlers.importBackup(authorizedEvent, request);

    expect(response.payload.status).toBe('unsupported_version');
    expect(files.confirmImport).not.toHaveBeenCalled();
    expect(backup.importData).not.toHaveBeenCalled();
  });

  it('rejects missing, malformed, and secret-bearing import files with safe statuses', async () => {
    const missingFile = createHarness({
      files: { statFile: vi.fn(async () => Promise.reject(new Error('private path detail'))) },
    });
    expect((await missingFile.handlers.importBackup(authorizedEvent, request)).payload.status).toBe(
      'invalid_file',
    );

    const malformedFile = createHarness({
      contents: '{not json',
      files: { statFile: vi.fn(async () => ({ size: 9 })) },
    });
    expect(
      (await malformedFile.handlers.importBackup(authorizedEvent, request)).payload.status,
    ).toBe('invalid_file');

    const secretFile = createHarness({
      contents: JSON.stringify({
        ...makeDocument(),
        data: {
          ...emptyData,
          users: [{ id: 'u', displayName: 'configured-key-value nvapi-SYNTHETIC-TOKEN' }],
        },
      }),
      configuredKey: 'configured-key-value',
      files: {
        statFile: vi.fn(async () => ({ size: MAX_BACKUP_FILE_BYTES })),
      },
    });
    expect((await secretFile.handlers.importBackup(authorizedEvent, request)).payload.status).toBe(
      'invalid_file',
    );
    expect(secretFile.files.confirmImport).not.toHaveBeenCalled();
    expect(secretFile.backup.importData).not.toHaveBeenCalled();
  });

  it('imports only after validation and explicit confirmation', async () => {
    const document = makeDocument();
    const { handlers, files, backup } = createHarness({
      contents: JSON.stringify(document),
      files: {
        statFile: vi.fn(async () => ({ size: Buffer.byteLength(JSON.stringify(document)) })),
      },
    });

    const response = await handlers.importBackup(authorizedEvent, request);

    expect(response.payload.status).toBe('imported');
    expect(files.confirmImport).toHaveBeenCalledOnce();
    expect(backup.importData).toHaveBeenCalledWith(document.data);
  });

  it('does not import when the user declines confirmation', async () => {
    const document = makeDocument();
    const { handlers, backup } = createHarness({
      contents: JSON.stringify(document),
      files: {
        statFile: vi.fn(async () => ({ size: Buffer.byteLength(JSON.stringify(document)) })),
        confirmImport: vi.fn(async () => false),
      },
    });

    expect((await handlers.importBackup(authorizedEvent, request)).payload.status).toBe(
      'cancelled',
    );
    expect(backup.importData).not.toHaveBeenCalled();
  });

  it('returns fixed failure statuses without echoing paths or vault errors', async () => {
    const failedWrite = createHarness({
      files: {
        writeAtomically: vi.fn(async () => {
          throw new Error('C:\\private\\backup.json contains configured-key-value');
        }),
      },
      configuredKey: 'configured-key-value',
    });
    const response = await failedWrite.handlers.exportBackup(authorizedEvent, request);
    expect(response.payload.status).toBe('failed');
    expect(JSON.stringify(response)).not.toContain('private');
    expect(JSON.stringify(response)).not.toContain('configured-key-value');

    const failedVault = createHarness();
    failedVault.vault.getKey.mockRejectedValue(new Error('secret vault error'));
    const vaultResponse = await failedVault.handlers.exportBackup(authorizedEvent, request);
    expect(vaultResponse.payload.status).toBe('failed');
    expect(JSON.stringify(vaultResponse)).not.toContain('secret vault error');
  });
});
