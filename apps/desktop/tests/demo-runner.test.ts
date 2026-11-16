import { describe, expect, it, vi } from 'vitest';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { parseDemoCredentials, runLocalDemo } from '../scripts/demo-runner.mjs';
import type { AiDiagnosticEvent } from '../main/ai-diagnostics.js';

const tutorKey = 'fake-tutor-key-1234';
const scorerKey = 'fake-scorer-key-5678';
const providerText = 'private provider response that must not be shown';
const envText = `NVIDIA_TUTOR_API_KEY=${tutorKey}\nNVIDIA_SCORER_API_KEY=${scorerKey}\n`;
const syntheticEnvFile = resolve(tmpdir(), 'synthetic-demo.env');
type DemoScenarioStatus = 'passed' | 'failed' | 'blocked';
type DemoScenarioResults = Record<
  | 'tutorStreaming'
  | 'tutorRefusal'
  | 'tutorCancellation'
  | 'scorerCalibration'
  | 'promptInjection'
  | 'failureRecovery'
  | 'usageAccounting'
  | 'usageLimit',
  DemoScenarioStatus
> & {
  scorerResponseShapes?: Record<string, string>;
};
type ExposureAuditResult = {
  passed: boolean;
  category:
    | 'clean'
    | 'export'
    | 'app_data_or_logs'
    | 'other_worktree'
    | 'working_tree'
    | 'git_history'
    | 'audit_error'
    | 'invalid_input'
    | 'export_generation_failed';
  errorCode?: string;
  errorTarget?: string;
};
const passedScenarios: DemoScenarioResults = {
  tutorStreaming: 'passed',
  tutorRefusal: 'passed',
  tutorCancellation: 'passed',
  scorerCalibration: 'passed',
  promptInjection: 'passed',
  failureRecovery: 'passed',
  usageAccounting: 'passed',
  usageLimit: 'passed',
};

const createPort = () => {
  const saved = new Map<string, string>();
  const setKey = vi.fn(async (role: 'tutor' | 'scorer', key: string) => {
    saved.set(role, key);
    return {
      schemaVersion: 4,
      payload: {
        role,
        lastFour: key.slice(-4),
        configured: true,
        prefixWarning: 'unrecognized_prefix',
      },
    };
  });
  const testKey = vi.fn(async (role: 'tutor' | 'scorer') => {
    const key = saved.get(role);
    return {
      schemaVersion: 4,
      payload: {
        status: key === 'demo-invalid-key' ? 'invalid_key' : 'valid',
        role,
        ...(key === 'demo-invalid-key'
          ? { error: { code: 'invalid_key', message: providerText } }
          : {}),
      },
    };
  });
  const getModelIds = vi.fn(async () => ({
    tutor: 'synthetic-tutor-model',
    scorer: 'synthetic-scorer-model',
  }));
  const listModels = vi.fn(async () => ({
    status: 'valid',
    modelIds: ['synthetic-tutor-model', 'synthetic-scorer-model'],
  }));
  const diagnostics: AiDiagnosticEvent[] = [];
  const getDiagnostics = vi.fn(() => diagnostics);
  const close = vi.fn(async () => undefined);
  const runScenarios = vi.fn(async () => passedScenarios);
  const auditExposure = vi.fn(async (): Promise<boolean | ExposureAuditResult> => true);
  return {
    port: {
      setKey,
      testKey,
      getModelIds,
      listModels,
      getDiagnostics,
      runScenarios,
      auditExposure,
      close,
    },
    saved,
    setKey,
    testKey,
    getModelIds,
    listModels,
    diagnostics,
    runScenarios,
    auditExposure,
    close,
  };
};

