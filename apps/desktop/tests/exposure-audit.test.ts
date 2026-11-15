import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { auditSecretExposure, auditSecretExposureDetailed } from '../scripts/exposure-audit.mjs';

const activeSecret = 'synthetic-active-secret-123456789';
const anotherSecret = 'synthetic-second-secret-987654321';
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
  execFileSync('git', ['add', 'source.txt'], { cwd: repository });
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

const audit = (fixture: Awaited<ReturnType<typeof createAuditFixture>>) =>
  auditSecretExposure({
    secrets: [activeSecret, anotherSecret],
    directories: fixture.directories,
    exportPath: fixture.exportPath,
    repository: fixture.repository,
    excludedEnvironmentFile: join(fixture.root, '.env.demo'),
  });

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('demo exposure audit', () => {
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

  it('passes when synthetic secrets are absent and does not read environment files', async () => {
    const fixture = await createAuditFixture();
    await writeFile(join(fixture.root, '.env.demo'), `${activeSecret}\n`);
    await writeFile(join(fixture.repository, '.env.demo'), `${anotherSecret}\n`);
    execFileSync('git', ['add', '.env.demo'], { cwd: fixture.repository });
    execFileSync('git', ['commit', '--quiet', '-m', 'synthetic environment fixture'], {
      cwd: fixture.repository,
    });

    await expect(audit(fixture)).resolves.toBe(true);
  });

  it('fails when a secret is present in app data, logs, or the generated export', async () => {
    const dataFixture = await createAuditFixture();
    const logFixture = await createAuditFixture();
    const exportFixture = await createAuditFixture();
    await writeFile(join(dataFixture.userData, 'state.json'), activeSecret);
    await writeFile(join(logFixture.logs, 'app.log'), anotherSecret);
    await writeFile(exportFixture.exportPath, JSON.stringify({ key: activeSecret }));

    await expect(Promise.all([dataFixture, logFixture, exportFixture].map(audit))).resolves.toEqual(
      [false, false, false],
    );
  });

  it('fails when a secret is present in the working tree or reachable Git history', async () => {
    const workingTreeFixture = await createAuditFixture();
    await writeFile(join(workingTreeFixture.repository, 'draft.txt'), activeSecret);

    const historyFixture = await createAuditFixture();
    await writeFile(join(historyFixture.repository, 'source.txt'), anotherSecret);
    execFileSync('git', ['add', 'source.txt'], { cwd: historyFixture.repository });
    execFileSync('git', ['commit', '--quiet', '-m', 'synthetic secret fixture'], {
      cwd: historyFixture.repository,
    });

    await expect(audit(workingTreeFixture)).resolves.toBe(false);
    await expect(audit(historyFixture)).resolves.toBe(false);

    const indexFixture = await createAuditFixture();
    await writeFile(join(indexFixture.repository, 'source.txt'), activeSecret);
    execFileSync('git', ['add', 'source.txt'], { cwd: indexFixture.repository });
    await writeFile(join(indexFixture.repository, 'source.txt'), 'synthetic unstaged content');
    await expect(audit(indexFixture)).resolves.toBe(false);
  }, 15_000);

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
  });
});
