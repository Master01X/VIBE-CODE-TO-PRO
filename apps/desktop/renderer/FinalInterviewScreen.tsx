import { useCallback, useEffect, useRef, useState } from 'react';
import type { MarkdownLessonCatalogEntry } from '@learn-to-vibe-code/shared';
import {
  answersIn,
  currentMarking,
  interviewAnswers,
  interviewPractice,
  isReadyForWork,
  loadFinalInterview,
  markWaiting,
  saveFinalInterview,
  saysNoMoreQuestions,
  wantsQuestionAgain,
  type FinalInterviewState,
  type InterviewAccess,
  type InterviewAnswer,
  type MarkedInterview,
  type RoundResult,
  type SkillLevel,
  type WaitingAnswers,
} from './final-interview.js';
import {
  CLIENT_QUESTIONS,
  FINAL_INTERVIEW,
  type InterviewRound,
} from './final-interview-rounds.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';
import { useSpokenTutor } from './useSpokenTutor.js';
import { clientTalk } from './voice-clients.js';
import type { VoiceAudio } from './voice-audio.js';
import { VoiceCall, type CallControls, type VoiceChatApi } from './VoiceChat.js';
import { VoiceConversation } from './VoiceConversation.js';
import './final-interview.css';

const LEVEL_TEXT: Record<SkillLevel, string> = {
  shown: 'Shown',
  partly: 'Partly',
  missing: 'Not shown',
};

/** The interviewer knows nothing about the course: a lesson here would only give hints. */
const INTERVIEW_CONTEXT = {
  id: 'final-interview',
  week: 12,
  day: 7,
  title: 'Final interview',
  learningObjectives: ['Explain your own work in an interview.'],
};

const roundById = (id: string): InterviewRound => FINAL_INTERVIEW.find((round) => round.id === id)!;
const setAt = (round: InterviewRound, index: number) => round.sets[index % round.sets.length]!;

const TypedAnswer = ({ onSend }: { readonly onSend: (text: string) => void }) => {
  const [text, setText] = useState('');
  return (
    <form
      className="fi-typed"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        onSend(text.trim());
        setText('');
      }}
    >
      <textarea
        aria-label="Your answer"
        autoFocus
        rows={2}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" className="bt pr" disabled={!text.trim()}>
        Send answer
      </button>
    </form>
  );
};

