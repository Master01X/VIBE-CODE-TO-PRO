import { readFile } from 'node:fs/promises';
import { log } from 'node:console';
import process from 'node:process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUIRED_KEYS = ['NVIDIA_TUTOR_API_KEY', 'NVIDIA_SCORER_API_KEY'];
const BLOCKED_MESSAGE = 'Demo blocked: keys not available';
const PREREQUISITES_BLOCKED_MESSAGE = 'Demo blocked: product prerequisites incomplete';
const INVALID_DEMO_KEY = 'demo-invalid-key';
const DEMO_PREREQUISITES = {
  userFlowsOnMain: true,
  exportAndLogPath: false,
  nvidiaSecretScan: false,
  exposureAudit: false,
};
const DEMO_PREREQUISITES_READY = Object.values(DEMO_PREREQUISITES).every(Boolean);
const SCENARIO_LABELS = [
  ['tutorStreaming', 'Tutor streaming'],
  ['tutorRefusal', 'Tutor deliverable refusal'],
  ['tutorCancellation', 'Tutor cancellation'],
  ['scorerCalibration', 'Scorer calibration'],
  ['promptInjection', 'Prompt injection'],
  ['failureRecovery', 'Offline and rate-limit recovery'],
  ['usageAccounting', 'Usage accounting'],
  ['usageLimit', 'Usage limit'],
  ['exposureAudit', 'Exposure audit'],
];

export const parseDemoCredentials = (contents) => {
  if (typeof contents !== 'string') return undefined;

  const values = new Map();
  for (const sourceLine of contents.split(/\r?\n/)) {
    const line = sourceLine.trim();
    if (line.length === 0 || line.startsWith('#')) continue;

    const separator = line.indexOf('=');
    if (separator <= 0) continue;

    const rawName = line.slice(0, separator).trim();
    const name = rawName.startsWith('export ') ? rawName.slice(7).trim() : rawName;
    if (!REQUIRED_KEYS.includes(name)) continue;
    if (values.has(name)) return undefined;

    let value = line.slice(separator + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    } else if (
      value.startsWith('"') ||
      value.startsWith("'") ||
      value.endsWith('"') ||
      value.endsWith("'")
    ) {
      return undefined;
    }

    if (value.length === 0 || /\s/.test(value)) return undefined;
    values.set(name, value);
  }

  if (REQUIRED_KEYS.some((name) => !values.has(name))) return undefined;
  return {
    tutorKey: values.get('NVIDIA_TUTOR_API_KEY'),
    scorerKey: values.get('NVIDIA_SCORER_API_KEY'),
  };
};

const maskedKeyPayload = (response, role, key) => {
  const payload = response?.payload;
  return payload?.role === role &&
    payload?.configured === true &&
    typeof payload.lastFour === 'string' &&
    payload.lastFour.length === 4 &&
    payload.lastFour === key.slice(-4)
    ? payload
    : undefined;
};

const testStatus = (response, role) => {
  const payload = response?.payload;
  return payload?.role === role && typeof payload.status === 'string' ? payload.status : undefined;
};

const writeLine = (output, line) => output(line);

