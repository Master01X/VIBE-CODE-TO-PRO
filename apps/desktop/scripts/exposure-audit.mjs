import { spawnSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { realpathSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';
import process from 'node:process';

const GIT_BUFFER_LIMIT = 128 * 1024 * 1024;
const MAX_GIT_OBJECT_BATCH_BYTES = 32 * 1024 * 1024;
const SKIPPED_DIRECTORY_NAMES = new Set(['.git']);
const NVIDIA_TOKEN = /\bnvapi-[A-Za-z0-9][A-Za-z0-9._-]{31,}/;
const SAFE_AUDIT_ERROR_CODES = new Set([
  'EACCES',
  'EBUSY',
  'EINVAL',
  'ELOOP',
  'EMFILE',
  'ENAMETOOLONG',
  'EIO',
  'ENFILE',
  'ENOBUFS',
  'ENOENT',
  'ENOTDIR',
  'EPERM',
]);
const ELECTRON_LOCK_FILES = new Set(['singletoncookie', 'singletonlock']);

const classifyAuditTarget = (filePath) => {
  const name = basename(filePath).toLowerCase();
  if (
    name === 'learn-to-vibe-code.sqlite3' ||
    name === 'learn-to-vibe-code.sqlite3-wal' ||
    name === 'learn-to-vibe-code.sqlite3-shm'
  ) {
    return 'database';
  }
  if (name === 'key-vault.json') return 'key_vault';
  if (name === 'ai-state.json') return 'ai_state';
  if (ELECTRON_LOCK_FILES.has(name)) return 'electron_lock';
  return 'other_file';
};

const toSecretBuffers = (secrets) => secrets.map((secret) => Buffer.from(secret, 'utf8'));

const containsSecret = (contents, secretBuffers) =>
  secretBuffers.some((secret) => contents.includes(secret)) ||
  NVIDIA_TOKEN.test(contents.toString('utf8'));

const normalizeForComparison = (filePath) => {
  const resolvedPath = resolve(filePath);
  return process.platform === 'win32' ? resolvedPath.toLowerCase() : resolvedPath;
};

const isWithinDirectory = (filePath, directoryPath) => {
  const pathFromDirectory = relative(directoryPath, filePath);
  return (
    pathFromDirectory === '' ||
    (pathFromDirectory !== '..' &&
      !pathFromDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(pathFromDirectory))
  );
};

/**
 * Resolves the platform's canonical path once per source root. On Windows this
 * expands 8.3 short names, which Git's `rev-parse --show-toplevel` can return
 * while Node's lexical path APIs keep the short alias.
 */
const canonicalizePath = (filePath) => {
  const resolvedPath = resolve(filePath);
  try {
    return realpathSync.native(resolvedPath);
  } catch {
    return resolvedPath;
  }
};

const isExcludedEnvironmentFile = (filePath, excludedEnvironmentFile) =>
  excludedEnvironmentFile !== undefined &&
  normalizeForComparison(filePath) === normalizeForComparison(excludedEnvironmentFile);

const runGit = (repository, args, input) => {
  const result = spawnSync('git', args, {
    cwd: repository,
    input,
    encoding: null,
    maxBuffer: GIT_BUFFER_LIMIT,
    windowsHide: true,
  });
  if (result.error || result.status !== 0 || !Buffer.isBuffer(result.stdout)) {
    const auditError = new Error('Git audit command failed.');
    auditError.code = SAFE_AUDIT_ERROR_CODES.has(result.error?.code)
      ? result.error.code
      : 'unknown';
    auditError.target = 'other_file';
    throw auditError;
  }
  return result.stdout;
};

const scanFile = async (filePath, secretBuffers, excludedEnvironmentFile, allowMissing = false) => {
  if (isExcludedEnvironmentFile(filePath, excludedEnvironmentFile)) return false;
  let contents;
  try {
    contents = await readFile(filePath);
  } catch (error) {
    if (allowMissing && error?.code === 'ENOENT') return false;
    const auditError = new Error('Audit file read failed.');
    auditError.code = SAFE_AUDIT_ERROR_CODES.has(error?.code) ? error.code : 'unknown';
    auditError.target = classifyAuditTarget(filePath);
    throw auditError;
  }
  return containsSecret(contents, secretBuffers);
};

const scanDirectories = async (directories, secretBuffers, excludedEnvironmentFile) => {
  const pendingDirectories = [...directories];
  let nextDirectoryIndex = 0;
  let found = false;
  const workers = Array.from({ length: 32 }, async () => {
    while (nextDirectoryIndex < pendingDirectories.length && !found) {
      const currentDirectory = pendingDirectories[nextDirectoryIndex];
      nextDirectoryIndex += 1;
      if (currentDirectory === undefined) continue;

      let entries;
      try {
        entries = await readdir(currentDirectory, { withFileTypes: true });
      } catch (error) {
        if (error?.code === 'ENOENT') continue;
        const auditError = new Error('Audit directory read failed.');
        auditError.code = SAFE_AUDIT_ERROR_CODES.has(error?.code) ? error.code : 'unknown';
        auditError.target = 'other_file';
        throw auditError;
      }

      for (const entry of entries) {
        const entryPath = resolve(currentDirectory, entry.name);
        if (containsSecret(Buffer.from(entry.name, 'utf8'), secretBuffers)) {
          found = true;
          break;
        }
        if (isExcludedEnvironmentFile(entryPath, excludedEnvironmentFile)) continue;
        if (entry.isDirectory()) {
          if (!SKIPPED_DIRECTORY_NAMES.has(entry.name)) pendingDirectories.push(entryPath);
        } else if (
          entry.isFile() &&
          (await scanFile(entryPath, secretBuffers, excludedEnvironmentFile, true))
        ) {
          found = true;
          break;
        }
      }
    }
  });
  await Promise.all(workers);
  return found;
};

const gitObjectsContainSecret = (repositoryRoot, secretBuffers) => {
  const objects = runGit(repositoryRoot, ['rev-list', '--objects', '--all'])
    .toString('utf8')
    .split(/\r?\n/)
    .filter(Boolean);

  if (objects.some((object) => containsSecret(Buffer.from(object, 'utf8'), secretBuffers))) {
    return true;
  }

  const objectIds = new Set();
  for (const object of objects) {
    objectIds.add(object.split(' ')[0]);
  }

  const indexEntries = runGit(repositoryRoot, ['ls-files', '--stage', '-z'])
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  for (const entry of indexEntries) {
    const metadata = entry.slice(0, entry.indexOf('\t'));
    const match = metadata.match(/^\d+ ([a-f\d]{40,64}) \d+$/);
    if (match) objectIds.add(match[1]);
  }

  const objectList = [...objectIds];
  const checkedObjects = runGit(
    repositoryRoot,
    ['cat-file', '--batch-check'],
    `${objectList.join('\n')}\n`,
  )
    .toString('utf8')
    .split(/\r?\n/)
    .filter(Boolean);
  if (
    checkedObjects.length !== objectList.length ||
    checkedObjects.some((object) => !/^[a-f\d]{40,64} (?:blob|tree|commit|tag) \d+$/.test(object))
  ) {
    throw new Error('Git object audit could not verify all objects.');
  }

  let batch = [];
  let batchBytes = 0;
  for (let index = 0; index < objectList.length; index += 1) {
    const objectSize = Number(checkedObjects[index].split(' ').at(-1));
    if (batch.length > 0 && batchBytes + objectSize > MAX_GIT_OBJECT_BATCH_BYTES) {
      const contents = runGit(repositoryRoot, ['cat-file', '--batch'], `${batch.join('\n')}\n`);
      if (containsSecret(contents, secretBuffers)) return true;
      batch = [];
      batchBytes = 0;
    }
    batch.push(objectList[index]);
    batchBytes += objectSize;
  }
  if (batch.length > 0) {
    const contents = runGit(repositoryRoot, ['cat-file', '--batch'], `${batch.join('\n')}\n`);
    if (containsSecret(contents, secretBuffers)) return true;
  }
  return false;
};

/**
 * @param {{
 *   secrets: string[];
 *   directories: string[];
 *   files?: string[];
 *   worktreeDirectories?: string[];
 *   exportPath: string;
 *   repository: string;
 *   excludedEnvironmentFile?: string;
 * }} input
 */
export const auditSecretExposureDetailed = async (input) => {
  const {
    secrets,
    directories,
    files = [],
    worktreeDirectories = [],
    exportPath,
    repository,
    excludedEnvironmentFile,
  } = input;
  if (
    !Array.isArray(secrets) ||
    secrets.length === 0 ||
    secrets.some((secret) => typeof secret !== 'string' || secret.length < 8) ||
    !Array.isArray(directories) ||
    !Array.isArray(files) ||
    !Array.isArray(worktreeDirectories) ||
    typeof exportPath !== 'string' ||
    typeof repository !== 'string'
  ) {
    return { passed: false, category: 'invalid_input' };
  }

  const secretBuffers = toSecretBuffers(secrets);
  const excludedEnvironmentPath =
    excludedEnvironmentFile === undefined ? undefined : canonicalizePath(excludedEnvironmentFile);
  let auditStage = 'export';

  try {
    if (await scanFile(canonicalizePath(exportPath), secretBuffers, excludedEnvironmentPath)) {
      return { passed: false, category: 'export' };
    }
    auditStage = 'user_data';
    for (const file of files) {
      if (await scanFile(canonicalizePath(file), secretBuffers, excludedEnvironmentPath)) {
        return { passed: false, category: 'app_data_or_logs' };
      }
    }
    auditStage = 'logs';
    if (
      await scanDirectories(
        directories.map(canonicalizePath),
        secretBuffers,
        excludedEnvironmentPath,
      )
    ) {
      return { passed: false, category: 'app_data_or_logs' };
    }
    auditStage = 'other_worktree';
    if (
      await scanDirectories(
        worktreeDirectories.map(canonicalizePath),
        secretBuffers,
        excludedEnvironmentPath,
      )
    ) {
      return { passed: false, category: 'other_worktree' };
    }
    auditStage = 'working_tree';
    const repositoryRoot = canonicalizePath(
      runGit(repository, ['rev-parse', '--show-toplevel']).toString('utf8').trim(),
    );
    const repositoryCoveredByWorktree = worktreeDirectories.some((directory) =>
      isWithinDirectory(repositoryRoot, canonicalizePath(directory)),
    );
    if (
      !repositoryCoveredByWorktree &&
      (await scanDirectories([repositoryRoot], secretBuffers, excludedEnvironmentPath))
    ) {
      return { passed: false, category: 'working_tree' };
    }
    auditStage = 'git_history';
    if (gitObjectsContainSecret(repositoryRoot, secretBuffers)) {
      return { passed: false, category: 'git_history' };
    }
    return { passed: true, category: 'clean' };
  } catch (error) {
    const errorCode = SAFE_AUDIT_ERROR_CODES.has(error?.code) ? error.code : 'unknown';
    const errorTarget = [
      'ai_state',
      'database',
      'electron_lock',
      'key_vault',
      'other_file',
    ].includes(error?.target)
      ? error.target
      : 'other_file';
    return { passed: false, category: `audit_error_${auditStage}`, errorCode, errorTarget };
  }
};

export const auditSecretExposure = async (input) =>
  (await auditSecretExposureDetailed(input)).passed;
