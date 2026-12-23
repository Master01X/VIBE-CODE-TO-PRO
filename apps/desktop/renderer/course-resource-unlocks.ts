import {
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  getScheduledLessonPosition,
  type MarkdownLessonCatalogEntry,
  type MarkdownLessonContent,
  type SpecPackContent,
  type SpecPackPhaseId,
  type SpecPackToolId,
} from '@learn-to-vibe-code/shared';
import { isWholeCourseOpen } from './course-open.js';
import type { LessonProgressEntry } from './lesson-progress.js';

export interface CourseLessonTarget {
  readonly week: number;
  readonly day: number;
}

export const remapLegacyCourseTarget = (target: CourseLessonTarget): CourseLessonTarget => {
  const id = `week-${String(target.week).padStart(2, '0')}-day-${target.day}`;
  const scheduled = getScheduledLessonPosition(id);
  return scheduled ? { week: scheduled.week, day: scheduled.day } : target;
};

export const COURSE_TOOL_TABS = [
  {
    id: 'checkpoints',
    label: 'Checkpoint history',
    unlock: remapLegacyCourseTarget({ week: 6, day: 3 }),
  },
  { id: 'notepad', label: 'Prompt Notepad', unlock: remapLegacyCourseTarget({ week: 5, day: 3 }) },
  {
    id: 'graveyard',
    label: 'Build Graveyard',
    unlock: remapLegacyCourseTarget({ week: 10, day: 6 }),
  },
  { id: 'spec-pack', label: 'Spec Pack', unlock: null },
  { id: 'secrets', label: 'Secrets Scanner', unlock: remapLegacyCourseTarget({ week: 9, day: 2 }) },
  { id: 'notes', label: 'Notebook', unlock: { week: 1, day: 1 } },
  { id: 'flashcards', label: 'Flashcards', unlock: remapLegacyCourseTarget({ week: 1, day: 7 }) },
] as const;

export type ToolTabId = (typeof COURSE_TOOL_TABS)[number]['id'];

/** The lesson that teaches each Spec Pack tool. */
const LEGACY_SPEC_PACK_TOOL_LESSONS: Record<SpecPackToolId, CourseLessonTarget> = {
  'hallucination-spotter': { week: 1, day: 4 },
  'assumption-hunter': { week: 1, day: 6 },
  'manifesto-editor': { week: 1, day: 7 },
  'http-explorer': { week: 2, day: 1 },
  'terminal-sandbox': { week: 2, day: 4 },
  'project-structure-explorer': { week: 2, day: 5 },
  'code-reader': { week: 2, day: 6 },
  'bug-hunt': { week: 2, day: 8 },
  'account-lockdown': { week: 2, day: 9 },
  'git-playground': { week: 3, day: 1 },
  'debug-lab': { week: 3, day: 3 },
  'data-api-lab': { week: 3, day: 5 },
  'idea-to-spec': { week: 4, day: 1 },
  'prd-builder': { week: 4, day: 2 },
  'user-stories-flow': { week: 4, day: 3 },
  'mvp-cutter': { week: 4, day: 4 },
  'data-modeler': { week: 4, day: 5 },
  'stack-explorer': { week: 4, day: 6 },
  'stack-chooser': { week: 4, day: 6 },
  'wireframe-board': { week: 4, day: 7 },
  'tutor-interview': { week: 5, day: 1 },
  'client-interview': { week: 5, day: 1 },
  'final-spec-summary': { week: 5, day: 2 },
  'spec-pack-review': { week: 5, day: 2 },
  'prompt-anatomy': { week: 5, day: 3 },
  'prompt-library': { week: 5, day: 5 },
  'prompt-gauntlet': { week: 5, day: 6 },
  'agent-gatekeeper': { week: 5, day: 8 },
  'check-runner': { week: 5, day: 9 },
  'pull-request-desk': { week: 5, day: 10 },
  'test-bench': { week: 5, day: 11 },
  'rules-file-editor': { week: 5, day: 7 },
  'build-loop-tracker': { week: 6, day: 1 },
  'diff-reviewer': { week: 6, day: 2 },
  'handoff-notes': { week: 6, day: 3 },
  'test-writer': { week: 6, day: 3 },
  'component-playground': { week: 7, day: 1 },
  'api-builder': { week: 7, day: 3 },
  'app-organizer': { week: 7, day: 6 },
  'schema-migration-lab': { week: 8, day: 1 },
  'auth-flow-simulator': { week: 8, day: 2 },
  'payment-sandbox': { week: 8, day: 5 },
  'flaw-spotter': { week: 9, day: 8 },
  'privacy-desk': { week: 9, day: 9 },
};

