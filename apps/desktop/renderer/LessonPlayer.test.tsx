import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { LessonPlayer } from './LessonPlayer.js';
import { moveLessonStep, nextLessonTab, updateQuizAnswer } from './lesson-player-state.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'The first lesson',
  estimatedMinutes: 45,
  learningObjectives: ['Explain the core idea.'],
  keyIdea: 'Practice makes progress.',
  doneWhen: [{ id: 'explain-core-idea', label: 'Explain the core idea.' }],
  microChallenge: 'Write one sentence.',
  hint: 'Start with the goal.',
  introMarkdown: 'A short introduction.',
  sections: [
    { id: 'objectives', kind: 'lesson', title: "What you'll learn today", markdown: '- The goal' },
    {
      id: 'core-idea',
      kind: 'lesson',
      title: 'The core idea',
      markdown: 'Read this carefully. Use <button> for actions. <script>alert("unsafe")</script>',
    },
    { id: 'practice', kind: 'practice', title: 'Practice task', markdown: 'Try the task.' },
    { id: 'quiz', kind: 'quiz', title: 'Check your understanding', markdown: 'Reflect.' },
    { id: 'notes', kind: 'notes', title: 'Notes prompt', markdown: 'What surprised you?' },
  ],
  quizQuestions: [
    {
      id: 'q-one',
      prompt: 'What is the core idea?',
      modelAnswer: 'Practice makes progress.',
    },
  ],
} satisfies MarkdownLessonContent;

const state: LessonPlayerState = {
  activeLessonId: lesson.id,
  activeTab: 'lesson',
  activeSectionId: 'core-idea',
  completedSectionIds: [],
};

const createWorkspace = (overrides: Partial<LessonWorkspaceModel> = {}): LessonWorkspaceModel => ({
  catalog: [
    {
      id: lesson.id,
      week: lesson.week,
      day: lesson.day,
      title: lesson.title,
      estimatedMinutes: lesson.estimatedMinutes,
      learningObjectives: lesson.learningObjectives,
    },
  ],
  catalogStatus: 'ready',
  selectedLessonId: lesson.id,
  lesson,
  playerState: state,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpoints: [],
  checkpointError: null,
  lessonProgress: [],
  specPackContent: null,
  lessonProgressStatus: 'ready',
  lessonProgressError: null,
  refreshLessonProgress: vi.fn(),
  selectLesson: vi.fn().mockResolvedValue(true),
  retryCatalog: vi.fn(),
  updatePlayerState: vi.fn(),
  saveNow: vi.fn().mockResolvedValue(true),
  createCheckpoint: vi.fn().mockResolvedValue(true),
  restoreCheckpoint: vi.fn().mockResolvedValue(true),
  ...overrides,
});

describe('LessonPlayer', () => {
  it('renders the four keyboard-operable tabs and a single lesson progress control', () => {
    const markup = renderToStaticMarkup(<LessonPlayer workspace={createWorkspace()} />);

    expect(markup).toContain('role="tablist" aria-label="Lesson workspace"');
    expect(markup).toContain('role="tab"');
    expect(markup.match(/role="tab"/g)).toHaveLength(4);
    expect(markup).toContain('class="lesson-step-card"');
    expect(markup).toContain('class="lesson-step-body"');
    expect(markup).toContain('class="lesson-step-controls"');
    const stepCardTag = markup.match(/<section class="lesson-step-card"[^>]*>/)?.[0];
    expect(stepCardTag).toBeDefined();
    expect(stepCardTag).not.toContain('style=');
    expect(stepCardTag).not.toMatch(/class="[^"]*\b(?:flex|grow|fill|stretch)\b/);
    expect(markup.indexOf('class="lesson-step-body"')).toBeLessThan(
      markup.indexOf('class="lesson-step-controls"'),
    );
    expect(markup).toContain('Use &lt;button&gt; for actions.');
    expect(markup).toContain('role="progressbar" aria-label="Lesson progress"');
    expect(markup).toContain('Step 1 of 1');
    expect(markup).toContain('Finish lesson');
  });

  it('gates model answers behind a non-empty answer and does not render unsafe HTML', () => {
    const quizState = { ...state, activeTab: 'quiz' } satisfies LessonPlayerState;
    const markup = renderToStaticMarkup(
      <LessonPlayer workspace={createWorkspace({ playerState: quizState })} />,
    );
    expect(markup).toContain('aria-label="Reveal model answer"');
    expect(markup).toMatch(/class="bt sm lesson-reveal-answer"[^>]*disabled=""/);
    expect(markup).not.toContain('<script>');

    const answeredState = updateQuizAnswer(state, 'q-one', { answer: 'My answer' });
    const answeredMarkup = renderToStaticMarkup(
      <LessonPlayer
        workspace={createWorkspace({ playerState: { ...answeredState, activeTab: 'quiz' } })}
      />,
    );
    expect(answeredMarkup).toContain('Reveal answer');
    expect(answeredMarkup).toContain('aria-label="Reveal model answer"');
    expect(answeredMarkup).not.toMatch(/disabled[^>]*aria-label="Reveal model answer"/);
    expect(answeredMarkup).not.toContain('Practice makes progress.</p>');
  });

  it('marks the selected quiz self-assessment as pressed and styled', () => {
    const quizState = {
      ...state,
      activeTab: 'quiz',
      quizAnswers: [
        {
          questionId: 'q-one',
          answer: 'My answer',
          modelAnswerRevealed: true,
          selfAssessment: 'got_it' as const,
        },
      ],
    } satisfies LessonPlayerState;
    const markup = renderToStaticMarkup(
      <LessonPlayer workspace={createWorkspace({ playerState: quizState })} />,
    );
    const styles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');

    expect(markup).toMatch(/aria-pressed="true"[^>]*>Got it/);
    expect(markup).toMatch(/aria-pressed="false"[^>]*>Not yet/);
    expect(styles).toMatch(/\.bt\.on\s*\{[^}]*border-color:\s*var\(--ac\)/);
  });
});

describe('lesson player state transitions', () => {
  it('moves focus through tabs with arrow, Home, and End keys', () => {
    expect(nextLessonTab('lesson', 'ArrowRight')).toBe('practice');
    expect(nextLessonTab('lesson', 'ArrowLeft')).toBe('notes');
    expect(nextLessonTab('quiz', 'Home')).toBe('lesson');
    expect(nextLessonTab('lesson', 'End')).toBe('notes');
    expect(nextLessonTab('lesson', 'Enter')).toBeNull();
  });

  it('marks a step complete when advancing and moves to Practice after the final step', () => {
    const steps = lesson.sections.filter(
      (section) => section.kind === 'lesson' && section.id !== 'objectives',
    );
    const advanced = moveLessonStep(state, steps, 1);

    expect(advanced.completedSectionIds).toEqual(['core-idea']);
    expect(advanced.activeTab).toBe('practice');
  });

  it('keeps self-assessment unavailable until the model answer has been revealed', () => {
    const answered = updateQuizAnswer(state, 'q-one', { answer: 'An answer' });
    expect(answered.quizAnswers?.[0]).toMatchObject({
      answer: 'An answer',
      modelAnswerRevealed: false,
      selfAssessment: null,
    });

    const revealed = updateQuizAnswer(answered, 'q-one', { modelAnswerRevealed: true });
    const assessed = updateQuizAnswer(revealed, 'q-one', { selfAssessment: 'got_it' });
    expect(assessed.quizAnswers?.[0]).toMatchObject({
      modelAnswerRevealed: true,
      selfAssessment: 'got_it',
    });
  });
});
