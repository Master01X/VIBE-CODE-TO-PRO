import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { LabCaseBar } from './LabCaseBar.js';
import {
  CASE_FIELDS,
  caseClosed,
  currentCase,
  isRetry,
  LAB_FORMATS,
  readCaseLog,
  recordCaseScore,
  reopenCase,
  serializeCaseLog,
  type LabCase,
} from './lab-engine.js';
import { withPlainEvidence } from './lab-plain-text.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { PaneDivider } from './PaneDivider.js';
import { ScorerResult } from './ScorerScreen.js';
import { scorerErrorMessage, type ScorerTestApi } from './scorer-test.js';
import {
  addLabAttempt,
  attemptFromResponse,
  buildGuideContext,
  buildLabSubmission,
  describeToolWork,
  unfinishedWork,
  keepsField,
  labBestScore,
  labModeOf,
  lessonPracticeProgress,
  readLabAttempts,
  readLessonPractice,
  type SpecPackLab,
} from './spec-pack-labs.js';
import type { TutorTestApi } from './tutor-test.js';

const STEPS = ['Learn', 'Workspace', 'Review and score'] as const;
type Step = 0 | 1 | 2;

/** Below this width the brief pane is hidden (see spec-pack.css), so tools keep their side panels. */
const NARROW_LAB = '(max-width: 1100px)';