export const SPEC_PACK_TOOL_LESSONS: Record<SpecPackToolId, CourseLessonTarget> =
  Object.fromEntries(
    Object.entries(LEGACY_SPEC_PACK_TOOL_LESSONS).map(([toolId, target]) => [
      toolId,
      remapLegacyCourseTarget(target),
    ]),
  ) as Record<SpecPackToolId, CourseLessonTarget>;

/** The last planning lesson. The next one, Week 9 Day 1, needs the project review passed. */
const LAST_PLANNING_LESSON = remapLegacyCourseTarget({ week: 4, day: 7 });

/**
 * The lesson to pass before a tool opens: the one that teaches it, so learners use it while they
 * learn it. The tools needed to finish the project review open before the lessons that teach them,
 * because those lessons stay locked until the review is passed. Every tool opens on or before the
 * day its work area used to open, so nobody loses access to a tool they had.
 */
export const SPEC_PACK_TOOL_UNLOCKS: Record<SpecPackToolId, CourseLessonTarget> = {
  ...SPEC_PACK_TOOL_LESSONS,
  'tutor-interview': LAST_PLANNING_LESSON,
  'client-interview': LAST_PLANNING_LESSON,
  'final-spec-summary': LAST_PLANNING_LESSON,
  'spec-pack-review': LAST_PLANNING_LESSON,
};

/** The lesson to show beside a tool: the one that opens it while locked, then the one teaching it. */
export const specPackToolLesson = (toolId: SpecPackToolId, unlocked: boolean): CourseLessonTarget =>
  (unlocked ? SPEC_PACK_TOOL_LESSONS : SPEC_PACK_TOOL_UNLOCKS)[toolId];

const isEarlier = (left: CourseLessonTarget, right: CourseLessonTarget): boolean =>
  left.week < right.week || (left.week === right.week && left.day < right.day);

/** A work area opens with its first tool. */
export const SPEC_PACK_PHASE_UNLOCKS = Object.fromEntries(
  SPEC_PACK_PHASES.map(({ id }) => [
    id,
    SPEC_PACK_TOOLS.filter((tool) => tool.phase === id)
      .map((tool) => SPEC_PACK_TOOL_UNLOCKS[tool.id])
      .reduce((first, next) => (isEarlier(next, first) ? next : first)),
  ]),
) as Record<SpecPackPhaseId, CourseLessonTarget>;

