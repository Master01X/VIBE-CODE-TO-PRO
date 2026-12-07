// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { initialProjectPath, ProjectStructureExplorer } from './ProjectStructureExplorer.js';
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
  it('falls back to the first file when a case has no README', () => {
    expect(
      initialProjectPath(
        { type: 'dir', children: { 'app.ts': { type: 'file', content: 'export {};' } } },
        [],
      ),
    ).toBe('app.ts');
  });

  it('shows how to start when no ticket is selected', () => {
    render(<Harness />);
    expect(
      screen.getByText('Pick a ticket in the left pane, then click the line that proves it.'),
    ).toBeTruthy();
  });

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
    fireEvent.change(search, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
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
    expect(screen.getByText('Answered: src/App.jsx, line 2.')).toBeTruthy();
  });

  it('finds the discount by searching for it', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('Search file contents'), {
      target: { value: 'discount' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByLabelText('Search results').textContent).toContain(
      'src/components/Price.jsx:2',
    );
  });

  it('works for a no-file trap and clears the legacy answer on first save', () => {
    render(<Harness initial={{ answer: 'correct' }} />);
    fireEvent.click(screen.getByRole('button', { name: /Cannot read properties of undefined/ }));
    fireEvent.click(screen.getByRole('button', { name: 'No file: don’t edit or share this' }));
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
    expect(
      screen.getAllByText(/A teammate asks you to paste \.env into chat/).length,
    ).toBeGreaterThan(0);
  });

  it('starting over clears answers, labels, searches and the twist', () => {
    render(
      <Harness
        initial={{
          answers: JSON.stringify({
            button: { file: 'src/App.jsx', line: 2, note: '', noFile: false, reason: '' },
          }),
          labels: JSON.stringify({ '.env': 'Secret (never share)' }),
          searches: JSON.stringify(['Pay now']),
          labTwist: 'my-react-app',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0]!);
    expect([saved.answers, saved.labels, saved.searches, saved.labTwist]).toEqual([
      '{}',
      '{}',
      '[]',
      '',
    ]);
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
    const unanswered = screen.getAllByText('not answered')[0]!;
    expect(unanswered.className).toContain('tag er');
    expect(unanswered.className).not.toContain('tag ok');
  });
});
