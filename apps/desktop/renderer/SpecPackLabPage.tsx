import { useCallback, useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SPEC_PACK_TOOLS,
  createScorerSubmitResponseSchemaForRubric,
  validateIpcRequest,
  validateIpcResponse,
  type ScorerSubmitResponse,
  type SpecPackContent,
  type SpecPackToolId,
  type TutorMode,
} from '@learn-to-vibe-code/shared';
import { LabChat } from './LabChat.js';
import { TutorMessageContent } from './TutorPanel.js';
import { MarkdownContent } from './MarkdownContent.js';
import { ScorerResult } from './ScorerScreen.js';
import { parseSavedConversation } from './SpecPackAiConversation.js';
import { scorerErrorMessage, scorerPendingMessage, type ScorerTestApi } from './scorer-test.js';
import {
  addLabAttempt,
  attemptFromResponse,
  buildGuideContext,
  buildLabSubmission,
  LAB_PRACTICE_ROLES,
  labPracticeMode,
  labBestScore,
  lessonPracticeProgress,
  readLabAttempts,
  readLessonPractice,
  type SpecPackLab,
} from './spec-pack-labs.js';
import type { TutorTestApi } from './tutor-test.js';

const STEPS = ['Learn', 'Practise with the AI', 'Your turn', 'Review and score'] as const;
type Step = 0 | 1 | 2 | 3;

const formatWhen = (date: string): string => {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? ''
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        parsed,
      );
};

const readScore = (raw: string | undefined, lab: SpecPackLab): ScorerSubmitResponse | null => {
  if (!raw) return null;
  try {
    return createScorerSubmitResponseSchemaForRubric(lab.rubric).parse(JSON.parse(raw));
  } catch {
    return null;
  }
};

