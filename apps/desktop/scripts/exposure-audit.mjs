import { spawnSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { realpathSync } from 'node:fs';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { relative, resolve, sep } from 'node:path';
import process from 'node:process';

const GIT_BUFFER_LIMIT = 128 * 1024 * 1024;
const GIT_OBJECT_BATCH_SIZE = 16;
const SKIPPED_DIRECTORY_NAMES = new Set(['.git']);
const NVIDIA_TOKEN = /\bnvapi-[A-Za-z0-9][A-Za-z0-9._-]{31,}/;

const toSecretBuffers = (secrets) => secrets.map((secret) => Buffer.from(secret, 'utf8'));

const containsSecret = (contents, secretBuffers) =>
  secretBuffers.some((secret) => contents.includes(secret)) ||
  NVIDIA_TOKEN.test(contents.toString('utf8'));

const normalizeForComparison = (filePath) => {
  const resolvedPath = resolve(filePath);
  return process.platform === 'win32' ? resolvedPath.toLowerCase() : resolvedPath;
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
    throw new Error('Git audit command failed.');
  }
  return result.stdout;
};

const scanFile = async (filePath, secretBuffers, excludedEnvironmentFile) => {
  if (isExcludedEnvironmentFile(filePath, excludedEnvironmentFile)) return false;
  const contents = await readFile(filePath);
  return containsSecret(contents, secretBuffers);
};

const scanDirectory = async (directory, secretBuffers, excludedEnvironmentFile) => {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }

  for (const entry of entries) {
    const entryPath = resolve(directory, entry.name);
    if (containsSecret(Buffer.from(entry.name, 'utf8'), secretBuffers)) return true;
    if (isExcludedEnvironmentFile(entryPath, excludedEnvironmentFile)) continue;
    if (entry.isDirectory()) {
      if (SKIPPED_DIRECTORY_NAMES.has(entry.name)) continue;
      if (await scanDirectory(entryPath, secretBuffers, excludedEnvironmentFile)) return true;
    } else if (
      entry.isFile() &&
      (await scanFile(entryPath, secretBuffers, excludedEnvironmentFile))
    ) {
      return true;
    }
  }
  return false;
};

const listRepositoryFiles = (repositoryRoot) => {
  const files = new Set();
  const listings = [
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    ['ls-files', '--others', '--ignored', '--exclude-standard', '-z'],
  ];
  for (const args of listings) {
    for (const file of runGit(repositoryRoot, args).toString('utf8').split('\0')) {
      if (file.length > 0) files.add(file);
    }
  }
  return [...files];
};

const repositoryFilesContainSecret = async (
  repositoryRoot,
  secretBuffers,
  excludedEnvironmentFile,
) => {
  for (const file of listRepositoryFiles(repositoryRoot)) {
    if (containsSecret(Buffer.from(file, 'utf8'), secretBuffers)) return true;
    const filePath = resolve(repositoryRoot, file);
    const pathFromRepository = relative(repositoryRoot, filePath);
    if (
      pathFromRepository === '..' ||
      pathFromRepository.startsWith(`..${sep}`) ||
      isExcludedEnvironmentFile(filePath, excludedEnvironmentFile)
    ) {
      continue;
    }
    try {
      const metadata = await lstat(filePath);
      if (metadata.isFile() && (await scanFile(filePath, secretBuffers, excludedEnvironmentFile))) {
        return true;
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  return false;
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

  for (let index = 0; index < objectList.length; index += GIT_OBJECT_BATCH_SIZE) {
    const batch = objectList.slice(index, index + GIT_OBJECT_BATCH_SIZE);
    const contents = runGit(repositoryRoot, ['cat-file', '--batch'], `${batch.join('\n')}\n`);
    if (containsSecret(contents, secretBuffers)) return true;
  }
  return false;
};

export const auditSecretExposureDetailed = async ({
  secrets,
  directories,
  worktreeDirectories = [],
  exportPath,
  repository,
  excludedEnvironmentFile,
}) => {
  if (
    !Array.isArray(secrets) ||
    secrets.length === 0 ||
    secrets.some((secret) => typeof secret !== 'string' || secret.length < 8) ||
    !Array.isArray(directories) ||
    !Array.isArray(worktreeDirectories) ||
    typeof exportPath !== 'string' ||
    typeof repository !== 'string'
  ) {
    return { passed: false, category: 'invalid_input' };
  }

  const secretBuffers = toSecretBuffers(secrets);
  const excludedEnvironmentPath =
    excludedEnvironmentFile === undefined ? undefined : canonicalizePath(excludedEnvironmentFile);

  try {
    if (await scanFile(canonicalizePath(exportPath), secretBuffers, excludedEnvironmentPath)) {
      return { passed: false, category: 'export' };
    }
    for (const directory of directories) {
      if (
        await scanDirectory(canonicalizePath(directory), secretBuffers, excludedEnvironmentPath)
      ) {
        return { passed: false, category: 'app_data_or_logs' };
      }
    }
    for (const directory of worktreeDirectories) {
      if (
        await scanDirectory(canonicalizePath(directory), secretBuffers, excludedEnvironmentPath)
      ) {
        return { passed: false, category: 'other_worktree' };
      }
    }
    const repositoryRoot = canonicalizePath(
      runGit(repository, ['rev-parse', '--show-toplevel']).toString('utf8').trim(),
    );
    if (
      await repositoryFilesContainSecret(repositoryRoot, secretBuffers, excludedEnvironmentPath)
    ) {
      return { passed: false, category: 'working_tree' };
    }
    if (gitObjectsContainSecret(repositoryRoot, secretBuffers)) {
      return { passed: false, category: 'git_history' };
    }
    return { passed: true, category: 'clean' };
  } catch {
    return { passed: false, category: 'audit_error' };
  }
};

export const auditSecretExposure = async (input) =>
  (await auditSecretExposureDetailed(input)).passed;
