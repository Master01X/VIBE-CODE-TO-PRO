import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  IPC_SCHEMA_VERSION,
  MAX_VOICE_SECONDS,
  replySpeech,
  type LessonAudioStatus,
  type MarkdownLessonContent,
  type PreloadApi,
} from '@learn-to-vibe-code/shared';
import { lessonVoiceErrorMessage } from './LessonVoiceSettings.js';
import {
  browserVoiceAudio,
  hasSpeech,
  splitSpeech,
  LESSON_READING_EVENT,
  VOICE_CHAT_QUIET_EVENT,
  type Microphone,
  type ReplyPlayer,
  type VoiceAudio,
} from './voice-audio.js';
import type { TutorTestApi } from './tutor-test.js';
import { createHandsFree, isEcho, LONG_ANSWER_SECONDS, readInterruption } from './hands-free.js';
import { readVoiceMode, saveVoiceMode, type VoiceMode } from './voice-mode.js';
import { useBarPlace } from './useBarPlace.js';
import { explainPractice, explainStepTitles } from './explain-back.js';
import { loadExplainHistory, missedSteps, saveExplainHistory } from './explain-history.js';
import { parseReview, saysFinished, type VoiceActivity } from './spoken-practice.js';
import {
  clientPractice,
  firstClientIndex,
  hasClientInterview,
  VOICE_CLIENTS,
} from './voice-clients.js';
import { VoiceConversation } from './VoiceConversation.js';
import { isFinishTurn, useSpokenTutor } from './useSpokenTutor.js';
import './voice-chat.css';
import { lessonPositionLabel } from './lesson-progress.js';

export type VoiceChatApi = Pick<
  PreloadApi,
  | 'getVoiceChatStatus'
  | 'downloadVoiceChat'
  | 'cancelVoiceChatDownload'
  | 'warmVoiceChat'
  | 'transcribeSpeech'
  | 'hearSpeech'
  | 'hasFinishedSpeaking'
  | 'speakReply'
>;

type Phase =
  | 'checking'
  | 'setup'
  | 'downloading'
  | 'warming'
  | 'ready'
  | 'recording'
  | 'transcribing'
  | 'thinking'
  | 'speaking'
  | 'failed';

const PHASE_TEXT: Record<Phase, string> = {
  checking: 'Opening voice chat…',
  setup: '',
  downloading: '',
  warming: 'Getting the voice ready…',
  ready: 'Hold to talk',
  recording: 'Listening… let go to send',
  transcribing: 'Working out what you said…',
  thinking: 'The Tutor is thinking…',
  speaking: 'The Tutor is speaking. Hold to interrupt',
  failed: '',
};

const FREE_PHASE_TEXT: Partial<Record<Phase, string>> = {
  ready: 'Go ahead, I’m listening',
  recording: 'Listening…',
  speaking: 'The Tutor is speaking',
};

const DOWNLOAD_POLL_MS = 500;
/** A shorter press is a tap: recording goes on until the next press. */
const TAP_MS = 350;
const NOTHING_HEARD = 'I did not hear anything. Hold the button while you speak.';

const HEARS_ITSELF =
  'The microphone can hear the Tutor, so talking over it is off. Press the button to interrupt, or use headphones.';

const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} } as const;
const megabytes = (bytes: number): string => `${Math.round(bytes / 1_000_000)} MB`;

const microphoneError = (error: unknown): string =>
  error instanceof DOMException && error.name === 'NotFoundError'
    ? 'No microphone was found. Connect one and try again.'
    : 'Vibely could not use the microphone. In Windows Settings → Privacy & security → Microphone, allow desktop apps, then try again.';

/** `full` covers the workspace; `bar` floats over the lesson, which stays usable. */
export type VoiceSize = 'full' | 'bar';

