// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { IdeaToSpec } from './IdeaToSpec.js';

let saved: Record<string, string> = {};
let sheet = '';

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <IdeaToSpec
      projectName="Plant pal"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeSheet={(value) => {
        sheet = value;
      }}
    />
  );
};

const stage = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Pipeline stages' })).getByRole('button', {
      name: new RegExp(name),
    }),
  );

const addItem = (list: string, text: string) => {
  const input = screen.getByRole('textbox', { name: `Add to ${list}` });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

afterEach(() => {
  cleanup();
  saved = {};
  sheet = '';
});

describe('Idea to Spec Pipeline', () => {
  it('saves what the learner writes and builds the sheet', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Rough idea' }), {
      target: { value: 'Help people water plants' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'The problem' }), {
      target: { value: 'I want to build an app for plants' },
    });
    expect(saved.problem).toBe('I want to build an app for plants');
    expect(saved.result).toBe(sheet);
    expect(sheet).toContain('Rough idea: Help people water plants');
    // The margin note names the solution word instead of offering an answer.
    expect(screen.getByRole('list', { name: 'Notes on this stage' }).textContent).toContain(
      '“an app” is your solution',
    );

    fireEvent.click(screen.getByRole('radio', { name: /Assumption: I believe/ }));
    expect(saved.problemBasis).toBe('assumption');
  });

  it('builds scope lists item by item and marks unmeasurable success checks', () => {
    render(<Harness />);
    stage('Scope');
    addItem('Out', 'Push notifications');
    addItem('Out', 'Photo uploads');
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Push notifications', 'Photo uploads']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Out 1' }));
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Photo uploads']);

    stage('Success');
    addItem('Success checks', 'People find it easy');
    expect(screen.getByText('Not measurable yet')).toBeTruthy();
    addItem('Success checks', '3 of 5 testers finish in under 2 minutes');
    expect(screen.getByText('Measurable')).toBeTruthy();
  });

  it('labels notes as evidence, assumption or open question', () => {
    render(<Harness />);
    stage('Unknowns');
    fireEvent.click(screen.getByRole('radio', { name: 'Open question' }));
    const input = screen.getByRole('textbox', { name: 'Add a note' });
    fireEvent.change(input, { target: { value: 'Days of the week or every N days?' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(JSON.parse(saved.unknowns!)).toEqual([
      { kind: 'question', text: 'Days of the week or every N days?' },
    ]);
    expect(sheet).toContain('Open questions:\n- Days of the week or every N days?');
  });

  it('moves free-text scope from earlier builds into the list and clears the old field', () => {
    render(<Harness initial={{ scope: 'Accounts\nSharing' }} />);
    stage('Scope');
    expect(screen.getByRole('textbox', { name: 'Out 1' })).toHaveProperty('value', 'Accounts');
    addItem('Out', 'Reminders');
    expect(JSON.parse(saved.scopeOut!)).toEqual(['Accounts', 'Sharing', 'Reminders']);
    expect(saved.scope).toBe('');
  });

  it('counts the checks met and starts over only when asked twice', () => {
    render(<Harness initial={{ contact: 'My roommate', idea: 'Plants' }} />);
    expect(screen.getByLabelText('Pipeline checks').textContent).toContain('2 of 12');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.contact).toBe('My roommate');
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.contact).toBe('');
    expect(saved.idea).toBe('');
  });
});
