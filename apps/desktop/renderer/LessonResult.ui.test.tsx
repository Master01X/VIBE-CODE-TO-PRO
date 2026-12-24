// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  type LessonPlayerState,
  type LessonScoreResult,
  type Score,
} from '@learn-to-vibe-code/shared';
import { TEST_LESSON, TEST_SUBMISSION, createTestScore } from '../tests/support/lesson-fixture.js';
import { LessonPlayer } from './LessonPlayer.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const summaryOf = (latest: LessonScoreResult | null, attempts: number) => ({
  lessonId: TEST_LESSON.id,
  bestScore: latest?.score.overallScore ?? null,
  passed: latest?.score.verdict === 'pass',
  attempts,
  lastSubmittedAt: latest?.scoredAt ?? null,
});

/** The saved record in the main process, and a Scorer that adds to it. */
const installApi = (saved: LessonScoreResult | null, next?: Score | 'offline' | 'fails') => {
  let latest = saved;
  let attempts = saved ? 1 : 0;
  const submitForScore = vi.fn(
    async ({ payload }: { payload: { requestId: string; submission: string } }) => {
      const { requestId, submission } = payload;
      if (next === 'fails') throw new Error('boom');
      if (next === 'offline' || !next)
        return {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { status: 'pending', requestId, reason: 'offline' },
        };
      latest = {
        score: next,
        submission,
        scoredAt: '2026-12-24T09:00:00.000Z',
        previous: latest?.score ?? null,
      };
      attempts += 1;
      return {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { status: 'scored', requestId, score: next },
      };
    },
  );
  const getLessonScore = vi.fn(async () => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: { summary: summaryOf(latest, attempts), latest },
  }));
  Object.assign(window, { learnToVibeCode: { getLessonScore, submitForScore } });
  return { submitForScore, getLessonScore };
};

const Harness = ({ draft }: { draft: string }) => {
  const [state, setState] = useState<LessonPlayerState>({
    activeLessonId: TEST_LESSON.id,
    activeSectionId: 'big-idea',
    activeTab: 'practice',
    completedSectionIds: [],
    practiceDraft: draft,
  });
  const workspace = {
    lesson: TEST_LESSON,
    playerState: state,
    selectedLessonId: TEST_LESSON.id,
    loadStatus: 'ready',
    catalogStatus: 'ready',
    catalog: [TEST_LESSON],
    saveStatus: 'saved',
    updatedAt: null,
    specPackContent: null,
    updatePlayerState: setState,
    refreshLessonProgress: vi.fn(),
  } as unknown as LessonWorkspaceModel;
  return <LessonPlayer workspace={workspace} />;
};

const result = () => screen.findByRole('region', { name: 'Practice result' });
const saved = (score: number, submission = TEST_SUBMISSION): LessonScoreResult => ({
  score: createTestScore(score),
  submission,
  scoredAt: '2026-12-23T09:00:00.000Z',
  previous: null,
});

afterEach(cleanup);

describe('Practice result', () => {
  it('opens on the whole card after scoring, with the change and the weakest point first', async () => {
    const score = createTestScore(60);
    const { submitForScore } = installApi(saved(50), {
      ...score,
      dimensions: score.dimensions.map((point, index) => ({
        ...point,
        score: [80, 60, 40, 60][index]!,
      })),
    });
    render(<Harness draft={TEST_SUBMISSION} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Submit for scoring' }));

    const page = within(await result());
    expect(submitForScore.mock.calls[0]![0].payload.submission).toBe(TEST_SUBMISSION);
    expect(screen.queryByRole('button', { name: 'Submit for scoring' })).toBeNull();
    const heading = page.getByRole('heading', { level: 2 });
    expect(heading.textContent).toBe('60 / 100');
    expect(document.activeElement).toBe(heading);
    expect(page.getAllByText(/▲ \+10/)[0]?.closest('header')).toBeTruthy();
    expect(page.getByText(/Attempt 2/)).toBeTruthy();
    expect(page.getByText('Fix this first').nextElementSibling?.textContent).toBe(score.nextAction);
    const points = [...document.querySelectorAll('.lesson-result-points > li')];
    expect(points.map((point) => point.querySelector('strong')?.textContent)).toEqual([
      'Accuracy',
      'Specificity',
      'Completes every task',
      'Follows the brief',
    ]);

    fireEvent.click(page.getByRole('button', { name: 'Improve my answers' }));
    expect(screen.getByRole('textbox', { name: 'Your answers' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See feedback' })).toBeTruthy();
  });

  it('brings back the saved result later, and says when the answers changed since', async () => {
    installApi(saved(80));
    render(<Harness draft={TEST_SUBMISSION} />);
    fireEvent.click(await screen.findByRole('button', { name: 'See feedback' }));
    expect(within(await result()).getByText('Passed')).toBeTruthy();
    expect(screen.queryByText(/You changed your answers/)).toBeNull();
    expect(screen.queryByText(/last time/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Back to my answers' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Your answers' }), {
      target: { value: 'Something new.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'See feedback' }));
    expect(screen.getByText(/You changed your answers/)).toBeTruthy();
  });

  it.each([
    ['offline', 'status'],
    ['fails', 'alert'],
  ] as const)('stays on the answers when scoring %s', async (next, role) => {
    installApi(null, next);
    render(<Harness draft={TEST_SUBMISSION} />);
    fireEvent.click(screen.getByRole('button', { name: 'Submit for scoring' }));
    const panel = within(screen.getByRole('region', { name: 'Lesson scoring' }));
    await waitFor(() => expect(panel.getByRole(role).textContent).not.toBe(''));
    expect(panel.queryByRole('button', { name: 'See feedback' })).toBeNull();
    expect(panel.getByRole('button', { name: 'Submit for scoring' })).toBeTruthy();
  });
});