/** One round, spoken. Nothing is judged here. */
const RoundCall = ({
  round,
  setIndex,
  voiceApi,
  tutorApi,
  audio,
  onAnswered,
  onLeave,
}: {
  readonly round: InterviewRound;
  readonly setIndex: number;
  readonly voiceApi: VoiceChatApi;
  readonly tutorApi: TutorTestApi;
  readonly audio: VoiceAudio | undefined;
  readonly onAnswered: (answers: readonly InterviewAnswer[]) => void;
  readonly onLeave: () => void;
}) => {
  const set = setAt(round, setIndex);
  const tutor = useSpokenTutor(tutorApi, INTERVIEW_CONTEXT);
  const [typing, setTyping] = useState(false);
  const [leaving, setLeaving] = useState(false);
  /** How many things the learner had said when the client left. */
  const [toClient, setToClient] = useState<number | null>(null);
  const { interrupt, messages, ask: askTutor, begin, repeat } = tutor;
  useEffect(() => () => interrupt(), [interrupt]);
  const started = messages.length > 0;
  const given = messages.filter(({ role }) => role === 'user').length;
  const client = toClient === null ? set.client : undefined;
  const lastQuestion = client !== undefined && given >= CLIENT_QUESTIONS;
  const sayGoodbye = useCallback((): void => {
    setToClient(given);
    begin(interviewPractice(round, set, given), true);
  }, [begin, given, round, set]);
  const ask = useCallback(
    (said: string): void => {
      // Until the client has answered the last question, more words still belong to it.
      const noneLeft = lastQuestion && messages.at(-1)?.role === 'assistant';
      if (wantsQuestionAgain(said)) repeat();
      else if (client && given > 0 && (noneLeft || saysNoMoreQuestions(said))) sayGoodbye();
      else askTutor(said);
    },
    [askTutor, client, given, lastQuestion, messages, repeat, sayGoodbye],
  );
  const answered = given - (toClient ?? 0);
  const over = !client && answered >= answersIn(set) && messages.at(-1)?.role === 'assistant';
  const question = Math.min(set.questions.length, Math.floor(answered / 2) + 1);

  const keepAnswers = (): void => onAnswered(interviewAnswers(messages, toClient ?? 0));
  const leave = (): void => {
    // A finished round is never lost: its answers wait to be checked.
    if (over) keepAnswers();
    else if (given > 0 && !leaving) setLeaving(true);
    else onLeave();
  };
  const intro = started ? (
    <section className="vc-client" aria-label="This round">
      <p>
        <b>
          {client
            ? lastQuestion
              ? 'That was your last question'
              : `Your question ${given + 1} of up to ${CLIENT_QUESTIONS}`
            : `Question ${question} of ${set.questions.length}`}
        </b>
      </p>
      {(client?.card ?? set.situation) && <p>{client?.card ?? set.situation}</p>}
    </section>
  ) : null;

  const body = ({ prepared, change, ask: send }: CallControls) =>
    started ? (
      <div className="fi-talk">
        <VoiceConversation
          messages={messages}
          reply={tutor.reply}
          practice={tutor.practice}
          client={null}
          intro={intro}
        />
        {typing && !over && <TypedAnswer onSend={send} />}
      </div>
    ) : (
      <div className="vc-log">
        <section className="fi-before" aria-label="Before you start">
          <h2>{round.title}</h2>
          <p>{round.about}</p>
          <p>{round.before}</p>
          <ul>
            {set.client ? (
              <>
                <li>
                  You can ask the client up to {CLIENT_QUESTIONS} questions, one at a time. Press
                  “No more questions” when you know enough.
                </li>
                <li>
                  Then he leaves, and the interviewer asks you {set.questions.length} questions
                  about him.
                </li>
              </>
            ) : (
              <li>
                {set.questions.length} questions, each with one follow-up. It takes about five
                minutes.
              </li>
            )}
            <li>The interviewer gives no hints and does not say how you are doing.</li>
            <li>“I don’t know, but I would find out by…” can be a good answer.</li>
            <li>Say “can you repeat that?” to hear a question again.</li>
          </ul>
          <button
            type="button"
            className="bt pr"
            disabled={!prepared}
            onClick={() =>
              change(() =>
                begin(set.client ? clientTalk(set.client) : interviewPractice(round, set)),
              )
            }
          >
            I am ready
          </button>
        </section>
      </div>
    );

  return (
    <VoiceCall
      api={voiceApi}
      tutor={{ ...tutor, ask }}
      title={
        <>
          Final interview <b>{round.title}</b>
        </>
      }
      actions={({ change }) => (
        <>
          {client && given > 0 && (
            <button type="button" className="bt sm pr" onClick={() => change(sayGoodbye)}>
              No more questions
            </button>
          )}
          {started && !over && (
            <button
              type="button"
              className="bt sm"
              aria-pressed={typing}
              onClick={() => setTyping(!typing)}
            >
              {typing ? 'Speak instead' : 'Type instead'}
            </button>
          )}
          {over && (
            <button type="button" className="bt sm pr" onClick={keepAnswers}>
              Check my answers
            </button>
          )}
          {leaving && !over && (
            <span className="fi-leave" role="alert">
              Your answers in this round will be lost.
              <button type="button" className="bt sm" onClick={() => setLeaving(false)}>
                Stay
              </button>
              <button type="button" className="bt sm" onClick={onLeave}>
                Leave
              </button>
            </span>
          )}
        </>
      )}
      onClose={leave}
      size="full"
      closeLabel="Leave round"
      patient={!client}
      paused={!started || over || typing}
      {...(audio ? { audio } : {})}
    >
      {body}
    </VoiceCall>
  );
};

