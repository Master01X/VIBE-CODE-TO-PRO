import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';
import './phase-three-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';
import { IdeaToSpec } from './IdeaToSpec.js';
import { PrdBuilder } from './PrdBuilder.js';
import { StoriesFlowMapper } from './StoriesFlowMapper.js';
import { MvpCutter } from './MvpCutter.js';
import { DataModeler } from './DataModeler.js';
import { StackExplorer } from './StackExplorer.js';
import { StackChooser } from './StackChooser.js';
import { WireframeBoard } from './WireframeBoard.js';
import { TutorInterviewTool } from './TutorInterviewTool.js';
import { ClientInterviewTool } from './ClientInterviewTool.js';
import { FinalSummaryTool } from './FinalSummaryTool.js';
import { SpecPackReviewTool } from './SpecPackReviewTool.js';
import { interviewGates } from './interview-gates.js';
export { buildMvpArtifact } from './MvpCutter.js';
export { buildStoryFlowArtifact } from './StoriesFlowMapper.js';
export { buildArchitectureOnePager } from './StackChooser.js';

const readField = (
  content: SpecPackToolScreenProps['content'],
  toolId: SpecPackToolId,
  field: string,
): string => content.toolSessions[toolId]?.[field] ?? '';

const updateField = (
  props: SpecPackToolScreenProps,
  toolId: SpecPackToolId,
  field: string,
  value: string,
): void => props.onChangeToolField(toolId, field, value);

export const PhaseThreePipelineTools = (props: SpecPackToolScreenProps) => {
  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="idea-to-spec">
        <IdeaToSpec
          projectName={props.content.projectName}
          session={props.content.toolSessions['idea-to-spec']}
          onChangeField={(field, value) => updateField(props, 'idea-to-spec', field, value)}
          onChangeSheet={(sheet) => props.onChangeOutput('pipelineSheet', sheet)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="prd-builder">
        <PrdBuilder
          projectName={props.content.projectName}
          session={props.content.toolSessions['prd-builder']}
          pipelineSession={props.content.toolSessions['idea-to-spec']}
          onChangeField={(field, value) => updateField(props, 'prd-builder', field, value)}
          onChangePrd={(value) => props.onChangeOutput('prd', value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="user-stories-flow">
        <StoriesFlowMapper
          projectName={props.content.projectName}
          session={props.content.toolSessions['user-stories-flow']}
          onChangeField={(field, value) => updateField(props, 'user-stories-flow', field, value)}
          onChangeStoriesAndFlow={(value) => props.onChangeOutput('storiesAndFlow', value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="mvp-cutter">
        <MvpCutter
          projectName={props.content.projectName}
          session={props.content.toolSessions['mvp-cutter']}
          pipelineSession={props.content.toolSessions['prd-builder']}
          onChangeField={(field, value) => updateField(props, 'mvp-cutter', field, value)}
          onChangeMvpList={(value) => props.onChangeOutput('mvpList', value)}
        />
      </SpecPackTool>
    </div>
  );
};

export const PhaseThreeDataTools = (props: SpecPackToolScreenProps) => {
  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="data-modeler">
        <DataModeler
          projectName={props.content.projectName}
          session={props.content.toolSessions['data-modeler']}
          onChangeField={(field, value) => updateField(props, 'data-modeler', field, value)}
          onChangeOutput={(value) => props.onChangeOutput('schemaSql', value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="wireframe-board">
        <WireframeBoard
          projectName={props.content.projectName}
          flow={readField(props.content, 'user-stories-flow', 'flow')}
          session={props.content.toolSessions['wireframe-board']}
          onChangeField={(field, value) => updateField(props, 'wireframe-board', field, value)}
          onChangeOutput={(value) => props.onChangeOutput('wireframes', value)}
        />
      </SpecPackTool>
    </div>
  );
};

export const PhaseThreeStackTools = (props: SpecPackToolScreenProps) => {
  const productSummary =
    readField(props.content, 'prd-builder', 'summary') || props.content.outputs.prd;

  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="stack-explorer">
        <StackExplorer
          projectName={props.content.projectName}
          session={props.content.toolSessions['stack-explorer']}
          onChangeField={(field, value) => updateField(props, 'stack-explorer', field, value)}
        />
      </SpecPackTool>

      <SpecPackTool toolId="stack-chooser">
        <StackChooser
          projectName={props.content.projectName}
          productSummary={productSummary}
          session={props.content.toolSessions['stack-chooser']}
          onChangeField={(field, value) => updateField(props, 'stack-chooser', field, value)}
          onChangeOutput={(value) => props.onChangeOutput('architecture', value)}
        />
      </SpecPackTool>
    </div>
  );
};

export const PhaseThreeInterviewTools = (
  props: SpecPackToolScreenProps & {
    onExport: () => void;
    onPass: () => void;
    readyToPass: boolean;
    tutorApi: TutorTestApi;
    scorerApi: ScorerTestApi;
  },
) => {
  const gates = interviewGates(props.content);
  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="tutor-interview">
        <TutorInterviewTool {...props} />
      </SpecPackTool>
      <SpecPackTool toolId="client-interview">
        <ClientInterviewTool
          {...props}
          tutorPassed={gates.tutorPassed}
          clientDisabledReason={gates.clientDisabledReason}
        />
      </SpecPackTool>
      <SpecPackTool toolId="final-spec-summary">
        <FinalSummaryTool
          content={props.content}
          tutorApi={props.tutorApi}
          onChangeToolField={props.onChangeToolField}
          onChangeOutput={props.onChangeOutput}
          onChangeProjectName={props.onChangeProjectName}
          clientPassed={gates.clientPassed}
        />
      </SpecPackTool>
      <SpecPackTool toolId="spec-pack-review">
        <SpecPackReviewTool
          content={props.content}
          tutorApi={props.tutorApi}
          onChangeToolField={props.onChangeToolField}
          onChangeOutput={props.onChangeOutput}
          onExport={props.onExport}
          onPass={props.onPass}
          readyToPass={props.readyToPass}
          hasGeneratedSummary={gates.hasGeneratedSummary}
        />
      </SpecPackTool>
    </div>
  );
};
