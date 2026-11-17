import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { PhaseFourTools } from './PhaseFourTools.js';

describe('Prompting tools tabs', () => {
  it('renders only the selected tool panel', () => {
    const markup = renderToStaticMarkup(
      <PhaseFourTools
        content={SpecPackContentSchema.parse({
          projectName: 'Example',
          toolSessions: {},
          outputs: {
            pipelineSheet: '',
            prd: '',
            storiesAndFlow: '',
            mvpList: '',
            schemaSql: '',
            architecture: '',
            wireframes: '',
            interview: '',
          },
        })}
        onChangeToolField={vi.fn()}
        onChangeOutput={vi.fn()}
        onChangeProjectName={vi.fn()}
      />,
    );

    expect(markup).toContain('role="tablist"');
    expect(markup).toContain('aria-selected="true"');
    expect(markup).toContain('Prompt Anatomy Builder');
    expect(markup).not.toContain('Prompt Gauntlet');
    expect(markup).not.toContain('Rules File Editor');
    expect(markup).not.toContain('Prompt Library');
  });
});
