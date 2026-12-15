import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  IPC_SCHEMA_VERSION,
  MAX_VOICE_SECONDS,
  replySpeech,
  type LessonAudioStatus,
  type MarkdownLessonContent,
  type PreloadApi,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { lessonVoiceErrorMessage } from './LessonVoiceSettings.js';
import {
  browserVoiceAudio,
  hasSpeech,
  LESSON_READING_EVENT,
  VOICE_CHAT_QUIET_EVENT,
  type Microphone,
  type ReplyPlayer,
  type VoiceAudio,
} from './voice-audio.js';
import { TutorMessageContent } from './TutorPanel.js';
import type { TutorTestApi } from './tutor-test.js';
import { useBarPlace } from './useBarPlace.js';
import { useSpokenTutor, type SpokenReply } from './useSpokenTutor.js';
import './voice-chat.css';

export type VoiceChatApi = Pick<
  PreloadApi,
  | 'getVoiceChatStatus'
  | 'downloadVoiceChat'
  | 'cancelVoiceChatDownload'
  | 'warmVoiceChat'
  | 'transcribeSpeech'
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

const DOWNLOAD_POLL_MS = 500;
/** A shorter press is a tap: recording goes on until the next press. */
const TAP_MS = 350;
const NOTHING_HEARD = 'I did not hear anything. Hold the button while you speak.';

const request = { schemaVersion: IPC_SCHEMA_VERSION, payload: {} } as const;
const megabytes = (bytes: number): string => `${Math.round(bytes / 1_000_000)} MB`;

const microphoneError = (error: unknown): string =>
  error instanceof DOMException && error.name === 'NotFoundError'
    ? 'No microphone was found. Connect one and try again.'
    : 'Vibely could not use the microphone. In Windows Settings → Privacy & security → Microphone, allow desktop apps, then try again.';

/** `full` covers the workspace; `bar` floats over the lesson, which stays usable. */
export type VoiceSize = 'full' | 'bar';

const Conversation = ({
  messages,
  reply,
}: {
  readonly messages: readonly TutorMessage[];
  readonly reply: SpokenReply | null;
}) => {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, reply]);
  const arriving = reply && !reply.ended && reply.text ? reply : null;
  const turns = [
    ...messages,
    ...(arriving ? [{ id: arriving.id, role: 'assistant' as const, content: arriving.text }] : []),
  ];
  return (
    <div className="vc-log" ref={log} role="log" aria-label="Spoken conversation" tabIndex={0}>
      {turns.length === 0 && (
        <div className="vc-start">
          <h2>What is on your mind?</h2>
          <p>Say it the way you would to a person. A few ways to start:</p>
          <ul>
            <li>“Explain this lesson in your own words.”</li>
            <li>“Can I tell you what I understood?”</li>
            <li>“Ask me something about this.”</li>
          </ul>
        </div>
      )}
      {turns.map((turn, index) => (
        <article
          key={turn.id}
          className={`vc-turn ${turn.role === 'user' ? 'me' : 'tu'}${index >= turns.length - 2 ? ' now' : ''}`}
          aria-label={turn.role === 'user' ? 'You said' : 'The Tutor said'}
        >
          <TutorMessageContent content={turn.content} />
        </article>
      ))}
    </div>
  );
};

/** The voice screen. Closed, it keeps the conversation but has no microphone and no voice. */
export const VoiceScreen = ({
  open,
  tutorApi,
  lesson,
  ...call
}: {
  readonly open: boolean;
  readonly tutorApi: TutorTestApi;
  readonly lesson: MarkdownLessonContent;
  readonly api: VoiceChatApi;
  readonly onClose: () => void;
  readonly size: VoiceSize;
  readonly onResize: (size: VoiceSize) => void;
  readonly audio?: VoiceAudio;
}) => {
  const tutor = useSpokenTutor(tutorApi, lesson);
  const { interrupt } = tutor;
  useEffect(() => {
    if (!open) return;
    return interrupt;
  }, [interrupt, open]);
  if (!open) return null;
  return <VoiceCall lesson={lesson} tutor={tutor} {...call} />;
};

