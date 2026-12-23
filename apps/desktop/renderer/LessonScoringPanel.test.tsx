import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LessonScoringPanel } from './LessonScoringPanel.js';
import { TEST_LESSON } from '../tests/support/lesson-fixture.js';

const renderPanel = (submission: string): string =>
  renderToStaticMarkup(
    <LessonScoringPanel
      lesson={TEST_LESSON}
      submission={submission}
      hintCount={0}
      completedSections={1}
      totalSections={2}
      onScoreRecorded={() => {}}
    />,
  );

describe('LessonScoringPanel', () => {
  it('shows the authored rubric and pass mark before the first submission', () => {
    const markup = renderPanel('');

    expect(markup).toContain('Not scored yet.');
    expect(markup).toContain('Pass mark');
    expect(markup).toContain('Follows the brief');
    expect(markup).toContain('Specificity');
    expect(markup).toContain('Accuracy');
    expect(markup).toContain('Completes every task');
    expect(markup).toContain('How this is scored');
  });

  it('keeps scoring disabled until the learner writes practice notes', () => {
    expect(renderPanel('')).toContain('disabled=""');
    const markup = renderPanel('I used path.join and tested it.');
    expect(markup).not.toContain('disabled=""');
    expect(markup).toContain('class="bt pr lesson-score-submit"');
    expect(markup).toContain('How this is scored');
  });
});