/** The practice AI's role. Click it to choose another role for the conversation. */
const LabRolePicker = ({
  value,
  recommended,
  onChange,
}: {
  value: TutorMode;
  recommended: TutorMode;
  onChange: (mode: TutorMode) => void;
}) => {
  const [open, setOpen] = useState(false);
  const current = LAB_PRACTICE_ROLES.find(({ mode }) => mode === value);
  return (
    <div className="lab-role">
      <button
        className="tag tu lab-role-button"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Choose the AI's role"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {current?.label ?? value} ▾
      </button>
      {open && (
        <ul className="lab-role-menu" role="listbox" aria-label="AI role">
          {LAB_PRACTICE_ROLES.map((role) => (
            <li key={role.mode}>
              <button
                type="button"
                role="option"
                aria-selected={role.mode === value}
                className={`lab-role-option${role.mode === value ? ' on' : ''}`}
                onClick={() => {
                  onChange(role.mode);
                  setOpen(false);
                }}
              >
                <strong>
                  {role.label}
                  {role.mode === recommended && <span className="tag">For this lab</span>}
                </strong>
                <span>{role.description}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** One Spec Pack tool as a lab: Learn, Practise with the AI, Your turn, Review and score. */
export const SpecPackLabPage = ({
  lab,
  content,
  tutorApi,
  scorerApi,
  onChangeToolField,
  areaLabel,
  lessonTitle,
  onBackToArea,
  onOpenTeachingLesson,
  onReturnToLesson,
  onChangeOutput = () => undefined,
}: {
  lab: SpecPackLab;
  content: SpecPackContent;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
  onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
  areaLabel: string;
  /** Title of the lesson that teaches this tool, when it is in the course. */
  lessonTitle: string | null;
  onBackToArea: () => void;
  onOpenTeachingLesson: () => void;
  onReturnToLesson: (lessonId: string, sectionId: string | null) => void;
  /** For a project builder: saves the Spec Pack output it writes. */
  onChangeOutput?: (output: keyof SpecPackContent['outputs'], value: string) => void;
}) => {
  const toolId = lab.toolId;
  const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
  const session = content.toolSessions[toolId];
  const conversation = session?.labConversation ?? '';
  const messages = parseSavedConversation(conversation).messages;
  // The built-in example is used only until the practice AI has replied.
  const offline =
    session?.labOffline === '1' && !messages.some((message) => message.role === 'assistant');
  const guideConversation = session?.labGuideConversation ?? '';
  // The learner's answers are what they told the Guide this round.
  // A project builder's work is its Spec Pack document; otherwise the answers told to the Guide.
  const builder = lab.output !== undefined;
  const answer = lab.output
    ? content.outputs[lab.output]
    : parseSavedConversation(guideConversation)
        .messages.filter((message) => message.role === 'user')
        .map((message) => message.content)
        .join(String.fromCharCode(10));
  const attempts = readLabAttempts(session);
  const best = labBestScore(session);
  const practice = readLessonPractice(session);
  const progress = practice ? lessonPracticeProgress(practice, attempts) : null;
  const lastScore = readScore(session?.labScoreResponse, lab);
  const material = offline
    ? lab.chat.offlineExample
    : [...messages].reverse().find((message) => message.role === 'assistant')?.content;
  const hasMaterial = Boolean(material);

  const [step, setStep] = useState<Step>(() =>
    lastScore && session?.labScoredAnswer === answer && answer ? 3 : hasMaterial ? 2 : 0,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = (field: string, value: string) => onChangeToolField(toolId, field, value);
  const saveConversation = useCallback(
    (value: string) => onChangeToolField(toolId, 'labConversation', value),
    [onChangeToolField, toolId],
  );
  const saveGuide = useCallback(
    (value: string) => onChangeToolField(toolId, 'labGuideConversation', value),
    [onChangeToolField, toolId],
  );

  const score = async (): Promise<void> => {
    if (busy || !answer.trim()) return;
    setBusy(true);
    setError('');
    try {
      const request = validateIpcRequest('scorer:submit', {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: crypto.randomUUID(),
          lessonId: lab.rubric.id,
          submission: buildLabSubmission(lab, messages, answer, offline),
          rubric: lab.rubric,
          evidence: {
            hintCount: 0,
            timeSpentSeconds: 0,
            toolChecks: [
              {
                id: 'lab-practice-material',
                description: offline
                  ? 'Practised on the built-in example.'
                  : `Practised on ${messages.length} chat messages.`,
                status: 'pass',
              },
            ],
          },
        },
      });
      const response = validateIpcResponse(
        'scorer:submit',
        request,
        await scorerApi.submitForScore(request),
      ).payload;
      save('labScoreResponse', JSON.stringify(response));
      save('labScoredAnswer', answer);
      const attempt = attemptFromResponse(response);
      if (attempt) save('labAttempts', addLabAttempt(attempts, attempt));
      save(
        'result',
        response.status === 'scored'
          ? `${title}: ${response.score.overallScore}/100. Next: ${response.score.nextAction}`
          : `${title}: score pending (${scorerPendingMessage(response.reason)})`,
      );
      setStep(3);
    } catch (caught) {
      setError(scorerErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const newRound = (): void => {
    save('labConversation', '');
    if (!builder) save('labGuideConversation', '');
    save('labOffline', '');
    save('labScoreResponse', '');
    save('labScoredAnswer', '');
    setError('');
    setStep(1);
  };

  const roleLabel: Record<SpecPackLab['chat']['mode'], string> = {
    'careless-assistant': 'Careless assistant',
    'bug-reporter': 'Bug reporter',
    'literal-model': 'Literal model',
    coach: 'Coach',
    critic: 'Critic',
    interviewer: 'Interviewer',
    interviewee: 'Client',
    'builder-under-test': 'Builder',
    summarizer: 'Summarizer',
  };
  const practiceMode = labPracticeMode(lab, session);
  const practiceRole = LAB_PRACTICE_ROLES.find(({ mode }) => mode === practiceMode);
  // The lab's own role has a brief written for this exercise; another role gets a short one.
  const practiceContext =
    practiceMode === lab.chat.mode
      ? lab.chat.focus
      : `${title} practice. The learner chose the ${practiceRole?.label ?? practiceMode} role: ${practiceRole?.description ?? ''} Keep answers short (under 200 words; any code under 25 lines) and useful for this exercise: ${lab.turn.instructions}`;
  // Which steps of this round are done: practice material, an answer, a score for it.
  const stepDone = [
    hasMaterial || attempts.length > 0,
    hasMaterial,
    Boolean(lastScore) && session?.labScoredAnswer === answer && answer !== '',
    Boolean(lastScore),
  ];
  const stepHeading = [
    `What ${title} trains`,
    `Practise with the ${roleLabel[practiceMode].toLowerCase()}`,
    lab.turn.heading,
    'Your score and feedback',
  ][step];
  const nextLabel =
    step === 0
      ? 'Next: Practise with the AI'
      : step === 1
        ? builder
          ? 'Next: write it yourself'
          : hasMaterial
            ? 'Next: Your turn, on what the AI gave you'
            : 'Send a request to the AI first'
        : step === 2
          ? builder
            ? answer.trim()
              ? 'Scores your draft against the rubric'
              : 'Write your draft first'
            : answer
              ? 'Scores the answers you gave the Guide'
              : 'Type your answers to the Guide first'
          : 'Start again with a fresh AI answer';

  return (
    <div className="lesson bd lab-shell" aria-label={`${title} lab`}>
      <aside className="side nf lab-brief" aria-label="Lab brief">
        <div className="ph">
          <button className="bt sm" type="button" onClick={onBackToArea}>
            ← {areaLabel}
          </button>
        </div>
        <div className="pb">
          <div className="lesson-brief-content">
            <p className="r wr">
              <span className="tag">{areaLabel} · Lab</span>
              <span className="mu sm">
                {attempts.length} {attempts.length === 1 ? 'round' : 'rounds'}
              </span>
            </p>
            <h2>{title}</h2>
            <h3 className="lbl">You&apos;ll practise</h3>
            <ul>
              {lab.brief.good.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <nav className="lesson-step-list" aria-label="Lab steps">
              <div className="lesson-step-list-head">
                <h3 className="lbl">Steps</h3>
                <span className="mu sm">Round {attempts.length + (stepDone[3] ? 0 : 1)}</span>
              </div>
              <ol>
                {STEPS.map((label, index) => (
                  <li key={label}>
                    <button
                      type="button"
                      className={`lesson-step-list-item${step === index ? ' current' : ''}${stepDone[index] ? ' done' : ''}`}
                      aria-current={step === index ? 'step' : undefined}
                      disabled={
                        (index === 2 && !hasMaterial && !builder) || (index === 3 && !lastScore)
                      }
                      onClick={() => setStep(index as Step)}
                    >
                      <span className="lesson-step-list-num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="lesson-step-list-title">{label}</span>
                      {stepDone[index] && (
                        <span className="lesson-step-list-done" aria-label="done">
                          ✓
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            {practice && progress && (
              <>
                <h3 className="lbl">Lesson practice</h3>
                <div className={`lab-practice${progress.complete ? ' done' : ''}`} role="status">
                  <span>
                    {practice.lessonTitle}:{' '}
                    {progress.complete
                      ? `done, ${progress.done} rounds, best ${progress.best}`
                      : `round ${Math.min(progress.done + 1, practice.rounds)} of ${practice.rounds}${progress.best !== null ? `, best ${progress.best}` : ''}, aim for ${practice.target}+`}
                  </span>
                  <button
                    className={`bt sm${progress.complete ? ' pr' : ''}`}
                    type="button"
                    onClick={() => onReturnToLesson(practice.lessonId, practice.sectionId)}
                  >
                    Back to the lesson
                  </button>
                </div>
              </>
            )}
            {attempts.length > 0 && (
              <>
                <h3 className="lbl">Your rounds{best !== null ? ` · best ${best}` : ''}</h3>
                <ol className="lab-history">
                  {attempts.map((attempt) => (
                    <li key={attempt.at} title={formatWhen(attempt.at)}>
                      <span className={attempt.score >= lab.rubric.passMark ? 'ok' : ''}>
                        {attempt.score}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {lessonTitle && (
              <button className="bt sm" type="button" onClick={onOpenTeachingLesson}>
                Read the lesson: {lessonTitle}
              </button>
            )}
          </div>
        </div>
      </aside>

      <main aria-label="Lab">
        <section className="pn lesson-workspace-panel lab-main">
          <div className="lesson-player">
            <div className="lesson-player-title">
              <div>
                <p className="lbl">{areaLabel} · Lab</p>
                <h2>{title}</h2>
              </div>
              {best !== null && (
                <span className={`tag${best >= lab.rubric.passMark ? ' ok' : ' ac'}`}>
                  Best {best}
                </span>
              )}
            </div>
            <div className="lesson-step lesson-step-layout">
              <section className="lesson-step-card" aria-labelledby="lab-step-heading">
                <header className="lesson-step-card-header">
                  <div className="lesson-step-card-meta">
                    <span className="lbl">
                      Step {step + 1} of {STEPS.length} · {STEPS[step]}
                    </span>
                    <span className="mu sm">
                      {stepDone.filter(Boolean).length} of {STEPS.length} complete
                    </span>
                  </div>
                  <div className="lesson-step-bar" aria-hidden="true">
                    <i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
                  </div>
                  <div className="lesson-step-title-row">
                    <h2 id="lab-step-heading">{stepHeading}</h2>
                    {step === 1 && !offline && (
                      <LabRolePicker
                        value={practiceMode}
                        recommended={lab.chat.mode}
                        onChange={(mode) => save('labRole', mode === lab.chat.mode ? '' : mode)}
                      />
                    )}
                  </div>
                </header>

                <div className={`lesson-step-body lab-body lab-body-${step}`}>
                  {step === 0 && (
                    <div className="doc">
                      <p>{lab.brief.what}</p>
                      <h3>Why it matters</h3>
                      <p>{lab.brief.why}</p>
                      <h3>What good looks like</h3>
                      <ul>
                        {lab.brief.good.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      <h3>How a round works</h3>
                      <ol>
                        <li>
                          Practise with the AI: it plays the{' '}
                          {roleLabel[lab.chat.mode].toLowerCase()} and gives you material to
                          examine.
                        </li>
                        <li>
                          Your turn: type your answers to the Guide on the right. It reviews each
                          one and pushes you to find what you missed, without giving it away.
                        </li>
                        <li>
                          Review and score: the Scorer grades your answers against the rubric.
                        </li>
                      </ol>
                    </div>
                  )}

                  {step === 1 && (
                    <LabChat
                      api={tutorApi}
                      lab={lab}
                      mode={practiceMode}
                      context={practiceContext}
                      saved={conversation}
                      onSave={saveConversation}
                      label="Practice conversation"
                      assistantLabel={roleLabel[practiceMode]}
                      placeholder={lab.chat.placeholder}
                      className="lab-exercise-chat"
                      lead={
                        offline ? (
                          <article className="msg tu" aria-label="Built-in example">
                            <p className="lbl">Built-in example · no AI used</p>
                            <TutorMessageContent content={lab.chat.offlineExample} />
                            <p className="sm mu">
                              Type a request below to practise with the AI instead.
                            </p>
                          </article>
                        ) : undefined
                      }
                      onBeforeSend={() => {
                        if (offline) save('labOffline', '');
                      }}
                      empty={(send, sending) => (
                        <div className="lab-chat-start">
                          <p>{lab.chat.intro}</p>
                          <p className="sm mu">Write your own below, or start with one of these:</p>
                          <div className="lab-starters">
                            {lab.chat.starters.map((starter) => (
                              <button
                                key={starter}
                                className="bt"
                                type="button"
                                disabled={sending}
                                onClick={() => send(starter)}
                              >
                                {starter}
                              </button>
                            ))}
                          </div>
                          <p className="sm mu">
                            No AI key or over today&apos;s limit?{' '}
                            <button
                              className="bt sm"
                              type="button"
                              onClick={() => save('labOffline', '1')}
                            >
                              Use the built-in example
                            </button>
                          </p>
                        </div>
                      )}
                    />
                  )}

                  {step === 2 && lab.output && (
                    <div className="lab-turn lab-builder">
                      <p className="lab-turn-instructions">
                        {lab.turn.instructions}{' '}
                        <strong>Ask the Guide to review it as you go →</strong>
                      </p>
                      {!answer.trim() && lab.turn.template && (
                        <p className="sm mu">
                          <button
                            className="bt sm"
                            type="button"
                            onClick={() => onChangeOutput(lab.output!, lab.turn.template!)}
                          >
                            Start from the template
                          </button>{' '}
                          or write it your own way.
                        </p>
                      )}
                      <textarea
                        className="in lesson-textarea lab-answer"
                        aria-label={lab.turn.heading}
                        maxLength={32_000}
                        placeholder={lab.turn.placeholder}
                        value={answer}
                        onChange={(event) => onChangeOutput(lab.output!, event.currentTarget.value)}
                      />
                      {error && (
                        <p className="scorer-error" role="alert">
                          {error}
                        </p>
                      )}
                    </div>
                  )}

                  {step === 2 && !lab.output && (
                    <div className="lab-turn">
                      <p className="lab-turn-instructions">
                        {lab.turn.instructions} <strong>Type your answers to the Guide →</strong>
                      </p>
                      <div className="lab-material">
                        <MarkdownContent source={material ?? ''} />
                      </div>
                      {error && (
                        <p className="scorer-error" role="alert">
                          {error}
                        </p>
                      )}
                    </div>
                  )}

                  {step === 3 && lastScore && (
                    <section aria-label="Review and score">
                      <ScorerResult response={lastScore} rubric={lab.rubric} />
                    </section>
                  )}
                </div>

                <footer className="lesson-step-controls">
                  <button
                    type="button"
                    className="bt lesson-back-button"
                    disabled={step === 0}
                    onClick={() => setStep((step - 1) as Step)}
                  >
                    Back
                  </button>
                  <span className="lesson-step-next" aria-live="polite">
                    {nextLabel}
                  </span>
                  {step === 0 && (
                    <button className="bt pr" type="button" onClick={() => setStep(1)}>
                      Start practising
                    </button>
                  )}
                  {step === 1 && (
                    <button
                      className="bt pr"
                      type="button"
                      disabled={!hasMaterial && !builder}
                      onClick={() => setStep(2)}
                    >
                      Next step
                    </button>
                  )}
                  {step === 2 && (
                    <button
                      className="bt pr"
                      type="button"
                      disabled={busy || !answer.trim()}
                      onClick={() => void score()}
                    >
                      {busy ? 'Scoring…' : builder ? 'Score my draft' : 'Score my answers'}
                    </button>
                  )}
                  {step === 3 && (
                    <span className="r">
                      {practice && progress?.complete && (
                        <button
                          className="bt"
                          type="button"
                          onClick={() => onReturnToLesson(practice.lessonId, practice.sectionId)}
                        >
                          Back to the lesson
                        </button>
                      )}
                      <button className="bt pr" type="button" onClick={newRound}>
                        New round
                      </button>
                    </span>
                  )}
                </footer>
              </section>
            </div>
          </div>
        </section>
      </main>

      <aside className="side nf lab-ai" aria-label="Guide">
        <div className="ph">
          <span className="r">
            <span className="dot tu" aria-hidden="true" />
            <span>Guide</span>
          </span>
          <span className="sp" />
          <span className="tag tu">Coach</span>
        </div>
        <p className="tutor-test-context">
          {title} lab: <strong>hints, not answers</strong>
        </p>
        <LabChat
          api={tutorApi}
          lab={lab}
          mode="coach"
          context={buildGuideContext(
            lab,
            material,
            answer,
            lastScore?.status === 'scored'
              ? `${lastScore.score.overallScore}/100. Gaps: ${lastScore.score.gaps.join(' ')} Next: ${lastScore.score.nextAction}`
              : null,
          )}
          saved={guideConversation}
          onSave={saveGuide}
          label="Guide conversation"
          assistantLabel="Guide"
          placeholder={
            builder
              ? 'Ask the Guide to review your draft…'
              : step === 2
                ? lab.turn.placeholder
                : 'Ask the Guide for a hint…'
          }
          empty={() => (
            <p className="tutor-empty-prompt">
              {builder
                ? 'Ask for a review of your draft any time: the Guide points out gaps and contradictions without writing it for you.'
                : hasMaterial
                  ? `${lab.turn.heading}: type your answers here, one per line or one per message. The Guide reviews them as you go and will not give the answers away.`
                  : 'Ask for a hint or an explanation any time. Once the practice AI has answered, you type your answers here.'}
            </p>
          )}
        />
      </aside>
    </div>
  );
};
