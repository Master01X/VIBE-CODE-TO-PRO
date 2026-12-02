/**
 * Records Vibely Listen week packs with the lesson voice (Kokoro-82M fp32, Michael).
 *
 *   node apps/desktop/scripts/build-companion-audio.mjs --week 1 [--week 2 …] [--voice-root <dir>]
 *
 * Reads apps/mobile/assets/course.json (build-companion-content.mjs), so the recording uses the
 * exact sentences the phone shows. Every chapter (walkthrough segment) becomes one Ogg Opus
 * clip; a week's clips go into one pack file the phone downloads once:
 *
 *   "VLP1" | uint32 LE header length | header JSON (UTF-8) | clip bytes…
 *
 * The header lists, per lesson and chapter, the clip's byte range, its length and when each
 * sentence starts (for highlighting), plus a hash of the chapter's text so the phone can tell
 * when a lesson changed after the pack was made. Clips are cached by that hash, so a rebuild
 * only records chapters whose text changed. Each chapter also carries its loudness, 20 frames a
 * second, so the phone's waveform follows the voice. Output: companion-audio/ (not committed).
 */
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { argv, env as processEnv, exit } from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { env } from '@huggingface/transformers';
import { encodeLevels, LEVELS_PER_SECOND } from '@learn-to-vibe-code/shared';
import ffmpegPath from 'ffmpeg-static';
import { KokoroTTS } from 'kokoro-js';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const outputRoot = join(repo, 'companion-audio');
const cacheRoot = join(outputRoot, 'cache');

const VOICE = 'am_michael';
const MODEL = 'kokoro-82m-v1.0-fp32';
const SAMPLE_RATE = 24_000;
const SENTENCE_GAP = 0.28;
const LEAD_IN = 0.15;
const OPUS_BITRATE = '28k';

const args = argv.slice(2);
const weeks = args
  .flatMap((arg, i) => (arg === '--week' ? [Number(args[i + 1])] : []))
  .filter(Boolean);
const voiceRootIndex = args.indexOf('--voice-root');
const voiceRoot =
  voiceRootIndex >= 0
    ? args[voiceRootIndex + 1]
    : join(processEnv.APPDATA ?? '', '@learn-to-vibe-code', 'desktop', 'lesson-voice');
if (weeks.length === 0) {
  log('Usage: build-companion-audio.mjs --week <n> [--week <n>…] [--voice-root <dir>]');
  exit(1);
}
if (!existsSync(join(voiceRoot, 'kokoro', 'onnx', 'model.onnx'))) {
  log(
    `The full-precision lesson voice was not found in ${voiceRoot}. Download it in Vibely › Settings › Lesson voice.`,
  );
  exit(1);
}

const course = JSON.parse(
  await readFile(join(repo, 'apps', 'mobile', 'assets', 'course.json'), 'utf8'),
);

env.allowRemoteModels = false;
env.localModelPath = voiceRoot;
/** Loaded only when a chapter has to be recorded (cached chapters do not need the voice). */
let tts;
const voice = async () =>
  (tts ??= await KokoroTTS.from_pretrained('kokoro', { dtype: 'fp32', device: 'cpu' }));

/** Loudness of a clip, RMS per frame, decoded with ffmpeg at a low rate. */
const LEVEL_SAMPLE_RATE = 8_000;
const levelsOf = async (clipPath) => {
  const { stdout } = await run(
    ffmpegPath,
    [
      '-loglevel',
      'error',
      '-i',
      clipPath,
      '-f',
      's16le',
      '-ac',
      '1',
      '-ar',
      `${LEVEL_SAMPLE_RATE}`,
      '-',
    ],
    { encoding: 'buffer', maxBuffer: 512 * 1024 * 1024 },
  );
  const frame = LEVEL_SAMPLE_RATE / LEVELS_PER_SECOND;
  const count = Math.floor(stdout.length / 2);
  const rms = [];
  for (let start = 0; start < count; start += frame) {
    const end = Math.min(count, start + frame);
    let sum = 0;
    for (let i = start; i < end; i += 1) {
      const sample = stdout.readInt16LE(i * 2) / 32768;
      sum += sample * sample;
    }
    rms.push(Math.sqrt(sum / (end - start)));
  }
  return encodeLevels(rms);
};

/** What the clip says, including the step intro the phone plays for lesson steps. */
const spokenSentences = (lesson, segment) => {
  const steps = lesson.segments.filter((s) => s.kind === 'step');
  const stepNumber = steps.indexOf(steps.find((s) => s.id === segment.id)) + 1;
  return stepNumber > 0
    ? [`Step ${stepNumber} of ${steps.length}.`, ...segment.sentences]
    : [...segment.sentences];
};

const textHash = (sentences) =>
  createHash('sha256')
    .update(`${VOICE}|${MODEL}|${sentences.join('\n')}`)
    .digest('hex')
    .slice(0, 16);

const wavBytes = (samples) => {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i += 1) {
    buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  return buffer;
};

