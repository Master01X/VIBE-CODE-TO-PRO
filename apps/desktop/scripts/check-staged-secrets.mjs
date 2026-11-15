import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const NVIDIA_TOKEN = /\bnvapi-[A-Za-z0-9][A-Za-z0-9._-]{31,}/;

function runGit(args) {
  const result = spawnSync('git', args, { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw new Error('Unable to inspect staged files.');
  }
  return result.stdout;
}

export function scanStagedSecrets(git = runGit) {
  const stagedPaths = git(['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMRT'])
    .toString('utf8')
    .split('\0')
    .filter(Boolean);

  const environmentPaths = stagedPaths.filter((path) =>
    path.split('/').at(-1)?.toLowerCase().startsWith('.env'),
  );
  if (environmentPaths.length > 0) {
    return { environmentPaths, findings: [] };
  }

  const findings = [];
  for (const path of stagedPaths) {
    const contents = git(['cat-file', 'blob', `:${path}`]).toString('utf8');
    const lines = contents.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      if (NVIDIA_TOKEN.test(lines[index])) {
        findings.push({ path, line: index + 1 });
      }
    }
  }

  return { environmentPaths: [], findings };
}

function main() {
  try {
    const { environmentPaths, findings } = scanStagedSecrets();
    for (const path of environmentPaths) {
      process.stderr.write(`Refusing staged environment file: ${path}\n`);
    }
    for (const { path, line } of findings) {
      process.stderr.write(`Possible NVIDIA token at ${path}:${line}\n`);
    }
    if (environmentPaths.length > 0 || findings.length > 0) {
      process.exitCode = 1;
    }
  } catch {
    process.stderr.write('Unable to inspect staged files; commit blocked.\n');
    process.exitCode = 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main();
}
