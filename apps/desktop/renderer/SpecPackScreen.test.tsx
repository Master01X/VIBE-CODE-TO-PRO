// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SPEC_PACK_PHASES,
  type MarkdownLessonCatalogEntry,
} from '@learn-to-vibe-code/shared';
import { SpecPackScreen } from './SpecPackScreen.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { SpecPackApi } from './spec-pack-api.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const api = {
  getSpecPack: vi.fn(async () => ({ schemaVersion: IPC_SCHEMA_VERSION, payload: { pack: null } })),
  saveSpecPack: vi.fn(async () => {
    throw new Error('Unexpected save.');
  }),
  exportSpecPack: vi.fn(async () => {
    throw new Error('Unexpected export.');
  }),
} as unknown as SpecPackApi;

const lesson = (week: number, day: number, title: string): MarkdownLessonCatalogEntry => ({
  id: `week-${week}-day-${day}`,
  week,
  day,
  title,
  estimatedMinutes: 60,
  learningObjectives: [],
});

const catalog = [
  lesson(1, 4, 'Hallucinations'),
  lesson(1, 6, 'The Assumption Hunter'),
  lesson(1, 7, 'Your Manifesto'),
];

const passedDay4: LessonProgressEntry[] = [
  { lessonId: 'week-1-day-4', locked: false, passed: true, bestScore: 80, attempts: 1, note: '' },
];

const renderSpecPack = (
  props: Partial<Parameters<typeof SpecPackScreen>[0]> = {},
): ReturnType<typeof render> =>
  render(
    <SpecPackScreen
      api={api}
      tutorApi={
        {
          onTutorStream: () => () => undefined,
          sendTutorMessage: vi.fn(),
          cancelTutorRequest: vi.fn(),
        } as unknown as TutorTestApi
      }
      scorerApi={{} as ScorerTestApi}
      onCompleted={vi.fn()}
      catalog={catalog}
      lessonProgress={passedDay4}
      onOpenLesson={vi.fn()}
      {...props}
    />,
  );

afterEach(cleanup);

