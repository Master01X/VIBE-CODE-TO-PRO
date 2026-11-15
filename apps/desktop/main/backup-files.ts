import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

export const writeBackupAtomically = async (
  targetPath: string,
  contents: string,
): Promise<void> => {
  const temporaryPath = join(dirname(targetPath), `.${basename(targetPath)}.${randomUUID()}.tmp`);

  try {
    await mkdir(dirname(targetPath), { recursive: true });
    await writeFile(temporaryPath, contents, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    await rename(temporaryPath, targetPath);
  } catch (error) {
    try {
      await rm(temporaryPath, { force: true });
    } catch {
      throw new Error('Backup file could not be written.');
    }

    throw error;
  }
};
