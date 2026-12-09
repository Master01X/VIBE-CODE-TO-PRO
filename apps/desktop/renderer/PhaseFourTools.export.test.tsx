// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SpecPackContentSchema,
  compileSpecPackMarkdown,
  type SpecPackContent,
} from '@learn-to-vibe-code/shared';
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

afterEach(cleanup);

const openOwn = (tab: string) => {
  fireEvent.click(screen.getByRole('tab', { name: tab }));
  const own = screen.getByRole('button', { name: 'Own project' });
  if (own.getAttribute('aria-pressed') !== 'true') fireEvent.click(own);
};

const stage = (rail: string, name: RegExp) =>
  fireEvent.click(within(screen.getByRole('list', { name: rail })).getByRole('button', { name }));

describe('Prompting tools: Own project work reaches the Spec Pack export', () => {
  it('exports the structured prompt, the five levels, the rules file and the saved prompts', () => {
    render(<Harness />);

    openOwn('Anatomy');
    stage('Prompt parts', /Task/);
    fireEvent.change(screen.getByLabelText('Task'), {
      target: { value: 'Add a search box to the notes list.' },
    });

    openOwn('Gauntlet');
    stage('Prompt levels', /L5 Excellent/);
    fireEvent.change(screen.getByLabelText('L5 Excellent'), {
      target: { value: 'L5 prompt for the notes search.' },
    });

    openOwn('Rules file');
    stage('Rules file sections', /Constraints/);
    fireEvent.change(screen.getByLabelText('Constraints rules'), {
      target: { value: '- Keep changes small.\n- Never commit secrets.\n' },
    });

    openOwn('Library');
    stage('Library steps', /Adapt it/);
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'Symptom: [what goes wrong]' },
    });
    stage('Library steps', /Name it/);
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Bug report: notes' },
    });
    stage('Library steps', /Save and review/);
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));

    const markdown = compileSpecPackMarkdown(latest);
    const section = (title: string) => {
      const start = markdown.indexOf(`### ${title}`);
      expect(start, `${title} is in the export`).toBeGreaterThan(-1);
      const next = markdown.indexOf('\n### ', start + 4);
      return markdown.slice(start, next === -1 ? undefined : next);
    };

    expect(section('Prompt Anatomy Builder')).toContain('Add a search box to the notes list.');
    expect(section('Prompt Gauntlet')).toContain('L5 prompt for the notes search.');
    const rules = section('Rules File Editor');
    expect(rules).toContain('- Keep changes small.');
    expect(rules).toContain('- Never commit secrets.');
    const library = section('Prompt Library');
    expect(library).toContain('Bug report: notes');
    expect(library).toContain('Symptom: [what goes wrong]');
  });
});
