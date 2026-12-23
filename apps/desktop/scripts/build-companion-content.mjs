/**
 * Builds the Vibely Mobile (Android) course bundle from the lesson and worked-solution files:
 * apps/mobile/assets/course.json. Uses the desktop lesson parser and the shared walkthrough
 * builder, so the phone reads the same words and sees the same course fingerprint as the PC.
 *
 * Run after `corepack pnpm build`:  node apps/desktop/scripts/build-companion-content.mjs
 */
import { log } from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildWalkthrough,
  courseFingerprint,
  getScheduledLessonPosition,
  lessonOpening,
  parseWorkedSolution,
} from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../dist/main/lesson-content.js';
import { spokenSentences, textHash } from './companion-audio-text.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const contentRoot = join(here, '..', '..', '..', 'packages', 'content');
const output = join(here, '..', '..', 'mobile', 'assets', 'course.json');

/**
 * Course phases as the PC Course map names them, by the lesson files' own week. The phone shows
 * and says the Course map's 22 weeks.
 */
const PHASES = [
  [1, 'Mindset'],
  [2, 'Developer literacy'],
  [3, 'Developer literacy'],
  [4, 'Structuring ideas'],
  [5, 'Prompting'],
  [6, 'Workflow'],
  [7, 'Full-stack'],
  [8, 'Full-stack'],
  [9, 'Security'],
  [10, 'Tangles'],
  [11, 'Hosting and shipping'],
  [12, 'Pro and capstone'],
];

/** About 150 spoken words a minute at normal speed. */
const minutesFor = (segments) =>
  Math.max(
    1,
    Math.round(
      segments.reduce(
        (words, segment) =>
          words +
          segment.sentences.reduce((sum, sentence) => sum + sentence.split(/\s+/).length, 0),
        0,
      ) / 150,
    ),
  );

const lessons = await loadLessonCatalog(join(contentRoot, 'lessons'));
const entries = [];

for (const lesson of lessons) {
  const file = `${String(lesson.week).padStart(2, '0')}/${lesson.id.replace(/^week-\d+-/, '')}.md`;
  let solution = null;
  try {
    solution = parseWorkedSolution(
      await readFile(join(contentRoot, 'solutions', `week-${file}`), 'utf8'),
    );
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  // The phone builds a lesson's chapters from this when it is opened (same code as here).
  const source = {
    sections: lesson.sections
      .filter(({ kind }) => kind === 'lesson' || (kind === 'practice' && !solution))
      .map(({ id, kind, title, markdown }) => ({ id, kind, title, markdown })),
    quizQuestions: (lesson.quizQuestions ?? []).map(({ id, prompt, modelAnswer }) => ({
      id,
      prompt,
      modelAnswer,
    })),
    solution: solution && { intro: solution.intro, sections: solution.sections },
  };
  const segments = buildWalkthrough(source, source.solution);
  const parts = {
    lesson: segments.filter((s) => s.kind === 'step'),
    solution: segments.filter((s) => s.kind === 'solution' || s.kind === 'practice'),
    quiz: segments.filter((s) => s.kind === 'question' || s.kind === 'answer'),
  };
  const entry = {
    id: lesson.id,
    ...getScheduledLessonPosition(lesson.id),
    theme: lesson.week,
    title: lesson.title,
    minutes: {
      lesson: minutesFor(parts.lesson),
      solution: minutesFor(parts.solution),
      quiz: minutesFor(parts.quiz),
    },
    chapters: {
      lesson: parts.lesson.length,
      solution: parts.solution.length,
      quiz: parts.quiz.length,
    },
    source,
    segments,
  };
  entries.push(entry);
}

entries.sort((a, b) => a.week - b.week || a.day - b.day || Number(a.optional) - Number(b.optional));
const weeks = new Map();
for (const { theme, segments, ...lesson } of entries) {
  const phase = PHASES.find(([week]) => week === theme)[1];
  const startsWeek = !weeks.has(lesson.week);
  if (startsWeek) weeks.set(lesson.week, { week: lesson.week, theme, phase, lessons: [] });
  const opening = lessonOpening({ ...lesson, phase, startsWeek });
  const audio = segments.map((segment) =>
    textHash(spokenSentences({ opening, segments }, segment)),
  );
  weeks.get(lesson.week).lessons.push({ ...lesson, opening, audio });
}

// In the PC's order: the fingerprint is how the phone knows that both have the same course.
const lessonIds = lessons.map((lesson) => lesson.id);
const bundle = {
  version: 2,
  fingerprint: courseFingerprint(lessonIds),
  lessonIds,
  weeks: [...weeks.values()],
};

await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(bundle)}\n`);
const segmentCount = bundle.weeks.reduce(
  (sum, week) => sum + week.lessons.reduce((n, lesson) => n + lesson.audio.length, 0),
  0,
);
log(
  `course.json: ${lessons.length} lessons, ${segmentCount} segments, fingerprint ${bundle.fingerprint}`,
);
