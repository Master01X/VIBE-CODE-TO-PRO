import { useState } from 'react';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import { readSavedConversation, SpecPackAiConversation } from './SpecPackAiConversation.js';
import { InterviewOwnChecks } from './InterviewOwnChecks.js';
import {
  CLIENT_FIELDS,
  CLIENT_OWN_FIELDS,
  CLIENT_STAGES,
  clientFlow,
  clientResult,
  interviewScoreLine,
  type ChatMessage,
} from './review-own-flows.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { stagesReady } from './own-flows.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { ClientInterviewPractice } from './ClientInterviewPractice.js';

export interface ClientInterviewToolProps extends SpecPackToolScreenProps {
  readonly tutorApi: TutorTestApi;
  readonly tutorPassed: boolean;
  readonly clientDisabledReason: string;
}

export const ClientInterviewTool = ({
  content,
  tutorApi,
  onChangeToolField,
  tutorPassed,
  clientDisabledReason,
}: ClientInterviewToolProps) => {
  const session = content.toolSessions['client-interview'] ?? {};
  const messages = readSavedConversation(session.conversation) as ChatMessage[];
  const flow = clientFlow(session, messages, tutorPassed);
  const [active, setActive] = useState(CLIENT_STAGES[0]!.id);
  const mode = labModeOf({ keepFields: CLIENT_OWN_FIELDS }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeToolField('client-interview', LAB_MODE_FIELD, next);
  const stage = CLIENT_STAGES.find((item) => item.id === active) ?? CLIENT_STAGES[0]!;
  const saveNote = (field: string, value: string) => {
    onChangeToolField('client-interview', field, value);
    onChangeToolField('client-interview', 'result', clientResult({ ...session, [field]: value }));
  };
  const questions = messages.filter((message) => message.role === 'user').length;
  const planned = (session.plan ?? '')
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  let editor;
  if (active === 'profile') {
    editor = (
      <textarea
        className="in own-flow-area"
        rows={7}
        maxLength={8_000}
        aria-label="Client profile for interview simulation"
        placeholder="Role, situation, goals, constraints, and facts the client knows…"
        value={session.profile ?? ''}
        disabled={!tutorPassed}
        onChange={(event) => saveNote('profile', event.currentTarget.value)}
      />
    );
  } else if (active === 'plan') {
    editor = (
      <textarea
        className="in own-flow-area"
        rows={7}
        aria-label="Question plan notes"
        placeholder={stage.help}
        value={session.plan ?? ''}
        onChange={(event) => saveNote('plan', event.currentTarget.value)}
      />
    );
  } else if (active === 'learned') {
    editor = (
      <textarea
        className="in own-flow-area"
        rows={7}
        aria-label="What you learned notes"
        placeholder={stage.help}
        value={session.learned ?? ''}
        onChange={(event) => saveNote('learned', event.currentTarget.value)}
      />
    );
  } else {
    editor = (
      <>
        <h4>Your plan</h4>
        {planned.length ? (
          <ul>
            {planned.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        ) : (
          <p className="own-flow-sheet-empty">No planned questions yet.</p>
        )}
        <SpecPackAiConversation
          api={tutorApi}
          content={content}
          toolId="client-interview"
          mode="interviewee"
          heading="Client interview"
          submitLabel="Ask the client"
          initialPrompt=""
          inputPlaceholder="Ask the client a discovery question…"
          clientProfile={session.profile ?? ''}
          {...(clientDisabledReason && { disabledReason: clientDisabledReason })}
          onChangeToolField={onChangeToolField}
        />
        <InterviewOwnChecks part="b" conversation={session.conversation} initialPrompt="" />
      </>
    );
  }

  const sheet = (
    <section aria-label="Your client interview">
      <h3 className="own-flow-sheet-h">Your client interview</h3>
      {CLIENT_STAGES.map((item) => {
        const field = item.id === 'interview' ? null : CLIENT_FIELDS[item.id];
        const text =
          item.id === 'interview'
            ? `${questions} questions asked`
            : field
              ? session[field]?.trim() || 'Not written yet'
              : 'Not written yet';
        return (
          <button
            type="button"
            className="own-flow-sheet-section"
            aria-current={active === item.id ? 'true' : undefined}
            onClick={() => setActive(item.id)}
            key={item.id}
          >
            <span className="lbl">{item.label}</span>
            <span className="own-flow-sheet-body">{text}</span>
          </button>
        );
      })}
      <p className="sm mu">
        Score:{' '}
        {interviewScoreLine(session.scoreResponse) || 'Not scored yet. Finish with Debrief me.'}
      </p>
    </section>
  );

  return (
    <section className="pn" aria-label="Client interview">
      <header className="ph">
        <h2>Client interview</h2>
        <div role="group" aria-label="Client interview mode">
          <button
            type="button"
            className={`bt sm${mode === 'own' ? ' pr' : ''}`}
            aria-pressed={mode === 'own'}
            onClick={() => setMode('own')}
          >
            Own project
          </button>
          <button
            type="button"
            className={`bt sm${mode === 'practice' ? ' pr' : ''}`}
            aria-pressed={mode === 'practice'}
            onClick={() => setMode('practice')}
          >
            Practice cases
          </button>
        </div>
        {mode === 'own' && <span className="tag">{stagesReady(flow)} of 4 stages ready</span>}
      </header>
      <div className="pb">
        {mode === 'practice' ? (
          <ClientInterviewPractice
            session={session}
            onChangeField={(field, value) => onChangeToolField('client-interview', field, value)}
          />
        ) : (
          <>
            {!tutorPassed && (
              <p className="msg tu" role="status">
                {clientDisabledReason}
              </p>
            )}
            <OwnStageFlow
              flow={flow}
              active={active}
              onSelect={setActive}
              railLabel="Interview stages"
              checksLabel="Interview checks"
              editor={editor}
              sheet={sheet}
            />
          </>
        )}
      </div>
    </section>
  );
};
