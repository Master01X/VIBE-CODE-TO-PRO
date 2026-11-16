import type { SpecPackContent, SpecPackPhaseId, SpecPackToolId } from '@learn-to-vibe-code/shared';

export type SpecPackOutputId = keyof SpecPackContent['outputs'];

export interface SpecPackToolScreenProps {
  content: SpecPackContent;
  onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
  onChangeOutput: (outputId: SpecPackOutputId, value: string) => void;
  onChangeProjectName: (value: string) => void;
}

export interface SpecPackPhaseScreenProps extends SpecPackToolScreenProps {
  phaseId: SpecPackPhaseId;
}
