// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALLOW_MARKER, scanForSecrets, SECRET_RULES } from './secret-scan.js';
import { sampleText, SecretsScanner } from './SecretsScanner.js';

afterEach(cleanup);

const text = () => screen.getByRole('textbox', { name: 'Text to scan' }) as HTMLTextAreaElement;
const verdict = () => screen.getByRole('status', { name: 'Scan result' });
const type = (value: string) => fireEvent.change(text(), { target: { value } });
const view = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

describe('SecretsScanner', () => {
  it('starts idle and says nothing leaves the PC', () => {
    render(<SecretsScanner />);
    expect(verdict().textContent).toContain('Paste text, open a file, or load the sample.');
    expect(verdict().textContent).toContain('on this PC only');
    expect(screen.getByText('Findings will appear here.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveProperty('disabled', true);
  });

  it('scans the sample as soon as it loads: four secrets, grouped by severity', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    expect(text().value).toBe(sampleText());
    expect(screen.getByText(/Sample \(fake keys\) · 10 lines/)).toBeTruthy();
    expect(verdict().textContent).toContain(
      'Do not share or commit this: 4 secrets found, 3 critical.',
    );
    expect(screen.getByRole('button', { name: 'Findings (4)' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Critical · 3' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'High · 1' })).toBeTruthy();
    for (const label of [
      'Stripe live secret key',
      'GitHub token',
      'Database URL with a password',
      'Secret-looking setting',
    ])
      expect(screen.getByText(label, { selector: 'strong' })).toBeTruthy();
    expect(screen.getByText('ADMIN_PASSWORD = Su•••••• (11 characters)')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Fix it in this order' })).toBeTruthy();
  });

  it('never shows a whole secret in the findings', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    const results = screen.getByRole('region', { name: 'Results' }).textContent ?? '';
    for (const finding of scanForSecrets(sampleText()).findings)
      expect(results).not.toContain(sampleText().slice(finding.start, finding.end));
  });

  it('lists the example key and the allowed line as set aside', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    const skipped = screen.getByText(/Set aside: 2 example or allowed values/).closest('details')!;
    expect(
      within(skipped).getByText(/Line 6: AWS access key ID · looks like a documented/),
    ).toBeTruthy();
    expect(
      within(skipped).getByText(`Line 10: Stripe test secret key · marked ${ALLOW_MARKER}`),
    ).toBeTruthy();
  });

  it('a finding’s line button selects the secret in the text', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Show GitHub token on line 3 in the text' }),
    );
    const area = text();
    expect(area.value.slice(area.selectionStart, area.selectionEnd)).toMatch(/^ghp_/);
    expect(document.activeElement).toBe(area);
  });

  it('the safe copy hides every secret, keeps the rest, and copies', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    view('Safe copy');
    const safe = screen.getByRole('textbox', { name: 'Safe copy' }) as HTMLTextAreaElement;
    expect(safe.value).toBe(scanForSecrets(sampleText()).redactedText);
    expect(safe.value).toContain('GITHUB_TOKEN=[REDACTED: GitHub token]');
    expect(safe.value).toContain('process.env.STRIPE_SECRET_KEY');
    fireEvent.click(screen.getByRole('button', { name: 'Copy safe copy' }));
    await waitFor(() => expect(screen.getByText('Safe copy copied.')).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(safe.value);
  });

  it('says so when the clipboard refuses', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
    });
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    view('.env.example');
    fireEvent.click(screen.getByRole('button', { name: 'Copy .env.example' }));
    await waitFor(() => expect(screen.getByText(/Clipboard access was denied/)).toBeTruthy());
  });

  it('writes a .env.example with the names only', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    view('.env.example');
    expect(screen.getByLabelText('.env.example').textContent).toBe(
      '# .env.example: commit this file. Put real values in .env, which git must ignore.\nSTRIPE_SECRET_KEY=\nGITHUB_TOKEN=\nDATABASE_URL=\nADMIN_PASSWORD=\n',
    );
  });

  it('clean text gets a clean verdict and nothing to move', () => {
    render(<SecretsScanner />);
    type('const apiKey = process.env.API_KEY;\nconsole.log("ready");');
    expect(verdict().textContent).toContain('No secrets found in 2 lines.');
    expect(screen.getByText('Nothing to fix in this text.')).toBeTruthy();
    view('.env.example');
    expect(screen.getByText('No secrets found, so there is nothing to move.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy .env.example' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('opens a text file, and refuses one that is too big or not text', async () => {
    render(<SecretsScanner />);
    const input = screen.getByLabelText('Choose a file to scan');
    const pick = (file: File) => fireEvent.change(input, { target: { files: [file] } });

    pick(
      new File([`TOKEN=${['gh', 'p_', 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dSQ7wR2t'].join('')}`], '.env'),
    );
    await waitFor(() => expect(screen.getByText(/^\.env · 1 line/)).toBeTruthy());
    // The verdict follows the deferred scan, so it can land a render after the file name.
    await waitFor(() => expect(verdict().textContent).toContain('1 secret found, 1 critical'));

    const big = new File(['x'], 'huge.log');
    Object.defineProperty(big, 'size', { value: 2_000_000 });
    pick(big);
    expect(screen.getByRole('alert').textContent).toBe(
      'huge.log is larger than 1 MB. Scan the part you mean to share.',
    );

    pick(new File(['PK\0\0binary'], 'archive.zip'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'archive.zip is not a text file, so it was not loaded.',
      ),
    );
    expect(screen.getByText(/^\.env · 1 line/)).toBeTruthy();
  });

  it('Clear empties the text and the results', () => {
    render(<SecretsScanner />);
    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(text().value).toBe('');
    expect(verdict().textContent).toContain('Paste text, open a file, or load the sample.');
    expect(screen.getByRole('button', { name: 'Findings (0)' })).toBeTruthy();
  });

  it('lists every rule it checks', () => {
    render(<SecretsScanner />);
    const rules = screen
      .getByText(`What it checks: ${SECRET_RULES.length} kinds of secret`)
      .closest('details')!;
    expect(within(rules).getAllByRole('listitem')).toHaveLength(SECRET_RULES.length);
  });
});
