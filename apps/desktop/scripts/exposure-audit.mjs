import { spawnSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { basename, relative, resolve, sep } from 'node:path';

const GIT_BUFFER_LIMIT = 128 * 1024 * 1024;
const GIT_OBJECT_BATCH_SIZE = 16;
const SKIPPED_DIRECTORY_NAMES = new Set(['.git', 'node_modules']);

const containsSecret = (contents, secrets) =>
  secrets.some((secret) => contents.includes(Buffer.from(secret, 'utf8')));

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

const isEnvironmentFile = (filePath, excludedEnvironmentFile) => {
  const resolvedPath = resolve(filePath);
  return (
    basename(resolvedPath).startsWith('.env') ||
    (excludedEnvironmentFile !== undefined &&
      resolvedPath.toLowerCase() === resolve(excludedEnvironmentFile).toLowerCase())
  );
};

const scanFile = async (filePath, secrets, excludedEnvironmentFile) => {
  if (isEnvironmentFile(filePath, excludedEnvironmentFile)) return false;
  const contents = await readFile(filePath);
  return containsSecret(contents, secrets);
};

const scanDirectory = async (directory, secrets, excludedEnvironmentFile) => {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }

  for (const entry of entries) {
    const entryPath = resolve(directory, entry.name);
    if (containsSecret(Buffer.from(entry.name, 'utf8'), secrets)) return true;
    if (isEnvironmentFile(entryPath, excludedEnvironmentFile)) continue;
    if (entry.isDirectory()) {
      if (SKIPPED_DIRECTORY_NAMES.has(entry.name)) continue;
      if (await scanDirectory(entryPath, secrets, excludedEnvironmentFile)) return true;
    } else if (entry.isFile() && (await scanFile(entryPath, secrets, excludedEnvironmentFile))) {
      return true;
    }
  }
  return false;
};

const repositoryFilesContainSecret = async (repositoryRoot, secrets, excludedEnvironmentFile) => {
  const files = runGit(repositoryRoot, [
    'ls-files',
    '--cached',
    '--others',
    '--exclude-standard',
    '-z',
  ])
    .toString('utf8')
    .split('\0')
    .filter(Boolean);

  for (const file of files) {
    if (containsSecret(Buffer.from(file, 'utf8'), secrets)) return true;
    const filePath = resolve(repositoryRoot, file);
    const pathFromRepository = relative(repositoryRoot, filePath);
    if (
      pathFromRepository === '..' ||
      pathFromRepository.startsWith(`..${sep}`) ||
      isEnvironmentFile(filePath, excludedEnvironmentFile)
    ) {
      continue;
    }
    try {
      const metadata = await lstat(filePath);
      if (metadata.isFile() && (await scanFile(filePath, secrets, excludedEnvironmentFile))) {
        return true;
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
  return false;
};

const gitObjectsContainSecret = (repositoryRoot, secrets, excludedEnvironmentFile) => {
  const objects = runGit(repositoryRoot, ['rev-list', '--objects', '--all'])
    .toString('utf8')
    .split(/\r?\n/)
    .filter(Boolean);

  if (objects.some((object) => containsSecret(Buffer.from(object, 'utf8'), secrets))) {
    return true;
  }

  const objectIds = new Set();
  const environmentObjectIds = new Set();
  for (const object of objects) {
    const [objectId, ...pathParts] = object.split(' ');
    const objectPath = pathParts.join(' ');
    if (
      objectPath.length > 0 &&
      isEnvironmentFile(resolve(repositoryRoot, objectPath), excludedEnvironmentFile)
    ) {
      environmentObjectIds.add(objectId);
      continue;
    }
    objectIds.add(objectId);
  }

  const indexEntries = runGit(repositoryRoot, ['ls-files', '--stage', '-z'])
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  for (const entry of indexEntries) {
    const separator = entry.indexOf('\t');
    const metadata = entry.slice(0, separator);
    const path = entry.slice(separator + 1);
    const match = metadata.match(/^\d+ ([a-f\d]{40,64}) \d+$/);
    if (isEnvironmentFile(resolve(repositoryRoot, path), excludedEnvironmentFile)) {
      if (match) environmentObjectIds.add(match[1]);
      continue;
    }
    if (match) objectIds.add(match[1]);
  }

  for (const objectId of environmentObjectIds) objectIds.delete(objectId);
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
    if (containsSecret(contents, secrets)) return true;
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

  try {
    if (await scanFile(exportPath, secrets, excludedEnvironmentFile)) {
      return { passed: false, category: 'export' };
    }
    for (const directory of directories) {
      if (await scanDirectory(directory, secrets, excludedEnvironmentFile)) {
        return { passed: false, category: 'app_data_or_logs' };
      }
    }
    for (const directory of worktreeDirectories) {
      if (await scanDirectory(directory, secrets, excludedEnvironmentFile)) {
        return { passed: false, category: 'other_worktree' };
      }
    }
    const repositoryRoot = runGit(repository, ['rev-parse', '--show-toplevel'])
      .toString('utf8')
      .trim();
    if (await repositoryFilesContainSecret(repositoryRoot, secrets, excludedEnvironmentFile)) {
      return { passed: false, category: 'working_tree' };
    }
    if (gitObjectsContainSecret(repositoryRoot, secrets, excludedEnvironmentFile)) {
      return { passed: false, category: 'git_history' };
    }
    return { passed: true, category: 'clean' };
  } catch {
    return { passed: false, category: 'audit_error' };
  }
};

export const auditSecretExposure = async (input) =>
  (await auditSecretExposureDetailed(input)).passed;
