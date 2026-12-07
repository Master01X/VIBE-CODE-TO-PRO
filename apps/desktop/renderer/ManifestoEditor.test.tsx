// @vitest-environment jsdom
import { useState, type ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ManifestoEditor } from './ManifestoEditor.js';
import { SpecPackToolAccessProvider } from './SpecPackToolFrame.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <ManifestoEditor
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

/** A learner who has reached the course up to the given week. */
const AtWeek = ({ week, children }: { week: number; children: ReactNode }) => (
  <SpecPackToolAccessProvider
    value={{
      isUnlocked: () => true,
      lessonTitle: () => null,
      openLesson: () => undefined,
      isReached: (target) => target.week <= week,
    }}
  >
    {children}
  </SpecPackToolAccessProvider>
);

const type = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
const notesOn = (label: string) => screen.getByLabelText(`Notes on ${label}`).textContent ?? '';

afterEach(cleanup);

describe('Manifesto Editor', () => {
  it('writes the six parts with margin notes that react as you type', () => {
    render(<Harness />);
    expect(screen.getAllByRole('textbox', { name: /^Rule \d$/ })).toHaveLength(5);
    expect(notesOn('My rules')).toBe('0 of at least 5 rules written.');

    type('Rule 1', 'I will be careful with AI code.');
    expect(notesOn('rule 1')).toContain('“be careful” can’t be checked');
    expect(notesOn('rule 1')).toContain('How would you know you broke this rule?');
    type('Rule 1', 'Before I accept a change, I read the diff and can explain each line.');
    type('How I’ll know I kept rule 1', 'I can say what each changed line does.');
    expect(notesOn('rule 1')).toBe('');

    type(/^My role/, 'I am the director. ');
    fireEvent.click(screen.getByRole('button', { name: '+ Add a rule' }));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Rule 6' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove rule 6' }));
    expect(screen.queryByRole('textbox', { name: 'Rule 6' })).toBeNull();

    expect(JSON.parse(saved.doc!).rules[0].check).toBe('I can say what each changed line does.');
    expect(saved.result).toContain('1. Before I accept a change, I read the diff');
    expect(saved.result).toContain('My role: I am the director.');
  });

  it('puts the rules under pressure and turns a gap into a new rule', () => {
    render(<Harness />);
    type('Rule 1', 'I commit a working state before every AI request.');
    fireEvent.click(screen.getByRole('tab', { name: /Pressure test/ }));
    const cases = screen.getAllByRole('article');
    expect(cases).toHaveLength(5);

    const first = within(cases[0]!);
    fireEvent.change(first.getByRole('combobox'), { target: { value: 'r1' } });
    fireEvent.change(first.getByRole('textbox'), {
      target: { value: 'Reject it; ask for a smaller change.' },
    });

    const second = within(cases[1]!);
    fireEvent.change(second.getByRole('combobox'), { target: { value: 'none' } });
    expect(second.getByText('Gap found')).toBeTruthy();
    expect(screen.getByText(/1 held · 1 gap/)).toBeTruthy();
    expect(saved.result).toContain('GAP: no rule covers it');
    expect(saved.result).toContain('covered by rule 1');

    fireEvent.click(second.getByRole('button', { name: 'Add a rule for this' }));
    expect(screen.getByRole('tab', { name: 'Write' }).getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Rule 6' }));
  });

  it('opens prompts and hard moments as the learner moves through the course', () => {
    const { unmount } = render(<Harness />);
    const prompts = () => screen.getByLabelText('This week’s prompts');
    expect(within(prompts()).getAllByRole('textbox')).toHaveLength(2);
    expect(prompts().textContent).toContain('11 more prompts open');
    unmount();

    render(
      <AtWeek week={5}>
        <Harness />
      </AtWeek>,
    );
    expect(within(prompts()).getAllByRole('textbox')).toHaveLength(4);
    expect(prompts().textContent).toContain('Week 5');
    // Only this week's prompt is open; Week 1 and 3 fold under Earlier weeks.
    expect(within(prompts()).getByText('Earlier weeks (3)')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Pressure test/ }));
    expect(screen.getAllByRole('article')).toHaveLength(7);
    type(/Git is your undo button/, 'I commit before every request.');
    expect(saved.result).toContain('[Week 5] Git is your undo button');
  });

  it('saves versions and shows then and now', () => {
    render(<Harness />);
    type('Rule 1', 'I read the diff before I accept a change.');
    fireEvent.click(screen.getByRole('tab', { name: /Versions/ }));
    type('What changed, and why?', 'First version');
    fireEvent.click(screen.getByRole('button', { name: 'Save as the Week 1 version' }));
    expect(
      (screen.getByRole('button', { name: 'Save as the Week 1 version' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByText('Nothing has changed since your last saved version.')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Write' }));
    type('Rule 1', 'I read every diff before I accept a change.');
    type('Rule 2', 'I never paste a key into a chat.');
    fireEvent.click(screen.getByRole('tab', { name: /Versions \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Week 1.*First version/ }));
    const compare = screen.getByLabelText('Then and now');
    expect(compare.querySelector('del')?.textContent).toBe('the');
    expect(compare.querySelector('ins')?.textContent).toBe('every');
    expect(within(compare).getByText('added')).toBeTruthy();
    expect(saved.result).toContain('Versions saved: 1.');
  });

  it('keeps a draft from the earlier editor as the first version', () => {
    render(<Harness initial={{ manifesto: 'My own words from before.' }} />);
    type('Rule 1', 'I read the diff before I accept a change.');
    expect(saved.manifesto).toBe('');
    expect(JSON.parse(saved.versions!)[0]).toMatchObject({
      id: 'v0',
      text: 'My own words from before.',
    });
    fireEvent.click(screen.getByRole('tab', { name: /Versions \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Your first draft/ }));
    expect(screen.getByLabelText('Then and now').textContent).toContain(
      'My own words from before.',
    );
  });
});
