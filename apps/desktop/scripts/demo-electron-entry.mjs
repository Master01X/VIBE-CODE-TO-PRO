import { log } from 'node:console';
import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { app } from 'electron';
import { createElectronDemoPort } from './demo-runtime.mjs';
import { runLocalDemo } from './demo-runner.mjs';

let exitCode = 1;
try {
  const result = await runLocalDemo({
    env: {
      DEMO_REAL_KEYS: process.env.DEMO_REAL_KEYS,
      DEMO_ENV_FILE: process.env.DEMO_ENV_FILE,
    },
    readEnvFile: async (path) => readFile(path, 'utf8'),
    createPort: () => {
      const userDataDirectory = process.env.LVC_DEMO_USER_DATA_DIRECTORY;
      if (typeof userDataDirectory !== 'string') {
        throw new Error('Demo app data profile is unavailable.');
      }
      return createElectronDemoPort();
    },
    output: (line) => log(line),
  });
  exitCode = result.status === 'passed' ? 0 : result.status === 'blocked' ? 2 : 1;
} catch {
  log('Demo failed: app initialization failed');
  exitCode = 1;
} finally {
  try {
    await app.whenReady();
  } catch {
    log('Demo cleanup: failed');
    exitCode = 1;
  } finally {
    app.exit(exitCode);
  }
}