describe('Spec Pack work areas', () => {
  it('groups every work area into three stages, opens one and goes back', async () => {
    renderSpecPack();
    await screen.findAllByText(/of 8 outputs/);
    const stages = ['Practice labs', 'Plan your project', 'Build it'];
    const cards = stages.flatMap((stage) =>
      within(screen.getByRole('navigation', { name: `${stage} work areas` })).getAllByRole(
        'article',
      ),
    );
    expect(cards).toHaveLength(SPEC_PACK_PHASES.length);
    // Each card lists its tools, like the Curriculum map lists a week's days.
    const tools = within(screen.getByRole('list', { name: 'AI foundations tools' }));
    expect(tools.getAllByRole('button').map((row) => row.textContent)).toEqual([
      'Assumption HunterWeek 1 · Day 6',
      'Hallucination SpotterNot started',
      'Manifesto EditorWeek 2 · Day 1',
    ]);
    expect(
      (tools.getByRole('button', { name: /Assumption Hunter/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByRole('button', { name: 'AI foundations' }).textContent).toContain(
      '1 of 3 open',
    );

    fireEvent.click(screen.getByRole('button', { name: 'AI foundations' }));
    expect(screen.queryByRole('navigation', { name: 'Practice labs work areas' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '← All work areas' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Spec Pack' })).toBeTruthy();
  });

  it('shows a lab work area as tool cards and opens one lab at a time', async () => {
    const onOpenLesson = vi.fn();
    renderSpecPack({ onOpenLesson });
    await screen.findAllByText(/of 8 outputs/);
    fireEvent.click(screen.getByRole('button', { name: 'AI foundations' }));

    const tools = within(screen.getByRole('list', { name: 'Tools in this work area' }));
    expect(tools.getByRole('button', { name: 'Assumption Hunter, locked' })).toBeTruthy();
    fireEvent.click(tools.getByRole('button', { name: 'Open Hallucination Spotter' }));

    expect(
      screen.getAllByRole('heading', { level: 2, name: 'Hallucination Spotter' }),
    ).not.toHaveLength(0);
    const steps = within(screen.getByRole('navigation', { name: 'Lab steps' }));
    expect(steps.getAllByRole('button').map((step) => step.textContent)).toEqual([
      '1Case brief✓',
      '2Investigate',
      '3Verdict',
    ]);
    // The workspace is the real tool, and only that tool.
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    expect(
      [...document.querySelectorAll<HTMLElement>('.lab-workspace [data-tool]')].map(
        (tool) => tool.dataset.tool,
      ),
    ).toEqual(['hallucination-spotter']);
    fireEvent.click(screen.getByRole('button', { name: 'Read the lesson: Hallucinations' }));
    expect(onOpenLesson).toHaveBeenCalledExactlyOnceWith('week-1-day-4');

    fireEvent.click(screen.getByRole('button', { name: '← AI foundations' }));
    expect(screen.getByRole('list', { name: 'Tools in this work area' })).toBeTruthy();
  });

  it('opens a lab for lesson practice and offers the way back', async () => {
    const onReturnToLesson = vi.fn();
    renderSpecPack({
      onReturnToLesson,
      focusTool: {
        toolId: 'hallucination-spotter',
        request: 1,
        practice: {
          lessonId: 'week-1-day-4',
          lessonTitle: 'Week 1 · Day 4: Hallucinations',
          sectionId: 'step-2',
        },
      },
    });

    const banner = await screen.findByText(/Week 1 · Day 4: Hallucinations: round 1 of 3/);
    expect(banner.closest('[role="status"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }));
    expect(onReturnToLesson).toHaveBeenCalledExactlyOnceWith('week-1-day-4', 'step-2');
  });

  it('saves a pending change at once when the learner leaves or the window closes', async () => {
    const saveSpecPack = vi.mocked(api.saveSpecPack);
    saveSpecPack.mockClear();
    const practice = {
      toolId: 'hallucination-spotter' as const,
      request: 1,
      practice: {
        lessonId: 'week-1-day-4',
        lessonTitle: 'Week 1 · Day 4: Hallucinations',
        sectionId: 'step-2',
      },
    };
    // Opening a lesson practice changes the pack; leaving before the save delay must not lose it.
    const view = renderSpecPack({ focusTool: practice });
    await screen.findByText(/round 1 of 3/);
    expect(saveSpecPack).not.toHaveBeenCalled();
    view.unmount();
    expect(saveSpecPack).toHaveBeenCalledTimes(1);
    const sent = JSON.stringify(saveSpecPack.mock.calls[0]![0]);
    expect(sent).toContain('labLessonPractice');

    saveSpecPack.mockClear();
    renderSpecPack({ focusTool: { ...practice, request: 2 } });
    await screen.findByText(/round 1 of 3/);
    // Closing the window holds the close, saves, then closes once the save has landed.
    const close = vi.spyOn(window, 'close').mockImplementation(() => undefined);
    const closing = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(closing);
    expect(closing.defaultPrevented).toBe(true);
    expect(saveSpecPack).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(close).toHaveBeenCalledTimes(1));
    // Nothing left to save: the second close and leaving the screen save nothing more.
    const again = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(again);
    expect(again.defaultPrevented).toBe(false);
    cleanup();
    expect(saveSpecPack).toHaveBeenCalledTimes(1);
    close.mockRestore();
  });

  it('shows the interviews and review as four labs, with the interview score as the debrief', async () => {
    renderSpecPack({
      catalog: [
        ...catalog,
        lesson(4, 7, 'Wireframing'),
        lesson(5, 1, 'Interview the AI'),
        lesson(5, 2, 'Your Spec Pack'),
      ],
      lessonProgress: [
        ...passedDay4,
        {
          lessonId: 'week-4-day-7',
          locked: false,
          passed: true,
          bestScore: 80,
          attempts: 1,
          note: '',
        },
      ],
    });
    await screen.findAllByText(/of 8 outputs/);
    fireEvent.click(screen.getByRole('button', { name: 'Interviews & review' }));

    const tools = within(screen.getByRole('list', { name: 'Tools in this work area' }));
    expect(tools.getByRole('button', { name: 'Open AI interview' })).toBeTruthy();
    expect(tools.getByRole('button', { name: 'Open Client interview' })).toBeTruthy();
    // All four open together: the next lesson needs the review passed.
    expect(tools.getByRole('button', { name: 'Open Final spec summary' })).toBeTruthy();
    expect(tools.getByRole('button', { name: 'Open Spec Pack review' })).toBeTruthy();

    fireEvent.click(tools.getByRole('button', { name: 'Open AI interview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    expect(
      [...document.querySelectorAll<HTMLElement>('.lab-workspace [data-tool]')].map(
        (tool) => tool.dataset.tool,
      ),
    ).toEqual(['tutor-interview']);
    // One score per interview: the debrief is the interview score, not a second lab score.
    fireEvent.click(screen.getByRole('button', { name: 'Debrief me' }));
    const debrief = within(screen.getByRole('region', { name: 'Interview debrief' }));
    expect(debrief.getByRole('button', { name: 'Finish interview and score' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Review and score' })).toBeNull();
  });
});
