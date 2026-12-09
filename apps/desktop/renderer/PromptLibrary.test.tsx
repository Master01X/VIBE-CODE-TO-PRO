// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PromptLibrary, libraryResult, promptLibraryPracticeProgress } from './PromptLibrary.js';
import { LIBRARY_CASES } from './library-cases.js';

afterEach(cleanup);

const Harness = () => {
  const [session, setSession] = useState<Record<string, string>>({});
  return (
    <PromptLibrary
      projectName="Habit tracker"
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

describe('PromptLibrary', () => {
  it('toggles modes and keeps own fields through practice', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'My own prompt' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByLabelText('Selected prompt template')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Own project' }));
    expect(screen.getByLabelText('Selected prompt template')).toHaveProperty(
      'value',
      'My own prompt',
    );
  });

  it('lists and searches the six lesson templates and loads one', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: /Bug report/i })).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Search'), {
      target: { value: 'security' },
    });
    expect(screen.getByRole('button', { name: /Security review/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Security review/i }));
    expect((screen.getByLabelText('Selected prompt template') as HTMLTextAreaElement).value).toContain(
      'Security review request',
    );
  });

  it('checks templates, blocks slots until templates are right, and reveals only after the request step', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const wrong = screen.getAllByRole('button', { name: 'Feature request' })[0]!;
    fireEvent.click(wrong);
    fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    expect(screen.getAllByText('Look again…').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Symptom:/)).toBeNull();

    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    }
    expect(screen.queryByRole('button', { name: 'Too vague' })).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Bug report' })[0]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Explain like I’m new' })[0]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Feature request' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Check templates' }));
    expect(screen.getByText(/✓ Templates picked/i)).toBeTruthy();
  });

  it('shows draft checks and never blocks saving while unsafe', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: 'Context:\nUse this project.\n\nAcceptance criteria:\nIt works.',
    }});
    expect(screen.getByText(/Missing: Scoped task/)).toBeTruthy();
    const secret = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    fireEvent.change(screen.getByLabelText('Selected prompt template'), {
      target: { value: `Context:\n${secret}` },
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Unsafe draft' },
    });
    expect((screen.getByRole('button', { name: '+ Save prompt' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('exports only saved prompts and computes a pure progress summary', () => {
    const saved = [{ title: 'Bug report', body: 'Symptom:' }];
    expect(libraryResult(saved)).toBe('## Bug report\nSymptom:');
    const session = {
      practiceTemplates: '{}',
      practiceAttempts: '2',
      practiceHints: '[]',
    };
    expect(promptLibraryPracticeProgress(session, LIBRARY_CASES[0]).summary).toContain('Attempts: 2');
  });
});
