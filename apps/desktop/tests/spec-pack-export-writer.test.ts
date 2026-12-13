import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { writeSpecPackExport } from '../main/spec-pack-export-writer.js';

describe('writeSpecPackExport', () => {
  let parent = '';
  afterEach(async () => {
    if (parent) await rm(parent, { recursive: true, force: true });
    parent = '';
  });

  it('writes files and subfolders into a new folder, and never overwrites an earlier export', async () => {
    parent = await mkdtemp(join(tmpdir(), 'vibely-export-'));
    const files = [
      { path: 'README.md', text: '# Readme\n' },
      { path: 'prompts/bug-report.md', text: '# Bug report\n' },
      { path: 'db/schema.sql', text: 'CREATE TABLE habits (id INTEGER);\n' },
    ];

    const first = await writeSpecPackExport(parent, 'Focus Spec Pack', files);
    expect(first).toBe(join(parent, 'Focus Spec Pack'));
    expect(await readFile(join(first, 'prompts', 'bug-report.md'), 'utf8')).toBe('# Bug report\n');
    expect(await readFile(join(first, 'db', 'schema.sql'), 'utf8')).toContain('CREATE TABLE');

    const second = await writeSpecPackExport(parent, 'Focus Spec Pack', [
      { path: 'README.md', text: 'newer' },
    ]);
    expect(second).toBe(join(parent, 'Focus Spec Pack (2)'));
    expect(await readFile(join(first, 'README.md'), 'utf8')).toBe('# Readme\n');
    expect((await readdir(parent)).sort()).toEqual(['Focus Spec Pack', 'Focus Spec Pack (2)']);
  });

  it('refuses a path that leaves the folder', async () => {
    parent = await mkdtemp(join(tmpdir(), 'vibely-export-'));
    await expect(
      writeSpecPackExport(parent, 'Pack', [{ path: '../escape.md', text: 'x' }]),
    ).rejects.toThrow('not allowed');
    await expect(readFile(join(parent, 'escape.md'), 'utf8')).rejects.toThrow();
  });
});
