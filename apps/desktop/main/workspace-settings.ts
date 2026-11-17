import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { writeBackupAtomically } from './backup-files.js';

const WORKSPACE_SETTINGS_FILE = 'workspace-settings.json';
const WORKSPACE_SETTINGS_VERSION = 1;
const WORKSPACE_SETTINGS_ERROR = 'The workspace folder setting could not be read.';
const WORKSPACE_SETTINGS_INVALID = 'The saved workspace folder setting is invalid.';
const WORKSPACE_SETTINGS_WRITE_ERROR = 'The workspace folder setting could not be saved.';

const isMissingFile = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code?: unknown }).code === 'ENOENT';

export class WorkspaceSettingsStore {
  private readonly filePath: string;

  constructor(directory: string) {
    this.filePath = join(directory, WORKSPACE_SETTINGS_FILE);
  }

  async getFolderPath(): Promise<string | null> {
    let contents: string;
    try {
      contents = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (isMissingFile(error)) return null;
      throw new Error(WORKSPACE_SETTINGS_ERROR, { cause: error });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(contents);
    } catch {
      throw new Error(WORKSPACE_SETTINGS_INVALID);
    }
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed) ||
      !('version' in parsed) ||
      parsed.version !== WORKSPACE_SETTINGS_VERSION ||
      !('folderPath' in parsed) ||
      !(
        parsed.folderPath === null ||
        (typeof parsed.folderPath === 'string' &&
          parsed.folderPath.length <= 4_096 &&
          isAbsolute(parsed.folderPath))
      ) ||
      Object.keys(parsed).length !== 2
    ) {
      throw new Error(WORKSPACE_SETTINGS_INVALID);
    }

    return parsed.folderPath;
  }

  async setFolderPath(folderPath: string | null): Promise<void> {
    if (
      folderPath !== null &&
      (folderPath.length === 0 || folderPath.length > 4_096 || !isAbsolute(folderPath))
    ) {
      throw new Error(WORKSPACE_SETTINGS_INVALID);
    }

    try {
      await writeBackupAtomically(
        this.filePath,
        JSON.stringify({ version: WORKSPACE_SETTINGS_VERSION, folderPath }),
      );
    } catch {
      throw new Error(WORKSPACE_SETTINGS_WRITE_ERROR);
    }
  }
}
