import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { TEST_LESSON } from '../tests/support/lesson-fixture.js';

const renderPanel = (hasSubmission: boolean): string =>
  renderToStaticMarkup(
    <LessonScoringPanel
      lesson={TEST_LESSON}
      hasSubmission={hasSubmission}
      summary={null}
      busy={false}
      error={null}
      pending={null}
      onSubmit={() => {}}
    />,
  );

describe('LessonScoringPanel', () => {
  it('shows the authored rubric and pass mark before the first submission', () => {
    const markup = renderPanel(false);

    expect(markup).toContain('Not scored');
    expect(markup).toContain('Pass mark');
    expect(markup).toContain('Follows the brief');
    expect(markup).toContain('Specificity');
    expect(markup).toContain('Accuracy');
    expect(markup).toContain('Completes every task');
    expect(markup).toContain('How this is scored');
  });

  it('keeps scoring disabled until the learner writes practice notes', () => {
    expect(renderPanel(false)).toContain('disabled=""');
    const markup = renderPanel(true);
    expect(markup).not.toContain('disabled=""');
    expect(markup).toContain('class="bt pr lesson-score-submit"');
    expect(markup).toContain('How this is scored');
  });
});
