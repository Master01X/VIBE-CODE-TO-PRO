import { useState, type ReactNode } from 'react';
import {
  SPEC_PACK_ARTIFACTS,
  type SpecPackContent,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import type { TutorTestApi } from './tutor-test.js';
import type { SpecPackOutputId } from './spec-pack-tool-types.js';
import { PackReviewPractice } from './PackReviewPractice.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { readSavedConversation, SpecPackAiConversation } from './SpecPackAiConversation.js';
import { sensitiveReason } from './sensitive-text.js';
import { REVIEW_STAGES, reviewFlow, reviewResult } from './review-own-flows.js';
import { stagesReady } from './own-flows.js';
import './spec-pack-review-tool.css';

export interface SpecPackReviewToolProps {
  readonly content: SpecPackContent;
  readonly tutorApi: TutorTestApi;
  readonly onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
  readonly onChangeOutput: (outputId: SpecPackOutputId, value: string) => void;
  readonly onExport: () => void;
  readonly onPass: () => void;
  readonly readyToPass: boolean;
  readonly hasGeneratedSummary: boolean;
}

/** The output names the review has always used for its editors. */
const artifactTitles: Record<SpecPackOutputId, string> = {
  pipelineSheet: 'Pipeline sheet',
  prd: 'PRD',
  storiesAndFlow: 'Stories and flow',
  mvpList: 'MVP list',
  schemaSql: 'Schema',
  architecture: 'Architecture one-pager',
  wireframes: 'Wireframes',
  interview: 'Interview and summary',
};

const artifactGuidance: Record<SpecPackOutputId, string> = {
  pipelineSheet: 'Problem, audience, core feature, scope, and success criteria.',
  prd: 'Summary, users, must-haves, nice-to-haves, out of scope, and risks.',
  storiesAndFlow: 'User stories, screens, primary actions, and the flow between them.',
  mvpList: 'Prioritized features, what stays in the MVP, and why the rest is cut.',
  schemaSql: 'Entities, relationships, key fields, and draft SQL schema.',
  architecture: 'Chosen stack, major parts, how they connect, and why they fit.',
  wireframes: 'Screen-by-screen wireframe notes and the actions each screen supports.',
  interview: 'Interview answers, discovered gaps, decisions, and the final spec summary.',
};

export const SpecPackReviewTool = ({
  content,
  tutorApi,
  onChangeToolField,
  onChangeOutput,
  onExport,
  onPass,
  readyToPass,
  hasGeneratedSummary,
}: SpecPackReviewToolProps) => {
  const session = content.toolSessions['spec-pack-review'];
  const trace = session?.trace ?? '';
  const decisions = session?.decisions ?? '';
  const passedAt = session?.passedAt ?? '';
  const [active, setActive] = useState<string>(REVIEW_STAGES[0]!.id);
  const missing = SPEC_PACK_ARTIFACTS.filter(({ id }) => !content.outputs[id].trim()).map(
    ({ title }) => title,
  );
  const drafted = SPEC_PACK_ARTIFACTS.length - missing.length;
  const reviewMessages = readSavedConversation(session?.conversation);
  const hasReview = reviewMessages.some((message) => message.role === 'assistant');
  const allOutputsComplete = missing.length === 0;
  const flow = reviewFlow(session ?? {}, {
    missing,
    hasReview,
    hasSummary: hasGeneratedSummary,
    readyToPass,
    passed: Boolean(passedAt),
  });

  const saveTrace = (value: string) => {
    const next = { ...(session ?? {}), trace: value };
    onChangeToolField('spec-pack-review', 'trace', value);
    onChangeToolField('spec-pack-review', 'result', reviewResult(next));
  };
  const saveDecisions = (value: string) => {
    const next = { ...(session ?? {}), decisions: value };
    onChangeToolField('spec-pack-review', 'decisions', value);
    onChangeToolField('spec-pack-review', 'result', reviewResult(next));
  };
  const sensitive = (text: string): ReactNode => {
    const reason = sensitiveReason(text);
    return reason ? (
      <p className="spec-pack-review-sensitive" role="status">
        Sensitive text warning: {reason}. Use placeholders.
      </p>
    ) : null;
  };

  let editor: ReactNode;
  if (active === 'outputs') {
    editor = (
      <div className="spec-pack-review-output-list" aria-label="Spec Pack outputs">
        {SPEC_PACK_ARTIFACTS.map(({ id }) => {
          const title = artifactTitles[id];
          const value = content.outputs[id];
          const complete = value.trim().length > 0;
          return (
            <details className="spec-pack-review-output" key={id}>
              <summary className="spec-pack-review-output-summary">
                <span className={`cb${complete ? ' on' : ''}`} aria-hidden="true">
                  {complete ? '✓' : ''}
                </span>
                <span className="sp">{title}</span>
                <span className="tag">{complete ? 'Draft added' : 'Not started'}</span>
              </summary>
              <div className="spec-pack-review-output-editor">
                <label className="c">
                  <span className="sm mu">{artifactGuidance[id]}</span>
                  <textarea
                    className="in own-flow-area"
                    aria-label={title}
                    maxLength={32_000}
                    rows={5}
                    value={value}
                    onChange={(event) => onChangeOutput(id, event.currentTarget.value)}
                  />
                </label>
              </div>
            </details>
          );
        })}
        <p className="sm mu">{drafted} of 8 drafted</p>
      </div>
    );
  } else if (active === 'trace') {
    editor = (
      <div>
        <div className="spec-pack-review-chain" aria-label="Goal trace chain">
          {[
            'PRD goal',
            'Story step',
            'Wireframe element',
            'Feature list item',
            'Data fields',
            'Architecture component',
          ].map((step) => (
            <span key={step}>{step}</span>
          ))}
        </div>
        <textarea
          className="in own-flow-area"
          aria-label="Goal trace notes"
          maxLength={32_000}
          rows={8}
          value={trace}
          onChange={(event) => saveTrace(event.currentTarget.value)}
        />
        {sensitive(trace)}
      </div>
    );
  } else if (active === 'review') {
    editor = (
      <SpecPackAiConversation
        api={tutorApi}
        content={content}
        toolId="spec-pack-review"
        mode="critic"
        heading="AI cross-artifact review"
        submitLabel="Run review"
        initialPrompt="Review the Spec Pack artifacts for gaps and contradictions. Cite the artifact and evidence for each finding. Do not rewrite anything or assign a score."
        onChangeToolField={onChangeToolField}
      />
    );
  } else if (active === 'decide') {
    editor = (
      <div>
        <textarea
          className="in own-flow-area"
          aria-label="Finding decisions"
          maxLength={32_000}
          rows={8}
          value={decisions}
          placeholder="Finding 1 (MVP list, row 3): Revise – because …"
          onChange={(event) => saveDecisions(event.currentTarget.value)}
        />
        {sensitive(decisions)}
      </div>
    );
  } else {
    editor = (
      <div className="spec-pack-review-finish">
        <div className="spec-pack-review-actions">
          <button className="bt" type="button" onClick={onExport}>
            Export Markdown
          </button>
          <button
            className="bt pr"
            type="button"
            disabled={
              !allOutputsComplete ||
              !hasReview ||
              !readyToPass ||
              Boolean(passedAt) ||
              !hasGeneratedSummary
            }
            onClick={onPass}
          >
            {passedAt ? 'Project review passed · Next module unlocked' : 'Complete project review'}
          </button>
        </div>
        {!passedAt && !allOutputsComplete && (
          <p className="sm mu" role="status">
            Complete all eight project outputs to finish the review.
          </p>
        )}
        {!passedAt && allOutputsComplete && !hasReview && (
          <p className="sm mu" role="status">
            Run the cross-artifact review before finishing the project review.
          </p>
        )}
        {!passedAt && allOutputsComplete && hasReview && !hasGeneratedSummary && (
          <p className="sm mu" role="status">
            Generate the AI summary and compare it with your final summary before finishing.
          </p>
        )}
        {!passedAt && allOutputsComplete && hasReview && hasGeneratedSummary && !readyToPass && (
          <p className="sm mu" role="status">
            Wait for all changes to save before finishing the project review.
          </p>
        )}
        {passedAt && (
          <p className="sm ok" role="status">
            Project review completion is saved with this Spec Pack.
          </p>
        )}
        <div className="r">
          <span className="mu">Format</span>
          <span className="tag ac">Markdown</span>
        </div>
      </div>
    );
  }

  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your review</strong>
        <span className="tag">{stagesReady(flow)} of 5 stages ready</span>
      </div>
      {REVIEW_STAGES.map((stage) => (
        <button
          type="button"
          key={stage.id}
          className={`own-flow-sheet-section${active === stage.id ? ' on' : ''}`}
          aria-current={active === stage.id ? 'true' : undefined}
          onClick={() => setActive(stage.id)}
        >
          <span className="own-flow-sheet-h">{stage.label}</span>
          <span className="own-flow-sheet-body">
            {stage.id === 'outputs'
              ? `${drafted} of 8 drafted`
              : stage.id === 'trace'
                ? trace.trim() || 'Not written yet'
                : stage.id === 'review'
                  ? hasReview
                    ? 'Review run'
                    : 'Not run yet'
                  : stage.id === 'decide'
                    ? decisions.trim() || 'Not written yet'
                    : passedAt
                      ? 'Complete'
                      : 'Not complete yet'}
          </span>
        </button>
      ))}
    </div>
  );

  const own = (
    <OwnStageFlow
      flow={flow}
      active={active}
      onSelect={setActive}
      railLabel="Review stages"
      checksLabel="Review checks"
      editor={editor}
      sheet={sheet}
    />
  );

  return (
    <section className="spec-pack-review-tool pn" aria-label="Project readiness review">
      <header className="ph">
        <h2>Project readiness review</h2>
        <div className="r wr">
          <span className={`tag${hasReview ? ' ok' : ''}`}>
            {hasReview ? 'Review completed' : 'Review required'}
          </span>
          <span className={`tag${hasGeneratedSummary ? ' ok' : ''}`}>
            {hasGeneratedSummary ? 'AI summary ready' : 'AI summary required'}
          </span>
          <span className="tag ac">{drafted} of 8 outputs</span>
        </div>
      </header>
      <div className="pb">
        <PackReviewPractice
          session={session}
          onChangeField={(field, value) => onChangeToolField('spec-pack-review', field, value)}
          ownContent={own}
        />
      </div>
    </section>
  );
};
