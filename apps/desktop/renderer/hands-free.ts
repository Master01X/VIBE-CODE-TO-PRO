import {
  MAX_VOICE_SECONDS,
  VOICE_FRAME_SAMPLES,
  VOICE_SAMPLE_RATE,
} from '@learn-to-vibe-code/shared';

/** The longest answer in a patient turn. */
export const LONG_ANSWER_SECONDS = 180;

/** `interrupting`: the Tutor is speaking, so a short noise must not count as speech. */
export type Attention = 'open' | 'interrupting' | 'off';

export interface HandsFreeOptions {
  readonly attention: () => Attention;
  readonly hear: (
    samples: Float32Array<ArrayBuffer>,
    restart: boolean,
  ) => Promise<readonly number[]>;
  readonly finished: (samples: Float32Array<ArrayBuffer>) => Promise<number>;
  readonly transcribe: (samples: Float32Array<ArrayBuffer>) => Promise<string>;
  /** Perhaps the learner is starting to talk over the Tutor, or it was nothing after all. */
  readonly onStir: (stirring: boolean) => void;
  /** The learner began to speak. `onTurn` always follows, unless this is closed first. */
  readonly onSpeech: () => void;
  /** The learner finished. The text is empty when there were no words. */
  readonly onTurn: (text: string) => void;
  readonly onError: () => void;
  /** For long answers: waits through thinking pauses, and has no limit of one recording. */
  readonly patient?: boolean;
}

export interface HandsFree {
  push(samples: Float32Array): void;
  close(): void;
}

const frames = (milliseconds: number): number =>
  Math.round((milliseconds / 1000) * (VOICE_SAMPLE_RATE / VOICE_FRAME_SAMPLES));

const SPEECH = 0.6;
const QUIET = 0.35;
/** How much speech it takes to count as talking. */
const START_FRAMES: Record<Exclude<Attention, 'off'>, number> = {
  open: frames(100),
  interrupting: frames(320),
};
/** Sound kept from before speech was certain, so the first word is whole. */
const LEAD_FRAMES: typeof START_FRAMES = { open: frames(600), interrupting: frames(1_200) };
/** Quiet kept before the first speech. More of it makes the listening model invent words. */
const EDGE_FRAMES = frames(200);
/** After this much quiet the turn is checked, and its text is made at the same time. */
const CHECK_FRAMES = frames(200);
/** After this much quiet the turn is over, whatever the check said. */
const LONGEST_PAUSE_FRAMES = frames(1_500);
const MAX_FRAMES = frames((MAX_VOICE_SECONDS - 1) * 1000);
/** A patient turn: the quiet after a finished sentence, and after one that was not finished. */
const PATIENT_PAUSE_FRAMES = frames(2_000);
const PATIENT_LONGEST_PAUSE_FRAMES = frames(5_000);
/** A patient turn this long is turned into text piece by piece, at the learner's pauses. */
const PIECE_FRAMES = frames(12_000);
const MAX_PATIENT_FRAMES = frames(LONG_ANSWER_SECONDS * 1000);
/** The most sound sent at once when hearing has fallen behind. */
const MAX_BATCH_FRAMES = 32;

const join = (parts: readonly Float32Array[]): Float32Array<ArrayBuffer> => {
  const all = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((at, part) => {
    all.set(part, at);
    return at + part.length;
  }, 0);
  return all;
};

