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
      tutorApi={{} as TutorTestApi}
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
        'button',
      ),
    );
    expect(cards).toHaveLength(SPEC_PACK_PHASES.length);
    expect(screen.getByRole('button', { name: 'AI foundations' }).textContent).toContain(
      '1 of 3 open',
    );

    fireEvent.click(screen.getByRole('button', { name: 'AI foundations' }));
    expect(screen.queryByRole('navigation', { name: 'Practice labs work areas' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '← All work areas' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Spec Pack' })).toBeTruthy();
  });

  it('locks each tool until its own lesson is passed and links back to that lesson', async () => {
    const onOpenLesson = vi.fn();
    renderSpecPack({ onOpenLesson });
    await screen.findAllByText(/of 8 outputs/);
    fireEvent.click(screen.getByRole('button', { name: 'AI foundations' }));

    expect(screen.getByRole('region', { name: 'Assumption Hunter, locked' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Hallucination Spotter, locked' })).toBeNull();
    expect(screen.getByText('Taught in Week 1 · Day 4: Hallucinations')).toBeTruthy();

    const spotter = document.getElementById('spec-tool-hallucination-spotter')!;
    fireEvent.click(within(spotter).getByRole('button', { name: 'Open lesson' }));
    expect(onOpenLesson).toHaveBeenCalledExactlyOnceWith('week-1-day-4');
  });

  it('opens the work area of a tool requested from a lesson', async () => {
    renderSpecPack({ focusTool: { toolId: 'manifesto-editor', request: 1 } });
    await screen.findAllByText(/of 8 outputs/);
    expect(screen.getByRole('button', { name: '← All work areas' })).toBeTruthy();
    expect(document.getElementById('spec-tool-manifesto-editor')).not.toBeNull();
  });
});
