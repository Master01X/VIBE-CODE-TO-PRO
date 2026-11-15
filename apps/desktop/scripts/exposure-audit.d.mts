export interface ExposureAuditInput {
  secrets: string[];
  directories: string[];
  exportPath: string;
  repository: string;
  excludedEnvironmentFile?: string;
}

export function auditSecretExposure(input: ExposureAuditInput): Promise<boolean>;