/** The Spec Pack overview: three stages of the project, each with its work areas. */
export const SPEC_PACK_STAGES = [
  {
    id: 'labs',
    title: 'Practice labs',
    summary: 'Try the basics safely: AI habits, the web and terminal, Git, debugging and data.',
    phases: ['mindset', 'literacy', 'developer-tools'],
  },
  {
    id: 'plan',
    title: 'Plan your project',
    summary:
      'Turn your idea into the Spec Pack outputs: PRD, stories, MVP, data, screens and stack.',
    phases: ['pipeline', 'data-wireframes', 'stack', 'interview'],
  },
  {
    id: 'build',
    title: 'Build it',
    summary:
      'Prompt well, work in small safe steps, design the full-stack parts, and check your app before launch.',
    phases: ['prompting', 'workflow', 'full-stack', 'security'],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  summary: string;
  phases: readonly SpecPackPhaseId[];
}[];

/** The course weeks a stage's tools open in, from the schedule: "Weeks 5–8" or "Week 7". */
export const specPackStageWeeks = (phases: readonly SpecPackPhaseId[]): string => {
  const weeks = SPEC_PACK_TOOLS.filter(({ phase }) => phases.includes(phase)).map(
    ({ id }) => SPEC_PACK_TOOL_UNLOCKS[id].week,
  );
  if (weeks.length === 0) return '';
  const first = Math.min(...weeks);
  const last = Math.max(...weeks);
  return first === last ? `Week ${first}` : `Weeks ${first}–${last}`;
};

/** Which work area fills each Spec Pack output. */
export const SPEC_PACK_OUTPUT_PHASES: Record<keyof SpecPackContent['outputs'], SpecPackPhaseId> = {
  pipelineSheet: 'pipeline',
  prd: 'pipeline',
  storiesAndFlow: 'pipeline',
  mvpList: 'pipeline',
  schemaSql: 'data-wireframes',
  wireframes: 'data-wireframes',
  architecture: 'stack',
  interview: 'interview',
};

/**
 * The Spec Pack tools a lesson uses: the ones it teaches, then any other tool it names in its
 * text (for example a practice day that reuses earlier tools). A tool that only opens in a later
 * lesson is left out: naming it ("Tomorrow: ...") is not a reason to send the learner there.
 */
export const specPackToolsForLesson = (
  lesson: Pick<MarkdownLessonContent, 'week' | 'day' | 'sections'> & { readonly id?: string },
): SpecPackToolId[] => {
  const text = lesson.sections.map((section) => section.markdown).join(' ');
  const scheduled =
    (lesson.id ? getScheduledLessonPosition(lesson.id) : undefined) ??
    getScheduledLessonPosition(`week-${String(lesson.week).padStart(2, '0')}-day-${lesson.day}`);
  const taught = SPEC_PACK_TOOLS.filter(({ id }) => {
    const target = SPEC_PACK_TOOL_LESSONS[id];
    return scheduled?.week === target.week && scheduled.day === target.day;
  });
  const named = SPEC_PACK_TOOLS.filter(
    (tool) =>
      !taught.includes(tool) &&
      text.includes(tool.title) &&
      !(scheduled && isEarlier(scheduled, SPEC_PACK_TOOL_UNLOCKS[tool.id])),
  );
  return [...taught, ...named].map(({ id }) => id);
};

export const findUnlockLesson = (
  catalog: readonly MarkdownLessonCatalogEntry[],
  target: CourseLessonTarget,
): MarkdownLessonCatalogEntry | undefined => {
  const exact = catalog.find((lesson) => {
    const scheduled = getScheduledLessonPosition(lesson.id);
    return scheduled?.week === target.week && scheduled.day === target.day;
  });
  if (exact) return exact;
  const remapped = remapLegacyCourseTarget(target);
  return catalog.find((lesson) => {
    const scheduled = getScheduledLessonPosition(lesson.id);
    return scheduled?.week === remapped.week && scheduled.day === remapped.day;
  });
};

export const isCourseResourceUnlocked = (
  progress: readonly LessonProgressEntry[],
  catalog: readonly MarkdownLessonCatalogEntry[],
  target: CourseLessonTarget | null,
): boolean => {
  if (target === null || isWholeCourseOpen()) return true;
  const lesson = findUnlockLesson(catalog, target);
  return (
    lesson !== undefined && progress.some((entry) => entry.lessonId === lesson.id && entry.passed)
  );
};

export const getCourseUnlocksForLesson = (
  lessonId: string,
  catalog: readonly MarkdownLessonCatalogEntry[],
): string[] => {
  const unlocks: string[] = [];
  for (const tab of COURSE_TOOL_TABS) {
    if (tab.unlock !== null && findUnlockLesson(catalog, tab.unlock)?.id === lessonId) {
      unlocks.push(`Tools · ${tab.label}`);
    }
  }
  for (const tool of SPEC_PACK_TOOLS) {
    if (findUnlockLesson(catalog, SPEC_PACK_TOOL_UNLOCKS[tool.id])?.id === lessonId) {
      unlocks.push(`Spec Pack · ${tool.title}`);
    }
  }
  return unlocks;
};