/** The voice screen. Closed, it keeps the conversation but has no microphone and no voice. */
export const VoiceScreen = ({
  open,
  tutorApi,
  lesson,
  weekLessons,
  onCopyToNotes,
  ...call
}: {
  readonly open: boolean;
  readonly tutorApi: TutorTestApi;
  readonly lesson: MarkdownLessonContent;
  /** In a week's review: the lessons it looks back on. */
  readonly weekLessons?: readonly MarkdownLessonContent[];
  readonly api: VoiceChatApi;
  readonly onClose: () => void;
  readonly size: VoiceSize;
  readonly onResize: (size: VoiceSize) => void;
  /** Adds to the learner's notes of this lesson. */
  readonly onCopyToNotes?: (note: string) => void;
  readonly audio?: VoiceAudio;
}) => {
  const [activity, setActivity] = useState<VoiceActivity>('ask');
  // Apart, so a practice does not mix with the learner's own questions.
  const asking = useSpokenTutor(tutorApi, lesson);
  const explaining = useSpokenTutor(tutorApi, lesson);
  const interviewing = useSpokenTutor(tutorApi, lesson);
  const tutor = { ask: asking, explain: explaining, client: interviewing }[activity];
  const [clientIndex, setClientIndex] = useState(() => firstClientIndex(lesson));
  // One review for each call: after it, an attempt ends with "all done" instead of Finish.
  const explainReviewed = useRef(false);
  const start = (next: Exclude<VoiceActivity, 'ask'>): void => {
    const again = activity === next;
    setActivity(next);
    const { messages, begin } = next === 'explain' ? explaining : interviewing;
    // A practice that was left in the middle goes on; a reviewed one starts again.
    if (!again && messages.length > 0 && !messages.some(isFinishTurn)) return;
    if (next === 'explain') {
      if (messages.some(isFinishTurn)) explainReviewed.current = true;
      const history = loadExplainHistory(lesson.id);
      saveExplainHistory(lesson.id, { ...history, attempts: history.attempts + 1 });
      return begin(explainPractice(lesson, weekLessons, history, explainReviewed.current));
    }
    const index = messages.length === 0 ? clientIndex : (clientIndex + 1) % VOICE_CLIENTS.length;
    setClientIndex(index);
    begin(clientPractice(VOICE_CLIENTS[index]!));
  };
  // A review names what was missed: the next attempt starts there.
  const explained = explaining.messages;
  useEffect(() => {
    const review = explained.at(-1);
    const asked = explained.at(-2);
    const labels = explaining.practice?.review?.labels;
    if (!review || !asked || !labels || review.role !== 'assistant' || !isFinishTurn(asked)) return;
    const gap = parseReview(review.content, labels).find(({ tone }) => tone === 'gap');
    if (!gap) return;
    const steps = explainStepTitles(lesson, weekLessons);
    saveExplainHistory(lesson.id, {
      ...loadExplainHistory(lesson.id),
      missed: missedSteps(steps, gap.text),
    });
  }, [explained, explaining.practice, lesson, weekLessons]);
  const heard = useRef(new Set<string>());
  const { interrupt } = tutor;
  useEffect(() => {
    if (!open) return;
    return () => interrupt();
  }, [interrupt, open]);
  if (!open) return null;
  return (
    <VoiceCall
      tutor={tutor}
      heard={heard}
      title={
        <>
          {tutor.practice?.title ?? lessonPositionLabel(lesson)} <b>{lesson.title}</b>
        </>
      }
      actions={({ change, finish }) =>
        activity !== 'ask' ? (
          <>
            <button
              type="button"
              className="bt sm vc-ask"
              onClick={() => change(() => setActivity('ask'))}
            >
              Ask instead
            </button>
            {/* Explaining in full size: Finish shows below the Tutor's last words instead. */}
            {(activity === 'client' || call.size === 'bar') && (
              <button type="button" className="bt sm pr" disabled={!finish} onClick={finish}>
                Finish
              </button>
            )}
          </>
        ) : (
          tutor.messages.length > 0 && (
            <>
              <button
                type="button"
                className="bt sm vc-ask"
                onClick={() => change(() => start('explain'))}
              >
                Explain it back
              </button>
              {hasClientInterview(lesson) && (
                <button
                  type="button"
                  className="bt sm vc-ask"
                  onClick={() => change(() => start('client'))}
                >
                  Client interview
                </button>
              )}
            </>
          )
        )
      }
      {...call}
    >
      {({ prepared, change, finish }) => (
        <VoiceConversation
          ready={prepared}
          messages={tutor.messages}
          reply={tutor.reply}
          practice={tutor.practice}
          client={activity === 'client' ? VOICE_CLIENTS[clientIndex]! : null}
          hasClients={hasClientInterview(lesson)}
          onStart={(next) => change(() => start(next))}
          onCopy={onCopyToNotes}
          onFinish={activity === 'explain' && tutor.practice?.review ? (finish ?? null) : undefined}
        />
      )}
    </VoiceCall>
  );
};

