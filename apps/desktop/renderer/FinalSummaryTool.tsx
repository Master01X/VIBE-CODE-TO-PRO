import { useState, type ReactNode } from 'react';
import type { SpecPackContent, SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { TutorTestApi } from './tutor-test.js';
import type { SpecPackOutputId } from './spec-pack-tool-types.js';
import { SummaryPractice } from './SummaryPractice.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { readSavedConversation, SpecPackAiConversation } from './SpecPackAiConversation.js';
import { InterviewOwnChecks } from './InterviewOwnChecks.js';
import { sensitiveReason } from './sensitive-text.js';
import {
  learnerTurns,
  summaryFlow,
  summaryResult,
  TUTOR_START_PROMPT,
  untracedFacts,
  SUMMARY_STAGES,
} from './review-own-flows.js';
import { stagesReady } from './own-flows.js';
import './final-summary-tool.css';

export interface FinalSummaryToolProps {
  readonly content: SpecPackContent;
  readonly tutorApi: TutorTestApi;
  readonly onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
  readonly onChangeOutput: (outputId: SpecPackOutputId, value: string) => void;
  readonly onChangeProjectName: (value: string) => void;
  readonly clientPassed: boolean;
}

const lastAssistant = (raw: string | undefined): string => {
  const messages = readSavedConversation(raw).filter((message) => message.role === 'assistant');
  return messages.at(-1)?.content.trim() ?? '';
};

export const FinalSummaryTool = ({
  content,
  tutorApi,
  onChangeToolField,
  onChangeOutput,
  onChangeProjectName,
  clientPassed,
}: FinalSummaryToolProps) => {
  const session = content.toolSessions['final-spec-summary'];
  const projectName = content.projectName;
  const summary = content.outputs.interview;
  const compare = session?.compare ?? '';
  const [active, setActive] = useState<string>(SUMMARY_STAGES[0]!.id);
  const tutorMessages = readSavedConversation(content.toolSessions['tutor-interview']?.conversation);
  const clientMessages = readSavedConversation(content.toolSessions['client-interview']?.conversation);
  const said = [
    ...learnerTurns(tutorMessages, TUTOR_START_PROMPT),
    ...clientMessages.filter((message) => message.role === 'assistant').map((message) => message.content),
  ];
  const aiSummary = lastAssistant(session?.conversation);
  const flow = summaryFlow(session ?? {}, {
    summary,
    projectName,
    said,
    aiSummary: Boolean(aiSummary),
    clientPassed,
  });

  const saveSummary = (value: string) => {
    onChangeOutput('interview', value);
    onChangeToolField('final-spec-summary', 'result', summaryResult(value, compare));
  };
  const saveCompare = (value: string) => {
    const next = { ...(session ?? {}), compare: value };
    onChangeToolField('final-spec-summary', 'compare', value);
    onChangeToolField('final-spec-summary', 'result', summaryResult(summary, value));
  };

  const sensitive = (text: string): ReactNode => {
    const reason = sensitiveReason(text);
    return reason ? (
      <p className="final-summary-sensitive" role="status">
        Sensitive text warning: {reason}. Use placeholders.
      </p>
    ) : null;
  };

  let editor: ReactNode;
  if (active === 'summary') {
    editor = (
      <fieldset className="final-summary-editor" disabled={!clientPassed}>
        <label className="c">
          <span className="lbl">Project name</span>
          <input
            className="in"
            aria-label="Project name"
            maxLength={200}
            value={projectName}
            onChange={(event) => onChangeProjectName(event.currentTarget.value)}
          />
        </label>
        <label className="c">
          <span className="lbl">Your final spec summary</span>
          <textarea
            className="in own-flow-area"
            aria-label="Your final spec summary"
            maxLength={32_000}
            rows={7}
            value={summary}
            placeholder="Summarize what you learned, decisions made, and open questions."
            onChange={(event) => saveSummary(event.currentTarget.value)}
          />
        </label>
        {sensitive(summary)}
        <InterviewOwnChecks
          part="c"
          tutorConversation={content.toolSessions['tutor-interview']?.conversation}
          clientConversation={content.toolSessions['client-interview']?.conversation}
          summaryConversation={session?.conversation}
        />
      </fieldset>
    );
  } else if (active === 'ai') {
    editor = (
      <fieldset className="final-summary-editor" disabled={!clientPassed}>
        <SpecPackAiConversation
          api={tutorApi}
          content={content}
          toolId="final-spec-summary"
          mode="summarizer"
          heading="AI-generated summary"
          submitLabel="Generate AI summary"
          initialPrompt="Draft a concise final product summary from the Spec Pack and saved interviews. Separate confirmed decisions from open questions and use only facts in the provided materials."
          onChangeToolField={onChangeToolField}
        />
      </fieldset>
    );
  } else {
    const untraced = untracedFacts(summary, said);
    editor = (
      <fieldset className="final-summary-editor" disabled={!clientPassed}>
        <div className="final-summary-columns">
          <div className="card c sp">
            <strong>Yours</strong>
            <p className="sm">{summary.trim() || 'Not written yet.'}</p>
          </div>
          <div className="card c sp">
            <strong>The AI&apos;s</strong>
            <p className="sm">{aiSummary || 'Not generated yet.'}</p>
          </div>
        </div>
        {untraced.length > 0 && (
          <p className="final-summary-untraced" role="status">
            Fact not in either interview: {untraced.join('; ')}
          </p>
        )}
        <label className="c">
          <span className="lbl">Compare notes</span>
          <textarea
            className="in own-flow-area"
            aria-label="Compare notes"
            maxLength={32_000}
            rows={7}
            value={compare}
            onChange={(event) => saveCompare(event.currentTarget.value)}
          />
        </label>
        {sensitive(compare)}
      </fieldset>
    );
  }

  const sheet = (
    <div>
      <div className="own-flow-sheet-title">
        <strong>Your final summary</strong>
        <span className="tag">{stagesReady(flow)} of 3 stages ready</span>
      </div>
      {SUMMARY_STAGES.map((stage) => (
        <button
          type="button"
          key={stage.id}
          className={`own-flow-sheet-section${active === stage.id ? ' on' : ''}`}
          aria-current={active === stage.id ? 'true' : undefined}
          onClick={() => setActive(stage.id)}
        >
          <span className="own-flow-sheet-h">
            {stage.id === 'summary'
              ? 'Summary'
              : stage.id === 'ai'
                ? 'AI summary'
                : 'Comparison'}
          </span>
          <span className="own-flow-sheet-body">
            {stage.id === 'summary'
              ? summary.trim() || 'Not written yet'
              : stage.id === 'ai'
                ? aiSummary
                  ? 'AI summary ready'
                  : 'Not generated yet'
                : compare.trim() || 'Not written yet'}
          </span>
        </button>
      ))}
      <p className="sm mu">
        These checks compare your words with what was said in the interviews. They cannot tell whether
        a decision is right: you decide.
      </p>
    </div>
  );

  const own = (
    <>
      {!clientPassed && (
        <p className="msg tu final-summary-gate" role="status">
          Pass the client interview and make any requested corrections to continue to the final
          summary and project review.
        </p>
      )}
      <OwnStageFlow
        flow={flow}
        active={active}
        onSelect={setActive}
        railLabel="Summary stages"
        checksLabel="Summary checks"
        editor={editor}
        sheet={sheet}
      />
    </>
  );

  return (
    <section className="final-summary-tool pn" aria-label="Final spec summary">
      <header className="ph">
        <h2>Part C · Final spec summary</h2>
      </header>
      <div className="pb">
        <SummaryPractice session={session} onChangeField={(field, value) => onChangeToolField('final-spec-summary', field, value)} ownContent={own} />
      </div>
    </section>
  );
};