/** Finds the learner's turns in the microphone's sound. Holds no sound between turns. */
export const createHandsFree = (options: HandsFreeOptions): HandsFree => {
  let waiting: Float32Array[] = [];
  let hearing = false;
  let restart = true;
  let closed = false;

  let turn: Float32Array[] = [];
  let leadScores: number[] = [];
  let talking = false;
  let speechRun = 0;
  let stirring = false;
  let quiet = 0;
  let check: { complete: boolean; text: string | null } | null = null;
  /** The earlier pieces of a patient turn. */
  let pieces: { text: string | null }[] = [];
  let spokenFrames = 0;

  const reset = (): void => {
    turn = [];
    leadScores = [];
    talking = false;
    speechRun = 0;
    stirring = false;
    quiet = 0;
    check = null;
    pieces = [];
    spokenFrames = 0;
  };
  const fail = (): void => {
    if (closed) return;
    closed = true;
    options.onError();
  };

  const endIfOver = (): void => {
    if (closed || !talking || !check) return;
    const over = options.patient
      ? quiet >= (check.complete ? PATIENT_PAUSE_FRAMES : PATIENT_LONGEST_PAUSE_FRAMES) ||
        spokenFrames >= MAX_PATIENT_FRAMES
      : check.complete || quiet >= LONGEST_PAUSE_FRAMES || turn.length >= MAX_FRAMES;
    const texts = [...pieces, check].map(({ text }) => text);
    if (!over || texts.includes(null)) return;
    reset();
    options.onTurn(texts.filter(Boolean).join(' '));
  };
  const startCheck = (): void => {
    const current = { complete: false, text: null as string | null };
    check = current;
    const samples = join(turn);
    // Only the check this belongs to is still of use: more speech starts a new one.
    const settle = (): void => {
      if (check === current) endIfOver();
    };
    options.finished(samples.slice(-VOICE_SAMPLE_RATE * 8)).then(
      (score) => {
        current.complete = score > 0.5;
        settle();
      },
      // Without an answer the longest pause ends the turn.
      () => undefined,
    );
    options.transcribe(samples).then((text) => {
      current.text = text;
      settle();
    }, fail);
  };

  const step = (frame: Float32Array, score: number): void => {
    const attention = options.attention();
    if (!talking) {
      if (attention === 'off') return reset();
      turn.push(frame);
      leadScores.push(score);
      while (turn.length > LEAD_FRAMES[attention]) {
        turn.shift();
        leadScores.shift();
      }
      // Counts down in a gap instead of starting again: echo removal can weaken the learner's
      // voice for a moment while the Tutor speaks.
      speechRun = Math.max(0, speechRun + (score >= SPEECH ? 1 : score < QUIET ? -0.5 : 0));
      const stirs = speechRun >= START_FRAMES.open || (stirring && speechRun > 0);
      if (attention === 'interrupting' && stirs !== stirring) {
        stirring = stirs;
        options.onStir(stirs);
      }
      if (speechRun < START_FRAMES[attention]) return;
      const first = leadScores.findIndex((lead) => lead >= QUIET);
      turn = turn.slice(Math.max(0, first - EDGE_FRAMES));
      talking = true;
      quiet = 0;
      options.onSpeech();
      return;
    }
    // At the limit the sound stops being kept, and the turn ends as soon as its text is there.
    if (turn.length < MAX_FRAMES) turn.push(frame);
    spokenFrames += 1;
    if (options.patient && spokenFrames < MAX_PATIENT_FRAMES) {
      const goesOn = score >= SPEECH && check !== null && turn.length >= PIECE_FRAMES;
      if (goesOn || turn.length >= MAX_FRAMES) {
        if (!check) startCheck();
        pieces.push(check!);
        check = null;
        quiet = 0;
        turn = turn.slice(-EDGE_FRAMES);
        return;
      }
    }
    if (score >= SPEECH && turn.length < MAX_FRAMES) {
      quiet = 0;
      check = null;
    } else if (score < QUIET || quiet > 0) quiet += 1;
    if (!check && (quiet >= CHECK_FRAMES || turn.length >= MAX_FRAMES)) startCheck();
    endIfOver();
  };

  const listen = async (): Promise<void> => {
    if (hearing) return;
    hearing = true;
    try {
      while (!closed && waiting.length > 0) {
        const batch = waiting.splice(0, MAX_BATCH_FRAMES);
        const scores = await options.hear(join(batch), restart);
        restart = false;
        for (const [index, frame] of batch.entries()) {
          if (closed) return;
          step(frame, scores[index] ?? 0);
        }
      }
    } catch {
      fail();
    } finally {
      hearing = false;
    }
  };

  return {
    push(samples) {
      if (closed) return;
      for (let at = 0; at + VOICE_FRAME_SAMPLES <= samples.length; at += VOICE_FRAME_SAMPLES)
        waiting.push(samples.slice(at, at + VOICE_FRAME_SAMPLES));
      void listen();
    },
    close() {
      closed = true;
      waiting = [];
      reset();
    },
  };
};

const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9']+/g) ?? [];

/** True when the microphone heard the Tutor's own voice from the speakers. */
export const isEcho = (heard: string, said: string): boolean => {
  const heardWords = words(heard);
  const saidWords = words(said);
  if (heardWords.length === 0) return false;
  if (` ${saidWords.join(' ')} `.includes(` ${heardWords.join(' ')} `)) return true;
  const known = new Set(saidWords);
  const shared = heardWords.filter((word) => known.has(word)).length;
  return heardWords.length >= 4 && shared / heardWords.length >= 0.8;
};

const AGREEING =
  /^(mm+(-?hm+)?|mhm|m-hm|uh-?huh|uh|um|hm+|ah|oh|yeah|yes|yep|ok|okay|right|sure|i see|got it)$/;
const STOPPING =
  /^(please )?(stop|wait|pause|hold on|hang on|one (second|sec|moment)|quiet|be quiet)( please| a (second|sec|minute|moment)| there| talking)?$/;
const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** What talking over the Tutor meant: carry on, be quiet, or here is something new. */
export const readInterruption = (heard: string, said: string): 'carry-on' | 'stop' | 'ask' => {
  const text = plain(heard);
  if (STOPPING.test(text)) return 'stop';
  if (text === '' || AGREEING.test(text)) return 'carry-on';
  return isEcho(heard, said) ? 'carry-on' : 'ask';
};