/** The learner corrects what was heard wrong, then sends it to be marked. */
const CheckAnswers = ({
  round,
  waiting,
  rounds,
  scorerApi,
  onChange,
  onMarked,
  onClose,
}: {
  readonly round: InterviewRound;
  readonly waiting: WaitingAnswers;
  readonly rounds: FinalInterviewState['rounds'];
  readonly scorerApi: ScorerTestApi;
  readonly onChange: (answers: readonly InterviewAnswer[]) => void;
  readonly onMarked: (marked: MarkedInterview) => void;
  readonly onClose: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { answers } = waiting;
  const clientName = setAt(round, waiting.setIndex).client?.name;
  const follow = async (marking: Promise<MarkedInterview>): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      onMarked(await marking);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The round could not be marked.');
      setBusy(false);
    }
  };
  // The learner left while the answers were being marked, and is back.
  const resume = useRef(follow);
  useEffect(() => {
    const going = currentMarking();
    if (going) void resume.current(going);
  }, []);
  const send = (): void =>
    void follow(markWaiting(scorerApi, round, setAt(round, waiting.setIndex), waiting, rounds));
  return (
    <section className="fi-page" aria-label="Check your answers">
      <h1>Check your answers</h1>
      <p className="mu">
        Correct only the words that were heard wrong. Grammar and accent do not count. Your answers
        are kept on this PC until they are marked.
      </p>
      <ol className="fi-answers">
        {answers.map(({ client, question, answer }, index) => (
          <li key={index}>
            <label htmlFor={`fi-answer-${index}`}>
              {client && (
                <span className="fi-client">
                  {clientName}: “{client}”
                </span>
              )}
              {question || 'You asked him:'}
            </label>
            <textarea
              id={`fi-answer-${index}`}
              rows={Math.min(8, Math.max(2, Math.ceil(answer.length / 90)))}
              value={answer}
              disabled={busy}
              onChange={(event) =>
                onChange(
                  answers.map((item, at) =>
                    at === index ? { ...item, answer: event.target.value } : item,
                  ),
                )
              }
            />
          </li>
        ))}
      </ol>
      {error && (
        <p className="er" role="alert">
          {error}
        </p>
      )}
      <p className="fi-actions">
        <button
          type="button"
          className="bt pr"
          disabled={busy || !answers.some(({ answer }) => answer.trim())}
          onClick={send}
        >
          {busy ? 'Marking… this can take a minute' : 'Send for marking'}
        </button>
        <button type="button" className="bt" disabled={busy} onClick={onClose}>
          Later
        </button>
      </p>
    </section>
  );
};

const RoundReport = ({
  round,
  result,
  catalog,
  onOpenLesson,
}: {
  readonly round: InterviewRound;
  readonly result: RoundResult;
  readonly catalog: readonly MarkdownLessonCatalogEntry[];
  readonly onOpenLesson: (lessonId: string) => void;
}) => (
  <>
    <ul className="fi-skills">
      {round.skills.map((skill) => {
        const found = result.skills.find(({ skillId }) => skillId === skill.id);
        const level = found?.level ?? 'missing';
        const lesson = catalog.find(({ id }) => id === skill.lessonId);
        return (
          <li key={skill.id} className={`fi-${level}`}>
            <p>
              <b>{skill.name}</b> <span className="fi-level">{LEVEL_TEXT[level]}</span>
              {skill.mustHave && <span className="mu"> Must be shown</span>}
            </p>
            {found?.quote && <blockquote>“{found.quote}”</blockquote>}
            {level !== 'shown' && (
              <p className="mu">
                What it looks like: {skill.shown}{' '}
                {lesson && (
                  <button
                    type="button"
                    className="fi-lesson"
                    onClick={() => onOpenLesson(skill.lessonId)}
                  >
                    Read “{lesson.title}”
                  </button>
                )}
              </p>
            )}
          </li>
        );
      })}
    </ul>
    {!result.passed && <p className="fi-advice">Next: {result.advice}</p>}
  </>
);