const useBriefPaneShown = (): boolean => {
  const [shown, setShown] = useState(
    () => typeof window.matchMedia !== 'function' || !window.matchMedia(NARROW_LAB).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(NARROW_LAB);
    const update = () => setShown(!query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return shown;
};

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

/**
 * One Spec Pack tool as a lab, laid out like a lesson: the brief on the left, the step card in
 * the middle (Learn, the tool itself as the Workspace, Review and score) and the Guide on the
 * right, coaching on the learner's work in the tool.
 */
export const SpecPackLabPage = ({
  lab,
  content,
  workspace,
  tutorApi,
  scorerApi,
  onChangeToolField,
  areaLabel,
  lessonTitle,
  onBackToArea,
  onOpenTeachingLesson,
  onReturnToLesson,
  verdict,
}: {
  lab: SpecPackLab;
  content: SpecPackContent;
  /** The tool itself: the playground or editor the learner works in. */
  workspace: ReactNode;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
  onChangeToolField: (toolId: SpecPackToolId, field: string, value: string) => void;
  areaLabel: string;
  /** Title of the lesson that teaches this tool, when it is in the course. */
  lessonTitle: string | null;
  onBackToArea: () => void;
  onOpenTeachingLesson: () => void;
  onReturnToLesson: (lessonId: string, sectionId: string | null) => void;
  /** Own-project interview verdict rendered in step 3 instead of the lab Scorer. */
  verdict?: ReactNode;
}) => {
  const toolId = lab.toolId;
  const title = SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;
  const session = content.toolSessions[toolId];
  const labMode = labModeOf(lab, session) ?? 'own';
  // An interview's own-project verdict is its own interview score, not the lab's Scorer.
  const interviewVerdict = labMode === 'own' && lab.ownVerdict === 'interview';
  const localPractice = labMode === 'practice' && Boolean(lab.localPractice);
  const work = describeToolWork(lab, content);
  const attempts = readLabAttempts(session);
  const best = labBestScore(session);
  const practice = readLessonPractice(session);
  const progress = practice ? lessonPracticeProgress(practice, attempts) : null;
  const lastScore = readScore(session?.labScoreResponse, lab);
  const scoreIsCurrent = lastScore !== null && session?.labScoredWork === work;
  const format = lab.format ? LAB_FORMATS[lab.format] : null;
  const steps = format?.steps ?? STEPS;
  // On the learner's own project there is no case: no case bar, twist or case score.
  const labCase =
    lab.cases && labModeOf(lab, session) !== 'own' ? currentCase(lab.cases, session) : undefined;
  const twisted = Boolean(labCase && session?.[CASE_FIELDS.twist] === labCase.id);
  const caseLog = readCaseLog(session);
  // A case takes one verdict; after it the debrief shows the answers, so the next round is a new case.
  const closed = labCase ? caseClosed(caseLog, labCase.id) : false;
  const left = closed ? [] : unfinishedWork(lab, session);

  const [step, setStep] = useState<Step>(() => (work ? 1 : 0));
  const [busy, setBusy] = useState(false);
  const [sideSlot, setSideSlot] = useState<HTMLDivElement | null>(null);
  const [floatSlot, setFloatSlot] = useState<HTMLDivElement | null>(null);
  const briefShown = useBriefPaneShown();
  // While a tool has panels in the brief pane, the brief compacts so they fit without scrolling.
  const [sideUsed, setSideUsed] = useState(false);
  useEffect(() => {
    if (!sideSlot) return;
    const update = () => setSideUsed(sideSlot.childElementCount > 0);
    update();
    const observer = new MutationObserver(update);
    observer.observe(sideSlot, { childList: true });
    return () => observer.disconnect();
  }, [sideSlot]);
  const slots = useMemo(
    () => ({ side: briefShown ? sideSlot : null, float: floatSlot }),
    [briefShown, sideSlot, floatSlot],
  );
  const [error, setError] = useState('');

  const save = (field: string, value: string) => onChangeToolField(toolId, field, value);
  const saveGuide = useCallback(
    (value: string) => onChangeToolField(toolId, 'labGuideConversation', value),
    [onChangeToolField, toolId],
  );

  const score = async (): Promise<void> => {
    if (busy || !work || left.length) return;
    setBusy(true);
    setError('');
    try {
      const request = validateIpcRequest('scorer:submit', {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: crypto.randomUUID(),
          lessonId: lab.rubric.id,
          submission: buildLabSubmission(
            lab,
            describeToolWork(lab, content, true),
            labCase,
            twisted,
          ),
          rubric: lab.rubric,
          evidence: {
            hintCount: 0,
            timeSpentSeconds: 0,
            toolChecks: [
              {
                id: 'lab-tool-work',
                description: `Scored the work saved in the ${title} tool.`,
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
      save('labScoredWork', work);
      const attempt = attemptFromResponse(response);
      if (attempt) save('labAttempts', addLabAttempt(attempts, attempt));
      if (attempt && labCase)
        save(
          CASE_FIELDS.log,
          serializeCaseLog(recordCaseScore(caseLog, labCase, attempt.score, attempt.at)),
        );
      setStep(2);
    } catch (caught) {
      setError(scorerErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  /**
   * A new case starts clean: the work on the last one is cleared, its scores stay in the log.
   * Once every case at the level is done, the next one is a retry and takes a new verdict.
   */
  const startCase = (next: LabCase) => {
    for (const [field, value] of Object.entries(session ?? {})) {
      const kept = keepsField(lab, field);
      if (!/^lab[A-Z]/.test(field) && !kept && value) save(field, '');
    }
    if (lab.cases && isRetry(lab.cases, caseLog, next))
      save(CASE_FIELDS.log, serializeCaseLog(reopenCase(caseLog, next, new Date().toISOString())));
    save(CASE_FIELDS.current, next.id);
    save(CASE_FIELDS.twist, '');
    setStep(1);
  };

  const stepDone = [true, Boolean(work) && !left.length, scoreIsCurrent];
  const stepHeading = [
    `What ${title} trains`,
    lab.turn.heading,
    format ? `${format.steps[2]}: your score and feedback` : 'Your score and feedback',
  ][step];
  const nextLabel =
    step === 0
      ? `Next: open ${title}`
      : step === 1
        ? closed
          ? 'Case closed: start a new case from the case bar'
          : interviewVerdict
            ? 'Debrief me opens the interview score'
            : localPractice
              ? 'Practice cases are scored here in the workspace'
              : work && left.length
                ? `Still to do: ${left.join(', ')}`
                : work
                  ? 'Scores your work in the tool against the rubric'
                  : 'Work in the tool first'
        : closed
          ? 'Case closed: the workspace shows the right answers, and New case starts the next one'
          : 'Keep improving your work, then score it again';

  return (
    <div className="lesson bd lab-shell" aria-label={`${title} lab`}>
      <aside className={`side nf lab-brief${sideUsed ? ' compact' : ''}`} aria-label="Lab brief">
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
            {/* Folded while a tool's panels use the pane; open again any time. */}
            <details className="lab-practise" open={!sideUsed} key={String(sideUsed)}>
              <summary className="lbl">You&apos;ll practise</summary>
              <ul>
                {lab.brief.good.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
            <nav className="lesson-step-list" aria-label="Lab steps">
              <div className="lesson-step-list-head">
                <h3 className="lbl">Steps</h3>
                <span className="mu sm">
                  {stepDone.filter(Boolean).length} of {steps.length} done
                </span>
              </div>
              <ol>
                {steps.map((label, index) => (
                  <li key={label}>
                    <button
                      type="button"
                      className={`lesson-step-list-item${step === index ? ' current' : ''}${stepDone[index] ? ' done' : ''}`}
                      aria-current={step === index ? 'step' : undefined}
                      disabled={index === 2 && !lastScore}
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
            {/* The tool's side panels (missions, files) go here, so the tool uses the whole card. */}
            <div className="lab-side-slot" ref={setSideSlot} />
          </div>
        </div>
      </aside>
      <PaneDivider pane="brief" label="Brief" />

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
                {/* A tool's floating card (a file tree) sits here, top right, over the card. */}
                <div className="lab-float-slot" ref={setFloatSlot} />
                <header className="lesson-step-card-header">
                  <div className="lesson-step-card-meta">
                    <span className="lbl">
                      Step {step + 1} of {steps.length} · {steps[step]}
                    </span>
                    <span className="mu sm">
                      {stepDone.filter(Boolean).length} of {steps.length} complete
                    </span>
                  </div>
                  <div className="lesson-step-bar" aria-hidden="true">
                    <i style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
                  </div>
                  <div className="lesson-step-title-row">
                    <h2 id="lab-step-heading">{stepHeading}</h2>
                  </div>
                  {step === 1 && <p className="lab-task">{lab.turn.instructions}</p>}
                  {step === 1 && lab.cases && labCase && (
                    <LabCaseBar
                      cases={lab.cases}
                      current={labCase}
                      log={caseLog}
                      twisted={twisted}
                      hasWork={Boolean(work)}
                      onStart={startCase}
                    />
                  )}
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
                      <h3>Your task</h3>
                      <p>{lab.turn.instructions}</p>
                      <h3>How it works</h3>
                      {format && (
                        <p>
                          <span className="tag tu">{format.label}</span> {format.how}
                        </p>
                      )}
                      {lab.cases && (
                        <p>
                          This lab has {lab.cases.length} cases over three levels. Every new case is
                          one you have not done yet
                          {lab.cases.some((c) => c.twist)
                            ? ', and some change halfway through'
                            : ''}
                          . Pass a case to open the next level.
                        </p>
                      )}
                      <ol>
                        <li>Work in the {title} itself, the way you would in the real tool.</li>
                        <li>
                          The Guide on the right watches your work. Ask it for a hint or a review
                          any time: it points out what is missing without doing it for you.
                        </li>
                        <li>When you are ready, the Scorer grades your work against the rubric.</li>
                      </ol>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="lab-workspace">
                      <LabSlotsProvider value={slots}>{workspace}</LabSlotsProvider>
                      {error && (
                        <p className="scorer-error" role="alert">
                          {error}
                        </p>
                      )}
                    </div>
                  )}

                  {step === 2 && interviewVerdict && verdict && (
                    <section aria-label="Interview debrief">{verdict}</section>
                  )}

                  {step === 2 && !interviewVerdict && lastScore && (
                    <section aria-label="Review and score">
                      {!scoreIsCurrent && (
                        <p className="msg tu" role="status">
                          You changed your work after this score. Score it again to see the effect.
                        </p>
                      )}
                      <ScorerResult response={withPlainEvidence(lastScore)} rubric={lab.rubric} />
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
                  <span className="lesson-step-next whole" aria-live="polite">
                    {nextLabel}
                  </span>
                  {step === 0 && (
                    <button className="bt pr" type="button" onClick={() => setStep(1)}>
                      Open the workspace
                    </button>
                  )}
                  {/* Practice scored in the tool has no Scorer button: the hint beside it says so. */}
                  {step === 1 && !localPractice && (
                    <button
                      className="bt pr"
                      type="button"
                      disabled={
                        interviewVerdict ? false : busy || !work || closed || left.length > 0
                      }
                      onClick={() => {
                        if (interviewVerdict) {
                          setStep(2);
                        } else {
                          void score();
                        }
                      }}
                    >
                      {interviewVerdict
                        ? 'Debrief me'
                        : busy
                          ? 'Scoring…'
                          : (format?.scoreAction ?? 'Score my work')}
                    </button>
                  )}
                  {step === 2 && (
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
                      <button className="bt pr" type="button" onClick={() => setStep(1)}>
                        Back to the workspace
                      </button>
                    </span>
                  )}
                </footer>
              </section>
            </div>
          </div>
        </section>
      </main>

      <PaneDivider pane="guide" label="Guide" />
      <aside className="side nf lab-ai" aria-label="Guide">
        <div className="ph">
          <span className="r">
            <span className="dot tu" aria-hidden="true" />
            <span>Guide</span>
          </span>
          <span className="sp" />
          <span className="tag tu">{lab.persona?.name ?? 'Coach'}</span>
        </div>
        <p className="tutor-test-context">
          {title}: <strong>hints, not answers</strong>
        </p>
        <LabChat
          api={tutorApi}
          lab={lab}
          mode="coach"
          context={buildGuideContext(
            lab,
            work,
            lastScore?.status === 'scored'
              ? `${lastScore.score.overallScore}/100. Gaps: ${lastScore.score.gaps.join(' ')} Next: ${lastScore.score.nextAction}`
              : null,
            labCase,
            twisted,
          )}
          saved={session?.labGuideConversation ?? ''}
          onSave={saveGuide}
          label="Guide conversation"
          assistantLabel="Guide"
          placeholder="Ask the Guide for a hint or a review…"
          empty={() => (
            <p className="tutor-empty-prompt">
              The Guide sees your work in the {title}. Ask “what am I missing?”, “review my work”,
              or about anything you are unsure of. It will not do the work for you.
            </p>
          )}
        />
      </aside>
    </div>
  );
};