const VoiceCall = ({
  api,
  lesson,
  tutor,
  onClose,
  size,
  onResize,
  audio = browserVoiceAudio,
}: {
  readonly api: VoiceChatApi;
  readonly lesson: MarkdownLessonContent;
  readonly tutor: ReturnType<typeof useSpokenTutor>;
  readonly onClose: () => void;
  readonly size: VoiceSize;
  readonly onResize: (size: VoiceSize) => void;
  readonly audio?: VoiceAudio;
}) => {
  const { reply } = tutor;
  const [phase, setPhase] = useState<Phase>('checking');
  const [download, setDownload] = useState<LessonAudioStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saying, setSaying] = useState('');
  const phaseRef = useRef<Phase>('checking');
  const microphone = useRef<Microphone | null>(null);
  const player = useRef<ReplyPlayer | null>(null);
  // Starts at the last reply, so reopening the screen does not say it again.
  const spoken = useRef({ id: reply?.id ?? '', text: '', next: 0, ended: true });
  const talk = useRef<HTMLButtonElement>(null);
  const screen = useRef<HTMLElement>(null);
  const bar = useBarPlace(screen);
  const pressedAt = useRef(0);
  const limit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const open = useRef(true);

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

  // The ring follows the learner's voice, outside React: it changes every frame.
  useEffect(() => {
    if (phase !== 'recording') return;
    let frame = 0;
    const draw = (): void => {
      talk.current?.style.setProperty('--level', String(microphone.current?.level() ?? 0));
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // A lesson that starts reading aloud and the Tutor must not talk over each other.
  const { interrupt } = tutor;
  useEffect(() => {
    const giveWay = (): void => {
      if (phaseRef.current !== 'thinking' && phaseRef.current !== 'speaking') return;
      interrupt();
      spoken.current.ended = true;
      player.current?.stop();
      player.current = null;
      go('ready');
    };
    window.addEventListener(LESSON_READING_EVENT, giveWay);
    return () => window.removeEventListener(LESSON_READING_EVENT, giveWay);
  }, [go, interrupt]);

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
    limit.current = setTimeout(() => void sendRecording(), (MAX_VOICE_SECONDS - 1) * 1000);
  };

  const sendRecording = async (): Promise<void> => {
    if (phaseRef.current !== 'recording' || !microphone.current) return;
    clearTimeout(limit.current);
    go('transcribing');
    try {
      const samples = await microphone.current.stop();
      if (!open.current) return;
      if (!hasSpeech(samples)) return go('ready', NOTHING_HEARD);
      const { payload } = await api.transcribeSpeech({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { samples },
      });
      if (!open.current) return;
      if (!/[a-z0-9]/i.test(payload.text)) return go('ready', NOTHING_HEARD);
      go('thinking');
      tutor.ask(payload.text);
    } catch {
      go('ready', 'That could not be understood. Try again.');
    }
  };

  const press = (): void => {
    if (phaseRef.current === 'recording') {
      void sendRecording();
      return;
    }
    pressedAt.current = performance.now();
    startRecording();
  };
  const release = (): void => {
    if (phaseRef.current !== 'recording') return;
    if (performance.now() - pressedAt.current >= TAP_MS) void sendRecording();
  };

  // Speak the reply while it arrives.
  useEffect(() => {
    if (!reply) return;
    if (spoken.current.id !== reply.id) {
      spoken.current = { id: reply.id, text: '', next: 0, ended: false };
      player.current?.stop();
      player.current = audio.createPlayer({
        speak: async (text) =>
          (await api.speakReply({ schemaVersion: IPC_SCHEMA_VERSION, payload: { text } })).payload
            .wav,
        onStart: () => go('speaking'),
        onSentence: (sentence) => open.current && setSaying(sentence),
        onDone: () => go('ready'),
        onError: () => go('ready', 'The reply could not be read aloud. It is in the chat.'),
      });
    }
    const said = spoken.current;
    if (said.ended) return;
    // The finished message can differ from the stream, such as in its outer spaces.
    if (reply.text.startsWith(said.text.slice(0, said.next))) said.text = reply.text;
    const { sentences, next } = replySpeech(said.text, said.next, reply.ended);
    said.next = next;
    sentences.forEach((sentence) => player.current?.say(sentence));
    if (reply.ended) {
      said.ended = true;
      player.current?.finish();
    }
  }, [api, audio, go, reply]);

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

  const canTalk = ['ready', 'recording', 'thinking', 'speaking'].includes(phase);
  const percent = download?.totalBytes
    ? Math.floor((download.downloadedBytes / download.totalBytes) * 100)
    : 0;

  return (
    <section
      className={`vc vc-${size} vc-${phase}`}
      aria-label="Voice conversation with the Tutor"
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
        <p className="vc-lesson">
          Week {lesson.week} · Day {lesson.day} <b>{lesson.title}</b>
        </p>
        {(canTalk || phase === 'transcribing') && (
          <span className="vc-mic">
            <i aria-hidden="true" /> Microphone {phase === 'recording' ? 'on' : 'ready'}
          </span>
        )}
        <button
          type="button"
          className="bt sm"
          onClick={() => onResize(size === 'full' ? 'bar' : 'full')}
        >
          {size === 'full' ? 'Keep reading' : 'Full screen'}
        </button>
        <button type="button" className="bt sm" aria-label="End voice" onClick={onClose}>
          {size === 'full' ? 'End voice' : '×'}
        </button>
      </header>

      {size === 'full' && <Conversation messages={tutor.messages} reply={reply} />}
      <div className="vc-stage">
        {phase === 'setup' && download && (
          <div className="vc-setup">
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
          <div className="vc-setup">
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
            aria-label={phase === 'recording' ? 'Stop and send' : 'Hold to talk'}
            aria-describedby="vc-status"
            aria-disabled={!canTalk}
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
            </svg>
          </button>
        )}
        <p id="vc-status" className="vc-status" role="status">
          {PHASE_TEXT[phase]}
        </p>
        {size === 'bar' && caption && <p className="vc-caption">{caption}</p>}
        {phase === 'ready' && notice === null && tutor.error === null && (
          <p className="vc-hint">Or tap once to start and once to send.</p>
        )}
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