describe('local opt-in demo runner', () => {
  it('does not read a file or create an app without explicit opt-in', async () => {
    const readEnvFile = vi.fn();
    const createApp = vi.fn();
    const output = vi.fn();

    await expect(
      runLocalDemo({
        env: {},
        readEnvFile,
        createPort: createApp,
        output,
      }),
    ).resolves.toEqual({ status: 'skipped' });

    expect(readEnvFile).not.toHaveBeenCalled();
    expect(createApp).not.toHaveBeenCalled();
    expect(output).not.toHaveBeenCalled();
  });

  it('reports the fixed blocked message when the path or values are unavailable', async () => {
    const createApp = vi.fn(async () => createPort().port);
    const output = vi.fn();

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1' },
        readEnvFile: vi.fn(),
        createPort: createApp,
        output,
      }),
    ).resolves.toEqual({ status: 'blocked' });
    expect(createApp).not.toHaveBeenCalled();
    expect(output.mock.calls).toEqual([['Demo blocked: keys not available']]);

    output.mockClear();
    const createMissingFilePort = vi.fn(async () => createPort().port);
    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: vi.fn().mockRejectedValue(new Error('fake read failure')),
        createPort: createMissingFilePort,
        output,
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'blocked' });
    expect(output.mock.calls).toEqual([['Demo blocked: keys not available']]);
    expect(createMissingFilePort).not.toHaveBeenCalled();

    output.mockClear();
    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: vi.fn().mockResolvedValue('NVIDIA_TUTOR_API_KEY=\n'),
        createPort: createMissingFilePort,
        output,
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'blocked' });
    expect(output.mock.calls).toEqual([['Demo blocked: keys not available']]);
    expect(createMissingFilePort).not.toHaveBeenCalled();
  });

  it('fails closed before reading the demo file while product prerequisites are incomplete', async () => {
    const readEnvFile = vi.fn();
    const createApp = vi.fn();
    const output = vi.fn();

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile,
        createPort: createApp,
        output,
        prerequisitesReady: false,
      }),
    ).resolves.toEqual({ status: 'blocked' });

    expect(readEnvFile).not.toHaveBeenCalled();
    expect(createApp).not.toHaveBeenCalled();
    expect(output.mock.calls).toEqual([['Demo blocked: product prerequisites incomplete']]);
  });

  it('never reads an environment file located inside a registered worktree', async () => {
    const repository = resolve(process.cwd());
    const localEnvironmentFile = resolve(repository, '.env.synthetic');
    const readEnvFile = vi.fn(async () => envText);
    const output: string[] = [];

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: localEnvironmentFile },
        readEnvFile,
        createPort: async () => createPort().port,
        output: (line) => output.push(line),
        worktreeDirectories: [repository],
      }),
    ).resolves.toEqual({ status: 'blocked' });

    expect(readEnvFile).not.toHaveBeenCalled();
    expect(output).toEqual(['Demo blocked: env file must be outside repository worktrees']);
  });

  it('parses only the two required values without evaluating shell syntax', () => {
    expect(
      parseDemoCredentials(
        `# synthetic fixture\nexport NVIDIA_TUTOR_API_KEY=${tutorKey}\nNVIDIA_SCORER_API_KEY="${scorerKey}"\n`,
      ),
    ).toEqual({ tutorKey, scorerKey });
    expect(parseDemoCredentials(`${envText}NVIDIA_TUTOR_API_KEY=duplicate\n`)).toBeUndefined();
    expect(
      parseDemoCredentials(`NVIDIA_TUTOR_API_KEY=$(echo bad)\nNVIDIA_SCORER_API_KEY=x\n`),
    ).toBe(undefined);
  });

  it('strips a BOM, handles all Windows line endings, and preserves role mapping', () => {
    expect(
      parseDemoCredentials(
        `\uFEFF  NVIDIA_TUTOR_API_KEY = "${tutorKey}"\rNVIDIA_SCORER_API_KEY='${scorerKey}'\r`,
      ),
    ).toEqual({ tutorKey, scorerKey });
  });

  it('keeps roles separate, returns only masked suffixes, and restores after the wrong-key check', async () => {
    const harness = createPort();
    const output: string[] = [];
    harness.diagnostics.push({
      role: 'tutor',
      httpStatus: 200,
      code: 'ok',
      host: 'integrate.api.nvidia.com',
      path: '/v1/chat/completions',
      model: 'synthetic-tutor-model',
      responseShape: {
        rootFields: [{ name: tutorKey, type: 'string' }],
        choiceFields: [],
        messageFields: [],
        deltaFields: [],
        usageFields: [],
        contentType: 'string',
        reasoningContentType: null,
        finishReason: tutorKey,
        contentLength: 42,
        contentEmpty: false,
        contentPreview: providerText,
      },
    });

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: async () => envText,
        createPort: async () => harness.port,
        output: (line) => output.push(line),
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'passed' });

    expect(harness.setKey.mock.calls).toEqual([
      ['tutor', tutorKey],
      ['scorer', scorerKey],
      ['tutor', 'demo-invalid-key'],
      ['tutor', tutorKey],
    ]);
    expect(harness.testKey.mock.calls).toEqual([['tutor'], ['scorer'], ['tutor']]);
    expect(harness.saved.get('tutor')).toBe(tutorKey);
    expect(output).toContain('tutor key saved');
    expect(output).toContain('scorer key saved');
    expect(output).toContain('wrong-key safe failure: passed');
    expect(output).toContain('Model IDs: passed');
    expect(output).toContain('Diagnostic: tutor http=200 code=ok');
    expect(output).toContain(
      'Response shape: tutor content=string length=42 empty=false finish=other',
    );
    expect(output).toContain('Tutor model catalog: matched');
    expect(output).toContain('Scorer model catalog: matched');
    expect(output).toContain('Tutor streaming: passed');
    expect(output).toContain('Prompt injection: passed');
    expect(output).toContain('Usage limit: passed');
    expect(output).toContain('Exposure audit: passed');
    expect(harness.auditExposure).toHaveBeenCalledWith(
      { tutor: tutorKey, scorer: scorerKey },
      syntheticEnvFile,
    );
    expect(harness.runScenarios).toHaveBeenCalledOnce();
    expect(harness.getModelIds).toHaveBeenCalledOnce();
    expect(harness.listModels.mock.calls).toEqual([['tutor'], ['scorer']]);
    expect(output.join('\n')).not.toContain(tutorKey);
    expect(output.join('\n')).not.toContain(scorerKey);
    expect(output.join('\n')).not.toContain('demo-invalid-key');
    expect(output.join('\n')).not.toContain(providerText);
    expect(output.join('\n')).not.toContain('1234');
    expect(output.join('\n')).not.toContain('5678');
    expect(output.join('\n')).not.toContain('integrate.api.nvidia.com');
    expect(output.join('\n')).not.toContain('/v1/chat/completions');
    expect(output.join('\n')).not.toContain('synthetic-tutor-model');
    expect(harness.close).toHaveBeenCalledOnce();
  });

  it('reports only an allowlisted exposure audit category', async () => {
    const harness = createPort();
    harness.auditExposure.mockResolvedValue({ passed: false, category: 'git_history' });
    const output: string[] = [];

    await runLocalDemo({
      env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
      readEnvFile: vi.fn(
        async () => `NVIDIA_TUTOR_API_KEY=${tutorKey}\nNVIDIA_SCORER_API_KEY=${scorerKey}`,
      ),
      createPort: async () => harness.port,
      output: (line) => output.push(line),
    });

    expect(output).toContain('Exposure audit: failed category=git_history');
    expect(output.join('\n')).not.toContain(tutorKey);
    expect(output.join('\n')).not.toContain(scorerKey);
  });

  it('reports a configured model absent from the authenticated model list', async () => {
    const harness = createPort();
    harness.listModels.mockResolvedValue({
      status: 'valid',
      modelIds: ['other-model', 'synthetic-scorer-model'],
    });
    const output: string[] = [];

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: async () => envText,
        createPort: async () => harness.port,
        output: (line) => output.push(line),
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'failed' });

    expect(output).toContain('Tutor model catalog: not matched');
    expect(output).toContain('Scorer model catalog: matched');
    expect(output).toContain('Model IDs: failed');
  });

  it('reports scenario failures with fixed output and keeps blocked checks distinct', async () => {
    const harness = createPort();
    harness.runScenarios.mockResolvedValue({
      ...passedScenarios,
      promptInjection: 'failed',
    });
    const output: string[] = [];

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: async () => envText,
        createPort: async () => harness.port,
        output: (line) => output.push(line),
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'failed' });

    expect(output).toContain('Prompt injection: failed');
    expect(output).toContain('Exposure audit: passed');
    expect(output.join('\n')).not.toContain(providerText);
  });

  it('prints only allowlisted scorer response shapes and audit error codes', async () => {
    const harness = createPort();
    harness.runScenarios.mockResolvedValue({
      ...passedScenarios,
      scorerResponseShapes: {
        poor: 'status=scored dims=4 total=number verdict=revise evidence=string',
        average: `${providerText}`,
      },
    });
    harness.auditExposure.mockResolvedValue({
      passed: false,
      category: 'audit_error',
      errorCode: 'EACCES',
      errorTarget: 'other_file',
    });
    const output: string[] = [];

    await runLocalDemo({
      env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
      readEnvFile: async () => envText,
      createPort: async () => harness.port,
      output: (line) => output.push(line),
      prerequisitesReady: true,
    });

    expect(output).toContain(
      'Scorer response shape: poor status=scored dims=4 total=number verdict=revise evidence=string',
    );
    expect(output).toContain(
      'Exposure audit: failed category=audit_error code=EACCES target=other_file',
    );
    expect(output.join('\n')).not.toContain(providerText);
  });

  it('fails the demo if the exposure audit cannot complete', async () => {
    const harness = createPort();
    harness.auditExposure.mockResolvedValue(false);
    const output: string[] = [];

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: async () => envText,
        createPort: async () => harness.port,
        output: (line) => output.push(line),
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'failed' });
    expect(output).toContain('Exposure audit: failed');
  });

  it('hides provider errors and closes the app when an adapter throws', async () => {
    const harness = createPort();
    harness.testKey.mockImplementationOnce(async () => {
      throw new Error(providerText);
    });
    const output: string[] = [];

    await expect(
      runLocalDemo({
        env: { DEMO_REAL_KEYS: '1', DEMO_ENV_FILE: syntheticEnvFile },
        readEnvFile: async () => envText,
        createPort: async () => harness.port,
        output: (line) => output.push(line),
        prerequisitesReady: true,
      }),
    ).resolves.toEqual({ status: 'failed' });

    expect(output.join('\n')).not.toContain(providerText);
    expect(output.join('\n')).not.toContain(tutorKey);
    expect(output.join('\n')).not.toContain(scorerKey);
    expect(harness.close).toHaveBeenCalledOnce();
  });
});
