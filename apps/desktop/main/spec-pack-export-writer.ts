import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, isAbsolute } from 'node:path';
import { isSafeExportPath } from '@learn-to-vibe-code/shared';

const MAX_FOLDER_TRIES = 100;

const isExists = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'EEXIST';

/**
 * Writes a Spec Pack export into a new folder inside `parent`: `<name>`, or `<name> (2)` and
 * so on when that exists, so an earlier export is never overwritten. Every path is checked
 * again here and must stay inside the new folder. Returns the folder's path.
 */
export const writeSpecPackExport = async (
  parent: string,
  folderName: string,
  files: readonly { path: string; text: string }[],
): Promise<string> => {
  let folder = '';
  for (let n = 1; n <= MAX_FOLDER_TRIES && !folder; n += 1) {
    const candidate = join(parent, n === 1 ? folderName : `${folderName} (${n})`);
    try {
      await mkdir(candidate);
      folder = candidate;
    } catch (error) {
      if (!isExists(error)) throw error;
    }
  }
  if (!folder) throw new Error('Could not create a new export folder there. Choose another place.');

  for (const file of files) {
    const target = join(folder, ...file.path.split('/'));
    const inside = relative(folder, target);
    if (!isSafeExportPath(file.path) || !inside || inside.startsWith('..') || isAbsolute(inside)) {
      throw new Error('An export file path was not allowed.');
    }
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.text, { encoding: 'utf8', flag: 'wx' });
  }
  return folder;
};