export const FinalInterviewScreen = ({
  voiceApi,
  tutorApi,
  scorerApi,
  catalog,
  access,
  audio,
  onOpenLesson,
}: {
  readonly voiceApi: VoiceChatApi;
  readonly tutorApi: TutorTestApi;
  readonly scorerApi: ScorerTestApi;
  readonly catalog: readonly MarkdownLessonCatalogEntry[];
  readonly access: InterviewAccess;
  readonly audio?: VoiceAudio;
  readonly onOpenLesson: (lessonId: string) => void;
}) => {
  const [state, setState] = useState(loadFinalInterview);
  const [saveFailed, setSaveFailed] = useState(false);
  const [talking, setTalking] = useState<InterviewRound | null>(null);
  const [checking, setChecking] = useState(() => currentMarking() !== null);
  const [openReport, setOpenReport] = useState<string | null>(null);
  const keep = (next: FinalInterviewState): void => {
    setState(next);
    setSaveFailed(!saveFinalInterview(next));
  };
  const { waiting } = state;

  if (talking) {
    const setIndex = state.rounds[talking.id]?.attempts ?? 0;
    return (
      <section className="view fi" aria-label="Final interview">
        <RoundCall
          round={talking}
          setIndex={setIndex}
          voiceApi={voiceApi}
          tutorApi={tutorApi}
          audio={audio}
          onAnswered={(answers) => {
            keep({ ...state, waiting: { roundId: talking.id, setIndex, answers } });
            setTalking(null);
            setChecking(true);
          }}
          onLeave={() => setTalking(null)}
        />
      </section>
    );
  }

  if (checking && waiting)
    return (
      <section className="view fi" aria-label="Final interview">
        <CheckAnswers
          round={roundById(waiting.roundId)}
          waiting={waiting}
          rounds={state.rounds}
          scorerApi={scorerApi}
          onChange={(answers) => keep({ ...state, waiting: { ...waiting, answers } })}
          onMarked={(marked) => {
            setState(marked.state);
            setSaveFailed(!marked.saved);
            setOpenReport(waiting.roundId);
            setChecking(false);
          }}
          onClose={() => setChecking(false)}
        />
      </section>
    );

  const passed = FINAL_INTERVIEW.filter(({ id }) => state.rounds[id]?.result.passed).length;
  const ready = isReadyForWork(state);
  return (
    <section className="view fi" aria-label="Final interview">
      <div className="fi-page">
        <header className={`fi-badge${ready ? ' ready' : ''}`}>
          <h1>{ready ? 'Ready for real work' : 'Final interview'}</h1>
          <p>
            {ready
              ? 'You passed every round, in your own words.'
              : 'A spoken interview like one for a job. Pass every round to earn the “Ready for real work” badge. Your course is complete without it.'}
          </p>
          <p className="mu">
            {passed} of {FINAL_INTERVIEW.length} rounds passed. This is a practice result from
            Vibely, not a certificate.
          </p>
        </header>
        {!access.open && (
          <section className="fi-locked" aria-label="When it opens">
            <h2>Opens when you have passed the whole course</h2>
            <p>
              This is your last step. You talk with an interviewer, out loud, about your own work
              and about problems you may meet in a real job. After each round you see which skills
              you showed, in your own words, and which lessons to read again.
            </p>
            {(
              [
                ['Lessons passed', access.lessons],
                ['Weekly tests passed', access.tests],
              ] as const
            ).map(([label, { passed: done, total }]) => (
              <p key={label} className="fi-progress">
                <span>{label}</span>
                <progress aria-label={label} max={Math.max(1, total)} value={done} />
                <b>
                  {done} of {total}
                </b>
              </p>
            ))}
          </section>
        )}
        {saveFailed && (
          <p className="er" role="alert">
            Your result could not be saved on this PC.
          </p>
        )}
        <ol className="fi-rounds">
          {FINAL_INTERVIEW.map((round, index) => {
            const { id, title, about } = round;
            const result = state.rounds[id]?.result;
            const isWaiting = waiting?.roundId === id;
            const isOpen = openReport === id;
            return (
              <li key={id} className="pn fi-round">
                <div className="fi-round-head">
                  <span className="fi-number">{index + 1}</span>
                  <div>
                    <h2>{title}</h2>
                    <p className="mu">{about}</p>
                  </div>
                  {result && (
                    <span className={`tag${result.passed ? ' ok' : ' ac'}`}>
                      {result.passed ? 'Passed' : 'Not yet'}
                    </span>
                  )}
                  {result && (
                    <button
                      type="button"
                      className="bt sm"
                      aria-expanded={isOpen}
                      onClick={() => setOpenReport(isOpen ? null : id)}
                    >
                      {isOpen ? 'Hide result' : 'See result'}
                    </button>
                  )}
                  {!access.open ? (
                    <span className="tag lock">Locked</span>
                  ) : isWaiting ? (
                    <button type="button" className="bt pr" onClick={() => setChecking(true)}>
                      Check my answers
                    </button>
                  ) : (
                    !result?.passed && (
                      <button
                        type="button"
                        className="bt pr"
                        disabled={waiting !== null}
                        title={waiting ? 'Send your waiting answers first.' : undefined}
                        onClick={() => setTalking(round)}
                      >
                        {!result
                          ? 'Start'
                          : round.sets[0]?.client
                            ? 'Try again with a new client'
                            : 'Try again with new questions'}
                      </button>
                    )
                  )}
                </div>
                {isOpen && result && (
                  <RoundReport
                    round={round}
                    result={result}
                    catalog={catalog}
                    onOpenLesson={onOpenLesson}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
