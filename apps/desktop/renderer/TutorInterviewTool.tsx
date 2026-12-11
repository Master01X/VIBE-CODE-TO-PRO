import { useState } from 'react';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';
import { readSavedConversation } from './SpecPackAiConversation.js';
import { SpecPackAiConversation } from './SpecPackAiConversation.js';
import { InterviewOwnChecks } from './InterviewOwnChecks.js';
import { SpecPackInterviewScoring, TUTOR_INTERVIEW_RUBRIC } from './SpecPackInterviewScoring.js';
import {
  TUTOR_FIELDS,
  TUTOR_START_PROMPT,
  TUTOR_STAGES,
  interviewScoreLine,
  tutorFlow,
  tutorResult,
  type ChatMessage,
} from './review-own-flows.js';
import { OwnStageFlow } from './OwnStageFlow.js';
import { stagesReady } from './own-flows.js';
import { LAB_MODE_FIELD, labModeOf, type LabMode } from './spec-pack-labs.js';
import { TutorInterviewPractice } from './TutorInterviewPractice.js';

export interface TutorInterviewToolProps extends SpecPackToolScreenProps {
  readonly tutorApi: TutorTestApi;
  readonly scorerApi: ScorerTestApi;
  readonly tutorSubmission: string;
  readonly canScore: boolean;
}

export const TutorInterviewTool = ({
  content,
  tutorApi,
  scorerApi,
  onChangeToolField,
  tutorSubmission,
  canScore,
}: TutorInterviewToolProps) => {
  const session = content.toolSessions['tutor-interview'] ?? {};
  const messages = readSavedConversation(session.conversation) as ChatMessage[];
  const flow = tutorFlow(session, messages);
  const [active, setActive] = useState(TUTOR_STAGES[0]!.id);
  const mode = labModeOf({ keepFields: ['goal', 'corrections', 'reflect', 'conversation', 'scoreResponse', 'scoreSubmission', 'result'] }, session) ?? 'own';
  const setMode = (next: LabMode) => onChangeToolField('tutor-interview', LAB_MODE_FIELD, next);
  const stage = TUTOR_STAGES.find((item) => item.id === active) ?? TUTOR_STAGES[0]!;
  const saveNote = (field: string, value: string) => {
    onChangeToolField('tutor-interview', field, value);
    onChangeToolField(
      'tutor-interview',
      'result',
      tutorResult({ ...session, [field]: value }),
    );
  };
  const tutorMessages = readSavedConversation(session.conversation);
  const firstAssistant = tutorMessages.findIndex((message) => message.role === 'assistant');
  const answers = firstAssistant < 0
    ? 0
    : tutorMessages.slice(firstAssistant + 1).filter((message) => message.role === 'user').length;
  const lastAssistant = [...tutorMessages].reverse().find((message) => message.role === 'assistant');
  let editor;
  if (active === 'goal' || active === 'reflect') {
    const field = TUTOR_FIELDS[active];
    editor = (
      <textarea
        className="in own-flow-area"
        rows={7}
        aria-label={`${stage.label} notes`}
        placeholder={stage.help}
        value={session[field] ?? ''}
        onChange={(event) => saveNote(field, event.currentTarget.value)}
      />
    );
  } else if (active === 'interview') {
    editor = (
      <>
        <SpecPackAiConversation
          api={tutorApi}
          content={content}
          toolId="tutor-interview"
          mode="interviewer"
          heading="Tutor discovery interview"
          submitLabel="Ask the Tutor"
          initialPrompt={TUTOR_START_PROMPT}
          onChangeToolField={onChangeToolField}
        />
        <InterviewOwnChecks
          part="a"
          conversation={session.conversation}
          initialPrompt={TUTOR_START_PROMPT}
        />
      </>
    );
  } else {
    editor = (
      <>
        <h4>The Tutor&apos;s summary</h4>
        <div className="card">
          {lastAssistant?.content ??
            'No summary yet: ask the Tutor to stop and summarize.'}
        </div>
        <textarea
          className="in own-flow-area"
          rows={7}
          aria-label="Correct the summary notes"
          placeholder={stage.help}
          value={session.corrections ?? ''}
          onChange={(event) => saveNote('corrections', event.currentTarget.value)}
        />
      </>
    );
  }

  const sheet = (
    <section className="own-flow-sheet-title" aria-label="Your interview notes">
      <h3 className="own-flow-sheet-h">Your interview notes</h3>
      {TUTOR_STAGES.map((item) => {
        const field = item.id === 'interview'
          ? null
          : TUTOR_FIELDS[item.id];
        const text = item.id === 'interview'
          ? `${answers} answers given`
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
        Score: {interviewScoreLine(session.scoreResponse) || 'Not scored yet. Finish with Debrief me.'}
      </p>
    </section>
  );

  return (
    <section className="pn" aria-label="Tutor interview">
      <header className="ph">
        <h2>Tutor interview</h2>
        <div role="group" aria-label="Tutor interview mode">
          <button type="button" className={`bt sm${mode === 'own' ? ' pr' : ''}`} aria-pressed={mode === 'own'} onClick={() => setMode('own')}>Own project</button>
          <button type="button" className={`bt sm${mode === 'practice' ? ' pr' : ''}`} aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>Practice cases</button>
        </div>
        {mode === 'own' && <span className="tag">{stagesReady(flow)} of 4 stages ready</span>}
      </header>
      <div className="pb">
        {mode === 'practice' ? (
          <TutorInterviewPractice session={session} onChangeField={(field, value) => onChangeToolField('tutor-interview', field, value)} />
        ) : (
          <>
            <OwnStageFlow
              flow={flow}
              active={active}
              onSelect={setActive}
              railLabel="Interview stages"
              checksLabel="Interview checks"
              editor={editor}
              sheet={sheet}
            />
            {active === 'reflect' && (
              <p className="sm mu">
                These checks look for the parts of the lesson&apos;s interview. They cannot tell whether
                your answers are true: only you know that.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
};