export const runLocalDemo = async ({
  env,
  readEnvFile,
  createPort,
  output = () => undefined,
  prerequisitesReady = DEMO_PREREQUISITES_READY,
}) => {
  if (env.DEMO_REAL_KEYS !== '1') return { status: 'skipped' };
  if (typeof env.DEMO_ENV_FILE !== 'string' || env.DEMO_ENV_FILE.trim().length === 0) {
    writeLine(output, BLOCKED_MESSAGE);
    return { status: 'blocked' };
  }
  if (!prerequisitesReady) {
    writeLine(output, PREREQUISITES_BLOCKED_MESSAGE);
    return { status: 'blocked' };
  }

  let credentials;
  let port;
  let result;
  try {
    let contents;
    try {
      contents = await readEnvFile(env.DEMO_ENV_FILE);
    } catch {
      writeLine(output, BLOCKED_MESSAGE);
      return { status: 'blocked' };
    }

    credentials = parseDemoCredentials(contents);
    if (credentials === undefined) {
      writeLine(output, BLOCKED_MESSAGE);
      return { status: 'blocked' };
    }

    try {
      port = await createPort();
    } catch {
      writeLine(output, 'Demo failed: app initialization failed');
      return { status: 'failed' };
    }

    const keys = { tutor: credentials.tutorKey, scorer: credentials.scorerKey };
    const configured = { tutor: false, scorer: false };
    let passed = true;

    for (const role of ['tutor', 'scorer']) {
      let saveResponse;
      try {
        saveResponse = await port.setKey(role, keys[role]);
      } catch {
        writeLine(output, `${role} key save: failed`);
        passed = false;
        continue;
      }

      const masked = maskedKeyPayload(saveResponse, role, keys[role]);
      if (masked === undefined) {
        writeLine(output, `${role} key save: failed`);
        passed = false;
        continue;
      }
      configured[role] = true;
      writeLine(output, `${role} key saved; last four ${masked.lastFour}`);

      let status;
      try {
        status = testStatus(await port.testKey(role), role);
      } catch {
        status = undefined;
      }
      if (status === 'valid') {
        writeLine(output, `${role} connection: passed`);
      } else {
        writeLine(output, `${role} connection: failed`);
        passed = false;
      }
    }

    if (configured.tutor) {
      let wrongKeyResult;
      try {
        await port.setKey('tutor', INVALID_DEMO_KEY);
        wrongKeyResult = testStatus(await port.testKey('tutor'), 'tutor');
      } catch {
        wrongKeyResult = undefined;
      }

      let restored = false;
      try {
        const restoreResponse = await port.setKey('tutor', keys.tutor);
        restored = maskedKeyPayload(restoreResponse, 'tutor', keys.tutor) !== undefined;
      } catch {
        restored = false;
      }

      if (wrongKeyResult === 'invalid_key' && restored) {
        writeLine(output, 'wrong-key safe failure: passed');
      } else {
        writeLine(output, 'wrong-key safe failure: failed');
        passed = false;
      }
    } else {
      writeLine(output, 'wrong-key safe failure: not run');
      passed = false;
    }

    let blocked = false;
    let scenarios;
    try {
      scenarios = await port.runScenarios();
    } catch {
      scenarios = undefined;
    }

    for (const [id, label] of SCENARIO_LABELS) {
      const status = scenarios?.[id];
      if (status === 'passed') {
        writeLine(output, `${label}: passed`);
      } else if (status === 'blocked') {
        writeLine(output, `${label}: blocked`);
        blocked = true;
      } else {
        writeLine(output, `${label}: failed`);
        passed = false;
      }
    }

    result = { status: blocked && passed ? 'blocked' : passed ? 'passed' : 'failed' };
    return result;
  } catch {
    writeLine(output, 'Demo failed: runner error');
    return { status: 'failed' };
  } finally {
    if (port !== undefined) {
      try {
        await port.close();
      } catch {
        writeLine(output, 'Demo cleanup: failed');
        if (result?.status === 'passed') result.status = 'failed';
      }
    }
  }
};

const runCli = async () => {
  const optIn = process.env.DEMO_REAL_KEYS;
  if (optIn !== '1') process.exit(0);

  const env = {
    DEMO_REAL_KEYS: optIn,
    DEMO_ENV_FILE: process.env.DEMO_ENV_FILE,
  };
  const result = await runLocalDemo({
    env,
    readEnvFile: async (path) => readFile(path, 'utf8'),
    createPort: async () => {
      const { createElectronDemoPort } = await import('./demo-runtime.mjs');
      return createElectronDemoPort();
    },
    output: (line) => log(line),
  });

  process.exitCode = result.status === 'passed' ? 0 : result.status === 'blocked' ? 2 : 1;
};

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : undefined;
if (invokedPath === import.meta.url) await runCli();
