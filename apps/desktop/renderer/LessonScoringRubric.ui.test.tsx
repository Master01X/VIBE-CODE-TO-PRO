// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { TEST_LESSON } from '../tests/support/lesson-fixture.js';

afterEach(cleanup);

describe('How this is scored popover', () => {
  // The score panel scrolls, so an ordinary positioned box would be cut off at its edge.
  it('opens the rubric as a native popover, above every scrolling panel', () => {
    const { container, getByText } = render(
      <LessonScoringPanel
        lesson={TEST_LESSON}
        hasSubmission={false}
        summary={null}
        busy={false}
        error={null}
        pending={null}
        onSubmit={() => {}}
      />,
    );
    const pop = container.querySelector('.lesson-score-rubric-pop') as HTMLElement;

    // "auto" also gives closing on an outside click or Escape.
    expect(pop.getAttribute('popover')).toBe('auto');
    expect(getByText('How this is scored').getAttribute('popovertarget')).toBe(pop.id);
    expect(pop.textContent).toContain('Follows the brief');
  });
});
