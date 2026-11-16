import { execFileSync, execSync } from 'node:child_process';
import { mkdtemp, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { auditSecretExposure, auditSecretExposureDetailed } from '../scripts/exposure-audit.mjs';

const activeSecret = 'synthetic-active-secret-123456789';
const anotherSecret = 'synthetic-second-secret-987654321';
const syntheticNvidiaToken = `nvapi-${'A'.repeat(48)}`;
const documentedPlaceholder = ['nvapi', 'TEST', '000'].join('-');
const temporaryDirectories: string[] = [];

const createAuditFixture = async () => {
  const root = await mkdtemp(join(tmpdir(), 'lvc-exposure-audit-'));
  temporaryDirectories.push(root);
  const repository = join(root, 'repository');
  const userData = join(root, 'user-data');
  const logs = join(root, 'logs');
  await Promise.all([mkdir(repository), mkdir(userData), mkdir(logs)]);
  execFileSync('git', ['init', '--quiet'], { cwd: repository });
  execFileSync('git', ['config', 'user.email', 'demo@example.invalid'], { cwd: repository });
  execFileSync('git', ['config', 'user.name', 'Synthetic Demo'], { cwd: repository });
  await writeFile(join(repository, 'source.txt'), 'synthetic source');
  await writeFile(join(repository, '.gitignore'), 'node_modules/\n.env*\ncoverage/\n');
  execFileSync('git', ['add', 'source.txt', '.gitignore'], { cwd: repository });
  execFileSync('git', ['commit', '--quiet', '-m', 'synthetic fixture'], { cwd: repository });
  const exportPath = join(root, 'backup.json');
  await writeFile(exportPath, '{"data":"synthetic backup"}');

  return {
    directories: [userData, logs],
    exportPath,
    repository,
    root,
    userData,
    logs,
  };
};

const windowsShortPathAlias = (filePath: string): string | undefined => {
  if (process.platform !== 'win32') return undefined;
  try {
    const shortPath = execSync(`for %I in ("${filePath}") do @echo %~sI`, {
      encoding: 'utf8',
      windowsHide: true,
    }).trim();
    return shortPath.length > 0 && shortPath.toLowerCase() !== filePath.toLowerCase()
      ? shortPath
      : undefined;
  } catch {
    return undefined;
  }
};

type AuditOverrides = { excludedEnvironmentFile?: string; repository?: string };

const audit = (
  fixture: Awaited<ReturnType<typeof createAuditFixture>>,
  overrides: AuditOverrides = {},
) =>
  auditSecretExposure({
    secrets: [activeSecret, anotherSecret],
    directories: fixture.directories,
    exportPath: fixture.exportPath,
    repository: fixture.repository,
    excludedEnvironmentFile: join(fixture.root, '.env.demo'),
    ...overrides,
  });

const auditDetailed = (
  fixture: Awaited<ReturnType<typeof createAuditFixture>>,
  overrides: AuditOverrides = {},
) =>
  auditSecretExposureDetailed({
    secrets: [activeSecret, anotherSecret],
    directories: fixture.directories,
    exportPath: fixture.exportPath,
    repository: fixture.repository,
    excludedEnvironmentFile: join(fixture.root, '.env.demo'),
    ...overrides,
  });

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('demo exposure audit', () => {
  it('scans explicitly enumerated local application data files', async () => {
    const fixture = await createAuditFixture();
    const databaseFile = join(fixture.root, 'application.sqlite3');
    await writeFile(databaseFile, `synthetic database ${activeSecret}`);

    const auditInput = {
      secrets: [activeSecret],
      directories: [],
      files: [databaseFile],
      exportPath: fixture.exportPath,
      repository: fixture.repository,
      excludedEnvironmentFile: join(fixture.root, '.env.demo'),
    };
    const result = await auditSecretExposureDetailed(auditInput);

    expect(result).toEqual({ passed: false, category: 'app_data_or_logs' });
    expect(JSON.stringify(result)).not.toContain(activeSecret);
  });

  it('returns only a safe category when a secret is found in another worktree', async () => {
    const fixture = await createAuditFixture();
    const otherWorktree = join(fixture.root, 'other-worktree');
    await mkdir(otherWorktree);
    await writeFile(join(otherWorktree, 'state.json'), activeSecret);

    const result = await auditSecretExposureDetailed({
      secrets: [activeSecret, anotherSecret],
      directories: fixture.directories,
      worktreeDirectories: [otherWorktree],
      exportPath: fixture.exportPath,
      repository: fixture.repository,
      excludedEnvironmentFile: join(fixture.root, '.env.demo'),
    });

    expect(result).toEqual({ passed: false, category: 'other_worktree' });
    expect(JSON.stringify(result)).not.toContain(activeSecret);
  });

  it('handles a registered worktree parent that contains the current repository', async () => {
    const fixture = await createAuditFixture();

    await expect(
      auditSecretExposureDetailed({
        secrets: [activeSecret, anotherSecret],
        directories: fixture.directories,
        worktreeDirectories: [fixture.root],
        exportPath: fixture.exportPath,
        repository: fixture.repository,
        excludedEnvironmentFile: join(fixture.root, '.env.demo'),
      }),
    ).resolves.toEqual({ passed: true, category: 'clean' });
  });

  it('fails when a secret is present in app data, logs, or the generated export', async () => {
    const dataFixture = await createAuditFixture();
    const logFixture = await createAuditFixture();
    const exportFixture = await createAuditFixture();
    await writeFile(join(dataFixture.userData, 'state.json'), activeSecret);
    await writeFile(join(logFixture.logs, 'app.log'), anotherSecret);
    await writeFile(exportFixture.exportPath, JSON.stringify({ key: activeSecret }));

    await expect(
      Promise.all([dataFixture, logFixture, exportFixture].map((fixture) => audit(fixture))),
    ).resolves.toEqual([false, false, false]);
  });

  it('fails when a secret is present in the working tree or staged index', async () => {
    const workingTreeFixture = await createAuditFixture();
    await writeFile(join(workingTreeFixture.repository, 'draft.txt'), activeSecret);

    const indexFixture = await createAuditFixture();
    await writeFile(join(indexFixture.repository, 'source.txt'), activeSecret);
    execFileSync('git', ['add', 'source.txt'], { cwd: indexFixture.repository });
    await writeFile(join(indexFixture.repository, 'source.txt'), 'synthetic unstaged content');

    await expect(audit(workingTreeFixture)).resolves.toBe(false);
    await expect(audit(indexFixture)).resolves.toBe(false);
    await expect(auditDetailed(indexFixture)).resolves.toEqual({
      passed: false,
      category: 'git_history',
    });
  }, 15_000);

  it('fails when a secret remains only in reachable Git history', async () => {
    const historyFixture = await createAuditFixture();
    await writeFile(join(historyFixture.repository, 'source.txt'), anotherSecret);
    execFileSync('git', ['add', 'source.txt'], { cwd: historyFixture.repository });
    execFileSync('git', ['commit', '--quiet', '-m', 'synthetic secret fixture'], {
      cwd: historyFixture.repository,
    });
    await writeFile(join(historyFixture.repository, 'source.txt'), 'synthetic clean content');
    execFileSync('git', ['add', 'source.txt'], { cwd: historyFixture.repository });
    execFileSync('git', ['commit', '--quiet', '-m', 'synthetic clean fixture'], {
      cwd: historyFixture.repository,
    });

    await expect(audit(historyFixture)).resolves.toBe(false);
    await expect(auditDetailed(historyFixture)).resolves.toEqual({
      passed: false,
      category: 'git_history',
    });
  }, 15_000);

  it('fails when a secret is present in an ignored nested environment file', async () => {
    const fixture = await createAuditFixture();
    await mkdir(join(fixture.repository, 'config'));
    await writeFile(join(fixture.repository, 'config', '.env.local'), `${activeSecret}\n`);

    const result = await auditDetailed(fixture);

    expect(result).toEqual({ passed: false, category: 'working_tree' });
    expect(JSON.stringify(result)).not.toContain(activeSecret);
  });

  it('fails when a secret is present in ignored nested node_modules files', async () => {
    const fixture = await createAuditFixture();
    const dependencyDirectory = join(fixture.repository, 'packages', 'demo', 'node_modules', 'pkg');
    await mkdir(dependencyDirectory, { recursive: true });
    await writeFile(
      join(dependencyDirectory, 'index.js'),
      `module.exports = '${anotherSecret}';\n`,
    );

    const result = await auditDetailed(fixture);

    expect(result).toEqual({ passed: false, category: 'working_tree' });
    expect(JSON.stringify(result)).not.toContain(anotherSecret);
  }, 15_000);

  it('skips only the designated environment file while scanning other environment files', async () => {
    const fixture = await createAuditFixture();
    const excludedEnvironmentFile = join(fixture.repository, '.env.demo');
    await writeFile(excludedEnvironmentFile, `${activeSecret}\n`);

    await expect(audit(fixture, { excludedEnvironmentFile })).resolves.toBe(true);

    await mkdir(join(fixture.repository, 'config'));
    await writeFile(join(fixture.repository, 'config', '.env.local'), `${anotherSecret}\n`);

    const result = await auditDetailed(fixture, { excludedEnvironmentFile });

    expect(result).toEqual({ passed: false, category: 'working_tree' });
    expect(JSON.stringify(result)).not.toContain(anotherSecret);
  });

  it('excludes the exact designated environment file through a Windows short-path alias', async () => {
    const fixture = await createAuditFixture();
    const longRepository = join(fixture.root, `repository-${'x'.repeat(40)}`);
    await rename(fixture.repository, longRepository);
    const shortRepository = windowsShortPathAlias(longRepository);
    if (shortRepository === undefined) return;

    const excludedEnvironmentFile = join(shortRepository, '.env.demo');
    await writeFile(excludedEnvironmentFile, `${activeSecret}\n`);

    const result = await auditDetailed(fixture, {
      repository: shortRepository,
      excludedEnvironmentFile,
    });

    expect(result).toEqual({ passed: true, category: 'clean' });

    await mkdir(join(shortRepository, 'config'));
    await writeFile(join(shortRepository, 'config', '.env.local'), `${anotherSecret}\n`);

    const resultWithOtherEnvironmentFile = await auditDetailed(fixture, {
      repository: shortRepository,
      excludedEnvironmentFile,
    });

    expect(resultWithOtherEnvironmentFile).toEqual({
      passed: false,
      category: 'working_tree',
    });
    expect(JSON.stringify(resultWithOtherEnvironmentFile)).not.toContain(anotherSecret);
  }, 15_000);

  it('detects the long NVIDIA token shape without returning the token', async () => {
    const fixture = await createAuditFixture();
    await writeFile(
      join(fixture.repository, 'token.txt'),
      `const token = '${syntheticNvidiaToken}';\n`,
    );

    const result = await auditDetailed(fixture);

    expect(result).toEqual({ passed: false, category: 'working_tree' });
    expect(JSON.stringify(result)).not.toContain(syntheticNvidiaToken);
  });

  it('does not flag short documented NVIDIA placeholders', async () => {
    const fixture = await createAuditFixture();
    await writeFile(
      join(fixture.repository, 'placeholder.txt'),
      `Use ${documentedPlaceholder} only.\n`,
    );

    await expect(audit(fixture)).resolves.toBe(true);
  });

  it('fails closed when the Git audit cannot run', async () => {
    const fixture = await createAuditFixture();

    await expect(
      auditSecretExposure({
        secrets: [activeSecret],
        directories: fixture.directories,
        exportPath: fixture.exportPath,
        repository: fixture.root,
      }),
    ).resolves.toBe(false);

    await expect(
      auditDetailed(fixture, { repository: join(fixture.root, 'not-a-repository') }),
    ).resolves.toEqual({
      passed: false,
      category: 'audit_error_working_tree',
      errorCode: 'ENOENT',
      errorTarget: 'other_file',
    });
  });
});
