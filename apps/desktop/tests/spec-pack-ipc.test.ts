import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInMemoryDatabase } from '@learn-to-vibe-code/db';
import { IPC_SCHEMA_VERSION, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { createSpecPackIpcHandlers, exportFolderName } from '../main/spec-pack-ipc.js';

const rendererUrl = 'file:///app/index.html';
const authorizedEvent = { senderFrame: { url: rendererUrl } };
const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} };

const initialContent: SpecPackContent = {
  projectName: 'Focus Garden',
  toolSessions: {
    'assumption-hunter': {
      result: 'Four assumptions identified.',
    },
  },
  outputs: {
    pipelineSheet: 'A local habit tracker.',
    prd: '',
    storiesAndFlow: '',
    mvpList: '',
    schemaSql: '',
    architecture: '',
    wireframes: '',
    interview: '',
  },
};

const exportFiles = [
  { path: 'README.md', text: '# Focus Garden: Spec Pack\n' },
  { path: 'docs/IDEA.md', text: '# Pipeline sheet\n\nA local habit tracker.\n' },
];
const exportRequest = {
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: { projectName: 'Focus Garden', files: exportFiles },
};

const createHarness = () => {
  const database = createInMemoryDatabase();
  const files = {
    chooseFolder: vi.fn(async (): Promise<string | undefined> => 'C:\\Users\\me\\Documents'),
    writeExport: vi.fn(async (parent: string, folderName: string) => `${parent}\\${folderName}`),
  };
  const handlers = createSpecPackIpcHandlers({
    repositories: database.repositories,
    expectedRendererUrl: rendererUrl,
    files,
  });
  return { database, files, handlers };
};

describe('Spec Pack IPC handlers', () => {
  let database: ReturnType<typeof createInMemoryDatabase> | undefined;
  afterEach(() => {
    database?.close();
    database = undefined;
  });

  it('stores and loads a single local Spec Pack without exposing local identity records', () => {
    const harness = createHarness();
    database = harness.database;
    expect(harness.handlers.get(authorizedEvent, request).payload.pack).toBeNull();

    const saved = harness.handlers.save(authorizedEvent, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { content: initialContent },
    }).payload.pack;
    const loaded = harness.handlers.get(authorizedEvent, request).payload.pack;

    expect(saved.content).toEqual(initialContent);
    expect(saved.version).toBe(1);
    expect(loaded).toEqual(saved);
    expect(JSON.stringify(loaded)).not.toContain('local-user');
  });

  it('writes the export files into a new folder in the chosen place, and reports cancellation', async () => {
    const harness = createHarness();
    database = harness.database;

    const exported = await harness.handlers.export(authorizedEvent, exportRequest);
    expect(exported.payload).toEqual({
      status: 'exported',
      folder: 'C:\\Users\\me\\Documents\\Focus Garden Spec Pack',
      count: 2,
    });
    expect(harness.files.writeExport).toHaveBeenCalledWith(
      'C:\\Users\\me\\Documents',
      'Focus Garden Spec Pack',
      exportFiles,
    );

    harness.files.chooseFolder.mockResolvedValueOnce(undefined);
    expect((await harness.handlers.export(authorizedEvent, exportRequest)).payload).toEqual({
      status: 'cancelled',
    });
    expect(harness.files.writeExport).toHaveBeenCalledOnce();
  });

  it('refuses export paths that could leave the folder, before any dialog opens', async () => {
    const harness = createHarness();
    database = harness.database;
    for (const path of [
      '../outside.md',
      'C:/Windows/evil.md',
      '/etc/evil.md',
      'docs\\evil.md',
      'a/b/c/d.md',
      'run.exe',
      'con.md',
      'docs/.hidden.md',
    ]) {
      await expect(
        harness.handlers.export(authorizedEvent, {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { projectName: 'x', files: [{ path, text: 'x' }] },
        }),
        path,
      ).rejects.toThrow();
    }
    await expect(
      harness.handlers.export(authorizedEvent, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          projectName: 'x',
          files: [
            { path: 'README.md', text: 'a' },
            { path: 'readme.md', text: 'b' },
          ],
        },
      }),
    ).rejects.toThrow();
    expect(harness.files.chooseFolder).not.toHaveBeenCalled();
  });

  it('names the folder after the project, safely', () => {
    expect(exportFolderName('Focus Garden')).toBe('Focus Garden Spec Pack');
    expect(exportFolderName('  a/b:c*?  ')).toBe('a-b-c-- Spec Pack');
    expect(exportFolderName('')).toBe('My project Spec Pack');
    expect(exportFolderName('trailing dots...')).toBe('trailing dots Spec Pack');
  });

  it('rejects untrusted renderers before saving or opening an export dialog', async () => {
    const harness = createHarness();
    database = harness.database;
    const untrusted = { senderFrame: { url: 'https://example.invalid/' } };

    expect(() => harness.handlers.get(untrusted, request)).toThrow('Unauthorized IPC sender.');
    expect(() =>
      harness.handlers.save(untrusted, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { content: initialContent },
      }),
    ).toThrow('Unauthorized IPC sender.');
    await expect(harness.handlers.export(untrusted, exportRequest)).rejects.toThrow(
      'Unauthorized IPC sender.',
    );
    expect(harness.files.chooseFolder).not.toHaveBeenCalled();
  });
});
