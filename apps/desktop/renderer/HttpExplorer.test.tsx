// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HttpExplorer } from './HttpExplorer.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <HttpExplorer
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const url = (value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'URL' }), { target: { value } });
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Send' }));
const status = () => document.querySelector('.hx-code.big')?.textContent;

afterEach(cleanup);

describe('HTTP Explorer', () => {
  it('sends a request built from the docs and shows the response', () => {
    render(<Harness initial={{ presetId: 'habit' }} />);
    expect(screen.getByLabelText('API docs').textContent).toContain('https://api.notes.test/v1');
    url('https://api.notes.test/v1/notes/2');
    fireEvent.change(screen.getByRole('combobox', { name: 'Predict the status' }), {
      target: { value: '200' },
    });
    send();
    expect(status()).toBe('200 OK');
    expect(screen.getByLabelText('Response body').textContent).toContain('"title": "Ideas"');
    expect(screen.getByText('You predicted 200')).toBeTruthy();
    expect(saved.result).toContain('GET /v1/notes/2 → 200 (predicted 200)');
    expect(saved.presetId).toBe('');
  });

  it('builds a POST with headers and a JSON body, and notes what an error means', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Method' }), {
      target: { value: 'POST' },
    });
    url('https://api.notes.test/v1/notes');
    fireEvent.click(screen.getByRole('tab', { name: 'Body' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Request body' }), {
      target: { value: '{"title":"Plan"}' },
    });
    send();
    expect(status()).toBe('401 Unauthorized');
    fireEvent.change(
      screen.getByRole('textbox', { name: 'What does this response tell you to do?' }),
      { target: { value: 'Send the bearer token' } },
    );
    expect(saved.result).toContain('learner: Send the bearer token');

    fireEvent.click(screen.getByRole('tab', { name: /Headers/ }));
    fireEvent.click(screen.getByRole('button', { name: '+ Authorization' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Header 1 value' }), {
      target: { value: 'Bearer demo-notes-token' },
    });
    send();
    expect(status()).toBe('415 Unsupported Media Type');
    fireEvent.click(screen.getByRole('button', { name: '+ Content-Type' }));
    send();
    expect(status()).toBe('201 Created');

    // History reopens an earlier request and its response.
    const history = within(screen.getByLabelText('History'));
    fireEvent.click(history.getAllByRole('button')[0]!);
    expect(status()).toBe('401 Unauthorized');
  });

  it('moves the API to v2 after two missions, with a changelog and a new mission', () => {
    render(<Harness />);
    url('https://api.notes.test/v1/notes');
    send();
    expect(screen.queryByText('Changelog')).toBeNull();
    url('https://api.notes.test/v1/notes/2');
    send();
    expect(saved.labTwist).toBe('notes');
    expect(screen.getByText('Changelog')).toBeTruthy();
    expect(screen.getByText('Carry on in v2')).toBeTruthy();
    send();
    expect(status()).toBe('410 Gone');
    url('https://api.notes.test/v2/notes/2');
    send();
    expect(screen.getByLabelText('Response body').textContent).toContain('"heading": "Ideas"');
  });

  it('waits out a rate limit with the Retry-After it was given', () => {
    render(<Harness initial={{ labCase: 'library' }} />);
    url('https://api.library.test/v1/search?q=kindred');
    fireEvent.click(screen.getByRole('button', { name: '+ X-Api-Key' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Header 1 value' }), {
      target: { value: 'demo-library-key' },
    });
    for (let i = 0; i < 4; i += 1) send();
    expect(status()).toBe('429 Too Many Requests');
    fireEvent.click(screen.getByRole('button', { name: /^Wait \d+ s$/ }));
    // Two missions done, so the API has moved to v2 meanwhile.
    url('https://api.library.test/v2/search?q=kindred');
    send();
    expect(status()).toBe('200 OK');
    expect(saved.result).toMatch(/waited \d+s/);
  });
});
