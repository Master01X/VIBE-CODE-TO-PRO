// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AssumptionHunter } from './AssumptionHunter.js';
import { ASSUMPTION_CASES } from './assumption-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <AssumptionHunter
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(cleanup);

describe('Assumption Hunter', () => {
  it('every case plants choices in the reply and the follow-up, with words to settle them', () => {
    for (const item of ASSUMPTION_CASES) {
      const plants = [...item.reply, ...item.followUp].filter((part) => typeof part !== 'string');
      expect(plants.length, item.id).toBeGreaterThanOrEqual(5);
      expect(
        item.followUp.some((part) => typeof part !== 'string'),
        item.id,
      ).toBe(true);
      for (const part of plants)
        if (typeof part !== 'string') expect(part.words.length).toBeGreaterThan(0);
      expect(item.answerKey).toContain('In the follow-up message');
    }
  });

  it('makes neutral text clickable too, so it never gives away which parts are choices', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: /Run it with npm start/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'using React' })).toBeTruthy();
  });

  it('flags parts with questions, then the follow-up arrives as the twist', () => {
    render(<Harness />);
    expect(screen.queryByText('AI · follow-up')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'using React' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Question for finding 1' }), {
      target: { value: 'Which framework should it use?' },
    });
    expect(saved.labTwist).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'and there is no login' }));
    expect(saved.labTwist).toBe('todo-app');
    expect(screen.getByText('AI · follow-up')).toBeTruthy();
    expect(saved.result).toContain('"using React" → question: Which framework should it use?');
    expect(saved.result).toContain('"and there is no login" → question: (none yet)');

    // Unflagging removes the finding.
    fireEvent.click(screen.getByRole('button', { name: 'using React' }));
    expect(JSON.parse(saved.flags!)).toHaveLength(1);
  });

  it('adds unstated assumptions and shows how many guesses a rewrite leaves', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Add an unstated assumption' }), {
      target: { value: 'One person uses it' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(saved.result).toContain('- One person uses it → question:');
    expect(screen.getByText(/Write a better request/)).toBeTruthy();

    fireEvent.change(screen.getByRole('textbox', { name: 'Rewritten request' }), {
      target: { value: 'A to-do app in React with Tailwind, a database, login, title fields.' },
    });
    expect(screen.getByRole('status').textContent).toBe(
      'If you sent this, the AI would have nothing left to guess.',
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Rewritten request' }), {
      target: { value: 'A to-do app.' },
    });
    expect(screen.getByRole('status').textContent).toMatch(/would still guess about 5 things/);
  });

  it('after the verdict, closes the case and shows the debrief', () => {
    const item = ASSUMPTION_CASES[0]!;
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          flags: JSON.stringify([
            { id: 'r3', text: 'using React', question: 'Which framework?' },
            {
              id: 'r12',
              text: '. Run it with npm start. Let me know if you want changes!',
              question: '',
            },
          ]),
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-07T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('You found 1 of 8 silent choices');
    expect(debrief.textContent).toContain('flagged 1 part(s) that were not choices');
    expect(screen.queryByRole('textbox', { name: 'Rewritten request' })).toBeNull();
    const react = screen.getByRole('button', { name: 'using React' });
    expect(react.getAttribute('aria-disabled')).toBe('true');
    // Clicking a closed case changes nothing.
    fireEvent.click(react);
    expect(JSON.parse(saved.flags!)).toHaveLength(2);
    expect(react.className).toContain('hit');
    expect(screen.getByRole('button', { name: 'and there is no login' }).className).toContain(
      'miss',
    );
  });

  it('drops the old checklist version’s answers once the learner works in the case', () => {
    render(<Harness initial={{ selected: '["framework"]', custom: '["x"]', draft: 'y' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'using React' }));
    expect([saved.selected, saved.custom, saved.draft]).toEqual(['', '', '']);
  });

  it('flags a part from the keyboard', () => {
    render(<Harness />);
    const part = screen.getByRole('button', { name: 'using React' });
    expect(part.tabIndex).toBe(0);
    fireEvent.keyDown(part, { key: 'Enter' });
    expect(part.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(part, { key: ' ' });
    expect(part.getAttribute('aria-pressed')).toBe('false');
  });
});
