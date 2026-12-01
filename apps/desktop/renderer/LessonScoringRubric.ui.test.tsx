// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { TEST_LESSON } from '../tests/support/lesson-fixture.js';

afterEach(cleanup);

const renderPanel = () =>
  render(
    <div>
      <p data-testid="outside">Lesson text</p>
      <LessonScoringPanel
        lesson={TEST_LESSON}
        submission=""
        hintCount={0}
        completedSections={1}
        totalSections={2}
        onScoreRecorded={() => {}}
      />
    </div>,
  );

describe('How this is scored popover', () => {
  it('opens as a popover and closes on an outside click or Escape', () => {
    const { container, getByTestId, getByText } = renderPanel();
    const rubric = container.querySelector('details.lesson-score-rubric') as HTMLDetailsElement;
    const summary = getByText('How this is scored');

    expect(rubric.open).toBe(false);
    rubric.open = true;
    expect(rubric.querySelector('.lesson-score-rubric-pop')).not.toBeNull();

    fireEvent.pointerDown(getByTestId('outside'));
    expect(rubric.open).toBe(false);

    rubric.open = true;
    fireEvent.pointerDown(summary);
    expect(rubric.open).toBe(true);

    fireEvent.keyDown(summary, { key: 'Escape' });
    expect(rubric.open).toBe(false);
  });
});
