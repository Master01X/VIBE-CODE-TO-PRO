// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  type LessonPlayerState,
  type LessonScoreResult,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { TEST_LESSON, createTestScore } from '../tests/support/lesson-fixture.js';
import { PracticeTab } from './PracticeTab.js';

const lesson: MarkdownLessonContent = {
  ...TEST_LESSON,
  sections: [
    {
      id: 'practice',
      kind: 'practice',
      title: 'The Exercise',
      markdown: [
        '### Safety rules',
        'No real data.',
        '### Step 1: Hunt',
        'Find ten assumptions.',
        '### Step 2: Compare',
        'Ask the AI for its own list.',
        '### Step 3: Rewrite',
        'Write one better prompt.',
        '### Final checklist',
        'Ten assumptions or more.',
      ].join('\n'),
    },
  ],
};

const installScore = (latest: LessonScoreResult | null) =>
  Object.assign(window, {
    learnToVibeCode: {
      getLessonScore: async () => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { summary: null, latest, attempts: [] },
      }),
    },
  });

let draft = '';
const Harness = ({ start }: { start: string }) => {
  const [state, setState] = useState<LessonPlayerState>({
    activeLessonId: lesson.id,
    activeSectionId: null,
    activeTab: 'practice',
    completedSectionIds: [],
    practiceDraft: start,
  });
  draft = state.practiceDraft ?? '';
  return (
    <PracticeTab
      lesson={lesson}
      state={state}
      onChange={setState}
      saveStatus="saved"
      updatedAt={null}
      hintCount={0}
      completedSections={1}
      totalSections={1}
      onScoreRecorded={vi.fn()}
    />
  );
};

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const answer = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Your answer' });
const write = (value: string) => fireEvent.change(answer(), { target: { value } });
const title = () => screen.getByRole('heading', { level: 2 }).textContent;

beforeEach(() => {
  window.localStorage.clear();
  installScore(null);
});
afterEach(cleanup);

describe('Practice, one task at a time', () => {
  it('goes from task to task, then to a check that names what is empty', () => {
    render(<Harness start="" />);
    expect(title()).toBe('Step 1: Hunt');
    expect(screen.getByText('Find ten assumptions.')).toBeTruthy();
    expect(screen.queryByText('Ask the AI for its own list.')).toBeNull();
    expect(screen.getByText('No real data.').closest('details')?.open).toBe(true);
    expect(document.activeElement).toBe(document.body);
    expect(button('Back').disabled).toBe(true);

    write('Ten of them.\n');
    fireEvent.click(button('Next task'));
    expect(title()).toBe('Step 2: Compare');
    expect(answer().value).toBe('');
    expect(document.activeElement).toBe(answer());
    expect(screen.getByText('No real data.').closest('details')?.open).toBe(false);
    fireEvent.click(button('Next task'));
    write('A better prompt.');
    expect(draft).toBe('## Step 1: Hunt\nTen of them.\n\n\n## Step 3: Rewrite\nA better prompt.');

    fireEvent.click(button('Check answers'));
    expect(screen.getByText('2 of 3 answered')).toBeTruthy();
    expect(screen.getAllByText('Answered')).toHaveLength(2);
    expect(screen.getByText('Ten assumptions or more.')).toBeTruthy();
    expect(button('Submit for scoring').disabled).toBe(false);
    fireEvent.click(button('Write the answer to task 2'));
    expect(title()).toBe('Step 2: Compare');
    fireEvent.click(button('Back'));
    expect(answer().value).toBe('Ten of them.\n');
  });

  it('keeps answers from before the split, editable, and still ready to submit', () => {
    render(<Harness start={'Step 1:\nmy ten\n'} />);
    expect(title()).toBe('Step 1: Hunt');
    fireEvent.click(button('Back'));
    const earlier = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Your earlier answers',
    });
    expect(earlier.value).toBe('Step 1:\nmy ten\n');
    fireEvent.click(button('Next task'));
    write('sorted');
    expect(draft).toBe('Step 1:\nmy ten\n\n\n## Step 1: Hunt\nsorted');
    fireEvent.click(button('Check'));
    expect(screen.getByText(/Your earlier answers are sent too/)).toBeTruthy();

    // Emptied, it stays open until the learner moves on, and is then gone.
    fireEvent.click(button('Earlier answers'));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    expect(title()).toBe('Earlier answers');
    fireEvent.click(button('Next task'));
    expect(screen.queryByRole('button', { name: 'Earlier answers' })).toBeNull();
    expect(draft).toBe('## Step 1: Hunt\nsorted');
  });

  it('opens the task that needs work from the feedback, with the feedback beside it', async () => {
    const score = createTestScore(50);
    installScore({
      score: {
        ...score,
        nextAction: 'Add the difference to Step 2.',
        gaps: ['The list is short.'],
        dimensions: score.dimensions.map((point, index) => ({
          ...point,
          evidence: index === 0 ? 'one better prompt' : '',
        })),
      },
      submission: '## Step 2: Compare\nsame\n\n## Step 3: Rewrite\nHere is one better prompt.',
      scoredAt: '2026-12-23T09:00:00.000Z',
      previous: null,
    });
    render(<Harness start="" />);
    fireEvent.click(await screen.findByRole('button', { name: 'See feedback' }));
    expect(button('Fix this in task 3')).toBeTruthy();
    fireEvent.click(button('Fix this in task 2'));
    expect(title()).toBe('Step 2: Compare');
    expect(screen.getByRole('status').textContent).toContain('Add the difference to Step 2.');
    fireEvent.click(button('Next task'));
    expect(screen.queryByText(/Add the difference/)).toBeNull();
    fireEvent.click(button('Back'));
    fireEvent.click(button('Hide'));
    expect(screen.queryByText(/Add the difference/)).toBeNull();
  });

  it('gives the question or the answer more room, and remembers it', () => {
    const { unmount } = render(<Harness start="" />);
    const line = screen.getByRole('separator', { name: 'Resize the question and the answer' });
    expect(line.getAttribute('aria-valuetext')).toBe('Fits the question');
    vi.spyOn(line.parentElement!, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 100, 500, 400),
    );
    vi.spyOn(line, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 200, 500, 13));
    line.setPointerCapture = vi.fn();

    // A click alone moves nothing.
    fireEvent.pointerDown(line, { button: 0, clientY: 206, pointerId: 1 });
    fireEvent.pointerUp(line, { clientY: 206, pointerId: 1 });
    expect(line.getAttribute('aria-valuetext')).toBe('Fits the question');

    fireEvent.pointerDown(line, { button: 0, clientY: 206, pointerId: 1 });
    fireEvent.pointerMove(line, { clientY: 306, pointerId: 1 });
    expect(line.getAttribute('aria-valuenow')).toBe('50');
    fireEvent.pointerMove(line, { clientY: 9000, pointerId: 1 });
    expect(line.getAttribute('aria-valuenow')).toBe('85');
    fireEvent.pointerUp(line, { clientY: 346, pointerId: 1 });
    expect(line.getAttribute('aria-valuenow')).toBe('60');

    unmount();
    render(<Harness start="" />);
    const again = screen.getByRole('separator');
    expect(again.getAttribute('aria-valuenow')).toBe('60');
    fireEvent.keyDown(again, { key: 'Home' });
    expect(again.getAttribute('aria-valuenow')).toBe('15');
    fireEvent.doubleClick(again);
    expect(again.getAttribute('aria-valuetext')).toBe('Fits the question');
  });
});
