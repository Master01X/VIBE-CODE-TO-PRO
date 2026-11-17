import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import { createWorkspaceSettingsIpcHandlers } from '../main/workspace-settings-ipc.js';
import { WorkspaceSettingsStore } from '../main/workspace-settings.js';

const RENDERER_URL = 'file:///app/renderer/index.html';
const authorizedSender = { senderFrame: { url: RENDERER_URL } };
const unauthorizedSender = { senderFrame: { url: 'https://example.invalid/' } };
const emptyRequest = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} };

describe('workspace settings', () => {
  let directory: string;
  let store: WorkspaceSettingsStore;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'ltvc-workspace-settings-'));
    store = new WorkspaceSettingsStore(directory);
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('persists and clears the selected absolute folder path', async () => {
    const folderPath = resolve(directory, 'projects');

    await expect(store.getFolderPath()).resolves.toBeNull();
    await store.setFolderPath(folderPath);
    await expect(store.getFolderPath()).resolves.toBe(folderPath);
    await store.setFolderPath(null);
    await expect(store.getFolderPath()).resolves.toBeNull();
  });

  it('rejects invalid saved paths instead of returning them to the renderer', async () => {
    await writeFile(
      join(directory, 'workspace-settings.json'),
      JSON.stringify({ version: 1, folderPath: 'relative/path' }),
    );

    await expect(store.getFolderPath()).rejects.toThrow(
      'The saved workspace folder setting is invalid.',
    );
  });

  it('saves a folder chosen from the native dialog and keeps it when selection is cancelled', async () => {
    const folderPath = resolve(directory, 'projects');
    const chooseFolder = vi.fn<() => Promise<string | null>>().mockResolvedValue(folderPath);
    const handlers = createWorkspaceSettingsIpcHandlers({
      store,
      expectedRendererUrl: RENDERER_URL,
      chooseFolder,
    });

    await expect(handlers.chooseFolder(authorizedSender, emptyRequest)).resolves.toEqual({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { status: 'selected', folderPath },
    });
    chooseFolder.mockResolvedValue(null);
    await expect(handlers.chooseFolder(authorizedSender, emptyRequest)).resolves.toMatchObject({
      payload: { status: 'cancelled', folderPath: null },
    });
    await expect(handlers.getFolder(authorizedSender, emptyRequest)).resolves.toMatchObject({
      payload: { folderPath },
    });
  });

  it('clears the stored folder and rejects untrusted IPC callers', async () => {
    const folderPath = resolve(directory, 'projects');
    await store.setFolderPath(folderPath);
    const handlers = createWorkspaceSettingsIpcHandlers({
      store,
      expectedRendererUrl: RENDERER_URL,
      chooseFolder: async () => null,
    });

    await expect(handlers.clearFolder(authorizedSender, emptyRequest)).resolves.toMatchObject({
      payload: { folderPath: null },
    });
    await expect(handlers.getFolder(unauthorizedSender, emptyRequest)).rejects.toThrow(
      'Unauthorized IPC sender.',
    );
  });
});