/** Records one chapter (cached by text hash): Opus bytes, seconds, sentence start times. */
const recordChapter = async (sentences) => {
  const hash = textHash(sentences);
  const clipPath = join(cacheRoot, `${hash}.ogg`);
  const metaPath = join(cacheRoot, `${hash}.json`);
  if (existsSync(clipPath) && existsSync(metaPath)) {
    const meta = JSON.parse(await readFile(metaPath, 'utf8'));
    if (!meta.levels) {
      meta.levels = await levelsOf(clipPath);
      await writeFile(metaPath, JSON.stringify(meta));
    }
    return { hash, bytes: await readFile(clipPath), ...meta };
  }
  const parts = [new Float32Array(Math.round(SAMPLE_RATE * LEAD_IN))];
  const starts = [];
  let length = parts[0].length;
  for (const sentence of sentences) {
    const audio = (await (await voice()).generate(sentence, { voice: VOICE })).audio;
    if (!audio.every((sample) => Number.isFinite(sample))) {
      throw new Error(`The voice returned invalid audio for: ${sentence.slice(0, 60)}`);
    }
    starts.push(Number((length / SAMPLE_RATE).toFixed(3)));
    parts.push(audio, new Float32Array(Math.round(SAMPLE_RATE * SENTENCE_GAP)));
    length += audio.length + Math.round(SAMPLE_RATE * SENTENCE_GAP);
  }
  const samples = new Float32Array(length);
  let offset = 0;
  for (const part of parts) {
    samples.set(part, offset);
    offset += part.length;
  }
  const wavPath = join(cacheRoot, `${hash}.wav`);
  await writeFile(wavPath, wavBytes(samples));
  await run(ffmpegPath, [
    '-y',
    '-loglevel',
    'error',
    '-i',
    wavPath,
    '-c:a',
    'libopus',
    '-b:a',
    OPUS_BITRATE,
    '-application',
    'voip',
    '-ac',
    '1',
    `${clipPath}.tmp.ogg`,
  ]);
  await rename(`${clipPath}.tmp.ogg`, clipPath);
  await rm(wavPath);
  const meta = {
    seconds: Number((length / SAMPLE_RATE).toFixed(3)),
    starts,
    levels: await levelsOf(clipPath),
  };
  await writeFile(metaPath, JSON.stringify(meta));
  return { hash, bytes: await readFile(clipPath), ...meta };
};

await mkdir(cacheRoot, { recursive: true });
const manifestPath = join(outputRoot, 'manifest.json');
const manifest = existsSync(manifestPath)
  ? JSON.parse(await readFile(manifestPath, 'utf8'))
  : { version: 1, voice: VOICE, model: MODEL, fingerprint: course.fingerprint, weeks: [] };
manifest.fingerprint = course.fingerprint;

for (const weekNumber of weeks) {
  const week = course.weeks.find((item) => item.week === weekNumber);
  if (!week) throw new Error(`Week ${weekNumber} is not in the course.`);
  const started = Date.now();
  const clips = [];
  const lessons = {};
  let blobOffset = 0;
  let total = 0;
  const chapterCount = week.lessons.reduce((sum, lesson) => sum + lesson.segments.length, 0);
  let done = 0;
  for (const lesson of week.lessons) {
    const chapters = {};
    for (const segment of lesson.segments) {
      const sentences = spokenSentences(lesson, segment);
      const clip = await recordChapter(sentences);
      chapters[segment.id] = {
        offset: blobOffset,
        length: clip.bytes.length,
        seconds: clip.seconds,
        starts: clip.starts,
        levels: clip.levels,
        hash: clip.hash,
      };
      clips.push(clip.bytes);
      blobOffset += clip.bytes.length;
      total += clip.seconds;
      done += 1;
      if (done % 10 === 0 || done === chapterCount) {
        log(
          `week ${weekNumber}: ${done}/${chapterCount} chapters, ${Math.round((Date.now() - started) / 1000)} s`,
        );
      }
    }
    lessons[lesson.id] = { chapters };
  }
  const header = Buffer.from(
    JSON.stringify({
      version: 1,
      week: weekNumber,
      voice: VOICE,
      model: MODEL,
      fingerprint: course.fingerprint,
      levelsPerSecond: LEVELS_PER_SECOND,
      lessons,
    }),
    'utf8',
  );
  const lengthField = Buffer.alloc(4);
  lengthField.writeUInt32LE(header.length, 0);
  const pack = Buffer.concat([Buffer.from('VLP1', 'ascii'), lengthField, header, ...clips]);
  const file = `vibely-listen-week-${String(weekNumber).padStart(2, '0')}.vlp`;
  await writeFile(join(outputRoot, file), pack);
  const entry = {
    week: weekNumber,
    file,
    bytes: pack.length,
    sha256: createHash('sha256').update(pack).digest('hex'),
    minutes: Math.round(total / 60),
    chapters: chapterCount,
  };
  manifest.weeks = [...manifest.weeks.filter((item) => item.week !== weekNumber), entry].sort(
    (a, b) => a.week - b.week,
  );
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  log(
    `${file}: ${(pack.length / 1e6).toFixed(1)} MB, ${entry.minutes} min, ${chapterCount} chapters`,
  );
}
