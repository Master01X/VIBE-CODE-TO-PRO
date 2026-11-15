export function scanStagedSecrets(git?: (args: string[]) => Buffer): {
  environmentPaths: string[];
  findings: Array<{ path: string; line: number }>;
};
