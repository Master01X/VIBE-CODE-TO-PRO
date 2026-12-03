import { useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  SPEC_PACK_TOOLS,
  createScorerSubmitResponseSchemaForRubric,
  validateIpcRequest,
  validateIpcResponse,
  type ScorerSubmitResponse,
  type SpecPackContent,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import { LabChat } from './LabChat.js';
import { MarkdownContent } from './MarkdownContent.js';
import { ScorerResult } from './ScorerScreen.js';
import { parseSavedConversation } from './SpecPackAiConversation.js';
import { scorerErrorMessage, scorerPendingMessage, type ScorerTestApi } from './scorer-test.js';
import {
  addLabAttempt,
  attemptFromResponse,
  buildLabSubmission,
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
}) => {
  const toolId = lab.toolId;
  const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
  const session = content.toolSessions[toolId];
  const conversation = session?.labConversation ?? '';
  const messages = parseSavedConversation(conversation).messages;
  const offline = session?.labOffline === '1';
  const answer = session?.labAnswer ?? '';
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
    save('labAnswer', '');
    save('labOffline', '');
    save('labScoreResponse', '');
    save('labScoredAnswer', '');
    setError('');
    setStep(1);
  };

  return (
    <div className="lab" aria-label={`${title} lab`}>
      <header className="lab-head">
        <button className="bt sm" type="button" onClick={onBackToArea}>
          ← {areaLabel}
        </button>
        <h2 className="lab-title">{title}</h2>
        <span className="tag">
          {attempts.length} {attempts.length === 1 ? 'round' : 'rounds'}
        </span>
        {best !== null && (
          <span className={`tag${best >= lab.rubric.passMark ? ' ok' : ' ac'}`}>Best {best}</span>
        )}
      </header>

      {practice && progress && (
        <div className={`lab-practice${progress.complete ? ' done' : ''}`} role="status">
          <span>
            <strong>Practice for {practice.lessonTitle}</strong> ·{' '}
            {progress.complete
              ? `done: ${progress.done} rounds, best ${progress.best}`
              : `round ${Math.min(progress.done + 1, practice.rounds)} of ${practice.rounds}`}
            {!progress.complete && progress.best !== null && ` · best ${progress.best}`} · aim for{' '}
            {practice.target}+
          </span>
          <button
            className={`bt sm${progress.complete ? ' pr' : ''}`}
            type="button"
            onClick={() => onReturnToLesson(practice.lessonId, practice.sectionId)}
          >
            Back to the lesson
          </button>
        </div>
      )}

      <nav className="lab-steps" aria-label="Lab steps">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`lab-step${step === index ? ' on' : ''}`}
            aria-current={step === index ? 'step' : undefined}
            disabled={(index === 2 && !hasMaterial) || (index === 3 && !lastScore)}
            onClick={() => setStep(index as Step)}
          >
            <span className="lab-step-number">{index + 1}</span>
            {label}
          </button>
        ))}
      </nav>

      {step === 0 && (
        <section className="lab-panel lab-learn" aria-label="Learn">
          <p>{lab.brief.what}</p>
          <h3 className="lbl">Why it matters</h3>
          <p>{lab.brief.why}</p>
          <h3 className="lbl">What good looks like</h3>
          <ul>
            {lab.brief.good.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="lab-actions">
            {lessonTitle && (
              <button className="bt sm" type="button" onClick={onOpenTeachingLesson}>
                Read the lesson: {lessonTitle}
              </button>
            )}
            <span className="sp" />
            <button className="bt pr" type="button" onClick={() => setStep(1)}>
              Start practising →
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="lab-panel" aria-label="Practise with the AI">
          {offline ? (
            <div className="lab-offline">
              <p className="sm mu">Using the built-in example instead of the AI:</p>
              <div className="lab-material">
                <MarkdownContent source={lab.chat.offlineExample} />
              </div>
              <button className="bt sm" type="button" onClick={() => save('labOffline', '')}>
                Use the AI instead
              </button>
            </div>
          ) : (
            <>
              <LabChat
                api={tutorApi}
                lab={lab}
                saved={conversation}
                onSave={(value) => save('labConversation', value)}
              />
              {!hasMaterial && (
                <button
                  className="bt sm lab-offline-switch"
                  type="button"
                  onClick={() => save('labOffline', '1')}
                >
                  No AI right now? Use the built-in example
                </button>
              )}
            </>
          )}
          <div className="lab-actions">
            <span className="sp" />
            <button
              className="bt pr"
              type="button"
              disabled={!hasMaterial}
              onClick={() => setStep(2)}
            >
              Next: Your turn →
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="lab-panel lab-turn" aria-label="Your turn">
          <div className="lab-turn-material">
            <h3 className="lbl">What the AI gave you</h3>
            <div className="lab-material">
              <MarkdownContent source={material ?? ''} />
            </div>
          </div>
          <div className="lab-turn-work">
            <h3 className="lbl">{lab.turn.heading}</h3>
            <p className="sm mu">{lab.turn.instructions}</p>
            <textarea
              className="in lab-answer"
              aria-label={lab.turn.heading}
              maxLength={8_000}
              placeholder={lab.turn.placeholder}
              value={answer}
              onChange={(event) => save('labAnswer', event.currentTarget.value)}
            />
            {error && (
              <p className="scorer-error" role="alert">
                {error}
              </p>
            )}
            <div className="lab-actions">
              <button className="bt sm" type="button" onClick={() => setStep(1)}>
                ← Back to the chat
              </button>
              <span className="sp" />
              <button
                className="bt pr"
                type="button"
                disabled={busy || !answer.trim()}
                onClick={() => void score()}
              >
                {busy ? 'Scoring…' : 'Score my work →'}
              </button>
            </div>
          </div>
        </section>
      )}

      {step === 3 && lastScore && (
        <section className="lab-panel lab-review" aria-label="Review and score">
          <ScorerResult response={lastScore} rubric={lab.rubric} />
          {attempts.length > 0 && (
            <div className="lab-history">
              <h3 className="lbl">Your rounds</h3>
              <ol>
                {attempts.map((attempt) => (
                  <li key={attempt.at}>
                    <span className={attempt.score >= lab.rubric.passMark ? 'ok' : ''}>
                      {attempt.score}
                    </span>
                    <span className="mu sm">{formatWhen(attempt.at)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <div className="lab-actions">
            <button className="bt sm" type="button" onClick={() => setStep(2)}>
              ← Improve this answer
            </button>
            <span className="sp" />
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
              New round →
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