/** What the surroundings of a call can do with it. */
export interface CallControls {
  /** The voice is ready. */
  readonly prepared: boolean;
  /** Moves to another conversation. What was being said is not said again. */
  readonly change: (move: () => void) => void;
  /** Asks for the review, when there is something to review. */
  readonly finish: (() => void) | undefined;
  /** Sends a typed answer. */
  readonly ask: (text: string) => void;
}

/** One spoken conversation: the microphone, the voice and the turns between them. */
export const VoiceCall = ({
  api,
  tutor,
  title,
  actions,
  children,
  onClose,
  size,
  onResize,
  patient = false,
  paused = false,
  closeLabel = 'End talk',
  heard,
  audio = browserVoiceAudio,
}: {
  readonly api: VoiceChatApi;
  readonly tutor: ReturnType<typeof useSpokenTutor>;
  readonly title: ReactNode;
  readonly actions: (call: CallControls) => ReactNode;
  /** The conversation, shown in full size. */
  readonly children: (call: CallControls) => ReactNode;
  readonly onClose: () => void;
  readonly size: VoiceSize;
  /** Without it the call stays in its size. */
  readonly onResize?: (size: VoiceSize) => void;
  /** Long answers with thinking pauses. */
  readonly patient?: boolean;
  /** Nothing the learner says counts now. */
  readonly paused?: boolean;
  readonly closeLabel?: string;
  /** The replies that were said aloud, when there are more conversations than this one. */
  readonly heard?: RefObject<Set<string>>;
  readonly audio?: VoiceAudio;
}) => {
  const { reply } = tutor;
  const [phase, setPhase] = useState<Phase>('checking');
  const [download, setDownload] = useState<LessonAudioStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saying, setSaying] = useState('');
  const [mode, setMode] = useState(readVoiceMode);
  const [muted, setMuted] = useState(false);
  /** Set while the learner talks over the Tutor: what to go back to if it was nothing. */
  const held = useRef<Phase | null>(null);
  const unheard = useRef(false);
  /** What the Tutor said aloud in this reply, to know its voice from the speakers. */
  const heardFromTutor = useRef('');
  const sentenceNow = useRef('');
  const echoes = useRef(0);
  const [interruptible, setInterruptible] = useState(true);
  const interruptibleRef = useRef(true);
  const phaseRef = useRef<Phase>('checking');
  const microphone = useRef<Microphone | null>(null);
  const player = useRef<ReplyPlayer | null>(null);
  // Starts at the last reply, so reopening the screen does not say it again.
  const spoken = useRef({ id: reply?.id ?? '', text: '', next: 0, ended: true });
  const ownKnown = useRef(new Set<string>());
  const known = heard ?? ownKnown;
  useEffect(() => {
    if (spoken.current.id) known.current.add(spoken.current.id);
  }, [known]);
  const talk = useRef<HTMLButtonElement>(null);
  const screen = useRef<HTMLElement>(null);
  const bar = useBarPlace(screen);
  const pressedAt = useRef(0);
  const limit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = useRef(true);
  /** Counts the moves between conversations: what was said before one belongs to the old one. */
  const moves = useRef(0);
  /** Hands-free: forgets what it has heard so far, with the microphone still on. */
  const hearAfresh = useRef<() => void>(() => undefined);

  const go = useCallback((next: Phase, message: string | null = null): void => {
    if (!open.current) return;
    phaseRef.current = next;
    setPhase(next);
    setNotice(message);
  }, []);

  const hush = useCallback((): void => {
    player.current?.stop();
    player.current = null;
    window.dispatchEvent(new Event(VOICE_CHAT_QUIET_EVENT));
  }, []);

  /** Where the reply has got to. While the learner talks over it, that is only remembered. */
  const advance = useCallback(
    (next: Phase, message: string | null = null): void => {
      if (held.current) held.current = next;
      else go(next, message);
    },
    [go],
  );

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      clearTimeout(limit.current);
      player.current?.stop();
      player.current = null;
      microphone.current?.close();
      microphone.current = null;
    };
  }, []);

  useEffect(() => screen.current?.focus(), []);
  useEffect(() => {
    if (phase === 'ready' && document.activeElement === screen.current) talk.current?.focus();
  }, [phase]);

  const prepared = !['checking', 'setup', 'downloading', 'warming', 'failed'].includes(phase);
  const listening = mode === 'free' && prepared && !muted && !paused;

  // The ring follows the learner's voice, outside React: it changes every frame.
  useEffect(() => {
    if (phase !== 'recording' && !(listening && phase === 'ready')) return;
    let frame = 0;
    const draw = (): void => {
      talk.current?.style.setProperty('--level', String(microphone.current?.level() ?? 0));
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [listening, phase]);

  // A lesson that starts reading aloud and the Tutor must not talk over each other.
  const { finish: askForReview, interrupt } = tutor;
  const stopTutor = useCallback((): void => {
    interrupt(held.current !== null && unheard.current);
    spoken.current.ended = true;
    held.current = null;
    player.current?.stop();
    player.current = null;
  }, [interrupt]);
  // The review is worth reading, so it opens in full.
  const finish = useCallback((): void => {
    stopTutor();
    go('thinking');
    onResize?.('full');
    askForReview();
  }, [askForReview, go, onResize, stopTutor]);
  // One review for each practice: "Explain it again" or "Try another client" starts a new one.
  // After a failed review, Finish can be pressed again.
  const lastSaid = tutor.messages.filter(({ role }) => role === 'user').at(-1);
  const finished = tutor.messages.some(isFinishTurn);
  const canFinish =
    tutor.practice?.review !== undefined &&
    lastSaid !== undefined &&
    (isFinishTurn(lastSaid) ? tutor.error !== null : !finished);
  // After the interview the client has left, and the Tutor gives the review.
  const speaker = tutor.practice && !finished ? tutor.practice.speaker : 'The Tutor';
  const { ask: askTutor } = tutor;
  const ask = useCallback(
    (text: string): void => {
      if (canFinish && saysFinished(text)) return finish();
      go('thinking');
      askTutor(text);
    },
    [askTutor, canFinish, finish, go],
  );
  useEffect(() => {
    const giveWay = (): void => {
      // The microphone would take the lesson's voice for the learner's.
      if (mode === 'free') setMuted(true);
      if (phaseRef.current !== 'thinking' && phaseRef.current !== 'speaking') return;
      stopTutor();
      go('ready');
    };
    window.addEventListener(LESSON_READING_EVENT, giveWay);
    return () => window.removeEventListener(LESSON_READING_EVENT, giveWay);
  }, [go, mode, stopTutor]);

  // Opening: are the models here, then load them and ask for the microphone.
  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prepare = async (): Promise<void> => {
      go('warming');
      hush();
      const opening = audio.openMicrophone();
      try {
        const opened = await opening;
        if (!current) return opened.close();
        microphone.current?.close();
        microphone.current = opened;
        opened.onLost?.(() => {
          if (microphone.current !== opened) return;
          clearTimeout(limit.current);
          opened.close();
          microphone.current = null;
          go('failed', 'The microphone was disconnected. Connect one and try again.');
        });
      } catch (error) {
        if (current) go('failed', microphoneError(error));
        return;
      }
      try {
        await api.warmVoiceChat(request);
        if (current) go('ready');
      } catch {
        if (current) go('failed', 'The voice could not start on this PC. Try again.');
      }
    };
    const check = async (): Promise<void> => {
      try {
        const { payload } = await api.getVoiceChatStatus(request);
        if (!current) return;
        setDownload(payload);
        if (payload.state === 'ready') return void prepare();
        if (payload.state === 'downloading') {
          go('downloading');
          timer = setTimeout(() => void check(), DOWNLOAD_POLL_MS);
          return;
        }
        go('setup', payload.state === 'error' ? lessonVoiceErrorMessage(payload.error) : null);
      } catch {
        if (current) go('failed', 'Voice chat could not be opened. Try again.');
      }
    };
    void check();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, attempt, audio, go, hush]);

  const askRef = useRef(ask);
  const stopTutorRef = useRef(stopTutor);
  useEffect(() => {
    askRef.current = ask;
    stopTutorRef.current = stopTutor;
  }, [ask, stopTutor]);

  // Hands-free: the microphone stays on, and the learner's own pauses end each turn.
  useEffect(() => {
    if (!listening || !microphone.current) return;
    let current = true;
    let stopStream: (() => void) | undefined;
    const send = <Payload,>(payload: Payload) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });
    const hear = () =>
      createHandsFree({
        patient,
        attention: () =>
          phaseRef.current !== 'speaking'
            ? 'open'
            : interruptibleRef.current
              ? 'interrupting'
              : 'off',
        hear: async (samples, restart) =>
          (await api.hearSpeech(send({ samples, restart }))).payload.scores,
        finished: async (samples) =>
          (await api.hasFinishedSpeaking(send({ samples }))).payload.score,
        transcribe: async (samples) =>
          (await api.transcribeSpeech(send({ samples }))).payload.text.trim(),
        onStir: (stirring) => player.current?.soften(stirring),
        onSpeech: () => {
          if (phaseRef.current === 'thinking' || phaseRef.current === 'speaking') {
            held.current = phaseRef.current;
            unheard.current = phaseRef.current === 'thinking';
            player.current?.pause();
          }
          window.dispatchEvent(new Event(VOICE_CHAT_QUIET_EVENT));
          go('recording');
        },
        onTurn: (text) => {
          const before = held.current;
          const said = before === 'speaking' ? heardFromTutor.current : '';
          const own = said !== '' && isEcho(text, said);
          // "Yes" over the end of the Tutor's question is the answer, not only a nod.
          const answers =
            said !== '' &&
            spoken.current.ended &&
            said.endsWith(sentenceNow.current) &&
            said.endsWith('?') &&
            /[a-z0-9]/i.test(text) &&
            !own;
          const meaning = before ? readInterruption(text, said) : 'ask';
          if (before && meaning === 'carry-on' && !answers) {
            held.current = null;
            player.current?.soften(false);
            player.current?.resume();
            if (own) echoes.current += 1;
            if (own && echoes.current >= 2) {
              interruptibleRef.current = false;
              setInterruptible(false);
            }
            go(before);
            return;
          }
          if (before) stopTutorRef.current();
          if (meaning === 'stop' || !/[a-z0-9]/i.test(text)) return go('ready');
          askRef.current(text);
        },
        onError: () => go('failed', 'Vibely could not keep listening. Try again.'),
      });
    let handsFree = hear();
    hearAfresh.current = () => {
      handsFree.close();
      handsFree = hear();
    };
    microphone.current
      .stream((samples) => handsFree.push(samples))
      .then(
        (stop) => {
          if (current) stopStream = stop;
          else stop();
        },
        (error: unknown) => {
          if (current) go('failed', microphoneError(error));
        },
      );
    return () => {
      current = false;
      stopStream?.();
      handsFree.close();
      hearAfresh.current = () => undefined;
      if (phaseRef.current !== 'recording') return;
      // Turned off in the middle of a sentence: the Tutor goes on where it was.
      const before = held.current;
      held.current = null;
      player.current?.soften(false);
      player.current?.resume();
      go(before ?? 'ready');
    };
  }, [api, go, listening, patient]);

  /** Moves between asking and explaining. What the Tutor was saying is not said again. */
  const change = (move: () => void): void => {
    stopTutor();
    clearTimeout(limit.current);
    if (phaseRef.current === 'recording' && mode === 'hold')
      void microphone.current?.stop().catch(() => undefined);
    moves.current += 1;
    hearAfresh.current();
    go('ready');
    move();
  };

  const changeMode = (next: VoiceMode): void => {
    saveVoiceMode(next);
    setMode(next);
    setMuted(false);
  };
  /** Hands-free, the button quiets the Tutor, or turns the microphone off and on. */
  const pressFree = (): void => {
    if (phaseRef.current === 'thinking' || phaseRef.current === 'speaking') {
      stopTutor();
      go('ready');
      return;
    }
    if (muted) window.dispatchEvent(new Event(VOICE_CHAT_QUIET_EVENT));
    setMuted(!muted);
  };

  const changeDownload = async (action: () => Promise<unknown>): Promise<void> => {
    await action().catch(() => undefined);
    if (open.current) setAttempt((count) => count + 1);
  };

  const startRecording = (): void => {
    if (!['ready', 'thinking', 'speaking'].includes(phaseRef.current) || !microphone.current)
      return;
    hush();
    if (phaseRef.current !== 'ready') tutor.interrupt();
    if (reply) spoken.current = { id: reply.id, text: '', next: 0, ended: true };
    try {
      microphone.current.start();
    } catch (error) {
      go('failed', microphoneError(error));
      return;
    }
    go('recording');
    limit.current = setTimeout(
      () => void sendRecording(),
      (patient ? LONG_ANSWER_SECONDS : MAX_VOICE_SECONDS - 1) * 1000,
    );
  };

  const sendRecording = async (): Promise<void> => {
    if (phaseRef.current !== 'recording' || !microphone.current) return;
    clearTimeout(limit.current);
    go('transcribing');
    const move = moves.current;
    const isOver = (): boolean => !open.current || moves.current !== move;
    try {
      const samples = await microphone.current.stop();
      if (isOver()) return;
      if (!hasSpeech(samples)) return go('ready', NOTHING_HEARD);
      const texts: string[] = [];
      for (const part of splitSpeech(samples)) {
        const { payload } = await api.transcribeSpeech({
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { samples: part },
        });
        if (isOver()) return;
        texts.push(payload.text.trim());
      }
      const text = texts.filter(Boolean).join(' ');
      if (!/[a-z0-9]/i.test(text)) return go('ready', NOTHING_HEARD);
      ask(text);
    } catch {
      if (!isOver()) go('ready', 'That could not be understood. Try again.');
    }
  };

  const press = (): void => {
    if (paused) return;
    if (mode === 'free') return pressFree();
    if (phaseRef.current === 'recording') {
      void sendRecording();
      return;
    }
    pressedAt.current = performance.now();
    startRecording();
  };
  const release = (): void => {
    if (mode === 'free' || phaseRef.current !== 'recording') return;
    if (performance.now() - pressedAt.current >= TAP_MS) void sendRecording();
  };

  // Speak the reply while it arrives.
  useEffect(() => {
    if (!reply) return;
    if (spoken.current.id !== reply.id) {
      // Coming back to the other conversation: its last reply was already heard.
      if (known.current.has(reply.id)) return;
      known.current.add(reply.id);
      spoken.current = { id: reply.id, text: '', next: 0, ended: false };
      heardFromTutor.current = '';
      player.current?.stop();
      player.current = audio.createPlayer({
        speak: async (text) =>
          (await api.speakReply({ schemaVersion: IPC_SCHEMA_VERSION, payload: { text } })).payload
            .wav,
        onStart: () => advance('speaking'),
        onSentence: (sentence) => {
          sentenceNow.current = sentence;
          if (open.current) setSaying(sentence);
        },
        onDone: () => advance('ready'),
        onError: (reason) =>
          advance(
            'ready',
            reason === 'output_unavailable'
              ? 'The selected audio output is unavailable. Choose another device in Audio settings.'
              : 'The reply could not be read aloud. It is in the chat.',
          ),
      });
    }
    const said = spoken.current;
    if (said.ended) return;
    // The finished message can differ from the stream, such as in its outer spaces.
    if (reply.text.startsWith(said.text.slice(0, said.next))) said.text = reply.text;
    const { sentences, next } = replySpeech(said.text, said.next, reply.ended);
    said.next = next;
    sentences.forEach((sentence) => {
      heardFromTutor.current += ` ${sentence}`;
      player.current?.say(sentence);
    });
    if (reply.ended) {
      said.ended = true;
      player.current?.finish();
    }
  }, [advance, api, audio, reply]);

  const handleKey = (event: KeyboardEvent, down: boolean): void => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat) return;
    if (down) press();
    else release();
  };

  const lastTurn = tutor.messages.at(-1);
  const caption =
    phase === 'speaking'
      ? saying
      : phase === 'thinking' && lastTurn?.role === 'user'
        ? `You: ${lastTurn.content}`
        : '';

  const off = mode === 'free' && muted;
  const busy = phase === 'thinking' || phase === 'speaking';
  const status =
    paused && phase === 'ready'
      ? ''
      : mode === 'hold' && !paused
        ? PHASE_TEXT[phase]
        : off && phase === 'ready'
          ? 'The microphone is off'
          : (FREE_PHASE_TEXT[phase] ?? PHASE_TEXT[phase]);
  const hint = paused
    ? false
    : mode === 'hold'
      ? phase === 'ready' && 'Or tap once to start and once to send.'
      : off
        ? phase === 'ready' && 'Press the button to turn it on.'
        : phase === 'speaking'
          ? interruptible
            ? size === 'full' && 'Talk over it, or press the button, to interrupt.'
            : HEARS_ITSELF
          : phase === 'ready' &&
            (patient
              ? 'Take your time. Pausing to think is fine.'
              : 'Just talk. Pause when you are done.');
  const buttonName =
    mode === 'hold'
      ? phase === 'recording'
        ? 'Stop and send'
        : 'Hold to talk'
      : busy
        ? `Stop ${speaker.replace('The ', 'the ')}`
        : off
          ? 'Turn the microphone on'
          : 'Turn the microphone off';

  const controls: CallControls = {
    prepared,
    change,
    finish: canFinish && ['ready', 'thinking', 'speaking'].includes(phase) ? finish : undefined,
    ask,
  };
  const canTalk = ['ready', 'recording', 'thinking', 'speaking'].includes(phase);
  const percent = download?.totalBytes
    ? Math.floor((download.downloadedBytes / download.totalBytes) * 100)
    : 0;

  return (
    <section
      className={`vc vc-${size} vc-${phase}${off ? ' vc-off' : ''}${listening ? ' vc-live' : ''}`}
      aria-label={`Voice conversation with ${speaker.replace('The ', 'the ')}`}
      ref={screen}
      style={size === 'bar' ? bar.style : undefined}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || size !== 'full') return;
        event.stopPropagation();
        onClose();
      }}
    >
      {size === 'bar' && (
        <button
          type="button"
          className="vc-grab"
          aria-label="Move the voice bar"
          title="Drag to move, or use the arrow keys. Double-click to put it back."
          {...bar.handle}
        >
          <svg viewBox="0 0 10 18" aria-hidden="true">
            {[3, 9, 15].flatMap((y) =>
              [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
            )}
          </svg>
        </button>
      )}
      <header className="vc-head">
        <p className="vc-lesson">{title}</p>
        {(canTalk || phase === 'transcribing') && (
          <span className="vc-mic">
            <i aria-hidden="true" /> Microphone{' '}
            {mode === 'hold' ? (phase === 'recording' ? 'on' : 'ready') : off ? 'off' : 'on'}
          </span>
        )}
        {actions(controls)}
        {prepared && (
          <div className="vc-mode" role="group" aria-label="How to talk">
            {(['free', 'hold'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => option !== mode && changeMode(option)}
              >
                {option === 'free' ? 'Hands-free' : 'Hold to talk'}
              </button>
            ))}
          </div>
        )}
        {onResize && (
          <button
            type="button"
            className="bt sm"
            onClick={() => onResize(size === 'full' ? 'bar' : 'full')}
          >
            {size === 'full' ? 'Keep reading' : 'Full screen'}
          </button>
        )}
        <button type="button" className="bt sm" aria-label={closeLabel} onClick={onClose}>
          {size === 'full' ? closeLabel : '×'}
        </button>
      </header>

      {size === 'full' && children(controls)}
      <div className="vc-stage">
        {phase === 'setup' && download && (
          <div className="vc-install">
            <p>
              Talk with the Tutor out loud. Voice chat needs one download (
              {megabytes(download.totalBytes - download.downloadedBytes)}). Your voice is turned
              into text on this PC and is never saved; the text goes to the Tutor like a typed
              question.
            </p>
            <button
              type="button"
              className="bt pr"
              onClick={() => void changeDownload(() => api.downloadVoiceChat(request))}
            >
              Download voice chat
            </button>
          </div>
        )}
        {phase === 'downloading' && download && (
          <div className="vc-install">
            <progress
              aria-label="Voice chat download"
              max={download.totalBytes}
              value={download.downloadedBytes}
            />
            <p>
              {megabytes(download.downloadedBytes)} of {megabytes(download.totalBytes)} · {percent}%
            </p>
            <button
              type="button"
              className="bt sm"
              onClick={() => void changeDownload(() => api.cancelVoiceChatDownload(request))}
            >
              Cancel
            </button>
          </div>
        )}
        {(canTalk || phase === 'warming' || phase === 'transcribing' || phase === 'checking') && (
          <button
            type="button"
            className="vc-talk"
            ref={talk}
            aria-label={buttonName}
            aria-describedby="vc-status"
            aria-disabled={!canTalk || paused}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture?.(event.pointerId);
              press();
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onKeyDown={(event) => handleKey(event, true)}
            onKeyUp={(event) => handleKey(event, false)}
            onBlur={release}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              {off && <path d="M4 4l16 16" />}
            </svg>
          </button>
        )}
        <p id="vc-status" className="vc-status" role="status">
          {status.replace('The Tutor', speaker)}
        </p>
        {size === 'bar' && caption && <p className="vc-caption">{caption}</p>}
        {hint && notice === null && tutor.error === null && <p className="vc-hint">{hint}</p>}
        {tutor.error !== null && phase === 'ready' && (
          <p className="vc-hint er" role="alert">
            {tutor.error}
          </p>
        )}
        {notice !== null && (
          <p className={phase === 'ready' ? 'vc-hint' : 'vc-hint er'} role="alert">
            {notice}
          </p>
        )}
        {phase === 'failed' && (
          <button
            type="button"
            className="bt sm"
            onClick={() => {
              go('checking');
              setAttempt((count) => count + 1);
            }}
          >
            Try again
          </button>
        )}
      </div>
    </section>
  );
};
