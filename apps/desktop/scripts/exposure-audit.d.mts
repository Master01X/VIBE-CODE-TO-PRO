export interface ExposureAuditInput {
  secrets: string[];
  directories: string[];
  worktreeDirectories?: string[];
  exportPath: string;
  repository: string;
  excludedEnvironmentFile?: string;
}

export interface ExposureAuditResult {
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
}

export function auditSecretExposure(input: ExposureAuditInput): Promise<boolean>;
export function auditSecretExposureDetailed(
  input: ExposureAuditInput,
): Promise<ExposureAuditResult>;
