import { describe, expect, it } from 'vitest';
import {
  COMPANION_LINK_PREFIX,
  QUIZ_THINKING_PAUSE_MS,
  buildWalkthrough,
  type WalkthroughSource,
  decodeCompanionLink,
  encodeCompanionLink,
  lessonOpening,
  parseWorkedSolution,
  stepIntro,
  stepLabel,
} from './companion.js';

const solutionMarkdown = [
  '# Worked solution: Week 1 · Day 2: The Magic Wand Fallacy',
  '',
  'One good way to do this practice. Yours can differ.',
  '',
  '## Task 1: Interrogate your idea',
  'Ask who the app is for.',
  '',
  '```text',
  '## not a heading',
  '```',
  '',
  '## What a strong answer shows',
  '- Clear users.',
].join('\n');

const lesson = {
  sections: [
    { id: 'big-idea', kind: 'lesson', title: '1. The big idea', markdown: 'It predicts.' },
    {
      id: 'practice',
      kind: 'practice',
      title: 'Practice (≈45 min)',
      markdown: 'Write ten questions.',
    },
    { id: 'notes', kind: 'notes', title: 'Your notes template', markdown: '- Today I learned:' },
  ],
  quizQuestions: [{ id: 'q1', prompt: 'What is a token?', modelAnswer: 'A chunk of text.' }],
} satisfies WalkthroughSource;

describe('parseWorkedSolution', () => {
  it('reads the title, intro and task sections, ignoring headings inside code', () => {
    const solution = parseWorkedSolution(solutionMarkdown);
    expect(solution.title).toBe('Week 1 · Day 2: The Magic Wand Fallacy');
    expect(solution.intro).toBe('One good way to do this practice. Yours can differ.');
    expect(solution.sections.map((section) => section.title)).toEqual([
      'Task 1: Interrogate your idea',
      'What a strong answer shows',
    ]);
    expect(solution.sections[0]!.markdown).toContain('## not a heading');
  });

  it('rejects files without a title or tasks', () => {
    expect(() => parseWorkedSolution('no heading')).toThrow('title');
    expect(() => parseWorkedSolution('# Worked solution: X\n\nIntro only.')).toThrow('task');
  });
});

describe('buildWalkthrough', () => {
  it('plays steps, then the worked solution, then each question with thinking time', () => {
    const segments = buildWalkthrough(lesson, parseWorkedSolution(solutionMarkdown));
    expect(segments.map((segment) => `${segment.kind}:${segment.id}`)).toEqual([
      'step:step-big-idea',
      'solution:solution-intro',
      'solution:solution-1',
      'solution:solution-2',
      'question:quiz-q1-question',
      'answer:quiz-q1-answer',
    ]);
    expect(segments[4]!.pauseAfterMs).toBe(QUIZ_THINKING_PAUSE_MS);
    expect(segments[4]!.sentences).toEqual([
      'Question 1.',
      'What is a token?',
      'Think about your answer.',
    ]);
    expect(segments.some((segment) => segment.id.includes('notes'))).toBe(false);
  });

  it('reads the practice task itself until a worked solution exists', () => {
    const segments = buildWalkthrough(lesson, null);
    expect(segments.find((segment) => segment.kind === 'practice')?.sentences).toEqual([
      'Practice (about 45 minutes).',
      'Write ten questions.',
    ]);
  });
});

describe('lesson opening', () => {
  const lesson = {
    week: 3,
    day: 2,
    optional: false,
    title: 'HTML vs. CSS',
    phase: 'Developer literacy',
  };

  it('names the week, the day and the lesson', () => {
    expect(lessonOpening({ ...lesson, startsWeek: false })).toBe('Week 3, day 2: HTML versus CSS.');
    expect(lessonOpening({ ...lesson, optional: true, startsWeek: false })).toBe(
      'Week 3, optional lesson: HTML versus CSS.',
    );
  });

  it('welcomes the listener to a new week and opens only the first step', () => {
    const opening = lessonOpening({ ...lesson, day: 1, startsWeek: true });
    expect(opening).toBe('Welcome to week 3, Developer literacy. Day 1: HTML versus CSS.');
    const segments = [
      { id: 'step-section-1', kind: 'step' },
      { id: 'step-section-user-settings', kind: 'step' },
      { id: 'step-section-2', kind: 'step' },
      { id: 'solution-1', kind: 'solution' },
    ] as const;
    expect(segments.map(({ id }) => stepIntro(opening, segments, id))).toEqual([
      `${opening} Step 1 of 2.`,
      // Added later: not counted, so the recordings around it stay right.
      'An extra step.',
      'Step 2 of 2.',
      null,
    ]);
    // The screen shows the same numbers as the recordings say.
    expect(segments.map(({ id }) => stepLabel(segments, id))).toEqual([
      'Step 1 of 2',
      'Extra step',
      'Step 2 of 2',
      null,
    ]);
  });
});

describe('companion link', () => {
  const lessonIds = ['week-1-day-1', 'week-1-day-2', 'week-1-day-3', 'week-2-day-1'];

  it('round-trips progress through a short code', () => {
    const code = encodeCompanionLink({
      lessonIds,
      passedLessonIds: ['week-1-day-1', 'week-1-day-2'],
      currentLessonId: 'week-1-day-3',
      createdAt: 1_790_000_000_000,
    });
    expect(code.startsWith(COMPANION_LINK_PREFIX)).toBe(true);
    expect(code.length).toBeLessThan(60);

    const decoded = decodeCompanionLink(code, lessonIds);
    expect(decoded).toEqual({
      ok: true,
      progress: {
        lessonIds,
        passedLessonIds: ['week-1-day-1', 'week-1-day-2'],
        currentLessonId: 'week-1-day-3',
        createdAt: 1_790_000_000_000,
      },
    });
  });

  it('refuses codes from another app, a different course, or damaged codes', () => {
    const code = encodeCompanionLink({
      lessonIds,
      passedLessonIds: [],
      currentLessonId: null,
      createdAt: 1,
    });
    expect(decodeCompanionLink('https://example.org', lessonIds)).toEqual({
      ok: false,
      reason: 'not_vibely',
    });
    expect(decodeCompanionLink(code, [...lessonIds, 'week-2-day-2'])).toEqual({
      ok: false,
      reason: 'course_mismatch',
    });
    expect(decodeCompanionLink(`${code}.extra`, lessonIds)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});
