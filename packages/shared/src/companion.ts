/**
 * Vibely Listen (the Android companion) — shared by the desktop app, the companion content
 * and audio builder, and the phone app:
 * - worked solutions (one Markdown file per lesson practice),
 * - the guided walkthrough a lesson becomes on the phone,
 * - the offline PC → phone progress link carried by a QR code.
 */
import type { MarkdownLessonContent } from './lesson-content.js';
import { speakableSentences } from './lesson-speech.js';

export interface WorkedSolutionSection {
  readonly title: string;
  readonly markdown: string;
}

export interface WorkedSolution {
  readonly title: string;
  readonly intro: string;
  readonly sections: readonly WorkedSolutionSection[];
}

/** `# Worked solution: …`, an intro paragraph, then one `## ` section per task. */
export const parseWorkedSolution = (markdown: string): WorkedSolution => {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const heading = lines.findIndex((line) => /^#\s+/.test(line));
  const titleLine = heading >= 0 ? lines[heading]! : '';
  const title = titleLine
    .replace(/^#\s+/, '')
    .replace(/^Worked solution:\s*/i, '')
    .trim();
  if (!title) throw new Error('A worked solution needs a "# Worked solution: …" title.');

  const intro: string[] = [];
  const sections: { title: string; body: string[] }[] = [];
  let fence = false;
  for (const line of lines.slice(heading + 1)) {
    if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) fence = !fence;
    const sectionHeading = fence ? null : /^##\s+(.+?)\s*$/.exec(line);
    if (sectionHeading) sections.push({ title: sectionHeading[1]!, body: [] });
    else if (sections.length > 0) sections.at(-1)!.body.push(line);
    else intro.push(line);
  }
  if (sections.length === 0) throw new Error('A worked solution needs at least one "## " task.');
  return {
    title,
    intro: intro.join('\n').trim(),
    sections: sections.map((section) => ({
      title: section.title,
      markdown: section.body.join('\n').trim(),
    })),
  };
};

export type WalkthroughSegmentKind = 'step' | 'practice' | 'solution' | 'question' | 'answer';

export interface WalkthroughSegment {
  readonly id: string;
  readonly kind: WalkthroughSegmentKind;
  readonly title: string;
  readonly sentences: readonly string[];
  /** Silence after the segment, e.g. thinking time after a quiz question. */
  readonly pauseAfterMs: number;
}

export const QUIZ_THINKING_PAUSE_MS = 5_000;

/**
 * The order the phone plays a lesson in: every lesson step, then the practice (as a worked
 * solution when one exists), then each quiz question with thinking time before its answer.
 */
export const buildWalkthrough = (
  lesson: Pick<MarkdownLessonContent, 'sections' | 'quizQuestions'>,
  solution: WorkedSolution | null,
): WalkthroughSegment[] => {
  const segments: WalkthroughSegment[] = [];
  const add = (
    id: string,
    kind: WalkthroughSegmentKind,
    title: string,
    sentences: string[],
    pauseAfterMs = 0,
  ): void => {
    if (sentences.length > 0) segments.push({ id, kind, title, sentences, pauseAfterMs });
  };

  for (const section of lesson.sections) {
    if (section.kind !== 'lesson') continue;
    add(
      `step-${section.id}`,
      'step',
      section.title.replace(/^\d+\.\s*/, ''),
      speakableSentences(section.title, section.markdown),
    );
  }

  if (solution) {
    add('solution-intro', 'solution', 'Worked solution', [
      'Worked solution.',
      ...speakableSentences('', solution.intro),
    ]);
    solution.sections.forEach((section, index) =>
      add(
        `solution-${index + 1}`,
        'solution',
        section.title,
        speakableSentences(section.title, section.markdown),
      ),
    );
  } else {
    for (const section of lesson.sections) {
      if (section.kind !== 'practice') continue;
      add(
        `practice-${section.id}`,
        'practice',
        section.title,
        speakableSentences(section.title, section.markdown),
      );
    }
  }

  lesson.quizQuestions?.forEach((question, index) => {
    const number = index + 1;
    add(
      `quiz-${question.id}-question`,
      'question',
      `Question ${number}`,
      [
        `Question ${number}.`,
        ...speakableSentences('', question.prompt),
        'Think about your answer.',
      ],
      QUIZ_THINKING_PAUSE_MS,
    );
    add(`quiz-${question.id}-answer`, 'answer', `Answer ${number}`, [
      'Here is a model answer.',
      ...speakableSentences('', question.modelAnswer),
    ]);
  });

  return segments;
};

/* ------------------------------------------------------------------------------------------ */
/* PC → phone progress link (shown as a QR code on the PC, scanned by the phone; no network). */

export const COMPANION_LINK_PREFIX = 'VIBELY1:';

export interface CompanionProgress {
  /** Lesson ids in course order, as the PC sees them. */
  readonly lessonIds: readonly string[];
  readonly passedLessonIds: readonly string[];
  readonly currentLessonId: string | null;
  /** When the PC made the code (ms since epoch). */
  readonly createdAt: number;
}

/** FNV-1a: a short fingerprint so the phone can tell if its course matches the PC's. */
export const courseFingerprint = (lessonIds: readonly string[]): string => {
  let hash = 0x811c9dc5;
  for (const char of lessonIds.join('\n')) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
};

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const bitsToText = (bits: readonly boolean[]): string => {
  let text = '';
  for (let index = 0; index < bits.length; index += 6) {
    let value = 0;
    for (let bit = 0; bit < 6; bit += 1) if (bits[index + bit]) value |= 1 << bit;
    text += BASE64URL[value];
  }
  return text;
};

const textToBits = (text: string, length: number): boolean[] => {
  const bits: boolean[] = [];
  for (const char of text) {
    const value = BASE64URL.indexOf(char);
    if (value < 0) throw new Error('Invalid progress code.');
    for (let bit = 0; bit < 6; bit += 1) bits.push((value & (1 << bit)) !== 0);
  }
  return bits.slice(0, length);
};

/** `VIBELY1:<fingerprint>.<lesson count>.<passed bits>.<current index or ->.<time, base 36>` */
export const encodeCompanionLink = (progress: CompanionProgress): string => {
  const passed = new Set(progress.passedLessonIds);
  const current = progress.currentLessonId
    ? progress.lessonIds.indexOf(progress.currentLessonId)
    : -1;
  return `${COMPANION_LINK_PREFIX}${[
    courseFingerprint(progress.lessonIds),
    progress.lessonIds.length.toString(36),
    bitsToText(progress.lessonIds.map((id) => passed.has(id))),
    current >= 0 ? current.toString(36) : '-',
    Math.floor(progress.createdAt).toString(36),
  ].join('.')}`;
};

export type CompanionLinkResult =
  | { readonly ok: true; readonly progress: CompanionProgress }
  | { readonly ok: false; readonly reason: 'not_vibely' | 'invalid' | 'course_mismatch' };

/** Reads a scanned code against the course bundled in the phone app. */
export const decodeCompanionLink = (
  code: string,
  lessonIds: readonly string[],
): CompanionLinkResult => {
  if (!code.startsWith(COMPANION_LINK_PREFIX)) return { ok: false, reason: 'not_vibely' };
  const parts = code.slice(COMPANION_LINK_PREFIX.length).split('.');
  if (parts.length !== 5) return { ok: false, reason: 'invalid' };
  const [fingerprint, count, passedText, currentText, createdText] = parts as [
    string,
    string,
    string,
    string,
    string,
  ];
  if (fingerprint !== courseFingerprint(lessonIds) || parseInt(count, 36) !== lessonIds.length) {
    return { ok: false, reason: 'course_mismatch' };
  }
  try {
    const bits = textToBits(passedText, lessonIds.length);
    const current = currentText === '-' ? -1 : parseInt(currentText, 36);
    const createdAt = parseInt(createdText, 36);
    if (!Number.isFinite(createdAt) || current >= lessonIds.length || Number.isNaN(current)) {
      return { ok: false, reason: 'invalid' };
    }
    return {
      ok: true,
      progress: {
        lessonIds,
        passedLessonIds: lessonIds.filter((_, index) => bits[index]),
        currentLessonId: current >= 0 ? lessonIds[current]! : null,
        createdAt,
      },
    };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
};
