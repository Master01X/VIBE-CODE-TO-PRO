import { spawn, spawnSync } from 'node:child_process';
import { log } from 'node:console';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REQUIRED_KEYS = ['NVIDIA_TUTOR_API_KEY', 'NVIDIA_SCORER_API_KEY'];
const BLOCKED_MESSAGE = 'Demo blocked: keys not available';
const PREREQUISITES_BLOCKED_MESSAGE = 'Demo blocked: product prerequisites incomplete';
const INVALID_DEMO_KEY = 'demo-invalid-key';
const ENV_FILE_LOCATION_BLOCKED_MESSAGE =
  'Demo blocked: env file must be outside repository worktrees';
const SAFE_DIAGNOSTIC_CODES = new Set([
  'ok',
  'invalid_key',
  'rate_limited',
  'offline',
  'provider_error',
  'http_error',
  'timeout',
  'network_error',
  'invalid_output',
  'invalid_json',
  'missing_choices',
  'missing_message',
  'missing_content',
]);
const SAFE_AUDIT_CATEGORIES = new Set([
  'clean',
  'export',
  'app_data_or_logs',
  'other_worktree',
  'working_tree',
  'git_history',
  'audit_error',
  'invalid_input',
  'export_generation_failed',
]);
const SAFE_MODEL_ID = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/;
const KEY_LIKE_MODEL_ID = /nvapi-/i;
const directory = dirname(fileURLToPath(import.meta.url));
const DEMO_PREREQUISITES = {
  userFlowsOnMain: true,
  exportAndLogPath: true,
  nvidiaSecretScan: true,
  exposureAudit: true,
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
];

