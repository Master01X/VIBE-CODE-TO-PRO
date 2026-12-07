// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ProjectStructureExplorer } from './ProjectStructureExplorer.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { PROJECT_CASES } from './project-cases.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <ProjectStructureExplorer
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

afterEach(cleanup);

describe('Project Structure Explorer', () => {
  it('opens a folder and a file to show its content', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Open src folder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src/App.jsx' }));
    expect(screen.getByLabelText('Editor preview').textContent).toContain('Pay now');
  });

  it('searches text and clicking a result opens the file at the line', () => {
    render(<Harness />);
    const search = screen.getByRole('textbox', { name: 'Search file contents' });
    fireEvent.change(search, { target: { value: 'Pay now' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.click(screen.getByRole('button', { name: /src\/App.jsx:2/ }));
    expect(
      screen.getByRole('button', { name: 'Cite src/App.jsx line 2' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(JSON.parse(saved.searches!)).toEqual(['Pay now']);
  });

  it('answers a ticket with a file and cited line and saves result', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /checkout button says/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src folder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src/App.jsx' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cite src/App.jsx line 2' }));
    expect(JSON.parse(saved.answers!).button.file).toBe('src/App.jsx');
    expect(saved.result).toContain('File: src/App.jsx; line: 2');
  });

  it('works for a no-file trap and clears the legacy answer on first save', () => {
    render(<Harness initial={{ answer: 'correct' }} />);
    fireEvent.click(screen.getByRole('button', { name: /React crashes/ }));
    fireEvent.click(
      screen.getByRole('button', { name: 'No file: this must not be edited by hand' }),
    );
    expect(saved.answer).toBe('');
    expect(JSON.parse(saved.answers!)['package-bug'].noFile).toBe(true);
  });

  it('labels items and lands the twist after two answers', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Label .env' }), {
      target: { value: 'Secret (never share)' },
    });
    expect(JSON.parse(saved.labels!)['.env']).toBe('Secret (never share)');

    fireEvent.click(screen.getByRole('button', { name: /checkout button says/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src folder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src/App.jsx' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cite src/App.jsx line 2' }));
    fireEvent.click(screen.getByRole('button', { name: /discount calculated/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Open components folder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open src/components/Price.jsx' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cite src/components/Price.jsx line 2' }));
    expect(saved.labTwist).toBe('my-react-app');
    expect(screen.getByText(/Urgent ticket added/)).toBeTruthy();
  });

  it('does not reveal answers before the verdict and shows a debrief after', () => {
    const item = PROJECT_CASES[0]!;
    const initial = {
      labCase: item.id,
      labTwist: item.id,
      labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-07T10:00:00.000Z')),
      answers: JSON.stringify({
        button: { file: 'src/App.jsx', line: 2, note: 'label', noFile: false, reason: '' },
      }),
      labels: JSON.stringify({ '.env': 'Secret (never share)' }),
    };
    const { unmount } = render(<Harness />);
    expect(screen.queryByText(/Right:/)).toBeNull();
    unmount();
    render(<Harness initial={initial} />);
    const debrief = screen.getByLabelText('Case closed · debrief');
    expect(debrief.textContent).toContain('src/App.jsx:2');
    expect(debrief.textContent).toContain('Right');
  });
});
