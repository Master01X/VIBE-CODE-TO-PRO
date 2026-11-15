import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeBackupAtomically } from '../main/backup-files.js';

describe('atomic backup file writing', () => {
  it('replaces the selected file atomically and leaves no temporary files', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'vibe-backup-'));
    const targetPath = join(directory, 'backup.json');

    try {
      await writeFile(targetPath, 'old backup', 'utf8');
      await writeBackupAtomically(targetPath, '{"formatVersion":1}\n');

      expect(await readFile(targetPath, 'utf8')).toBe('{"formatVersion":1}\n');
      expect(await readdir(directory)).toEqual(['backup.json']);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
