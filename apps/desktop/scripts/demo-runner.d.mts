export interface DemoEnvironment {
  DEMO_REAL_KEYS?: string;
  DEMO_ENV_FILE?: string;
}

export interface DemoPort {
  setKey(role: 'tutor' | 'scorer', key: string): Promise<unknown>;
  testKey(role: 'tutor' | 'scorer'): Promise<unknown>;
  runScenarios(): Promise<
    Record<
      | 'tutorStreaming'
      | 'tutorRefusal'
      | 'tutorCancellation'
      | 'scorerCalibration'
      | 'promptInjection'
      | 'failureRecovery'
      | 'usageAccounting'
      | 'usageLimit'
      | 'exposureAudit',
      'passed' | 'failed' | 'blocked'
    >
  >;
  close(): Promise<void>;
}

export interface DemoResult {
  status: 'blocked' | 'failed' | 'passed' | 'skipped';
}

export function parseDemoCredentials(
  contents: unknown,
): { tutorKey: string; scorerKey: string } | undefined;

export function runLocalDemo(options: {
  env: DemoEnvironment;
  readEnvFile(path: string): Promise<string>;
  createPort(): Promise<DemoPort>;
  output?: (line: string) => void;
  prerequisitesReady?: boolean;
}): Promise<DemoResult>;
