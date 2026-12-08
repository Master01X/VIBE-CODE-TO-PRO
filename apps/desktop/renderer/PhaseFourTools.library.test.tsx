// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SpecPackContentSchema, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { PhaseFourTools } from './PhaseFourTools.js';

const empty = (): SpecPackContent =>
  SpecPackContentSchema.parse({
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
  });

let latest: SpecPackContent = empty();

const Harness = () => {
  const [content, setContent] = useState(empty);
  latest = content;
  return (
    <PhaseFourTools
      content={content}
      onChangeToolField={(toolId, field, value) =>
        setContent((current) => ({
          ...current,
          toolSessions: {
            ...current.toolSessions,
            [toolId]: { ...current.toolSessions[toolId], [field]: value },
          },
        }))
      }
      onChangeOutput={() => undefined}
      onChangeProjectName={() => undefined}
    />
  );
};

const saved = (): { title: string; body: string }[] =>
  JSON.parse(latest.toolSessions['prompt-library']?.saved ?? '[]') as {
    title: string;
    body: string;
  }[];

afterEach(cleanup);

describe('Prompt Library saving', () => {
  const savePrompt = (title: string, body: string) => {
    fireEvent.change(screen.getByLabelText('Prompt title'), { target: { value: title } });
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: body },
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));
  };

  it('saves each custom prompt under its own title, so a second one does not overwrite the first', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('tab', { name: 'Library' }));
    savePrompt('Bug report: wrong list on a page', 'Symptom: [what goes wrong]');
    savePrompt('Code review: before merging', 'Review [file] for [risk]');

    expect(saved().map((item) => item.title)).toEqual([
      'Bug report: wrong list on a page',
      'Code review: before merging',
    ]);
    expect(screen.getByText('Code review: before merging')).toBeTruthy();
  });

  it('asks for a title and a prompt before saving', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('tab', { name: 'Library' }));
    const save = screen.getByRole('button', { name: '+ Save prompt' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'Symptom:' },
    });
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Prompt title'), { target: { value: '   ' } });
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Prompt title'), { target: { value: 'Bug report' } });
    expect(save.disabled).toBe(false);
  });

  it('the export always lists the saved prompts, never the draft being edited', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('tab', { name: 'Library' }));
    savePrompt('Bug report', 'Symptom: [what goes wrong]');
    const exported = '## Bug report\nSymptom: [what goes wrong]';
    const result = () => latest.toolSessions['prompt-library']?.result;
    expect(result()).toBe(exported);

    fireEvent.click(screen.getByRole('button', { name: 'Refactor' }));
    expect(result()).toBe(exported);
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'half-written draft' },
    });
    fireEvent.change(screen.getByLabelText('Prompt title'), { target: { value: 'Draft' } });
    fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'bug' } });
    expect(result()).toBe(exported);
  });

  it('saving again under the same title updates that prompt', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('tab', { name: 'Library' }));
    savePrompt('Bug report', 'first');
    savePrompt('Bug report', 'second');
    expect(saved()).toEqual([{ title: 'Bug report', body: 'second' }]);
  });
});
