import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInMemoryDatabase } from '@learn-to-vibe-code/db';
import { IPC_SCHEMA_VERSION, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { createSpecPackIpcHandlers } from '../main/spec-pack-ipc.js';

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

const createHarness = (options?: {
  chooseSavePath?: (
    suggestedName: string,
    format: 'markdown' | 'pdf',
  ) => Promise<string | undefined>;
  writeText?: (filePath: string, text: string) => Promise<void>;
  writePdf?: (filePath: string, markdown: string) => Promise<void>;
}) => {
  const database = createInMemoryDatabase();
  const files = {
    chooseSavePath: vi.fn(options?.chooseSavePath ?? (async () => 'C:\\private\\Focus Garden.md')),
    writeText: vi.fn(options?.writeText ?? (async () => undefined)),
    writePdf: vi.fn(options?.writePdf ?? (async () => undefined)),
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

  it('exports validated Markdown through the user-selected path and reports cancellation', async () => {
    const harness = createHarness();
    database = harness.database;
    const requestWithContent = {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { content: initialContent },
    };

    const exported = await harness.handlers.export(authorizedEvent, requestWithContent);
    expect(exported.payload.status).toBe('exported');
    expect(harness.files.chooseSavePath).toHaveBeenCalledWith('Focus Garden.md', 'markdown');
    expect(harness.files.writeText).toHaveBeenCalledWith(
      'C:\\private\\Focus Garden.md',
      expect.stringContaining('# Spec Pack: Focus Garden'),
    );
    expect(JSON.stringify(exported)).not.toContain('C:\\private');

    vi.mocked(harness.files.chooseSavePath).mockResolvedValueOnce(undefined);
    expect(
      (await harness.handlers.export(authorizedEvent, requestWithContent)).payload.status,
    ).toBe('cancelled');
    expect(harness.files.writeText).toHaveBeenCalledOnce();
  });

  it('exports a PDF through the PDF writer and selected path', async () => {
    const harness = createHarness({
      chooseSavePath: async () => 'C:\\private\\Focus Garden.pdf',
    });
    database = harness.database;

    const exported = await harness.handlers.export(authorizedEvent, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { content: initialContent, format: 'pdf' },
    });

    expect(exported.payload.status).toBe('exported');
    expect(harness.files.chooseSavePath).toHaveBeenCalledWith('Focus Garden.pdf', 'pdf');
    expect(harness.files.writePdf).toHaveBeenCalledWith(
      'C:\\private\\Focus Garden.pdf',
      expect.stringContaining('# Spec Pack: Focus Garden'),
    );
    expect(harness.files.writeText).not.toHaveBeenCalled();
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
    await expect(
      harness.handlers.export(untrusted, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { content: initialContent },
      }),
    ).rejects.toThrow('Unauthorized IPC sender.');
    expect(harness.files.chooseSavePath).not.toHaveBeenCalled();
  });
});
