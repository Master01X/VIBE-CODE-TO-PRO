import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { scanStagedSecrets } from '../scripts/check-staged-secrets.mjs';

const scannerPath = fileURLToPath(new URL('../scripts/check-staged-secrets.mjs', import.meta.url));

function indexGit(files: Record<string, string>) {
  const calls: string[][] = [];
  const git = (args: string[]) => {
    calls.push(args);
    if (args[0] === 'diff') {
      return Buffer.from(`${Object.keys(files).join('\0')}\0`);
    }
    const path = args[2]?.slice(1) ?? '';
    return Buffer.from(files[path] ?? '');
  };
  return { calls, git };
}

describe('staged secret scan', () => {
  it('rejects NVIDIA-like tokens from staged index content without returning token text', () => {
    const token = `nvapi-${'A'.repeat(48)}`;
    const { git } = indexGit({ 'src/config.ts': `safe\nconst key = "${token}";` });

    expect(scanStagedSecrets(git)).toEqual({
      environmentPaths: [],
      findings: [{ path: 'src/config.ts', line: 2 }],
    });
  });

  it('does not reject short documented placeholders', () => {
    const { git } = indexGit({ 'docs/example.md': 'Use nvapi-TEST-000 as a placeholder.' });

    expect(scanStagedSecrets(git)).toEqual({ environmentPaths: [], findings: [] });
  });

  it('rejects staged .env paths before reading any index blobs', () => {
    const { calls, git } = indexGit({ 'config/.env.local': 'synthetic contents' });

    expect(scanStagedSecrets(git)).toEqual({
      environmentPaths: ['config/.env.local'],
      findings: [],
    });
    expect(calls).toEqual([['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMRT']]);
  });

  it('scans staged index blobs instead of worktree contents', () => {
    const token = `nvapi-${'B'.repeat(48)}`;
    const { calls, git } = indexGit({ 'src/config.ts': `const key = "${token}";` });

    expect(scanStagedSecrets(git).findings).toEqual([{ path: 'src/config.ts', line: 1 }]);
    expect(calls[1]).toEqual(['cat-file', 'blob', ':src/config.ts']);
  });

  it('blocks a commit containing a long token without printing the token', () => {
    const repository = mkdtempSync(join(tmpdir(), 'staged-secret-scan-'));
    const token = `nvapi-${'C'.repeat(48)}`;
    const runGit = (args: string[]) => {
      const result = spawnSync('git', args, { cwd: repository, encoding: 'utf8' });
      if (result.status !== 0) {
        throw new Error('Temporary Git setup failed.');
      }
    };

    try {
      runGit(['init', '-q']);
      runGit(['config', 'user.name', 'Scanner Test']);
      runGit(['config', 'user.email', 'scanner@example.invalid']);
      writeFileSync(join(repository, 'settings.txt'), `key=${token}\n`);
      runGit(['add', 'settings.txt']);

      const result = spawnSync(process.execPath, [scannerPath], {
        cwd: repository,
        encoding: 'utf8',
      });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('settings.txt:1');
      expect(result.stderr).not.toContain(token);
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });
});
