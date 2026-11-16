import type { AiRole } from '@learn-to-vibe-code/shared';

export interface KeyStatusSummary {
  readonly label: string;
  readonly tone: '' | 'ok' | 'ac' | 'er';
}

export const initialKeyStatuses: Record<AiRole, KeyStatusSummary> = {
  tutor: { label: 'Not checked', tone: '' },
  scorer: { label: 'Not checked', tone: '' },
};
