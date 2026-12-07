// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PrdBuilder } from './PrdBuilder.js';

let saved: Record<string, string> = {};
let prd = '';

const Harness = ({
  initial = {},
  pipeline,
}: {
  initial?: Record<string, string>;
  pipeline?: Record<string, string>;
}) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PrdBuilder
      projectName="Study week"
      session={session}
      pipelineSession={pipeline}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangePrd={(value) => {
        prd = value;
      }}
    />
  );
};

const addItem = (section: string, text: string) => {
  const input = screen.getByRole('textbox', { name: `Add to ${section}` });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

afterEach(() => {
  cleanup();
  saved = {};
  prd = '';
});

describe('One-page PRD Builder', () => {
  it('saves text and list sections and writes the PRD', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Goal' }), {
      target: { value: 'Choose three weekly priorities.' },
    });
    addItem('Must-haves', 'List up to three priorities');
    expect(saved.summary).toBe('Choose three weekly priorities.');
    expect(JSON.parse(saved.mustHave!)).toEqual(['List up to three priorities']);
    expect(saved.result).toBe(prd);
    expect(prd).toContain('## Must-haves\n\n1. List up to three priorities');
    expect(screen.getByRole('meter', { name: 'Page length' }).getAttribute('aria-valuenow')).toBe(
      '9',
    );
  });

  it('labels constraints and assumptions as the learner chooses', () => {
    render(<Harness />);
    fireEvent.change(
      screen.getByRole('combobox', { name: 'New Constraints and assumptions label' }),
      {
        target: { value: 'assumption' },
      },
    );
    addItem('Constraints and assumptions', 'Three priorities are enough');
    expect(JSON.parse(saved.constraints!)).toEqual([
      { kind: 'assumption', text: 'Three priorities are enough' },
    ]);
    expect(prd).toContain('- Assumption: Three priorities are enough');
  });

  it('notes a contradiction in the margin of the section', () => {
    render(<Harness />);
    addItem('Nice-to-haves', 'Calendar sync');
    addItem('Explicitly out of scope', 'Calendar sync');
    const section = screen.getByRole('region', { name: 'Explicitly out of scope' });
    expect(section.textContent).toContain('“Calendar sync” is planned and also out of scope');
  });

  it('brings in the learner’s own pipeline answers for an empty section, on request', () => {
    render(<Harness pipeline={{ scopeOut: JSON.stringify(['Push notifications', 'Photos']) }} />);
    const section = screen.getByRole('region', { name: 'Explicitly out of scope' });
    expect(saved.outOfScope).toBeUndefined();
    fireEvent.click(within(section).getByRole('button', { name: 'Bring in from Pipeline sheet' }));
    expect(JSON.parse(saved.outOfScope!)).toEqual(['Push notifications', 'Photos']);
    expect(
      within(section).queryByRole('button', { name: 'Bring in from Pipeline sheet' }),
    ).toBeNull();
    // Sections the pipeline has nothing for offer no import.
    expect(
      within(screen.getByRole('region', { name: 'Goal' })).queryByRole('button', {
        name: 'Bring in from Pipeline sheet',
      }),
    ).toBeNull();
  });

  it('shows free text from earlier builds as items', () => {
    render(<Harness initial={{ mustHave: 'Track plants\nMark watered' }} />);
    expect(screen.getByRole('textbox', { name: 'Must-haves 2' })).toHaveProperty(
      'value',
      'Mark watered',
    );
  });

  it('starts over only when asked twice', () => {
    render(<Harness initial={{ summary: 'A goal', users: 'Students' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.summary).toBe('A goal');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.summary).toBe('');
    expect(saved.users).toBe('');
  });
});
