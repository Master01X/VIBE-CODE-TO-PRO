/**
 * Builds the Vibely Listen (Android) course bundle from the lesson and worked-solution files:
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
  parseWorkedSolution,
} from '@learn-to-vibe-code/shared';
import { loadLessonCatalog } from '../dist/main/lesson-content.js';

const here = dirname(fileURLToPath(import.meta.url));
const contentRoot = join(here, '..', '..', '..', 'packages', 'content');
const output = join(here, '..', '..', 'mobile', 'assets', 'course.json');

/** Course phases as the PC Course map names them (week → phase title). */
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
const weeks = new Map();

for (const lesson of lessons) {
  const optional = lesson.id.endsWith('-optional');
  const file = `${String(lesson.week).padStart(2, '0')}/${lesson.id.replace(/^week-\d+-/, '')}.md`;
  let solution = null;
  try {
    solution = parseWorkedSolution(
      await readFile(join(contentRoot, 'solutions', `week-${file}`), 'utf8'),
    );
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  const segments = buildWalkthrough(lesson, solution);
  const parts = {
    lesson: segments.filter((s) => s.kind === 'step'),
    solution: segments.filter((s) => s.kind === 'solution' || s.kind === 'practice'),
    quiz: segments.filter((s) => s.kind === 'question' || s.kind === 'answer'),
  };
  const entry = {
    id: lesson.id,
    week: lesson.week,
    day: lesson.day,
    optional,
    title: lesson.title,
    minutes: {
      lesson: minutesFor(parts.lesson),
      solution: minutesFor(parts.solution),
      quiz: minutesFor(parts.quiz),
    },
    hasWorkedSolution: solution !== null,
    segments,
  };
  if (!weeks.has(lesson.week)) {
    weeks.set(lesson.week, {
      week: lesson.week,
      phase: PHASES.find(([week]) => week === lesson.week)?.[1] ?? `Week ${lesson.week}`,
      lessons: [],
    });
  }
  weeks.get(lesson.week).lessons.push(entry);
}

const lessonIds = lessons.map((lesson) => lesson.id);
const bundle = {
  version: 1,
  fingerprint: courseFingerprint(lessonIds),
  lessonIds,
  weeks: [...weeks.values()].sort((a, b) => a.week - b.week),
};

await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(bundle)}\n`);
const segmentCount = bundle.weeks.reduce(
  (sum, week) => sum + week.lessons.reduce((n, lesson) => n + lesson.segments.length, 0),
  0,
);
log(
  `course.json: ${lessons.length} lessons, ${segmentCount} segments, fingerprint ${bundle.fingerprint}`,
);