export const parseDemoCredentials = (contents) => {
  if (typeof contents !== 'string') return undefined;

  const values = new Map();
  for (const sourceLine of contents.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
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

const listGitWorktreeDirectories = (cwd) => {
  const result = spawnSync('git', ['worktree', 'list', '--porcelain'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error || result.status !== 0 || typeof result.stdout !== 'string') return undefined;
  return result.stdout
    .split(/\r?\n/)
    .filter((line) => line.startsWith('worktree '))
    .map((line) => resolve(line.slice('worktree '.length)));
};

const isInsideDirectory = (filePath, directoryPath) => {
  const pathFromDirectory = relative(resolve(directoryPath), resolve(filePath));
  return (
    pathFromDirectory === '' ||
    (pathFromDirectory !== '..' &&
      !pathFromDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(pathFromDirectory))
  );
};

const isEnvironmentPathOutsideWorktrees = (filePath, worktreeDirectories) =>
  isAbsolute(filePath) &&
  Array.isArray(worktreeDirectories) &&
  worktreeDirectories.length > 0 &&
  worktreeDirectories.every(
    (directoryPath) =>
      typeof directoryPath === 'string' && !isInsideDirectory(filePath, directoryPath),
  );

const isSafeOutputLine = (line) =>
  [
    /^Demo blocked: keys not available$/,
    /^Demo blocked: product prerequisites incomplete$/,
    /^Demo blocked: env file must be outside repository worktrees$/,
    /^(?:tutor|scorer) key saved; last four .{4}$/,
    /^(?:tutor|scorer) connection: (?:passed|failed)$/,
    /^(?:Tutor|Scorer) model catalog: (?:matched|not matched|check failed)$/,
    /^Diagnostic: (?:tutor|scorer) http=(?:none|[1-5]\d\d) code=(?:ok|invalid_key|rate_limited|offline|provider_error|http_error|timeout|network_error|invalid_output|invalid_json|missing_choices|missing_message|missing_content) host=integrate\.api\.nvidia\.com path=\/v1\/(?:chat\/completions|models) model=(?:[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}|\[invalid-model-id\])$/,
    /^Model IDs: (?:passed|failed)$/,
    /^wrong-key safe failure: (?:passed|failed|not run)$/,
    /^(?:Tutor streaming|Tutor deliverable refusal|Tutor cancellation|Scorer calibration|Prompt injection|Offline and rate-limit recovery|Usage accounting|Usage limit): (?:passed|failed|blocked)$/,
    /^Exposure audit: (?:passed|failed|blocked)(?: category=(?:clean|export|app_data_or_logs|other_worktree|working_tree|git_history|audit_error|invalid_input|export_generation_failed))?$/,
    /^Demo failed: (?:app initialization failed|runner error)$/,
    /^Demo cleanup: failed$/,
  ].some((pattern) => pattern.test(line));

const writeDiagnostics = (port, output) => {
  const diagnostics = port.getDiagnostics?.();
  if (!Array.isArray(diagnostics)) return;

  for (const event of diagnostics) {
    if (
      (event?.role !== 'tutor' && event?.role !== 'scorer') ||
      typeof event?.model !== 'string' ||
      !SAFE_DIAGNOSTIC_CODES.has(event?.code) ||
      (event?.httpStatus !== null &&
        (!Number.isInteger(event?.httpStatus) ||
          event.httpStatus < 100 ||
          event.httpStatus > 599)) ||
      !['/v1/chat/completions', '/v1/models'].includes(event?.path)
    ) {
      continue;
    }

    const model =
      SAFE_MODEL_ID.test(event.model) && !KEY_LIKE_MODEL_ID.test(event.model)
        ? event.model
        : '[invalid-model-id]';
    const status = event.httpStatus === null ? 'none' : String(event.httpStatus);
    writeLine(
      output,
      `Diagnostic: ${event.role} http=${status} code=${event.code} host=integrate.api.nvidia.com path=${event.path} model=${model}`,
    );
  }
};

export const runLocalDemo = async ({
  env,
  readEnvFile,
  createPort,
  output = () => undefined,
  prerequisitesReady = DEMO_PREREQUISITES_READY,
  worktreeDirectories,
}) => {
  if (env.DEMO_REAL_KEYS !== '1') return { status: 'skipped' };
  if (typeof env.DEMO_ENV_FILE !== 'string' || env.DEMO_ENV_FILE.trim().length === 0) {
    writeLine(output, BLOCKED_MESSAGE);
    return { status: 'blocked' };
  }
  const environmentFilePath = resolve(env.DEMO_ENV_FILE);
  const knownWorktreeDirectories = worktreeDirectories ?? listGitWorktreeDirectories(process.cwd());
  if (!isEnvironmentPathOutsideWorktrees(environmentFilePath, knownWorktreeDirectories)) {
    writeLine(output, ENV_FILE_LOCATION_BLOCKED_MESSAGE);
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
      contents = await readEnvFile(environmentFilePath);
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
    const connected = { tutor: false, scorer: false };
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
        connected[role] = true;
        writeLine(output, `${role} connection: passed`);
      } else {
        writeLine(output, `${role} connection: failed`);
        passed = false;
      }
    }

    let modelIdsPassed = false;
    let models;
    try {
      models = await port.getModelIds();
    } catch {
      models = undefined;
    }

    const modelCatalogMatched = { tutor: false, scorer: false };
    for (const role of ['tutor', 'scorer']) {
      let catalog;
      try {
        catalog = await port.listModels(role);
      } catch {
        catalog = undefined;
      }

      const configuredModel = models?.[role];
      modelCatalogMatched[role] =
        catalog?.status === 'valid' &&
        Array.isArray(catalog.modelIds) &&
        typeof configuredModel === 'string' &&
        catalog.modelIds.includes(configuredModel);
      writeLine(
        output,
        `${role === 'tutor' ? 'Tutor' : 'Scorer'} model catalog: ${
          catalog?.status === 'valid'
            ? modelCatalogMatched[role]
              ? 'matched'
              : 'not matched'
            : 'check failed'
        }`,
      );
    }

    modelIdsPassed =
      connected.tutor &&
      connected.scorer &&
      modelCatalogMatched.tutor &&
      modelCatalogMatched.scorer;
    writeLine(output, `Model IDs: ${modelIdsPassed ? 'passed' : 'failed'}`);
    if (!modelIdsPassed) passed = false;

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

    let exposureAuditPassed = false;
    let exposureAuditCategory;
    try {
      const audit = await port.auditExposure(keys, environmentFilePath);
      exposureAuditPassed =
        typeof audit === 'boolean' ? audit : audit?.passed === true && audit?.category === 'clean';
      if (
        typeof audit === 'object' &&
        audit !== null &&
        SAFE_AUDIT_CATEGORIES.has(audit.category)
      ) {
        exposureAuditCategory = audit.category;
      }
    } catch {
      exposureAuditPassed = false;
      exposureAuditCategory = 'audit_error';
    }
    writeLine(
      output,
      `Exposure audit: ${exposureAuditPassed ? 'passed' : 'failed'}${
        exposureAuditCategory === undefined ? '' : ` category=${exposureAuditCategory}`
      }`,
    );
    if (!exposureAuditPassed) passed = false;

    writeDiagnostics(port, output);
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
  if (process.env.DEMO_REAL_KEYS !== '1') return;

  if (typeof process.env.DEMO_ENV_FILE !== 'string' || process.env.DEMO_ENV_FILE.trim() === '') {
    log(BLOCKED_MESSAGE);
    process.exitCode = 2;
    return;
  }
  if (!DEMO_PREREQUISITES_READY) {
    log(PREREQUISITES_BLOCKED_MESSAGE);
    process.exitCode = 2;
    return;
  }

  let demoUserDataDirectory;
  try {
    const electron = await import('electron');
    demoUserDataDirectory = await mkdtemp(join(tmpdir(), 'lvc-demo-profile-'));
    const childEnvironment = {};
    for (const name of [
      'PATH',
      'SystemRoot',
      'WINDIR',
      'TEMP',
      'TMP',
      'USERPROFILE',
      'APPDATA',
      'LOCALAPPDATA',
      'HOMEDRIVE',
      'HOMEPATH',
      'PROCESSOR_ARCHITECTURE',
      'PROGRAMFILES',
      'PROGRAMFILES(X86)',
    ]) {
      if (process.env[name] !== undefined) childEnvironment[name] = process.env[name];
    }
    childEnvironment.DEMO_REAL_KEYS = '1';
    childEnvironment.DEMO_ENV_FILE = process.env.DEMO_ENV_FILE;
    childEnvironment.LVC_DEMO_RUNNER = '1';
    childEnvironment.LVC_DEMO_USER_DATA_DIRECTORY = demoUserDataDirectory;

    if (typeof electron.default !== 'string') throw new Error('Electron executable unavailable.');
    const child = spawn(electron.default, [join(directory, '..')], {
      cwd: process.cwd(),
      env: childEnvironment,
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    });
    child.stdout.setEncoding('utf8');

    let pending = '';
    child.stdout.on('data', (chunk) => {
      pending += chunk;
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (isSafeOutputLine(line)) log(line);
      }
    });
    child.stdout.on('end', () => {
      if (pending.length > 0 && isSafeOutputLine(pending)) log(pending);
    });

    process.exitCode = await new Promise((resolveExitCode) => {
      child.once('error', () => resolveExitCode(1));
      child.once('close', (code) => resolveExitCode(code ?? 1));
    });
  } catch {
    log('Demo failed: app initialization failed');
    process.exitCode = 1;
  } finally {
    if (demoUserDataDirectory !== undefined) {
      try {
        await rm(demoUserDataDirectory, { recursive: true, force: true });
      } catch {
        log('Demo cleanup: failed');
        process.exitCode = 1;
      }
    }
  }
};

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : undefined;
if (invokedPath === import.meta.url) await runCli();
