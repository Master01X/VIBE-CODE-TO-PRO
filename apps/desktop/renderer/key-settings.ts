import {
  IPC_SCHEMA_VERSION,
  type AiRole,
  type KeyTestDiagnosticCode,
  type KeyTestResponse,
  type MaskedKey,
  type PreloadApi,
} from '@learn-to-vibe-code/shared';

export type KeySettingsApi = Pick<PreloadApi, 'setKey' | 'removeKey' | 'testKey'>;
export type KeyRoleStatus =
  'unchecked' | 'saving' | 'saved' | 'testing' | 'removing' | 'error' | KeyTestResponse['status'];

export interface KeyRoleState {
  readonly draft: string;
  readonly maskedKey: MaskedKey | null;
  readonly status: KeyRoleStatus;
  readonly diagnosticCode: KeyTestDiagnosticCode | null;
}

export type KeyRoleAction =
  | { readonly type: 'draft-changed'; readonly value: string }
  | { readonly type: 'operation-started'; readonly operation: 'save' | 'test' | 'remove' }
  | { readonly type: 'save-succeeded'; readonly maskedKey: MaskedKey }
  | { readonly type: 'save-failed' }
  | {
      readonly type: 'test-finished';
      readonly status: KeyTestResponse['status'];
      readonly diagnosticCode: KeyTestDiagnosticCode | null;
    }
  | { readonly type: 'test-failed' }
  | { readonly type: 'remove-succeeded' }
  | { readonly type: 'remove-failed' };

export const initialKeyRoleState: KeyRoleState = {
  draft: '',
  maskedKey: null,
  status: 'unchecked',
  diagnosticCode: null,
};

export const keyRoleReducer = (state: KeyRoleState, action: KeyRoleAction): KeyRoleState => {
  switch (action.type) {
    case 'draft-changed':
      return { ...state, draft: action.value, status: 'unchecked', diagnosticCode: null };
    case 'operation-started':
      return {
        ...state,
        diagnosticCode: null,
        status:
          action.operation === 'save'
            ? 'saving'
            : action.operation === 'test'
              ? 'testing'
              : 'removing',
      };
    case 'save-succeeded':
      return { draft: '', maskedKey: action.maskedKey, status: 'saved', diagnosticCode: null };
    case 'save-failed':
      return { ...state, draft: '', status: 'error', diagnosticCode: null };
    case 'test-finished':
      return {
        ...state,
        maskedKey: action.status === 'missing_key' ? null : state.maskedKey,
        status: action.status,
        diagnosticCode: action.diagnosticCode,
      };
    case 'test-failed':
      return { ...state, status: 'error', diagnosticCode: null };
    case 'remove-succeeded':
      return { draft: '', maskedKey: null, status: 'missing_key', diagnosticCode: null };
    case 'remove-failed':
      return { ...state, status: 'error', diagnosticCode: null };
  }
};

export const saveRoleKey = async (
  api: KeySettingsApi,
  role: AiRole,
  key: string,
): Promise<MaskedKey> => {
  const response = await api.setKey({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { role, key },
  });
  if (response.payload.role !== role) {
    throw new Error('The key operation response was invalid.');
  }
  return response.payload;
};

export const removeRoleKey = async (api: KeySettingsApi, role: AiRole): Promise<boolean> => {
  const response = await api.removeKey({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { role },
  });
  if (response.payload.role !== role) {
    throw new Error('The key operation response was invalid.');
  }
  return response.payload.removed;
};

export const testRoleKey = async (
  api: KeySettingsApi,
  role: AiRole,
): Promise<{
  readonly status: KeyTestResponse['status'];
  readonly diagnosticCode: KeyTestDiagnosticCode | null;
}> => {
  const response = await api.testKey({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { role },
  });
  if (response.payload.role !== role) {
    throw new Error('The key operation response was invalid.');
  }
  return {
    status: response.payload.status,
    diagnosticCode:
      'diagnosticCode' in response.payload ? (response.payload.diagnosticCode ?? null) : null,
  };
};

const keyStatusMessages: Record<KeyRoleStatus, string> = {
  unchecked: 'Saved-key status has not been checked in this session.',
  saving: 'Saving key…',
  saved: 'Key saved. Test the connection to verify it.',
  testing: 'Testing connection…',
  removing: 'Removing key…',
  error: "Couldn't complete that key action. Try again.",
  valid: 'Connection verified.',
  missing_key: 'No key is saved for this service.',
  invalid_key: 'The saved key was rejected. Save a replacement.',
  rate_limited: 'Too many connection tests. Wait before trying again.',
  offline: 'No network connection. Check your connection and try again.',
  usage_limit_reached: 'Usage limit reached. Review the usage limits before testing again.',
  provider_error: 'Connection test failed. Try again later.',
};

export const keyStatusMessage = (
  status: KeyRoleStatus,
  diagnosticCode: KeyTestDiagnosticCode | null = null,
): string => {
  const message = keyStatusMessages[status];
  if (diagnosticCode === null) return message;
  const failureMessage = status === 'provider_error' ? 'Connection test failed' : message;
  return `${failureMessage} (${diagnosticCode}). See the local AI diagnostic log for details.`;
};

export const keyStatusLabel = (status: KeyRoleStatus, hasKey: boolean): string => {
  if (status === 'valid') return 'Connected';
  if (status === 'saved') return 'Key saved';
  if (status === 'invalid_key') return 'Key rejected';
  if (status === 'rate_limited') return 'Rate limited';
  if (status === 'offline') return 'Offline';
  if (status === 'usage_limit_reached') return 'Limit reached';
  if (status === 'provider_error' || status === 'error') return 'Connection failed';
  if (status === 'missing_key') return 'No key';
  if (status === 'saving') return 'Saving…';
  if (status === 'testing') return 'Testing…';
  if (status === 'removing') return 'Removing…';
  return hasKey ? 'Key saved' : 'Not checked';
};

export const keyStatusTone = (status: KeyRoleStatus): '' | 'ok' | 'ac' | 'er' => {
  if (status === 'saved' || status === 'valid') return 'ok';
  if (
    status === 'invalid_key' ||
    status === 'offline' ||
    status === 'provider_error' ||
    status === 'error'
  ) {
    return 'er';
  }
  if (
    status === 'saving' ||
    status === 'testing' ||
    status === 'removing' ||
    status === 'rate_limited' ||
    status === 'usage_limit_reached' ||
    status === 'missing_key'
  ) {
    return 'ac';
  }
  return '';
};

export const isKeyOperationBusy = (status: KeyRoleStatus): boolean =>
  status === 'saving' || status === 'testing' || status === 'removing';
